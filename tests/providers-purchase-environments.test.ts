import {afterEach,beforeAll,beforeEach,describe,expect,it,vi} from 'vitest';
import {decodeJwt,exportPKCS8,generateKeyPair,SignJWT} from 'jose';
import {assertPurchaseProviderReady,lookupGooglePurchaseBinding,sha256,verifyAppleNotification,verifyGooglePurchaseResponse,verifyPurchase,type ProviderConfig} from '../apps/api/src/providers';

const sdk=vi.hoisted(()=>({publicKey:undefined as CryptoKey|undefined,environments:[] as string[]}));
// Routing tests use cryptographically signed fixtures at the SDK boundary.
// Official Apple certificate-chain rejection is tested without this mock in providers.test.ts.
vi.mock('@apple/app-store-server-library',()=>({
 Environment:{SANDBOX:'Sandbox',PRODUCTION:'Production'},
 SignedDataVerifier:class{
  constructor(roots:Buffer[],online:boolean,private environment:string,private bundle:string,private appId?:number){expect(roots.length).toBeGreaterThan(0);expect(online).toBe(true);sdk.environments.push(environment);}
  async verifyAndDecodeTransaction(token:string){const {jwtVerify}=await import('jose');const {payload}=await jwtVerify(token,sdk.publicKey!,{algorithms:['ES256']});if(payload.environment!==this.environment||payload.bundleId!==this.bundle)throw Error('SDK transaction verification failed');return payload;}
  async verifyAndDecodeNotification(token:string){const {jwtVerify}=await import('jose');const {payload}=await jwtVerify(token,sdk.publicKey!,{algorithms:['ES256']});const data=payload.data as Record<string,unknown>;if(data.environment!==this.environment||data.bundleId!==this.bundle||this.environment==='Production'&&data.appAppleId!==this.appId)throw Error('SDK notification verification failed');return payload;}
 }
}));
const input={provider:'apple' as const,userId:'user-1',productId:'garden.coins.1000',purchaseIntentId:'ee302728-2773-4930-834a-08f62b717606',token:''};
let key:Awaited<ReturnType<typeof generateKeyPair>>,config:ProviderConfig,googleConfig:ProviderConfig;
beforeAll(async()=>{
 key=await generateKeyPair('ES256',{extractable:true});sdk.publicKey=key.publicKey;
 config={APPLE_IAP_ENVIRONMENT:'Auto',APPLE_BUNDLE_ID:'com.cloudgarden.match',APPLE_APP_ID:'12345',APPLE_IAP_KEY_ID:'key',APPLE_IAP_ISSUER_ID:'issuer',APPLE_IAP_PRIVATE_KEY:await exportPKCS8(key.privateKey)};
 const rsa=await generateKeyPair('RS256',{extractable:true});googleConfig={GOOGLE_IAP_ENVIRONMENT:'Auto',GOOGLE_PACKAGE_NAME:'com.cloudgarden.match',GOOGLE_SERVICE_ACCOUNT_JSON:JSON.stringify({client_email:'service@example.test',private_key:await exportPKCS8(rsa.privateKey)})};
});
beforeEach(()=>{sdk.environments=[];});afterEach(()=>vi.unstubAllGlobals());
const sign=(payload:Record<string,unknown>)=>new SignJWT(payload).setProtectedHeader({alg:'ES256'}).sign(key.privateKey);
async function transaction(environment:string,changes:Record<string,unknown>={}){return sign({environment,bundleId:config.APPLE_BUNDLE_ID,transactionId:'same-store-tx',productId:input.productId,appAccountToken:input.purchaseIntentId,quantity:1,purchaseDate:Date.now()-1000,...changes});}
async function googleData(test=false,state='PURCHASED'){
 return {productLineItem:[{productId:input.productId,productOfferDetails:{quantity:1}}],obfuscatedExternalAccountId:await sha256(input.userId+':'+input.purchaseIntentId),purchaseStateContext:{purchaseState:state},purchaseCompletionTime:state==='PURCHASED'?new Date(Date.now()-1000).toISOString():undefined,...(test?{testPurchaseContext:{fopType:'TEST'}}:{})};
}

describe('Apple sandbox and production purchase authority',()=>{
 for(const environment of ['Sandbox','Production'])it(`verifies ${environment} on its own Apple API host and preserves the environment`,async()=>{
  const token=await transaction(environment),fetcher=vi.fn(async(url:string)=>{expect(new URL(url).host).toBe(environment==='Sandbox'?'api.storekit-sandbox.apple.com':'api.storekit.apple.com');return Response.json({signedTransactionInfo:token});});vi.stubGlobal('fetch',fetcher);
  const result=await verifyPurchase({...input,token},config);
  expect(result).toMatchObject({environment,transactionId:'same-store-tx',state:'purchased',purchaseIntentId:input.purchaseIntentId});expect(sdk.environments).toEqual([environment]);expect(fetcher).toHaveBeenCalledTimes(1);
 });
 it('requires a numeric Apple app ID before enabling dual-environment purchases',async()=>{
  await expect(assertPurchaseProviderReady('ios',config)).resolves.toBeUndefined();
  await expect(assertPurchaseProviderReady('ios',{...config,APPLE_APP_ID:undefined})).rejects.toMatchObject({code:'PURCHASE_UNAVAILABLE'});
 });
 it('keeps explicit Sandbox/Production policies strict',async()=>{
  vi.stubGlobal('fetch',vi.fn());const token=await transaction('Sandbox');
  await expect(verifyPurchase({...input,token},{...config,APPLE_IAP_ENVIRONMENT:'Production'})).rejects.toThrow();expect(fetch).not.toHaveBeenCalled();
 });
 it('never switches environments after a signature or bundle validation failure',async()=>{
  vi.stubGlobal('fetch',vi.fn());const token=await transaction('Sandbox');
  const parts=token.split('.');parts[1]=Buffer.from(JSON.stringify({...decodeJwt(token),environment:'Production'})).toString('base64url');
  await expect(verifyPurchase({...input,token:parts.join('.')},config)).rejects.toThrow();expect(sdk.environments).toEqual(['Production']);expect(fetch).not.toHaveBeenCalled();
  sdk.environments=[];await expect(verifyPurchase({...input,token:await transaction('Sandbox',{bundleId:'other.app'})},config)).rejects.toThrow();expect(sdk.environments).toEqual(['Sandbox']);expect(fetch).not.toHaveBeenCalled();
 });
 it.each(['Xcode','LocalTesting','unknown'])('rejects the untrusted %s environment',async environment=>{
  vi.stubGlobal('fetch',vi.fn());await expect(verifyPurchase({...input,token:await transaction(environment)},config)).rejects.toMatchObject({code:'PURCHASE_ENVIRONMENT_MISMATCH'});expect(sdk.environments).toEqual([]);expect(fetch).not.toHaveBeenCalled();
 });
 it('does not award a transaction from the other environment or another purchase intent',async()=>{
  const submitted=await transaction('Sandbox');vi.stubGlobal('fetch',vi.fn(async()=>Response.json({signedTransactionInfo:await transaction('Production')})));
  await expect(verifyPurchase({...input,token:submitted},config)).rejects.toThrow();
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json({signedTransactionInfo:await transaction('Sandbox',{appAccountToken:'another-intent'})})));
  await expect(verifyPurchase({...input,token:submitted},config)).rejects.toMatchObject({code:'PURCHASE_ACCOUNT_MISMATCH'});
 });
 for(const environment of ['Sandbox','Production'])it(`verifies ${environment} refunds and nested signed transactions`,async()=>{
  const signedTransactionInfo=await transaction(environment,{revocationDate:Date.now()-500});
  const payload=await sign({notificationUUID:'event-'+environment,notificationType:'REFUND',data:{environment,bundleId:config.APPLE_BUNDLE_ID,appAppleId:12345,signedTransactionInfo}});
  expect(await verifyAppleNotification(payload,config)).toMatchObject({eventId:'event-'+environment,environment,transactionId:'same-store-tx',revoked:true});expect(sdk.environments).toEqual([environment]);
 });
 it('rejects a mismatched environment in a notification’s embedded transaction',async()=>{
  const payload=await sign({notificationUUID:'event',notificationType:'REFUND',data:{environment:'Sandbox',bundleId:config.APPLE_BUNDLE_ID,signedTransactionInfo:await transaction('Production')}});
  await expect(verifyAppleNotification(payload,config)).rejects.toThrow();
 });
});
describe('Google API-authoritative dual environments',()=>{
 for(const test of [true,false])it(`accepts ${test?'test':'real'} purchases and recovery account binding in Auto mode`,async()=>{
  const data=await googleData(test),googleInput={...input,provider:'google' as const,token:'purchase-token'};
  expect(await verifyGooglePurchaseResponse(googleInput,data,'Auto')).toMatchObject({environment:test?'Sandbox':'Production',state:'purchased'});
  vi.stubGlobal('fetch',vi.fn(async(url:string)=>String(url).includes('oauth2.googleapis.com')?Response.json({access_token:'verified-service-token'}):Response.json(data)));
  await expect(lookupGooglePurchaseBinding(googleInput.token,googleConfig)).resolves.toBe(data.obfuscatedExternalAccountId);
 });
 it('retains pending/cancelled status and exact purchase-to-account checks in Auto mode',async()=>{
  const googleInput={...input,provider:'google' as const,token:'purchase-token'};
  for(const state of ['PENDING','CANCELLED'])expect((await verifyGooglePurchaseResponse(googleInput,await googleData(true,state),'Auto')).state).toBe(state.toLowerCase());
  await expect(verifyGooglePurchaseResponse(googleInput,{...await googleData(true),obfuscatedExternalAccountId:'another-account'},'Auto')).rejects.toMatchObject({code:'PURCHASE_ACCOUNT_MISMATCH'});
  await expect(verifyGooglePurchaseResponse(googleInput,await googleData(true),'Production')).rejects.toMatchObject({code:'PURCHASE_ENVIRONMENT_MISMATCH'});
 });
});

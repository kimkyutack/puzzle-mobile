import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

const state=vi.hoisted(()=>({
  platform:'ios',allowed:true,active:true,canRequestAds:true,consentStatus:'NOT_REQUIRED',
  tracking:'notDetermined',answer:'authorized',umpAnswersATT:false,
  events:[] as string[],prepared:null as null|{npa?:boolean},
  listeners:new Map<string,()=>void>(),appListener:null as null|((value:{isActive:boolean})=>void),
  answerATT:null as null|(()=>void),holdATT:false,
}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>true,getPlatform:()=>state.platform}}));
vi.mock('../apps/client/src/platform/account-age',()=>({accountAllowsAds:()=>state.allowed}));
vi.mock('@capacitor/app',()=>({App:{
  getState:async()=>({isActive:state.active}),
  addListener:async(_event:string,callback:typeof state.appListener)=>{
    state.appListener=callback;
    return {remove:async()=>{state.appListener=null;}};
  },
}}));
vi.mock('@capacitor-community/admob',()=>({
  AdmobConsentStatus:{REQUIRED:'REQUIRED'},
  RewardAdPluginEvents:{Rewarded:'rewarded',Dismissed:'dismissed',FailedToShow:'failed'},
  AdMob:{
    requestConsentInfo:async()=>{state.events.push('ump');return {status:state.consentStatus,isConsentFormAvailable:true,canRequestAds:state.canRequestAds};},
    showConsentForm:async()=>{
      state.events.push('ump-form');
      if(state.umpAnswersATT)state.tracking=state.answer;
      return {status:'OBTAINED',canRequestAds:state.canRequestAds};
    },
    showPrivacyOptionsForm:async()=>{state.events.push('privacy-form');},
    trackingAuthorizationStatus:async()=>{state.events.push('att-status');return {status:state.tracking};},
    requestTrackingAuthorization:async()=>{
      state.events.push('att-request');
      if(state.holdATT)await new Promise<void>(resolve=>{state.answerATT=resolve;});
      state.tracking=state.answer;
    },
    initialize:async()=>{state.events.push('initialize');},
    addListener:async(event:string,callback:()=>void)=>{
      state.listeners.set(event,callback);
      return {remove:async()=>{state.listeners.delete(event);}};
    },
    prepareRewardVideoAd:async(options:{npa?:boolean})=>{state.events.push('load');state.prepared=options;},
    showRewardVideoAd:async()=>{state.events.push('show');state.listeners.get('dismissed')?.();},
  },
}));
const intent={id:'consent-test',placement:'heart' as const,amount:1,status:'reserved' as const,adUnit:'test-unit',expiresAt:Date.now()+60000};
async function client(){return import('../apps/client/src/platform/ads');}
async function show(){return (await client()).showRewarded(intent,'test-account',()=>{});}
beforeEach(async()=>{
  vi.resetModules();vi.stubEnv('VITE_ENABLE_ADS','true');vi.stubEnv('VITE_ADS_TEST_MODE','false');
  vi.stubGlobal('window',{dispatchEvent:()=>true});
  Object.assign(state,{platform:'ios',allowed:true,active:true,canRequestAds:true,consentStatus:'NOT_REQUIRED',tracking:'notDetermined',answer:'authorized',umpAnswersATT:false,prepared:null,appListener:null,answerATT:null,holdATT:false});
  state.events.length=0;state.listeners.clear();
  await client();
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe('iOS reward consent before SDK initialization',()=>{
  it('requests ATT without relying on an AdMob IDFA message and awaits the answer before loading',async()=>{
    state.holdATT=true;
    const pending=show();
    await vi.waitFor(()=>expect(state.answerATT).not.toBeNull());
    expect(state.events).toEqual(['ump','att-status','att-request']);
    expect(state.prepared).toBeNull();
    state.answerATT!();await pending;
    expect(state.events).toEqual(['ump','att-status','att-request','att-status','initialize','load','show']);
    expect(state.prepared?.npa).toBe(false);
  });
  it('lets UMP finish first and avoids a duplicate ATT prompt when UMP handled it',async()=>{
    state.consentStatus='REQUIRED';state.umpAnswersATT=true;
    await show();
    expect(state.events).toEqual(['ump','ump-form','att-status','initialize','load','show']);
  });
  it.each(['denied','restricted','notDetermined'])('uses non-personalized ads after an ATT answer of %s',async answer=>{
    state.answer=answer;await show();expect(state.prepared?.npa).toBe(true);
  });
  it.each(['authorized','denied','restricted'])('does not ask again when ATT is already %s',async status=>{
    state.tracking=status;await show();expect(state.events).not.toContain('att-request');
    expect(state.prepared?.npa).toBe(status!=='authorized');
  });
  it('rechecks system permission on the next ad after the user revokes ATT in Settings',async()=>{
    await show();state.tracking='denied';state.events.length=0;await show();
    expect(state.prepared?.npa).toBe(true);expect(state.events).not.toContain('att-request');
    expect(state.events).not.toContain('initialize');
  });
  it('does not request ATT, initialize or load an ad if UMP cannot request ads',async()=>{
    state.canRequestAds=false;await expect(show()).rejects.toThrow();expect(state.events).toEqual(['ump']);
  });
  it('does not touch any SDK for an age-restricted account',async()=>{
    state.allowed=false;await expect(show()).rejects.toThrow();expect(state.events).toEqual([]);
  });
  it('stops loading if age access changes while the ATT prompt is open',async()=>{
    state.holdATT=true;const pending=show();await vi.waitFor(()=>expect(state.answerATT).not.toBeNull());
    state.allowed=false;state.answerATT!();await expect(pending).rejects.toThrow();
    expect(state.events).not.toContain('initialize');expect(state.prepared).toBeNull();
  });
  it('waits for an active app before ATT and removes its foreground listener',async()=>{
    state.active=false;const pending=show();await vi.waitFor(()=>expect(state.appListener).not.toBeNull());
    expect(state.events).toEqual(['ump']);state.active=true;state.appListener!({isActive:true});await pending;
    expect(state.events).toContain('att-request');expect(state.appListener).toBeNull();
  });
  it('fails closed when the app stays inactive and allows retry',async()=>{
    vi.useFakeTimers();state.active=false;const pending=show();const failure=expect(pending).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(5001);await failure;
    expect(state.prepared).toBeNull();expect(state.appListener).toBeNull();
    state.active=true;await show();expect(state.prepared?.npa).toBe(false);
  });
  it('prevents a second privacy sheet during ATT',async()=>{
    state.holdATT=true;const pending=show();await vi.waitFor(()=>expect(state.answerATT).not.toBeNull());
    await expect((await client()).adPrivacyOptions()).rejects.toThrow();
    expect(state.events).not.toContain('privacy-form');state.answerATT!();await pending;
  });
  it('preserves Android consent behavior without calling iOS ATT APIs or overriding npa',async()=>{
    state.platform='android';await show();expect(state.events).toEqual(['ump','initialize','load','show']);
    expect(state.prepared).not.toHaveProperty('npa');
  });
});

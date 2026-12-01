import {DatabaseSync,type SQLInputValue} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {newPlayer,readPlayer,type ApiEnv} from '../apps/api/src/db';
import {preparePurchase,purchase} from '../apps/api/src/monetization';
const store=vi.hoisted(()=>({environment:'Sandbox',state:'purchased' as 'purchased'|'pending'|'cancelled'}));
vi.mock('../apps/api/src/providers',async original=>({...await original<typeof import('../apps/api/src/providers')>(),
 verifyPurchase:vi.fn(async(input:{provider:'apple'|'google';userId:string;productId:string;purchaseIntentId:string})=>({...input,environment:store.environment,transactionId:'same-transaction-id',state:store.state,purchasedAt:Date.now(),acknowledgement:{token:'verified-store-token',consumable:true,alreadyFinished:false}})),finishPurchase:vi.fn(async()=>{}),
}));
class Statement{
 constructor(readonly db:DatabaseSync,readonly query:string,readonly args:SQLInputValue[]=[]){}
 bind(...args:SQLInputValue[]){return new Statement(this.db,this.query,args)}
 async first<T>(){return(this.db.prepare(this.query).get(...this.args)??null)as T|null}
 execute(){return{success:true,results:this.db.prepare(this.query).all(...this.args),meta:{changes:0}}}
 async all(){return this.execute()}async run(){return this.execute()}
}
let db:DatabaseSync,env:ApiEnv;const user='dual-environment-user',productId='garden.coins.1000';
beforeEach(()=>{
 store.environment='Sandbox';store.state='purchased';db=new DatabaseSync(':memory:');for(const name of readdirSync('apps/api/migrations').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('apps/api/migrations/'+name,'utf8'));
 env={DB:{prepare:(query:string)=>new Statement(db,query),batch:async(statements:Statement[])=>{db.exec('BEGIN');try{const values=statements.map(s=>s.execute());db.exec('COMMIT');return values;}catch(error){db.exec('ROLLBACK');throw error;}}}} as unknown as ApiEnv;
 const p=newPlayer(user,Date.now());p.level=5;db.prepare('INSERT INTO players(id,data,version,created_at) VALUES(?,?,?,?)').run(user,JSON.stringify(p),p.version,Date.now());
});afterEach(()=>db.close());
const pay=(intent:string,owner=user)=>purchase(env,owner,{provider:'apple',productId,token:'verified-fixture',purchaseIntentId:intent});
describe('environment-qualified purchase grants and recovery',()=>{
 it('grants each verified environment once and treats retries as the same purchase',async()=>{
  for(const environment of ['Sandbox','Production']){
   store.environment=environment;const intent=(await preparePurchase(env,user,{key:'prepare-'+environment,productId})).purchaseIntentId;
   expect((await pay(intent)).granted).toBe(true);expect((await pay(intent)).granted).toBe(true);
  }
  expect((await readPlayer(env.DB,user)).coins).toBe(2500);
  expect(db.prepare('SELECT environment,status FROM purchases ORDER BY environment').all()).toEqual([{environment:'Production',status:'finished'},{environment:'Sandbox',status:'finished'}]);
 });
 it('cannot reuse one prepared intent in another environment even when transaction IDs coincide',async()=>{
  const intent=(await preparePurchase(env,user,{key:'prepare-once',productId})).purchaseIntentId;await pay(intent);store.environment='Production';
  await expect(pay(intent)).rejects.toMatchObject({code:'PURCHASE_INTENT_USED'});
  expect((await readPlayer(env.DB,user)).coins).toBe(1500);expect(db.prepare('SELECT count(*) n FROM purchases').get()?.n).toBe(1);
 });
 it('recovers a pending receipt only in its original environment without awarding while pending',async()=>{
  const intent=(await preparePurchase(env,user,{key:'prepare-once',productId})).purchaseIntentId;store.state='pending';expect((await pay(intent)).granted).toBe(false);expect((await readPlayer(env.DB,user)).coins).toBe(500);
  store.environment='Production';store.state='purchased';await expect(pay(intent)).rejects.toMatchObject({code:'PURCHASE_INTENT_USED'});
  store.environment='Sandbox';expect((await pay(intent)).granted).toBe(true);expect((await readPlayer(env.DB,user)).coins).toBe(1500);
 });
 it('does not grant a receipt again after its environment-specific purchase was refunded',async()=>{
  const intent=(await preparePurchase(env,user,{key:'prepare-once',productId})).purchaseIntentId;await pay(intent);
  db.prepare("UPDATE purchases SET status='refunded' WHERE environment='Sandbox'").run();expect((await pay(intent)).granted).toBe(false);expect((await readPlayer(env.DB,user)).coins).toBe(1500);
 });
});

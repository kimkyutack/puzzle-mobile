import {DatabaseSync,type SQLInputValue} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {newPlayer,readPlayer,type ApiEnv} from '../apps/api/src/db';
import {gardenInvite,recordGardenInviteVisit,shareGardenInvite,claimGardenInvite} from '../apps/api/src/garden-invite';
import {gardenInviteFriends,shareGardenWithFriends,gardenInviteInbox,readGardenInvitation,gardenInviteUnread} from '../apps/api/src/garden-invite-friends';
import {progression} from '../apps/api/src/activity';
import {GARDEN_INVITE_STAGES} from '../packages/contracts/src/garden-invite';

class Statement {
 constructor(readonly db:DatabaseSync,readonly query:string,readonly args:SQLInputValue[]=[]){ }
 bind(...args:SQLInputValue[]){if(args.length>100)throw Error('Too many D1 bindings');return new Statement(this.db,this.query,args)}
 async first<T>(){return (this.db.prepare(this.query).get(...this.args)??null) as T|null}
 execute(){return {success:true,results:this.db.prepare(this.query).all(...this.args),meta:{changes:0}}}
 async all(){return this.execute()}async run(){return this.execute()}
}
const owner='30000000-0000-4000-8000-000000000001',guildMate='30000000-0000-4000-8000-000000000002',friend='30000000-0000-4000-8000-000000000003',friend2='30000000-0000-4000-8000-000000000004',stranger='30000000-0000-4000-8000-000000000005',guild='30000000-0000-4000-8000-000000000006';
const now=Date.parse('2026-11-24T05:00:00Z');
let db:DatabaseSync,env:ApiEnv;
function insertPlayer(id:string,inGuild=false){const player=newPlayer(id,now);player.level=107;player.restored=['sky-path','sky-bench'];player.guildId=inGuild?guild:null;db.prepare('INSERT INTO players(id,data,version,created_at) VALUES(?,?,?,?)').run(id,JSON.stringify(player),player.version,now);return player;}
function befriend(id:string,status='accepted'){const [low,high]=[owner,id].sort();db.prepare('INSERT INTO friendships VALUES(?,?,?,?,?,?)').run(low!,high!,owner,status,now-1000,status==='accepted'?now-500:null);}
beforeEach(()=>{
 vi.spyOn(Date,'now').mockReturnValue(now);db=new DatabaseSync(':memory:');
 for(const file of readdirSync('apps/api/migrations').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('apps/api/migrations/'+file,'utf8'));
 env={DB:{prepare:(query:string)=>new Statement(db,query),batch:async(statements:Statement[])=>{db.exec('BEGIN');try{const result=statements.map(s=>s.execute());db.exec('COMMIT');return result}catch(error){db.exec('ROLLBACK');throw error}}}} as unknown as ApiEnv;
 insertPlayer(owner,true);insertPlayer(guildMate,true);for(const id of [friend,friend2,stranger])insertPlayer(id);
 db.prepare('INSERT INTO guilds VALUES(?,?,?,?,?,?,?,?)').run(guild,'친구 초대 검수','','','open',5,0,now);
 for(const id of [owner,guildMate])db.prepare('INSERT INTO guild_members VALUES(?,?,?,?,?)').run(id,guild,id===owner?'leader':'member',0,now);
 for(const id of [guildMate,friend,friend2])befriend(id);
 db.prepare('INSERT INTO garden_invitations(owner_id,ready_at) VALUES(?,?)').run(owner,now);
});
afterEach(()=>{db.close();vi.restoreAllMocks()});
describe('friend garden invitation batches and real inboxes',()=>{
 it('lists only accepted friends outside the guild and applies blocks, deleted users and age privacy',async()=>{
  expect((await gardenInviteFriends(env,owner)).friends.map(p=>p.userId).sort()).toEqual([friend,friend2]);
  db.prepare('INSERT INTO blocks VALUES(?,?)').run(friend,owner);expect((await gardenInviteFriends(env,owner)).friends.map(p=>p.userId)).toEqual([friend2]);
  db.prepare('DELETE FROM blocks').run();db.prepare('UPDATE players SET deleted_at=? WHERE id=?').run(now,friend2);
  db.prepare("INSERT INTO account_age_access(user_id,band) VALUES(?,'child')").run(friend);
  expect((await gardenInviteFriends(env,owner)).friends).toHaveLength(0);
 });
 it('atomically sends a deduplicated batch and keeps the same receipt for retried or reordered selections',async()=>{
  const result=await shareGardenWithFriends(env,owner,{key:'friend-batch-once',recipientIds:[friend2,friend,friend]});expect(result.sent).toBe(2);
  const retry=await shareGardenWithFriends(env,owner,{key:'friend-batch-once',recipientIds:[friend,friend2]});expect(retry).toEqual(result);
  expect(db.prepare('SELECT count(*) n FROM garden_friend_invitations').get()?.n).toBe(2);
  expect((await gardenInviteInbox(env,friend)).invitations[0]?.ownerId).toBe(owner);
  expect((await gardenInviteInbox(env,friend2)).unread).toBe(1);
  expect((await gardenInvite(env,owner)).visitors).toBe(0);
 });
 it('requires preparation and rejects nonfriends, same-guild recipients and stale friendships without partial delivery',async()=>{
  await expect(shareGardenWithFriends(env,owner,{key:'batch-has-stranger',recipientIds:[friend,stranger]})).rejects.toMatchObject({code:'GARDEN_INVITE_FRIEND_CHANGED'});
  await expect(shareGardenWithFriends(env,owner,{key:'batch-same-guild',recipientIds:[guildMate]})).rejects.toMatchObject({code:'GARDEN_INVITE_FRIEND_CHANGED'});
  db.prepare("UPDATE friendships SET status='pending',accepted_at=NULL WHERE user_low=? AND user_high=?").run(...[owner,friend].sort());
  await expect(shareGardenWithFriends(env,owner,{key:'batch-pending-friend',recipientIds:[friend]})).rejects.toMatchObject({code:'GARDEN_INVITE_FRIEND_CHANGED'});
  expect(db.prepare('SELECT count(*) n FROM garden_friend_invitations').get()?.n).toBe(0);
  expect(db.prepare('SELECT friend_shared_at FROM garden_invitations WHERE owner_id=?').get(owner)?.friend_shared_at).toBeNull();
  db.prepare('DELETE FROM garden_invitations WHERE owner_id=?').run(owner);
  await expect(shareGardenWithFriends(env,owner,{key:'batch-before-ready',recipientIds:[friend2]})).rejects.toMatchObject({code:'GARDEN_INVITE_PREPARATION'});
 });
 it('allows an unguilded sender to invite friends and enables actual visits through friend sharing alone',async()=>{
  db.prepare('DELETE FROM guild_members WHERE user_id=?').run(owner);const p=await readPlayer(env.DB,owner);p.guildId=null;db.prepare('UPDATE players SET data=? WHERE id=?').run(JSON.stringify(p),owner);
  expect((await gardenInviteFriends(env,owner)).friends.map(f=>f.userId).sort()).toEqual([guildMate,friend,friend2]);
  await shareGardenWithFriends(env,owner,{key:'unguilded-friend-share',recipientIds:[friend]});
  expect(db.prepare('SELECT shared_at FROM garden_invitations WHERE owner_id=?').get(owner)?.shared_at).toBeNull();
  const message=(await gardenInviteInbox(env,friend)).invitations[0]!;await readGardenInvitation(env,friend,message.id);
  expect((await gardenInvite(env,owner)).visitors).toBe(0);expect((await recordGardenInviteVisit(env,friend,{ownerId:owner})).counted).toBe(true);expect((await gardenInvite(env,owner)).visitors).toBe(1);
 });
 it('keeps guild and friend cooldowns independent and replaces old invitations rather than growing duplicate mail',async()=>{
  await shareGardenInvite(env,owner,{key:'guild-share-before-friends'});
  await shareGardenWithFriends(env,owner,{key:'friends-right-after-guild',recipientIds:[friend]});
  const initial=(await gardenInviteInbox(env,friend)).invitations[0]!;await readGardenInvitation(env,friend,initial.id);
  await expect(shareGardenWithFriends(env,owner,{key:'friend-share-too-soon',recipientIds:[friend2]})).rejects.toMatchObject({code:'GARDEN_INVITE_FRIEND_COOLDOWN'});
  vi.mocked(Date.now).mockReturnValue(now+60001);await shareGardenWithFriends(env,owner,{key:'friend-share-later',recipientIds:[friend]});
  const after=await gardenInviteInbox(env,friend);expect(after.invitations).toHaveLength(1);expect(after.invitations[0]!.id).not.toBe(initial.id);expect(after.unread).toBe(1);
 });
 it('protects inbox ownership, hides removed or blocked friendships, and updates unread notifications independently of gifts',async()=>{
  await shareGardenWithFriends(env,owner,{key:'friends-inbox-read',recipientIds:[friend]});const message=(await gardenInviteInbox(env,friend)).invitations[0]!;
  expect(await gardenInviteUnread(env,friend)).toBe(1);expect((await progression(env,friend)).notifications.friendInvites).toBe(1);
  await expect(readGardenInvitation(env,stranger,message.id)).rejects.toMatchObject({code:'GARDEN_INVITE_NOT_FOUND'});expect(await gardenInviteUnread(env,friend)).toBe(1);
  await readGardenInvitation(env,friend,message.id);await readGardenInvitation(env,friend,message.id);expect((await progression(env,friend)).notifications.friendInvites).toBe(0);expect((await gardenInviteInbox(env,friend)).invitations[0]!.read).toBe(true);
  db.prepare('INSERT INTO blocks VALUES(?,?)').run(owner,friend);expect((await gardenInviteInbox(env,friend)).invitations).toHaveLength(0);
  db.prepare('DELETE FROM blocks').run();db.prepare('DELETE FROM friendships WHERE user_low=? AND user_high=?').run(...[owner,friend].sort());expect((await gardenInviteInbox(env,friend)).invitations).toHaveLength(0);
 });
 it('commits only one of simultaneous batches with different keys',async()=>{
  const results=await Promise.allSettled([shareGardenWithFriends(env,owner,{key:'concurrent-friend-one',recipientIds:[friend]}),shareGardenWithFriends(env,owner,{key:'concurrent-friend-two',recipientIds:[friend2]})]);
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(db.prepare('SELECT count(*) n FROM garden_friend_invitations').get()?.n).toBe(1);
 });
 it('supports selecting all 200 friends without 200 SQL bindings or partial delivery',async()=>{
  db.prepare('DELETE FROM friendships').run();const ids=[];
  for(let i=0;i<200;i++){const id='40000000-0000-4000-8000-'+String(i).padStart(12,'0');ids.push(id);insertPlayer(id);befriend(id);}
  expect((await gardenInviteFriends(env,owner)).friends).toHaveLength(200);
  expect((await shareGardenWithFriends(env,owner,{key:'all-two-hundred-friends',recipientIds:ids})).sent).toBe(200);
  expect(db.prepare('SELECT count(*) n FROM garden_friend_invitations').get()?.n).toBe(200);
 });
 it('uses 10, 25 and 50 visitors, preserves prior claims, and unlocks the exclusive at exactly 50',async()=>{
  expect(GARDEN_INVITE_STAGES.map(stage=>stage.visitors)).toEqual([10,25,50]);
  db.prepare('UPDATE garden_invitations SET visitors=24,claimed_stages=1 WHERE owner_id=?').run(owner);
  await expect(claimGardenInvite(env,owner,{key:'twenty-four-not-yet',stage:2})).rejects.toMatchObject({code:'GARDEN_INVITE_NOT_READY'});
  db.prepare('UPDATE garden_invitations SET visitors=25 WHERE owner_id=?').run(owner);expect((await claimGardenInvite(env,owner,{key:'twenty-five-reward',stage:2})).granted).toBe(true);
  db.prepare('UPDATE garden_invitations SET visitors=49 WHERE owner_id=?').run(owner);await expect(claimGardenInvite(env,owner,{key:'forty-nine-not-yet',stage:3})).rejects.toMatchObject({code:'GARDEN_INVITE_NOT_READY'});
  db.prepare('UPDATE garden_invitations SET visitors=50 WHERE owner_id=?').run(owner);expect((await claimGardenInvite(env,owner,{key:'fifty-exclusive-gift',stage:3})).decoration).toBe('garden-starlight-wish-pavilion');
  expect((await claimGardenInvite(env,owner,{key:'old-final-already-earned',stage:3})).granted).toBe(false);
 });
});

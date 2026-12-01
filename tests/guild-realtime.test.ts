import {describe,it,expect} from 'vitest';
import {GuildChatUpdates,guildChatMessage,mergeGuildMessages} from '../apps/client/src/guild-realtime';
const message=(id:string,createdAt=1,userId='sender')=>({id,userId,nickname:'정원사',text:id,createdAt});
describe('guild live message reconciliation',()=>{
 it('deduplicates HTTP acknowledgement and socket echo, including out-of-order messages',()=>{
  expect(mergeGuildMessages([message('b',2)],[message('a'),message('b',2)])).toEqual([message('a'),message('b',2)]);
  expect(mergeGuildMessages([],Array.from({length:60},(_,i)=>message(String(i),i)))).toHaveLength(50);
 });
 it('retains a push racing with an older snapshot, without resurrecting older moderated messages',()=>{
  const updates=new GuildChatUpdates();updates.add(message('removed'));const started=updates.version;
  updates.add(message('new',2));expect(updates.merge([],started)).toEqual([message('new',2)]);
  expect(updates.merge([],updates.version)).toEqual([]);
 });
 it('invalidates old pushes on moderation refresh and filters a blocked sender even from a stale snapshot',()=>{
  const updates=new GuildChatUpdates();updates.add(message('old'));updates.invalidate();
  expect(updates.merge([],0)).toEqual([]);updates.block('sender');
  expect(updates.add(message('late'))).toBe(false);
  expect(updates.merge([message('stale')],0)).toEqual([]);
 });
 it('rejects malformed network messages',()=>{
  for(const invalid of [null,{},message('x',Infinity),{...message('x'),gardenInvite:{}}])expect(guildChatMessage(invalid)).toBe(false);
  expect(guildChatMessage({...message('x'),gardenInvite:{ownerId:'owner'}})).toBe(true);
 });
});

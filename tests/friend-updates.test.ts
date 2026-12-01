import {describe,it,expect} from 'vitest';
import type {FriendsResponse,FriendProfile} from '@garden/contracts';
import {friendMutationUpdate} from '../apps/client/src/friend-updates';
const profile={userId:'friend',nickname:'친구',level:5,highestClear:4,relation:'incoming'} as FriendProfile;
const empty=():FriendsResponse=>({friends:[],incoming:[profile],outgoing:[],recommendations:[],heartRequests:[],myRequest:null,gifts:[],heartNextAt:0,heartsSent:0,heartsReceived:0,storedHearts:0,nextReset:0});
describe('acknowledged friend changes',()=>{
 it('moves an accepted request immediately and deduplicates repeated acknowledgement',()=>{
  const next=friendMutationUpdate(empty(),'/friends/respond',{userId:'friend'},{relation:'friend'});
  expect(next.incoming).toEqual([]);expect(next.friends).toHaveLength(1);
  expect(friendMutationUpdate(next,'/friends/respond',{userId:'friend'},{relation:'friend'}).friends).toHaveLength(1);
 });
 it('uses the server cooldown and request rather than guessing a timer',()=>{
  const request={id:'req',userId:'me',nickname:'나',received:0,maximum:5,expiresAt:12345,helped:false};
  expect(friendMutationUpdate(empty(),'/friends/hearts/request',{}, {request,heartNextAt:12345})).toMatchObject({myRequest:request,heartNextAt:12345});
 });
 it('marks a helped request once without increasing its maximum',()=>{
  const state=empty();state.heartRequests=[{id:'req',userId:'other',nickname:'친구',received:4,maximum:5,expiresAt:12345,helped:false}];
  const next=friendMutationUpdate(state,'/friends/hearts/req/help',{}, {helped:true});
  expect(next.heartRequests[0]).toMatchObject({helped:true,received:5});expect(next.heartsSent).toBe(1);
  expect(friendMutationUpdate(next,'/friends/hearts/req/help',{}, {helped:true}).heartsSent).toBe(1);
 });
 it('keeps unrelated mailbox rewards out of the friend gift list',()=>{
  const state=empty();state.gifts=[{id:'friend-gift',kind:'heart',quantity:2,bound:false,senderName:'친구',createdAt:1}];
  const next=friendMutationUpdate(state,'/gifts/friend-gift/claim',{}, {gifts:[{...state.gifts[0],quantity:1},{...state.gifts[0],id:'purchase-gift'}]});
  expect(next.gifts.map(g=>[g.id,g.quantity])).toEqual([['friend-gift',1]]);
 });
});

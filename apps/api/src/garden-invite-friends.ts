import {z} from 'zod';
import type {FriendProfile} from '@garden/contracts';
import {GARDEN_INVITE_MAX_FRIENDS,GARDEN_INVITE_SHARE_COOLDOWN,type GardenInviteFriends,type GardenInvitationInbox} from '../../../packages/contracts/src/garden-invite';
import {assertSQL,ensure,mutate,one,rows,sql,uid,type ApiEnv} from './db';
import {publicPlayerAgeSQL} from './age-access';
import {appearanceColumns,withAppearance} from './profile-appearance';

/** Accepted friends outside the sender's current guild, with current privacy checks. */
function eligibleFriends(env:ApiEnv,userId:string,recipientIds?:readonly string[]){
 const from=`FROM friendships f JOIN players p ON p.id=CASE WHEN f.user_low=? THEN f.user_high ELSE f.user_low END
  LEFT JOIN guilds g ON g.id=p.guild_id LEFT JOIN ranking_scores r ON r.user_id=p.id
  WHERE (f.user_low=? OR f.user_high=?) AND f.status='accepted' AND p.deleted_at IS NULL AND ${publicPlayerAgeSQL(env)}
  AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.blocked_id=p.id) OR (b.user_id=p.id AND b.blocked_id=?))
  AND NOT EXISTS(SELECT 1 FROM guild_members mine JOIN guild_members theirs ON mine.guild_id=theirs.guild_id WHERE mine.user_id=? AND theirs.user_id=p.id)
  ${recipientIds?'AND p.id IN(SELECT value FROM json_each(?))':''}`;
 return {from,args:[userId,userId,userId,userId,userId,userId,...(recipientIds?[JSON.stringify(recipientIds)]:[])]};
}
export async function gardenInviteFriends(env:ApiEnv,userId:string):Promise<GardenInviteFriends>{
 const query=eligibleFriends(env,userId);
 type ProfileRow=Omit<FriendProfile,'relation'|'profileAppearance'>&{avatar:unknown;frame:unknown;backdrop:unknown;customImage:unknown};
 const [friends,event]=await Promise.all([
  rows<ProfileRow>(env.DB,`SELECT p.id userId,json_extract(p.data,'$.nickname') nickname,p.level,coalesce(r.highest_level,0) highestClear,g.name guildName,${appearanceColumns()} ${query.from} ORDER BY p.level DESC,p.id LIMIT ${GARDEN_INVITE_MAX_FRIENDS}`,...query.args),
  one<{friend_shared_at:number|null}>(env.DB,'SELECT friend_shared_at FROM garden_invitations WHERE owner_id=?',userId)
 ]);
 return {friends:friends.map(profile=>({...withAppearance(profile),relation:'friend'})),nextShareAt:event?.friend_shared_at?event.friend_shared_at+GARDEN_INVITE_SHARE_COOLDOWN:0};
}
export async function shareGardenWithFriends(env:ApiEnv,userId:string,body:Record<string,unknown>){
 const parsed=z.object({key:z.string().min(8).max(100),recipientIds:z.array(z.string().uuid()).min(1).max(GARDEN_INVITE_MAX_FRIENDS)}).strict().parse(body);
 const ids=[...new Set(parsed.recipientIds)].sort();
 return mutate(env,userId,parsed.key,'garden-invite:friends:'+ids.join(','),async tx=>{
  const event=await one<{friend_shared_at:number|null}>(tx.db,'SELECT friend_shared_at FROM garden_invitations WHERE owner_id=?',userId);
  ensure(event,'GARDEN_INVITE_PREPARATION','먼저 정원 초대 준비를 완료해 주세요.',409);
  ensure(!event.friend_shared_at||tx.now-event.friend_shared_at>=GARDEN_INVITE_SHARE_COOLDOWN,'GARDEN_INVITE_FRIEND_COOLDOWN','친구 초대는 1분에 한 번 보낼 수 있어요.',429);
  const query=eligibleFriends(env,userId,ids),selected=await rows<{id:string}>(tx.db,'SELECT p.id '+query.from,...query.args);
  ensure(selected.length===ids.length,'GARDEN_INVITE_FRIEND_CHANGED','선택한 친구 목록이 바뀌었어요. 다시 확인해 주세요.',409);
  tx.statements.push(assertSQL(tx.db,'SELECT count(*)=? '+query.from,ids.length,...query.args),assertSQL(tx.db,'SELECT friend_shared_at IS ? FROM garden_invitations WHERE owner_id=?',event.friend_shared_at,userId));
  // One JSON binding also supports a full 200-friend batch within D1's bind limit.
  const deliveries=ids.map(recipientId=>({id:uid(),recipientId}));
  tx.statements.push(sql(tx.db,`INSERT INTO garden_friend_invitations(id,owner_id,recipient_id,created_at,read_at)
   SELECT json_extract(value,'$.id'),?,json_extract(value,'$.recipientId'),?,NULL FROM json_each(?) WHERE true
   ON CONFLICT(owner_id,recipient_id) DO UPDATE SET id=excluded.id,created_at=excluded.created_at,read_at=NULL`,userId,tx.now,JSON.stringify(deliveries)),sql(tx.db,'UPDATE garden_invitations SET friend_shared_at=? WHERE owner_id=?',tx.now,userId));
  return {player:tx.player,sent:ids.length,nextShareAt:tx.now+GARDEN_INVITE_SHARE_COOLDOWN};
 });
}
function inboxSource(env:ApiEnv){
 return `FROM garden_friend_invitations i JOIN players p ON p.id=i.owner_id
  JOIN friendships f ON (f.user_low=i.owner_id AND f.user_high=i.recipient_id) OR (f.user_high=i.owner_id AND f.user_low=i.recipient_id)
  WHERE i.recipient_id=? AND p.deleted_at IS NULL AND ${publicPlayerAgeSQL(env)} AND f.status='accepted'
  AND coalesce(f.accepted_at,f.created_at)<=i.created_at
  AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.blocked_id=p.id) OR (b.user_id=p.id AND b.blocked_id=?))`;
}
export async function gardenInviteInbox(env:ApiEnv,userId:string):Promise<GardenInvitationInbox>{
 const result=await rows<{id:string;ownerId:string;nickname:string;createdAt:number;readAt:number|null}>(env.DB,`SELECT i.id,i.owner_id ownerId,json_extract(p.data,'$.nickname') nickname,i.created_at createdAt,i.read_at readAt ${inboxSource(env)} ORDER BY i.created_at DESC,i.id LIMIT ${GARDEN_INVITE_MAX_FRIENDS}`,userId,userId,userId);
 return {invitations:result.map(({readAt,...invitation})=>({...invitation,read:readAt!==null})),unread:result.filter(invitation=>invitation.readAt===null).length};
}
export async function gardenInviteUnread(env:ApiEnv,userId:string){
 return (await one<{n:number}>(env.DB,`SELECT count(*) n ${inboxSource(env)} AND i.read_at IS NULL`,userId,userId,userId))?.n??0;
}
export async function readGardenInvitation(env:ApiEnv,userId:string,invitationId:string){
 const id=z.string().uuid().parse(invitationId);
 const result=await sql(env.DB,`UPDATE garden_friend_invitations SET read_at=coalesce(read_at,?)
  WHERE id IN(SELECT i.id ${inboxSource(env)} AND i.id=?) RETURNING id`,Date.now(),userId,userId,userId,id).all();
 ensure(result.results.length,'GARDEN_INVITE_NOT_FOUND','초대장을 찾을 수 없어요. 친구 목록을 다시 확인해 주세요.',404);
 return {read:true};
}

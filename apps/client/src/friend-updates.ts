import type {FriendsResponse,FriendProfile,Gift,FriendHeartRequest} from '@garden/contracts';

/** Apply only acknowledged changes; a background snapshot remains authoritative. */
export function friendMutationUpdate(current:FriendsResponse,path:string,body:Record<string,unknown>,response:unknown):FriendsResponse{
 if(!response||typeof response!=='object')return current;
 const result=response as {relation?:FriendProfile['relation'];request?:FriendHeartRequest;heartNextAt?:number;helped?:boolean;gifts?:Gift[]};
 if(path==='/friends/respond'&&typeof body.userId==='string'&&['friend','none'].includes(result.relation??'')){
  const target=current.incoming.find(p=>p.userId===body.userId),without=(list:FriendProfile[])=>list.filter(p=>p.userId!==body.userId);
  return {...current,incoming:without(current.incoming),outgoing:without(current.outgoing),friends:result.relation==='friend'&&target?[{...target,relation:'friend'},...without(current.friends)]:current.friends};
 }
 if(path==='/friends/hearts/request'&&result.request&&typeof result.heartNextAt==='number')return {...current,myRequest:result.request,heartNextAt:result.heartNextAt};
 const help=path.match(/^\/friends\/hearts\/([^/]+)\/help$/);
 if(help&&result.helped){
  const request=current.heartRequests.find(r=>r.id===help[1]);if(!request||request.helped)return current;
  return {...current,heartsSent:current.heartsSent+1,heartRequests:current.heartRequests.map(r=>r.id===request.id?{...r,helped:true,received:Math.min(r.maximum,r.received+1)}:r)};
 }
 if(/^\/gifts\/[^/]+\/claim$/.test(path)&&Array.isArray(result.gifts)){
  const ids=new Set(current.gifts.map(g=>g.id));return {...current,gifts:result.gifts.filter(g=>ids.has(g.id))};
 }
 return current;
}

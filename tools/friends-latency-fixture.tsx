// Functional UI fixture only. Requests below are local mocks, never production.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import FriendsMenu from '../apps/client/src/FriendsMenu';
import {FriendProfiles} from '../apps/client/src/FriendProfiles';
import {newPlayer} from '../apps/api/src/db';
import {prepareAssets} from '../apps/client/src/assets';
import {request} from '../apps/client/src/api';
import {setLocale} from '../apps/client/src/i18n';
import type {FriendProfile,FriendsResponse,Player} from '@garden/contracts';
import '../apps/client/src/style.css';import '../apps/client/src/fonts.css';import '../apps/client/src/ui-v9.css';import '../apps/client/src/context-v9.css';
const nativeFetch=window.fetch.bind(window),calls:Array<{path:string;at:number}>=[];
let player=newPlayer('10000000-0000-4000-8000-000000000001',Date.now());player.level=5;
const friend=(id:string,nickname:string,relation:FriendProfile['relation']):FriendProfile=>({userId:id,nickname,level:5,highestClear:4,guildName:null,relation});
let data:FriendsResponse={friends:[friend('10000000-0000-4000-8000-000000000002','검증 친구','friend')],incoming:[friend('10000000-0000-4000-8000-000000000003','검증 요청','incoming')],outgoing:[],recommendations:[],heartRequests:[],myRequest:null,gifts:[],heartNextAt:0,heartsSent:0,heartsReceived:0,storedHearts:0,nextReset:Date.now()+86400000};
let changed=false,pending=0;
window.fetch=async(input,init)=>{
 const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);
 if(!url.pathname.startsWith('/api/'))return nativeFetch(input,init);
 const path=url.pathname.slice(4);calls.push({path,at:performance.now()});let value:unknown;
 if(path==='/garden/invite/inbox')value={invitations:[],unread:0};
 else if(path==='/friends'){
  const snapshot=structuredClone(data);pending++;await new Promise(r=>setTimeout(r,changed?2500:80));pending--;value=snapshot;
 }else if(path==='/friends/respond'){
  await new Promise(r=>setTimeout(r,1200));changed=true;const target=data.incoming[0]!;data={...data,incoming:[],friends:[...data.friends,{...target,relation:'friend'}]};value={player,relation:'friend'};
 }else if(path==='/friends/hearts/request'){
  await new Promise(r=>setTimeout(r,1200));changed=true;const heartNextAt=Date.now()+14_400_000;const own={id:'heart-request',userId:player.id,nickname:player.nickname,received:0,maximum:5,expiresAt:heartNextAt,helped:false};data={...data,myRequest:own,heartNextAt};value={player,request:own,heartNextAt};
 }else throw Error('Unexpected fixture request: '+path);
 return Response.json({data:value,serverNow:Date.now(),stateVersion:player.version});
};
declare global{interface Window{friendsLatencyQA:{snapshot:()=>{calls:typeof calls;pending:number};clear:()=>void}}}
window.friendsLatencyQA={snapshot:()=>({calls:[...calls],pending}),clear:()=>{calls.length=0;}};
function Fixture(){const [shown,setShown]=useState<Player>(player);const refresh=async()=>{calls.push({path:'/me',at:performance.now()});};const mutate=async(path:string,body:Record<string,unknown>={})=>{const result=await request<{player:Player}>(path,{key:crypto.randomUUID(),...body});setShown(result.player);return result;};return <main style={{width:430,maxWidth:'100%',margin:'0 auto'}}><FriendProfiles userId={shown.id} notify={()=>{}}><FriendsMenu player={shown} refresh={refresh} mutate={mutate} notify={()=>{}}/></FriendProfiles></main>;}
setLocale('ko');await prepareAssets(()=>{});createRoot(document.getElementById('root')!).render(<Fixture/>);

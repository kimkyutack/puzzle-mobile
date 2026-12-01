import {useCallback,useEffect,useRef,useState} from 'react';
import type {GardenFriendInvitation,GardenInvitationInbox as Inbox} from '../../../packages/contracts/src/garden-invite';
import {request} from './api';
import {tr} from './i18n';
import {Button} from './ui';
import {useActivity} from './Activity';
import {useOperations} from './OperationsUI';
import {childAccount} from './platform/account-age';
import GardenVisit from './garden-world/GardenVisit';
import ticket from '../../../packages/assets/garden-invite-v117/runtime/invite-icon.webp';
import './garden-invite-sharing.css';

interface Props {userId:string;reducedMotion:boolean;onCount?:(count:number)=>void}
export default function GardenInvitationInbox({userId,reducedMotion,onCount}:Props){
 const {updateData}=useActivity(),operations=useOperations();
 const enabled=!childAccount()&&operations.data?.settings.features.friends!==false;
 const [invitations,setInvitations]=useState<GardenFriendInvitation[]>([]),[error,setError]=useState(''),[visiting,setVisiting]=useState<string|null>(null);
 const live=useRef(true),sequence=useRef(0),onCountRef=useRef(onCount);onCountRef.current=onCount;
 const load=useCallback(async()=>{
  if(!enabled){onCountRef.current?.(0);return;}
  const current=++sequence.current;
  try{const result=await request<Inbox>('/garden/invite/inbox');if(live.current&&current===sequence.current){setInvitations(result.invitations);setError('');onCountRef.current?.(result.invitations.length);updateData(data=>({...data,notifications:{...data.notifications,friendInvites:result.unread}}));}}
  catch(cause){if(live.current&&current===sequence.current){setError(cause instanceof Error?cause.message:tr('초대장을 불러오지 못했어요.'));onCountRef.current?.(0);}}
 },[userId,enabled,updateData]);
 useEffect(()=>{live.current=true;setInvitations([]);setVisiting(null);void load();const focus=()=>{if(!document.hidden)void load();};window.addEventListener('focus',focus);window.addEventListener('garden:friend-invitations-updated',focus);const timer=setInterval(focus,25_000);return()=>{live.current=false;sequence.current++;clearInterval(timer);window.removeEventListener('focus',focus);window.removeEventListener('garden:friend-invitations-updated',focus);};},[load]);
 async function visit(invitation:GardenFriendInvitation){
  setVisiting(invitation.ownerId);
  if(!invitation.read)try{await request('/garden/invite/inbox/'+invitation.id+'/read',{});if(live.current)window.dispatchEvent(new Event('garden:friend-invitations-updated'));}catch{/* The visible map can still open; an unconfirmed read keeps its badge. */}
 }
 if(!enabled||!invitations.length&&!error)return null;
 return <section className="garden-friend-invitation-inbox" aria-label={tr('받은 정원 초대')}>
  <h3>{tr('받은 정원 초대')}</h3>
  {error&&<div role="alert"><p>{error}</p><Button secondary onClick={()=>void load()}>{tr('다시 불러오기')}</Button></div>}
  {invitations.map(invitation=><article key={invitation.id} data-unread={!invitation.read}><img src={ticket} alt=""/><div><strong>{tr('{0}님의 정원 초대',{0:invitation.nickname})}</strong><p>{tr('내 정원에 놀러 와!')}</p>{!invitation.read&&<small>{tr('새 초대')}</small>}</div><Button tone="green" onClick={()=>void visit(invitation)}>{tr('정원 방문')}</Button></article>)}
  {visiting&&<GardenVisit userId={visiting} reducedMotion={reducedMotion} onClose={()=>setVisiting(null)}/>}
 </section>;
}

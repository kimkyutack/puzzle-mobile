import {useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Player} from '@garden/contracts';
import type {GardenInviteFriends,GardenInviteState} from '../../../packages/contracts/src/garden-invite';
import {ApiFailure,request,serverNow} from './api';
import {tr} from './i18n';
import {Button,Modal} from './ui';
import {ProfilePortrait} from './GardenerProfile';
import {useOperations} from './OperationsUI';
import './garden-invite-sharing.css';

interface Props {player:Player;state:GardenInviteState;onClose:()=>void;onGuildFind:()=>void;onSent:(result:{player:Player;channel:'guild'|'friends';sent:number})=>void}
export default function GardenInviteShare({player,state,onClose,onGuildFind,onSent}:Props){
 const operations=useOperations(),friendsEnabled=operations.data?.settings.features.friends!==false,guildEnabled=operations.data?.settings.features.guild!==false;
 const [data,setData]=useState<GardenInviteFriends|null>(null),[selected,setSelected]=useState<string[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState<'guild'|'friends'|null>(null),[now,setNow]=useState(serverNow);
 const live=useRef(true),guard=useRef(false),sequence=useRef(0),receipt=useRef<{fingerprint:string;key:string}|null>(null);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{
  const root=document.getElementById('root'),wasInert=root?.inert??false,previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(root)root.inert=true;
  const modal=()=>document.querySelector<HTMLElement>('.garden-invite-share-modal');
  const focus=requestAnimationFrame(()=>modal()?.querySelector<HTMLElement>('button:not(:disabled)')?.focus());
  const keyboard=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(!guard.current)closeRef.current();return;}
   if(event.key!=='Tab')return;
   const controls=[...modal()?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]')??[]].filter(el=>el.getClientRects().length);
   const first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  };
  window.addEventListener('keydown',keyboard,true);
  return()=>{cancelAnimationFrame(focus);window.removeEventListener('keydown',keyboard,true);if(root)root.inert=wasInert;if(previous?.isConnected)previous.focus();};
 },[]);
 const load=useCallback(async()=>{
  if(!friendsEnabled){setLoading(false);return;}
  const current=++sequence.current;setLoading(true);
  try{const result=await request<GardenInviteFriends>('/garden/invite/friends');if(live.current&&current===sequence.current){setData(result);setSelected(old=>old.filter(id=>result.friends.some(friend=>friend.userId===id)));}}
  catch(cause){if(live.current&&current===sequence.current)setError(cause instanceof Error?cause.message:tr('친구를 불러오지 못했어요.'));}
  finally{if(live.current&&current===sequence.current)setLoading(false);}
 },[friendsEnabled]);
 useEffect(()=>{live.current=true;void load();const timer=setInterval(()=>setNow(serverNow()),1000);return()=>{live.current=false;sequence.current++;clearInterval(timer);};},[load]);
 const friendWait=Math.max(0,Math.ceil((Math.max(data?.nextShareAt??0,state.nextFriendShareAt??0)-now)/1000));
 const guildWait=Math.max(0,Math.ceil((state.nextShareAt-now)/1000));
 const all=!!data?.friends.length&&selected.length===data.friends.length;
 function toggle(id:string){setSelected(old=>old.includes(id)?old.filter(value=>value!==id):[...old,id]);}
 async function send(channel:'guild'|'friends'){
  if(guard.current||channel==='friends'&&(!selected.length||!data||loading||friendWait>0)||channel==='guild'&&(!player.guildId||guildWait>0))return;
  guard.current=true;setBusy(channel);setError('');
  const ids=[...selected].sort(),fingerprint=channel+':'+(channel==='friends'?ids.join(','):'');
  if(receipt.current?.fingerprint!==fingerprint)receipt.current={fingerprint,key:crypto.randomUUID()};
  try{
   const result=await request<{player:Player;sent?:number}>(channel==='friends'?'/garden/invite/friends/share':'/garden/invite/share',{key:receipt.current.key,...(channel==='friends'?{recipientIds:ids}:{})});
   if(live.current){receipt.current=null;onSent({player:result.player,channel,sent:result.sent??1});}
  }catch(cause){
   if(cause instanceof ApiFailure&&['GARDEN_INVITE_FRIEND_CHANGED','GARDEN_INVITE_FRIEND_COOLDOWN'].includes(cause.code))await load();
   if(live.current)setError(cause instanceof Error?cause.message:tr('초대장을 보내지 못했어요. 다시 시도해 주세요.'));
  }finally{guard.current=false;if(live.current)setBusy(null);}
 }
 return createPortal(<Modal title={tr('정원 초대하기')} className="garden-invite-share-modal" onClose={()=>{if(!guard.current)onClose();}} footer={<footer className="garden-invite-friend-footer">
  {friendsEnabled&&<Button tone="green" disabled={!!busy||loading||!data||!selected.length||friendWait>0} onClick={()=>void send('friends')}>{busy==='friends'?tr('보내는 중…'):friendWait?tr('{0}초 뒤 다시 초대',{0:friendWait}):tr('선택한 {0}명에게 보내기',{0:selected.length})}</Button>}
 </footer>}>
  {guildEnabled&&<section className="garden-invite-guild-option"><div><h3>{tr('길드 채팅에 공유')}</h3><p>{tr('길드원 모두에게 정원 초대장을 보여줘요.')}</p></div><Button secondary disabled={!!busy||!!player.guildId&&guildWait>0} onClick={()=>{if(player.guildId)void send('guild');else onGuildFind();}}>{player.guildId?(busy==='guild'?tr('보내는 중…'):guildWait?tr('{0}초 뒤 공유',{0:guildWait}):tr('공유')):tr('길드 찾기')}</Button></section>}
  {friendsEnabled&&<section className="garden-invite-friend-section"><div className="garden-invite-friend-heading"><div><h3>{tr('길드 밖 친구에게 초대')}</h3><p>{tr('함께 초대할 친구를 여러 명 선택하세요.')}</p></div><Button secondary disabled={!!busy||loading||!data?.friends.length} onClick={()=>setSelected(all?[]:data!.friends.map(friend=>friend.userId))}>{tr(all?'선택 해제':'전체 선택')}</Button></div>
   {loading&&!data&&<p role="status">{tr('친구를 불러오는 중…')}</p>}
   {data&&<><p className="garden-invite-selection-count">{tr('{0}명 선택 · 초대 가능한 친구 {1}명',{0:selected.length,1:data.friends.length})}</p><ul className="garden-invite-friend-list">{data.friends.map(friend=><li key={friend.userId}><label><input type="checkbox" checked={selected.includes(friend.userId)} disabled={!!busy} onChange={()=>toggle(friend.userId)} aria-label={tr('{0} 선택',{0:friend.nickname})}/><ProfilePortrait appearance={friend.profileAppearance} size={40}/><span><strong>{friend.nickname}</strong><small>{tr('레벨')} {friend.level}{friend.guildName?' · '+friend.guildName:''}</small></span></label></li>)}</ul>{!data.friends.length&&<p className="garden-invite-no-friends">{tr('초대할 친구가 아직 없어요. 같은 길드 친구는 길드 채팅으로 초대할 수 있어요.')}</p>}</>}
  </section>}
  {error&&<div className="garden-invite-share-error" role="alert"><p>{error}</p>{friendsEnabled&&<Button secondary disabled={!!busy||loading} onClick={()=>{setError('');void load();}}>{tr('친구 목록 다시 확인')}</Button>}</div>}
 </Modal>,document.body);
}

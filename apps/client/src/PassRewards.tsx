import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {PassPrize} from '../../../packages/contracts/src/pass-rewards';
import {PassPrizeImage,passPrizeName} from './PassPrize';
import {formatLocale,getLocale,tr} from './i18n';
import {serverNow} from './api';
import {availablePassRewards,confirmedPassSelection,type PassRewardProgress} from './pass-rewards';
import {Icon} from './ui';
import {gardenPassArt} from './garden-pass-art-v128';
import './garden-pass.css';
import './event-refinement-v74.css';
import './pass-modal-v122.css';
import './garden-pass-path-v128.css';

export interface PassTier {
 tier:number;
 points:number;
 free:{coins:number;reward?:PassPrize};
 premium:{coins:number;reward?:PassPrize;hammer:number;decoration:{id:string;name:string;asset:string}|null;guildGift:{item:'hammer';quantityPerMember:number}|null};
 freeClaimed:boolean;
 premiumClaimed:boolean;
}
interface Props {pass:Omit<PassRewardProgress,'tiers'>&{tiers:readonly PassTier[]};working:boolean;reducedMotion:boolean;onClaim:(tier:number,track:'free'|'premium')=>void}

/** The illustration stays fixed while all thirty reward rows share one scroll. */
export function PassProgress({pass,endsAt}:{pass:{points:number;tiers:ReadonlyArray<{points:number}>};endsAt:number}){
 const target=pass.tiers.find(tier=>tier.points>pass.points)?.points??pass.tiers.at(-1)?.points??1;
 const remaining=Math.max(0,endsAt-serverNow());
 const time=remaining>=86400000?tr('{0}일',{0:Math.ceil(remaining/86400000)}):new Intl.NumberFormat(formatLocale(),{style:'unit',unit:remaining>=3600000?'hour':'minute',unitDisplay:'short'}).format(Math.ceil(remaining/(remaining>=3600000?3600000:60000)));
 const paintedTime=getLocale()==='ko'&&time.length<=3;
 return <header className="pass-path-header">
  <div className="pass-path-hero">
   <img src={getLocale()==='ko'?gardenPassArt.heroKo:gardenPassArt.hero} alt="" draggable={false}/>
   <p>{tr('정원을 가꾸며 선물을 모아요')}</p>
   <time data-painted-label={paintedTime} dateTime={new Date(endsAt).toISOString()} aria-label={tr('남은 기간 {0}',{0:time})+' · '+tr('시즌 종료')+' '+new Date(endsAt).toLocaleString(formatLocale())}>
    <img className="pass-time-calendar" src={gardenPassArt.calendar} alt=""/>
    {paintedTime?<><img className="pass-time-label" src={gardenPassArt.timeLabel} alt=""/><span className="pass-time-value" aria-hidden="true">{time}</span><span className="sr-only">{tr('남은 기간 {0}',{0:time})}</span></>:<span className="pass-time-live">{tr('남은 기간 {0}',{0:time})}</span>}
   </time>
  </div>
  <div className="pass-path-progress-band">
   <span className="pass-path-points-note"><Icon id="star"/>{tr('새 레벨 +10점')}</span>
   <div className="pass-path-meter" role="progressbar" aria-label={tr('정원 패스')} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(pass.points,target)}>
    <div className="pass-path-meter-fill" style={{width:Math.min(100,pass.points/target*100)+'%'}}><img src={gardenPassArt.meter} alt=""/></div>
    <Icon id="star"/>
    <strong>{pass.points.toLocaleString(formatLocale())} / {target.toLocaleString(formatLocale())}</strong>
   </div>
  </div>
 </header>;
}
export default function PassRewards({pass,working,reducedMotion,onClaim}:Props){
 const {tiers}=pass;
 const [selection,setSelection]=useState(()=>({tier:availablePassRewards(pass)[0]?.tier??tiers.filter(tier=>pass.points>=tier.points).at(-1)?.tier??tiers[0]?.tier,slide:false}));
 const scroll=useRef<HTMLDivElement>(null),previousTiers=useRef(tiers),initialized=useRef(false);
 const index=Math.max(0,tiers.findIndex(tier=>tier.tier===selection.tier));
 useEffect(()=>{
  const before=previousTiers.current;previousTiers.current=tiers;
  if(before===tiers)return;
  const confirmed=confirmedPassSelection(before,tiers);
  if(confirmed!==undefined)setSelection({tier:confirmed,slide:true});
 },[tiers]);
 useLayoutEffect(()=>{
  const element=scroll.current;if(!element)return;
  const row=element.querySelector<HTMLElement>(`[data-tier="${tiers[Math.max(0,index-1)]?.tier}"]`);
  if(!row)return;
  const osReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollTo({top:row.offsetTop,behavior:initialized.current&&selection.slide&&!reducedMotion&&!osReduced?'smooth':'instant'});
  initialized.current=true;
 },[index,selection.slide,reducedMotion]);
 if(!tiers.length)return null;
 return <section className="pass-path-rewards" aria-label={tr('단계별 정원 패스 보상')}>
  <div className="pass-path-track-head"><strong>{tr('무료')}</strong><strong>{tr('프리미엄')}</strong></div>
  <div ref={scroll} className="pass-path-scroll" role="region" tabIndex={0} aria-label={tr('정원 패스 보상 전체 보기')}>
   <div className="pass-path-list" role="list">
    {tiers.map(option=><div className="pass-path-row" key={option.tier} role="listitem" data-tier={option.tier} data-current={option.tier===selection.tier}>
     <img className="pass-path-row-art" src={gardenPassArt.rows[option.tier%gardenPassArt.rows.length]} alt="" draggable={false}/>
     {option.tier===selection.tier&&<img className="pass-path-highlight" src={gardenPassArt.current} alt="" draggable={false}/>}
     <button type="button" className="pass-path-number" aria-label={tr('{0}단계 보상',{0:option.tier})} aria-pressed={option.tier===selection.tier} onClick={()=>setSelection({tier:option.tier,slide:false})}>{option.tier}</button>
     {(['free','premium'] as const).map(track=>{
      const premium=track==='premium',claimed=premium?option.premiumClaimed:option.freeClaimed,owned=!premium||pass.premium,reached=pass.points>=option.points,claimable=owned&&reached&&!claimed,prize:PassPrize=option[track].reward??{kind:'coins',quantity:option[track].coins};
      return <button key={track} type="button" className="pass-path-prize" data-track={track} data-claimed={claimed} data-claimable={claimable} disabled={working||!claimable} aria-label={tr('{0}단계 보상',{0:option.tier})+' · '+tr(premium?'프리미엄 선물':'무료 선물')+' · '+passPrizeName(prize)+' ×'+prize.quantity+' · '+tr(claimed?'수령 완료':!owned?'패스 필요':claimable?'받기':'{0}점에 열림',{0:option.points})} onClick={()=>onClaim(option.tier,track)}>
       <span className="pass-path-prize-content" data-prize-kind={prize.kind}><PassPrizeImage prize={prize}/><strong>{prize.kind==='coins'?'':'×'}{prize.quantity.toLocaleString(formatLocale())}</strong></span>
       {claimed&&<img className="pass-path-check" src={gardenPassArt.check} alt=""/>}
       {!owned&&<img className="pass-path-lock" src={gardenPassArt.lock} alt=""/>}
      </button>;
     })}
    </div>)}
   </div>
  </div>
 </section>;
}

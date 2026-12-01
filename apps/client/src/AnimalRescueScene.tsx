import type {CSSProperties} from 'react';
import type {ActivityReward,ExpeditionAnimal} from '@garden/contracts';
import {ANIMAL_EXPEDITION_STAGES,EXPEDITION_ANIMALS} from '../../../packages/content/src/animal-expedition';
import {getLocale,tr,formatLocale} from './i18n';
import {Icon,names} from './ui';
import {WORLD_ART} from './garden-world/assets';
import {rescueSceneArt as art} from './rescue-scene-art-v129';
import './animal-rescue-scene-v129.css';

export function rescueRemaining(ms:number){
 const minutes=Math.max(0,Math.ceil(ms/60000)),days=Math.floor(minutes/1440),hours=Math.floor(minutes/60)%24;
 if(days)return tr('{0}일 {1}시간',{0:days,1:hours});
 return tr('{0}시간 {1}분',{0:hours,1:minutes%60});
}
const box=(x:number,y:number,w:number,h:number):CSSProperties=>({left:x/8.52+'%',top:y/18.46+'%',width:w/8.52+'%',height:h/18.46+'%'});
interface Props {
 animal:ExpeditionAnimal;completed:number;remaining:number;maximum:number;endsAt:number;now:number;
 label:string;disabled:boolean;onStart:()=>void;onClose:()=>void;onInfo:()=>void;
 available?:boolean;error?:string;receivedStage?:number;
}
function RescueReward({reward,animal}:{reward:ActivityReward;animal?:ExpeditionAnimal}){
 return <div className="rescue-reward-items">
  {animal&&<img className="rescue-prize-animal" src={WORLD_ART[EXPEDITION_ANIMALS[animal].itemId]} alt={tr(EXPEDITION_ANIMALS[animal].name)}/>}
  {reward.coins>0&&<span aria-label={tr('코인')+' '+reward.coins}><Icon id="coin"/><strong>{reward.coins.toLocaleString(formatLocale())}</strong></span>}
  {Object.entries(reward.items).filter(([,count])=>(count??0)>0).map(([item,count])=><span key={item} aria-label={tr(names[item]??item)+' ×'+count}><Icon id={item}/><strong>×{count}</strong></span>)}
 </div>;
}
export default function AnimalRescueScene({animal,completed,remaining,maximum,endsAt,now,label,disabled,onStart,onClose,onInfo,available=true,error,receivedStage}:Props){
 const done=completed>=ANIMAL_EXPEDITION_STAGES.length,state=done?'complete':'locked',ko=getLocale()==='ko';
 const stage=Math.min(10,completed+1),reward=ANIMAL_EXPEDITION_STAGES[done?0:completed]!.reward;
 const friend=EXPEDITION_ANIMALS[animal],rotating=animal==='fox'||animal==='red-panda';
 const status=done?tr('{0} 구출 완료!',{0:tr(friend.name).replace(/^아기 /,'')}):tr('{0}를 구해 주세요',{0:tr(friend.name)});
 const sourceLabel=ko&&(done&&label===tr('정원으로')||!done&&completed===0&&label===tr('{0}단계 시작',{0:1}));
 const message=error||(!available?tr('이번 회차 종료'):receivedStage?tr('{0}코스 보상을 받았어요!',{0:receivedStage}):'');
 return <div className="animal-rescue-scene" data-state={state} data-animal={animal} data-locale={getLocale()}>
  <img className="rescue-scene-base" src={art[state]} alt="" draggable={false}/>
  <h1 className="sr-only">{tr('동물 구출 원정')}</h1>
  {!ko&&<><img className="rescue-title-paint" style={box(196,174,474,95)} src={art.titleBlank} alt=""/><h2 className="rescue-translated-title">{tr('동물 구출 원정')}</h2><img className="rescue-title-paint" style={box(330,done?1296:1247,200,61)} src={art.rewardsTitleBlank} alt=""/></>}
  <button type="button" className="rescue-info rescue-hit" style={box(617,17,108,108)} aria-label={tr('이벤트 안내')} aria-haspopup="dialog" onClick={onInfo}/>
  <button type="button" className="rescue-close rescue-hit" style={box(727,17,108,108)} aria-label={tr('닫기')} onClick={onClose}/>
  <div className="rescue-time rescue-type" style={box(137,321,296,43)} role="timer" aria-live="off" aria-label={tr('남은 시간')}>
   {available?tr('남은 시간')+' '+rescueRemaining(endsAt-now):tr('이번 회차 종료')}
  </div>
  <div className="rescue-quota rescue-type" style={box(478,321,245,43)}>{tr('오늘 도전')} {remaining} / {maximum}</div>
  {rotating&&<>
   <img className="rescue-empty" style={done?box(261,680,330,392):box(277,647,294,299)} src={done?art.completeEmpty:art.lockedEmpty} alt=""/>
   <div className="rescue-character" style={done?box(267,675,330,388):box(285,635,266,300)}><img src={art.animals[animal][state]} alt={tr(friend.name)} draggable={false}/></div>
   {!done&&<img className="rescue-gate" style={box(277,647,294,299)} src={art.foreground} alt=""/>}
  </>}
  <p className="rescue-status" style={done?box(174,1090,505,67):box(174,1009,506,58)}>
   {(!ko||animal!=='panda')&&<><img src={done?art.completeStatus:art.lockedStatus} alt=""/><span className="rescue-type">{status}</span></>}
   {ko&&animal==='panda'&&<span className="sr-only">{status}</span>}
  </p>
  <div className="rescue-stone-progress" style={done?box(73,1180,707,99):box(73,1105,707,100)} role="progressbar" aria-label={tr('구출 진행')} aria-valuenow={Math.min(10,completed)} aria-valuemin={0} aria-valuemax={10}>
   {!done&&Array.from({length:Math.min(9,completed)},(_,i)=><img key={i} src={art.stones[i]} alt="" style={{left:(70*(i+1)-3)/7.07+'%'}}/>)}
  </div>
  <section className="rescue-live-rewards" aria-label={tr('원정 보상')} style={done?box(71,1377,713,238):box(71,1340,713,254)}>
   {!ko&&<h2 className="rescue-translated-rewards">{tr('원정 보상')}</h2>}
   <div className="rescue-reward-row">
    <span className="rescue-row-label" style={{backgroundImage:`url(${ko&&(done||stage===1)?art.stageOne:art.stagePill})`}}><span className={ko&&(done||stage===1)?'sr-only':''}>{tr('{0}단계',{0:done?1:stage})}</span></span>
    <RescueReward reward={reward}/>
   </div>
   <div className="rescue-reward-row">
    <span className="rescue-row-label" style={{backgroundImage:`url(${ko?art.finish:art.stagePill})`}}><span className={ko?'sr-only':''}>{tr('완주')}</span></span>
    <RescueReward reward={ANIMAL_EXPEDITION_STAGES.at(-1)!.reward} animal={animal}/>
   </div>
  </section>
  <button type="button" className="rescue-start rescue-hit" style={done?box(146,1657,560,155):box(146,1638,560,156)} disabled={disabled} onClick={onStart} aria-label={label}>
   {sourceLabel?<img className="rescue-cta-lettering" style={done?box(172,33,345,80):box(66,38,432,81)} src={done?art.completeCta:art.lockedCta} alt=""/>:<span>{label}</span>}
  </button>
  {message&&<p className={receivedStage&&!error&&available?'sr-only':'rescue-feedback'} role={error?'alert':'status'}>{message}</p>}
 </div>;
}

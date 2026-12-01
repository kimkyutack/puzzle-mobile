import {homeIconUrls} from './home-icon-art';
import {homeCountdown} from './home-countdown';
import {useEffect,useState} from 'react';
import type {Player} from '@garden/contracts';
import {weeklyEvent,type WeeklyEventId} from '../../../packages/contracts/src/weekly-events';
import {gameEventAvailable,gameEventConfig,type RuntimeSettings} from '../../../packages/contracts/src/operations';
import {configuredExpeditionRound,EXPEDITION_ANIMALS} from '../../../packages/content/src/animal-expedition';
import {useOperations} from './OperationsUI';
import {serverNow} from './api';
import {Button} from './ui';
import {tr,t} from './i18n';
import {WORLD_ART} from './garden-world/assets';
import {arcadeIcons} from './garden-arcade-art';
import AnimalExpedition from './AnimalExpedition';
import AnimalRescueScene from './AnimalRescueScene';
import GardenGameMenu from './GardenGameMenu';
import ArtSurface from './ArtSurface';
import {eventDesignArt} from './event-design-art';
import WeeklyEventGuide from './WeeklyEventGuide';
import {hasSeenWeeklyGuide,markWeeklyGuideSeen} from './weekly-event-guide-state';
import './weekly-events.css';
import './event-design-v62.css';

const titles={'animal-expedition':'동물 구출 원정','acorn-pinball':'도토리 핀볼','greenhouse-water':'온실 물길'};
export function weeklyEventEntry(player:Player,now:number,settings:RuntimeSettings|undefined){
 const event=weeklyEvent(now),feature=event.id==='animal-expedition'?'animalExpedition':event.id;
 const visible=player.level>=gameEventConfig(feature,settings).minLevel&&gameEventAvailable(feature,settings,now);
 return {...event,title:titles[event.id],visible};
}
export function WeeklyEventShortcut({player,onOpen,dock=false}:{player:Player;onOpen:(id:WeeklyEventId)=>void;dock?:boolean}){
 const {data}=useOperations(),now=serverNow(),event=weeklyEventEntry(player,now,data?.settings);
 if(!event.visible)return null;
 const animal=configuredExpeditionRound(data?.settings,now).animal;
 const image=event.id==='animal-expedition'?(dock&&animal==='panda'&&homeIconUrls['home-v76-rescue']||WORLD_ART[EXPEDITION_ANIMALS[animal].itemId]):arcadeIcons[event.id];
 return <button className="hub-weekly-event" data-weekly-shortcut={event.id} aria-label={tr(event.title)} onClick={()=>onOpen(event.id)}>
  <img src={image} data-home-icon={dock&&animal==='panda'&&event.id==='animal-expedition'?'rescue':undefined} alt="" draggable={false}/><small className="hub-menu-time" role="timer" aria-live="off" aria-label={tr('남은 시간')}>{homeCountdown(event.endsAt-now)}</small>
  <span data-frame={dock?undefined:"event_sky_v9"} data-frame-scale={dock?undefined:"0.11"}>{dock?t(event.id==='animal-expedition'?'home.short.rescue':event.id==='acorn-pinball'?'home.short.pinball':'home.short.water'):tr(event.title)}</span>
 </button>;
}
export default function WeeklyEventPage({event,player,onPlayer,onHome,onPage}:{event:WeeklyEventId;player:Player;onPlayer:(player:Player)=>void;onHome:()=>void;onPage:(page:string)=>void}){
 const {data}=useOperations(),[now,setNow]=useState(serverNow);
 useEffect(()=>{const timer=setInterval(()=>setNow(serverNow()),1000);return()=>clearInterval(timer);},[]);
 const current=weeklyEventEntry(player,now,data?.settings),available=current.id===event&&current.visible;
 const scope=player.id+'/'+event;
 const [guide,setGuide]=useState(()=>({scope,open:!hasSeenWeeklyGuide(player.id,event),manual:false}));
 const guideOpen=guide.scope===scope?guide.open:!hasSeenWeeklyGuide(player.id,event);
 const closeGuide=()=>{markWeeklyGuideSeen(player.id,event);setGuide({scope,open:false,manual:false});};
 const animal=configuredExpeditionRound(data?.settings,now).animal;
 const scene=event==='animal-expedition'?eventDesignArt.rescue:event==='acorn-pinball'?eventDesignArt.pinball:eventDesignArt.water;
 const openGuide=()=>setGuide({scope,open:true,manual:true});
 const guideModal=guideOpen&&(available||guide.scope===scope&&guide.manual)&&<WeeklyEventGuide key={scope} event={event} animal={animal} dailyLimit={gameEventConfig('animalExpedition',data?.settings).dailyLimit} ticketCap={event==='animal-expedition'?0:gameEventConfig(event,data?.settings).ticketCap} reduced={player.settings.reducedMotion} onClose={closeGuide}/>;
 if(event==='animal-expedition')return <section className="weekly-event-page rescue-designed" data-weekly-event={event} aria-label={tr(titles[event])}>
  <div className="rescue-event-stage">
   {available?<AnimalExpedition key={current.key} embedded weekly weeklyEndsAt={current.endsAt} onInfo={openGuide} player={player} onPlayer={onPlayer} onClose={onHome} onPage={onPage}/>
    :<AnimalRescueScene animal={animal} completed={0} remaining={0} maximum={gameEventConfig('animalExpedition',data?.settings).dailyLimit} endsAt={current.endsAt} now={now} available={false} label={tr('홈으로')} disabled={false} onStart={onHome} onClose={onHome} onInfo={openGuide}/>}
  </div>{guideModal}
 </section>;
 return <section className="weekly-event-page weekly-designed" data-weekly-event={event} aria-label={tr(titles[event])}>
  <div className="weekly-event-stage" data-art-root>
  <img className="weekly-event-backdrop" src={scene} alt="" draggable={false}/><ArtSurface/>
  <div className="weekly-event-navigation">
   <div className="weekly-event-countdown" role="timer" aria-label={tr('남은 시간')} aria-live="off" data-frame="event_sky_v9" data-frame-scale="0.12">
    <span>{tr('남은 시간')}</span><strong>{available?homeCountdown(current.endsAt-now):tr('이번 회차 종료')}</strong>
   </div>
   <div className="weekly-event-controls"><button className="weekly-event-info" aria-label={tr('이벤트 안내')} aria-haspopup="dialog" onClick={()=>setGuide({scope,open:true,manual:true})}><span aria-hidden="true">i</span></button><Button rasterFrame={false} className="weekly-close" onClick={onHome}><img src={eventDesignArt.closeButton} alt={tr('닫기')}/></Button></div>
  </div>
  <h1 className="weekly-scene-title">{tr(titles[event])}</h1>
  <div className="weekly-event-content">
   {available?<GardenGameMenu key={current.key+event} variant="weekly" game={event} player={player} settings={data?.settings} onPlayer={onPlayer} onPuzzle={()=>onPage('start')}/>
    :<div className="weekly-event-ended"><p>{tr('새로운 주간 이벤트가 시작됐어요.')}</p><Button tone="gold" onClick={onHome}>{tr('홈으로')}</Button></div>}
  </div>
  </div>
  {guideModal}
 </section>;
}

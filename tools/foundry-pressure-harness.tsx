// Same renderer, engine and prepared initial definition as a real run. No account mutations.
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createGame,actionWithFrames,stateHash,type CascadeFrame} from '@garden/core';
import type {Action,GameState,GameEvent,LevelDefinition} from '@garden/contracts';
import CascadeBoard from '../apps/client/src/CascadeBoard';
import PlayHud from '../apps/client/src/PlayHud';
import ArtSurface from '../apps/client/src/ArtSurface';
import {prepareAssets,tileArt,art} from '../apps/client/src/assets';
import {configureSound} from '../apps/client/src/sound';
import {setLocale} from '../apps/client/src/i18n';
import '../apps/client/src/style.css';import '../apps/client/src/fonts.css';import '../apps/client/src/ui-v9.css';import '../apps/client/src/context-v9.css';
type Case={key:string;kind:string;name:string;level:LevelDefinition;actions:Action[];expectedHash:string;powered:boolean;gifts:{at:number;kind:string}[]};
const requestedSet=new URLSearchParams(location.search).get('set');
const dataset=requestedSet==='strategic-topology'?'strategic-topology':requestedSet==='landmark-v4'?'landmark-v4':requestedSet==='craft-v3'?'craft-v3':requestedSet==='waterworks-v2'?'waterworks-v2':requestedSet==='rainbow-fallback'?'rainbow-fallback':'foundry-pressure-v2';
const cases=await fetch(`/@fs/Users/kimkyutack/Desktop/puzzle-mobile/output/verification/${dataset}/cases.json`).then(r=>r.json()) as Case[];
const row=cases.find(c=>c.key===new URLSearchParams(location.search).get('case'))!;if(!row)throw Error('MISSING_PRESSURE_CASE');
declare global{interface Window{pressureQA:{info:()=>{ready:boolean;steps:number;status:string;hash:string;next:Action|undefined;trace:{input:Action;hash:string;events:GameEvent[];at:number}[];expectedHash:string}}}}
function Harness(){
 const [state,setState]=useState(()=>createGame(row.level)),[shown,setShown]=useState<GameState>(state),[events,setEvents]=useState<GameEvent[]>([]),[frames,setFrames]=useState<CascadeFrame[]>([]),[action,setAction]=useState<Action>(),[locked,setLocked]=useState(false);
 const current=useRef(state),guard=useRef(false),trace=useRef<{input:Action;hash:string;events:GameEvent[];at:number}[]>([]);current.current=state;
 function act(input:Action){if(guard.current)return;const r=actionWithFrames(current.current,input);if(!r.accepted)throw Error('REJECTED_PRESSURE_INPUT');guard.current=true;setLocked(true);trace.current.push({input,at:performance.now(),hash:stateHash(r.state),events:r.events});setAction(input);setState(r.state);setEvents(r.events);setFrames(r.frames);}
 useEffect(()=>{window.pressureQA={info:()=>({ready:!guard.current,steps:trace.current.length,status:current.current.status,hash:stateHash(current.current),next:row.actions[trace.current.length],trace:trace.current,expectedHash:row.expectedHash})};});
 return <main className="game-shell playing" data-art-root style={{width:430,height:900,minHeight:900,maxWidth:'100%',margin:'0 auto'}}>
  <ArtSurface scene="play"/><PlayHud state={shown} moves={state.moves} tool={null} locked={locked} onCancelTool={()=>{}}/>
  <div style={{position:'absolute',top:124,left:12,right:12,zIndex:2,color:'#fff',textAlign:'center',fontFamily:'Jua',textShadow:'0 2px 3px #324327'}}>
   <strong style={{fontSize:22}}>{row.name}</strong>
   <div style={{fontSize:15,marginTop:7}}>{row.powered?'연승 선물 3단계 · 강화 무지개등':'연승 선물 없이 플레이'}</div>
   {row.powered&&<div style={{display:'flex',justifyContent:'center',gap:12,marginTop:5}}>{row.gifts.map(g=><img key={g.kind} src={art(tileArt(g.kind))} style={{width:28,height:28,objectFit:'contain'}}/>)}</div>}
  </div>
  <section className="board-area"><div className="level-ribbon" data-frame="event_sky_v9"><span>레벨 {row.level.id}{shown.journey?' · '+shown.journey.stage+'/2':''}</span></div>
   <CascadeBoard state={state} events={events} frames={frames} action={action} tool={null} locked={locked} reduced={false} onAction={act} onStateShown={setShown} onVisualStart={()=>{guard.current=true;setLocked(true)}} onVisualSettled={()=>{guard.current=false;setLocked(false)}}/>
  </section>
  <footer className="play-footer" style={{padding:12,minHeight:55,display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontFamily:'Jua',fontSize:15}}>추가 도구 사용 없이 플레이</footer>
 </main>;
}
setLocale('ko');configureSound(false,false,false);await prepareAssets(()=>{});await document.fonts.load('18px Jua');
const root=import.meta.hot?.data.root??createRoot(document.getElementById('root')!);if(import.meta.hot)import.meta.hot.data.root=root;root.render(<Harness/>);

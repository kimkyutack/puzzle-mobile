// Production CascadeBoard, HUD and rules. No account mutations or synthetic result animations.
import React,{useRef,useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {createGame,actionWithFrames,applyAction,legalActions,stateHash,type CascadeFrame} from '@garden/core';
import type {Action,GameEvent,GameState,LevelDefinition,Booster} from '@garden/contracts';
import CascadeBoard from '../apps/client/src/CascadeBoard';
import PlayHud from '../apps/client/src/PlayHud';
import ArtSurface from '../apps/client/src/ArtSurface';
import {prepareAssets} from '../apps/client/src/assets';
import {configureSound} from '../apps/client/src/sound';
import {setLocale} from '../apps/client/src/i18n';
import '../apps/client/src/style.css';import '../apps/client/src/fonts.css';import '../apps/client/src/ui-v9.css';import '../apps/client/src/context-v9.css';
type Case={kind:string;name:string;level:LevelDefinition;actions:Action[]};
const cases=await fetch('/@fs/Users/kimkyutack/Desktop/puzzle-mobile/output/verification/foundry-batch1/cases.json').then(r=>r.json()) as Case[];
const row=cases.find(c=>c.kind===new URLSearchParams(location.search).get('kind'))??cases[0]!;
declare global {interface Window {foundryQA:{info:()=>unknown;act:(action:Action)=>boolean;next:()=>boolean;warm:(steps:number)=>void;best:()=>Action|undefined}}}
function Harness(){
 const [state,setState]=useState(()=>createGame(row.level)),[shown,setShown]=useState<GameState>(state),[events,setEvents]=useState<GameEvent[]>([]),[frames,setFrames]=useState<CascadeFrame[]>([]),[action,setAction]=useState<Action>(),[locked,setLocked]=useState(false),[tool,setTool]=useState<Booster|null>(null),[steps,setSteps]=useState(0),[epoch,setEpoch]=useState(0);
 const guard=useRef(false),current=useRef(state),step=useRef(0),trace=useRef<unknown[]>([]),duration=useRef(0);current.current=state;step.current=steps;
 function act(input:Action){
  if(guard.current)return false;const result=actionWithFrames(current.current,input);if(!result.accepted)throw Error('REJECTED:'+JSON.stringify(input));
  guard.current=true;setLocked(true);setTool(null);setAction(input);setState(result.state);setEvents(result.events);setFrames(result.frames);setSteps(n=>n+1);trace.current.push({input,events:result.events,hash:stateHash(result.state)});return true;
 }
 useEffect(()=>{window.foundryQA={act,best:()=>{const s=current.current;return legalActions(s).map(a=>{const r=applyAction(s,a);return {a,score:s.goals.reduce((n,g,i)=>n+g.remaining-r.state.goals[i]!.remaining,0)*20+r.events.filter(e=>e.type==='hit').length+r.events.filter(e=>e.type==='special').length};}).sort((a,b)=>b.score-a.score)[0]?.a;},next:()=>{const a=row.actions[step.current];return a?act(a):false;},warm:(n)=>{
  let s=createGame(row.level);for(const a of row.actions.slice(0,n)){const r=actionWithFrames(s,a);if(!r.accepted)throw Error('WARM_REJECTED');s=r.state;}
  guard.current=false;setLocked(false);setState(s);setShown(s);setEvents([]);setFrames([]);setSteps(n);setEpoch(v=>v+1);
 },info:()=>({kind:row.kind,state:current.current,steps:step.current,ready:!guard.current,duration:duration.current,next:row.actions[step.current],trace:trace.current})};});
 return <main className="game-shell playing" data-art-root data-status={state.status} data-locked={locked} style={{width:430,height:900,minHeight:900,maxWidth:'100%',margin:'0 auto'}}>
  <ArtSurface scene="play"/><PlayHud state={shown} moves={state.moves} tool={tool} locked={locked} onCancelTool={()=>setTool(null)}/>
  <section className="board-area"><div className="level-ribbon" data-frame="event_sky_v9"><span>레벨 {row.level.id}</span></div>
   <CascadeBoard key={epoch} state={state} events={events} frames={frames} action={action} locked={locked} tool={tool} reduced={false} onAction={a=>{act(a);}} onStateShown={setShown}
    onVisualStart={ms=>{guard.current=true;setLocked(true);duration.current=ms;}} onVisualSettled={()=>{guard.current=false;setLocked(false)}}/>
  </section>
  <footer className="play-footer" style={{padding:12,display:'flex',alignItems:'center',justifyContent:'center',gap:14}}>
   <button className="art-button" data-frame="button_secondary" disabled={locked} onClick={()=>setTool('hammer')} style={{width:104,height:46}}>망치</button>
   <button className="art-button" data-frame="button_play" disabled={locked||state.status!=='playing'} onClick={()=>window.foundryQA.next()} style={{width:160,height:46}}>다음 수</button>
  </footer>
 </main>;
}
setLocale('ko');configureSound(false,false,false);await prepareAssets(()=>{});await document.fonts.load('18px Jua');
const root=import.meta.hot?.data.root??createRoot(document.getElementById('root')!);if(import.meta.hot)import.meta.hot.data.root=root;root.render(<Harness/>);

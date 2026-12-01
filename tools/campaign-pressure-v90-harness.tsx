// Production renderer + recorded engine games. No account, API or inventory writes.
import React,{useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createGame,actionWithFrames,stateHash,type CascadeFrame} from '@garden/core';
import type {Action,GameEvent,GameState,LevelDefinition,PreBooster} from '@garden/contracts';
import CascadeBoard from '../apps/client/src/CascadeBoard';
import PlayHud from '../apps/client/src/PlayHud';
import ArtSurface from '../apps/client/src/ArtSurface';
import {prepareAssets} from '../apps/client/src/assets';
import {configureSound} from '../apps/client/src/sound';
import {setLocale} from '../apps/client/src/i18n';
import '../apps/client/src/style.css';import '../apps/client/src/fonts.css';import '../apps/client/src/ui-v9.css';import '../apps/client/src/context-v9.css';
type Row={id:number;mode:string;seed:number;revision:string;level:LevelDefinition;purchased:PreBooster[];actions:Action[];hash:string;status:string};
const params=new URLSearchParams(location.search),file=params.get('report')??'mid-play';
if(!/^[a-z-]+$/.test(file))throw Error('INVALID_QA_REPORT');
const report=await fetch(`/@fs/Users/kimkyutack/Desktop/puzzle-mobile/output/verification/campaign-pressure-v90/${file}.json`).then(r=>r.json()) as {rows:Row[]};
const row=report.rows.find(r=>r.id===Number(params.get('level')??557)&&r.mode===(params.get('mode')??'powered')&&r.revision==='after'&&r.seed===Number(params.get('seed')??92347))!;
if(!row)throw Error('QA_CASE_NOT_READY');
function Harness(){
 const [state,setState]=useState(()=>createGame(row.level,row.purchased)),[shown,setShown]=useState<GameState>(state),
  [events,setEvents]=useState<GameEvent[]>([]),[frames,setFrames]=useState<CascadeFrame[]>([]),[action,setAction]=useState<Action>(),
  [locked,setLocked]=useState(false),[steps,setSteps]=useState(0),[log,setLog]=useState<unknown[]>([]),guard=useRef(false);
 function act(input:Action){
  if(guard.current)return;
  const result=actionWithFrames(state,input);if(!result.accepted)return;
  guard.current=true;setLocked(true);setAction(input);setState(result.state);setEvents(result.events);setFrames(result.frames);setSteps(n=>n+1);
  setLog(old=>[...old,{input,hash:stateHash(result.state),status:result.state.status,remaining:result.state.goals}]);
 }
 const hash=stateHash(state),next=row.actions[steps];
 return <main className="game-shell playing" style={{width:390,height:844,minHeight:844,maxWidth:'100%',margin:'0 auto'}} data-art-root data-turn={state.turn} data-status={state.status} data-locked={locked} data-hash={hash}>
  <ArtSurface scene="play"/><PlayHud state={shown} moves={state.moves} tool={null} locked={locked} onCancelTool={()=>{}}/>
  <section className="board-area"><div className="level-ribbon" data-frame="event_sky_v9"><span>레벨 {row.id}</span></div>
   <CascadeBoard state={state} events={events} frames={frames} action={action} locked={locked} tool={null} reduced={false} onAction={act}
    onStateShown={setShown} onVisualStart={()=>{guard.current=true;setLocked(true)}} onVisualSettled={()=>{guard.current=false;setLocked(false)}}/></section>
  <footer className="play-footer" style={{padding:10,fontSize:12,color:'#fff',background:'#123764',display:'block'}}>
   <strong>{row.mode} · 연승 선물 {row.mode==='bare'?0:4}개 · 강화 무지개등 {row.level.powerRainbow?'ON':'OFF'}</strong>
   <output id="pressure-next" style={{display:'block'}}>{JSON.stringify(next??null)}</output>
   <button disabled={locked||!next||state.status!=='playing'} onClick={()=>next&&act(next)}>다음 기록 이동</button>
   <output id="pressure-result" style={{display:'block'}}>{JSON.stringify({steps,status:state.status,moves:state.moves,hash,verified:steps===row.actions.length&&hash===row.hash})}</output>
   <details><summary>입력 기록</summary><pre id="pressure-log">{JSON.stringify(log)}</pre></details>
  </footer>
 </main>;
}
const originalFetch=fetch.bind(globalThis);globalThis.fetch=async(input,init)=>{
 const url=new URL(input instanceof Request?input.url:String(input),location.href);
 if(url.pathname.includes('/api/'))throw Error('QA blocks all API calls');return originalFetch(input,init);
};
setLocale('ko');configureSound(false,false,false);await prepareAssets(()=>{});await document.fonts.load('18px Jua');
const root=import.meta.hot?.data.root??createRoot(document.getElementById('root')!);if(import.meta.hot)import.meta.hot.data.root=root;root.render(<Harness/>);

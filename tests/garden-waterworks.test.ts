import {describe,it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {ENGINE_VERSION,GARDEN_WATERWORKS_ENGINE_VERSION,RAINBOW_FALLBACK_ENGINE_VERSION,type GameState,type Obstacle} from '@garden/contracts';
import {applyAction,actionWithFrames,createGame,stateHash,validateLevel} from '@garden/core';
import {WATERWORKS_KINDS,WATERWORKS_OBSTACLES,WATERWORKS_ART_FAMILY,waterworksArt} from '../packages/contracts/src/garden-waterworks';
import {waterworksCandidate,waterworksProfile,waterworksKey,waterworksProfiles,type WaterworksProfile} from '../packages/content/src/garden-waterworks';
import {prepareRunInitial} from '../apps/api/src/run-initial';
import {startGiftPowers} from '../packages/contracts/src/start-gift';
import {publishedLevel} from '../apps/api/src/level-content';
import {effectTiming} from '../apps/client/src/visual-timing';
import {foundryTravel} from '../apps/client/src/foundry-timing';
const profile=(kind:WaterworksProfile['kind'],extra:Partial<WaterworksProfile>={}):WaterworksProfile=>({kind,layout:'bottom',load:0,intro:true,...extra});
const board=(kind:WaterworksProfile['kind'])=>createGame(waterworksCandidate(profile(kind),27539,ENGINE_VERSION));
const hit=(s:GameState,at:number)=>{const r=applyAction(s,{type:'booster',item:'hammer',at});expect(r.accepted).toBe(true);expect(r.state.status,r.events.at(-1)?.kind).not.toBe('error');return r;};
const first=(s:GameState,kind:Obstacle['kind'])=>Object.values(s.obstacles).find(o=>o.kind===kind)!;
function consistent(s:GameState){for(const o of Object.values(s.obstacles))for(const at of o.footprint){expect(s.cells[at]?.obstacleId).toBe(o.id);expect(s.cells[at]?.tile).toBeNull();}for(const c of s.cells)if(c.obstacleId)expect(s.obstacles[c.obstacleId]).toBeDefined();}
describe('second ten campaign mechanisms',()=>{
 it('only eases the first lesson and preserves old engine catalogues',()=>{
  for(let i=0;i<10;i++){const id=3801+i*200;expect(waterworksProfile(id,'super')?.intro).toBe(true);expect(waterworksProfile(id+1,'normal')?.intro).toBe(false);expect(waterworksProfile(id+1,'normal')!.load).toBeGreaterThan(0);expect(publishedLevel(id,RAINBOW_FALLBACK_ENGINE_VERSION).hydro).toBeUndefined();}
 });
 it('validates all campaign geometry and never hides tiles under a solid obstacle',()=>{
  const ps=waterworksProfiles(id=>publishedLevel(id,RAINBOW_FALLBACK_ENGINE_VERSION).difficulty);expect(ps.length).toBeGreaterThan(300);
  for(const p of ps){const l=waterworksCandidate(p,27539,ENGINE_VERSION);expect(validateLevel(l),waterworksKey(p)).toEqual([]);consistent(createGame(l));}
 });
 it('sails boats through cleared real sluices and collects only at their destination',()=>{
  let s=board('boat');const boat=first(s,'paper-boat'),goal=s.goals.find(g=>g.kind==='paper-boat')!.remaining;
  const before=hit(s,boat.anchor);expect(before.state.goals.find(g=>g.kind==='paper-boat')!.remaining).toBe(goal);s=before.state;
  const events=[];for(let n=0;n<40&&s.obstacles[boat.id];n++){const gate=Object.values(s.obstacles).find(o=>o.kind==='paper-sluice');const r=hit(s,gate?.anchor??s.obstacles[boat.id]!.anchor);events.push(...r.events);s=r.state;consistent(s);}
  expect(s.obstacles[boat.id]).toBeUndefined();expect(events.some(e=>e.kind==='foundry-waterworks-boat-sail')).toBe(true);expect(events.some(e=>e.kind==='foundry-waterworks-boat-dock')).toBe(true);
 });
 it('pulls wagons into actual empty spaces and sends the locomotive out after the final wagon',()=>{
  let s=board('train'),events=[];const root=first(s,'seedling-train');
  for(let n=0;n<40&&s.obstacles[root.id];n++){const o=Object.values(s.obstacles).find(o=>o.kind==='seedling-wagon'&&o.hydro?.group===root.hydro!.group);const r=hit(s,o?.anchor??s.obstacles[root.id]!.anchor);events.push(...r.events);s=r.state;consistent(s);}
  expect(s.obstacles[root.id]).toBeUndefined();expect(events.some(e=>e.kind==='foundry-waterworks-train-couple')).toBe(true);expect(events.some(e=>e.kind==='foundry-waterworks-train-exit')).toBe(true);
 });
 it('opens individual dome sections without collecting the still-visible inner specimen',()=>{
  const s=board('dome'),o=Object.values(s.obstacles).find(o=>o.kind==='glass-dome'&&o.hydro?.part&&o.hydro.part.index>=3)!,n=s.goals.find(g=>g.kind==='glass-dome')!.remaining,r=hit(s,o.anchor);expect(r.state.obstacles[o.id]?.hydro?.opened).toBe(true);expect(r.state.goals.find(g=>g.kind==='glass-dome')!.remaining).toBe(n);expect(hit(r.state,o.anchor).state.obstacles[o.id]).toBeUndefined();
 });
 it('splits light into distinct live receivers and delays their damage until arrival',()=>{
  const s=board('lens'),o=first(s,'droplet-lens'),a={type:'booster',item:'hammer',at:o.anchor} as const,r=applyAction(s,a),timing=effectTiming(r.events,s,a),flights=r.events.flatMap((e,i)=>e.kind==='foundry-waterworks-lens-split'?[{e,i}]:[]);expect(flights).toHaveLength(2);expect(new Set(flights.map(f=>f.e.to)).size).toBe(2);
  for(const {e,i}of flights){const arrival=timing.delays[i]!+foundryTravel(e,s.width);const j=r.events.findIndex((v,n)=>n>i&&v.type==='hit'&&v.effectId===e.effectId);expect(j).toBeGreaterThan(i);expect(timing.delays[j]!).toBeGreaterThanOrEqual(arrival);}
 });
 it('catches pearls then overflows to the next visible tier',()=>{
  let s=board('pearl');const id=first(s,'pearl-fountain').id;let r=hit(s,s.obstacles[id]!.anchor);expect(r.events.some(e=>e.kind==='foundry-waterworks-pearl-catch')).toBe(true);s=r.state;r=hit(s,s.obstacles[id]!.anchor);expect(r.events.some(e=>e.kind==='foundry-waterworks-pearl-overflow')).toBe(true);
 });
 it('conserves the visible water reservoir and keeps new puddles as remaining goals',()=>{
  const s=board('sponge'),o=first(s,'sea-sponge'),goal=s.goals.find(g=>g.kind==='water-puddle')!.remaining,r=hit(s,o.anchor),at=r.state.cells.findIndex(c=>c.frost>0);expect(at).toBeGreaterThanOrEqual(0);expect(r.state.cells[at]!.tile).toBeTruthy();expect(r.state.cells[at]!.obstacleId).toBeUndefined();expect(r.state.obstacles[o.id]!.hydro!.water).toBe(o.hydro!.water!-1);expect(r.state.goals.find(g=>g.kind==='water-puddle')!.remaining).toBe(goal);expect(hit(r.state,at).state.goals.find(g=>g.kind==='water-puddle')!.remaining).toBeLessThan(goal);consistent(r.state);
 });
 it('reserves all nine wheel cells through every blade break until the final axle hit',()=>{
  let s=board('wheel');const hub=first(s,'ice-waterwheel'),origin=hub.anchor-10,envelope=Array.from({length:9},(_,i)=>origin+Math.floor(i/3)*9+i%3);
  let broken=0;
  while(Object.values(s.obstacles).some(o=>o.kind==='ice-paddle'&&o.hydro?.group===hub.hydro!.group)){
   const blade=Object.values(s.obstacles).find(o=>o.kind==='ice-paddle'&&o.hydro?.group===hub.hydro!.group)!;
   const result=actionWithFrames(s,{type:'booster',item:'hammer',at:blade.anchor});expect(result.accepted).toBe(true);
   for(const frame of result.frames){consistent(frame.state);if(frame.state.obstacles[hub.id])for(const at of envelope){expect(frame.state.cells[at]!.tile,`blade ${broken}, cell ${at}`).toBeNull();expect(frame.state.cells[at]!.obstacleId).toBeTruthy();}}
   s=result.state;broken++;
  }
  expect(broken).toBe(5);expect(s.obstacles[hub.id]!.footprint.slice().sort((a,b)=>a-b)).toEqual(envelope);
  expect(s.obstacles[hub.id]!.hydro?.opened).toBe(true);expect(hit(s,hub.anchor).state.obstacles[hub.id]).toBeUndefined();
 });
 it('replays the reported 5003 opening without ever feeding tiles inside a remaining wheel',()=>{
  const l=waterworksCandidate(profile('wheel',{layout:'top',load:3,intro:false}),612768,ENGINE_VERSION);
  let s=createGame(prepareRunInitial({...l,powerRainbow:true},[],false,l.seed,startGiftPowers(3)).level),accepted=0;
  const actions=[{type:'swap',from:27,to:36},{type:'tap',at:44},{type:'swap',from:42,to:51},{type:'tap',at:48},{type:'swap',from:64,to:65},{type:'swap',from:38,to:39}] as import('@garden/contracts').Action[];
  for(const action of actions){const r=actionWithFrames(s,action);if(!r.accepted)continue;accepted++;
   for(const frame of r.frames){consistent(frame.state);for(const hub of Object.values(frame.state.obstacles).filter(o=>o.kind==='ice-waterwheel')){const origin=hub.anchor-10;for(let y=0;y<3;y++)for(let x=0;x<3;x++)expect(frame.state.cells[origin+y*9+x]!.tile).toBeNull();}}
   s=r.state;
  }
  expect(accepted).toBeGreaterThanOrEqual(2);
 });
 it('retains the old wheel occupancy for existing 1.39 replays',()=>{
  const l=waterworksCandidate(profile('wheel'),27539,GARDEN_WATERWORKS_ENGINE_VERSION),s=createGame(l),hub=first(s,'ice-waterwheel');expect(hub.hydro?.enclosed).toBeUndefined();expect(hub.footprint).toHaveLength(4);expect(waterworksArt(hub)).toBe('waterworks-wheel-base');
 });
 it('turns the wheel after an ice paddle breaks and preserves all tile ownership',()=>{
  const s=board('wheel'),o=first(s,'ice-paddle'),r=hit(s,o.anchor);expect(r.events.some(e=>e.kind==='foundry-waterworks-wheel-turn')).toBe(true);consistent(r.state);expect(first(r.state,'ice-waterwheel')).toBeDefined();
 });
 it('exposes the final axle without automatically awarding it, and omits duplicate automatic goals',()=>{
  let s=board('wheel');const hub=first(s,'ice-waterwheel');
  while(Object.values(s.obstacles).some(o=>o.kind==='ice-paddle'&&o.hydro?.group===hub.hydro!.group)){const o=Object.values(s.obstacles).find(o=>o.kind==='ice-paddle'&&o.hydro?.group===hub.hydro!.group)!;s=hit(s,o.anchor).state;}
  expect(s.obstacles[hub.id]?.hydro?.opened).toBe(true);expect(s.goals.find(g=>g.kind==='ice-waterwheel')!.remaining).toBe(1);expect(hit(s,hub.anchor).state.obstacles[hub.id]).toBeUndefined();
  expect(board('train').goals.some(g=>g.kind==='seedling-train')).toBe(false);expect(board('ants').goals.some(g=>g.kind==='ant-crossing')).toBe(false);
 });
 it('lowers a six-pane sash when its bottom row clears and ignores loose bank panes',()=>{
  let s=board('window');const p=first(s,'window-pane'),group=p.hydro!.group,origin=p.hydro!.part!.origin;let events=[];
  for(const at of [origin+18,origin+19]){const r=hit(s,at);s=r.state;events.push(...r.events);}expect(events.some(e=>e.kind==='foundry-waterworks-window-descend')).toBe(true);consistent(s);expect(Object.values(s.obstacles).filter(o=>o.hydro?.group===group).some(o=>o.anchor===origin+18)).toBe(true);
 });
 it('rolls opened chestnuts into the next real obstacle and leaves a collectable nut',()=>{
  let s=board('chestnut');const o=first(s,'chestnut-burr');let r=hit(s,o.anchor);s=r.state;if(!s.obstacles[o.id]?.hydro?.opened)r=hit(s,s.obstacles[o.id]!.anchor);expect(r.state.obstacles[o.id]?.hydro?.opened).toBe(true);expect(r.events.some(e=>e.kind==='foundry-waterworks-chestnut-roll'||e.kind==='foundry-waterworks-chestnut-impact')).toBe(true);consistent(r.state);
 });
 it('visibly carries an existing soil load to the work pad instead of adding invisible cargo',()=>{
  const s=board('ants'),o=first(s,'ant-crossing'),count=s.goals.find(g=>g.kind==='ant-cargo')!.remaining,r=hit(s,o.anchor);expect(r.events.some(e=>e.kind==='foundry-waterworks-ant-carry')).toBe(true);expect(r.events.filter(e=>e.kind==='foundry-waterworks-ant-carry').every(e=>!!s.obstacles[e.obstacleId!])).toBe(true);expect(r.state.goals.find(g=>g.kind==='ant-cargo')!.count).toBe(count);expect(r.state.goals.find(g=>g.kind==='ant-cargo')!.remaining).toBeLessThanOrEqual(count);consistent(r.state);
 });
 it('replays every new transition after JSON persistence and accepts direct powers',()=>{
  for(const kind of WATERWORKS_KINDS){const s=board(kind),o=Object.values(s.obstacles)[0]!,a={type:'booster',item:'hammer',at:o.anchor} as const;expect(stateHash(applyAction(JSON.parse(JSON.stringify(s)),a).state)).toBe(stateHash(applyAction(s,a).state));}
 });
 it('keeps glass, ice and soil visible until their real final hit',()=>{
  for(const kind of ['glass-dome','ice-paddle','ant-cargo'] as const){const id=waterworksArt({kind,hp:1,maxHp:6,hydro:{group:'visible'}});expect(id).toBe(`waterworks-${kind}-1`);}
  expect(waterworksArt({kind:'glass-dome',hp:1,maxHp:1,hydro:{group:'open',opened:true}})).toBe('waterworks-glass-dome-2');
 });
 it('ships fresh source art, three states and four matching raster fragments per family',()=>{
  const root='packages/assets/garden-waterworks-v2';const manifest=JSON.parse(readFileSync(root+'/generation.json','utf8'));expect(manifest.sprites).toHaveLength(10);
  for(const kind of WATERWORKS_OBSTACLES){for(let n=0;n<3;n++)expect(existsSync(`${root}/runtime/waterworks-${kind}-${n}.webp`),kind).toBe(true);for(let n=0;n<4;n++)expect(existsSync(`${root}/runtime/waterworks-${WATERWORKS_ART_FAMILY[kind]}-debris-${n}.webp`),kind).toBe(true);expect(waterworksArt({kind,hp:1,maxHp:1})).toBeDefined();}
 });
});

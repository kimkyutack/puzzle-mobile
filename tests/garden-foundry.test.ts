import {describe,it,expect} from 'vitest';
import {ENGINE_VERSION,GARDEN_FOUNDRY_ENGINE_VERSION,MIXED_RAINBOW_ROCKET_ENGINE_VERSION,type Action,type GameState} from '@garden/contracts';
import {FOUNDRY_KINDS} from '../packages/contracts/src/garden-foundry';
import {createGame,applyAction,legalActions,validateLevel,replay,stateHash,targetCells} from '@garden/core';
import {foundryCandidate,foundrySlot,FOUNDRY_INTRODUCTIONS,foundryProfileKey,foundryProfiles} from '../packages/content/src/garden-foundry';
import {publishedLevel} from '../apps/api/src/level-content';
import {effectTiming} from '../apps/client/src/visual-timing';
import {foundryTravel} from '../apps/client/src/foundry-timing';
import {impactOverlays} from '../apps/client/src/impact-overlays';
import recipes from '../packages/content/src/garden-foundry-recipes.json';
import proofs from '../packages/content/src/garden-foundry-proofs.json';
const board=(kind:typeof FOUNDRY_KINDS[number],layout:'bottom'|'corner-left'='bottom',layers:1|2=1)=>foundryCandidate({kind,layout,layers,intro:false},12345,ENGINE_VERSION);
const hammer=(s:GameState,at:number)=>applyAction(s,{type:'booster',item:'hammer',at});
describe('first ten kinetic garden modes',()=>{
 it('accepts ordinary three-match damage and every direct attacking tool in all ten families',()=>{
  for(const kind of FOUNDRY_KINDS){
   const level=board(kind),s=createGame(level);expect(validateLevel(level),kind).toEqual([]);
   const before=Object.values(s.obstacles).reduce((n,o)=>n+o.hp,0);
   expect(legalActions(s).some(a=>a.type==='swap'&&applyAction(s,a).events.some(e=>e.type==='hit'))).toBe(true);
   const o=Object.values(s.obstacles)[0]!;
   for(const action of [{type:'booster',item:'hammer',at:o.anchor},{type:'booster',item:'sweep-row',at:o.anchor},{type:'booster',item:'sweep-column',at:o.anchor},{type:'booster',item:'world-bomb'}] as Action[]){
    const r=applyAction(s,action);expect(r.accepted,kind+JSON.stringify(action)).toBe(true);expect(r.events.some(e=>e.type==='hit'&&e.kind===o.kind)).toBe(true);
   }
   expect(before).toBeGreaterThan(0);
  }
 });
 it('makes only the exposed six tiles playable and guarantees a first ordinary match',()=>{
  for(const kind of FOUNDRY_KINDS){const s=createGame(board(kind,'corner-left'));expect(s.cells.filter(c=>c.tile)).toHaveLength(6);expect(legalActions(s).some(a=>a.type==='swap'&&a.from===1&&a.to===10||a.type==='swap'&&a.from===10&&a.to===1)).toBe(true);for(const c of s.cells)if(c.obstacleId)expect(c.tile).toBeNull();}
 });
 it('visibly counts three marbles before releasing the row salvo',()=>{
  let s=createGame(board('marbles')),o=Object.values(s.obstacles).find(o=>o.kind==='marble-dispenser')!;
  for(let i=1;i<=3;i++){const r=hammer(s,o.anchor);expect(r.accepted).toBe(true);expect(r.events.filter(e=>e.kind==='foundry-marble-catch')).toHaveLength(1);expect(r.events.some(e=>e.kind==='foundry-marble-drop')).toBe(i===3);s=r.state;}
 });
 it('retargets letters to remaining mailboxes and never collects an unopened mailbox',()=>{
  let s=createGame(board('post')),o=Object.values(s.obstacles).find(o=>o.kind==='postal-sorter')!;
  const before=s.goals.find(g=>g.kind==='garden-mailbox')!.remaining;
  const first=hammer(s,o.anchor),flight=first.events.find(e=>e.kind==='foundry-mail-flight')!;expect(flight).toBeDefined();expect(first.state.goals.find(g=>g.kind==='garden-mailbox')!.remaining).toBe(before);
  const second=hammer(first.state,o.anchor),next=second.events.find(e=>e.kind==='foundry-mail-flight')!;expect(next.to).not.toBe(flight.to);
 });
 it('opens sandcastles into rubble without prematurely decrementing their goal',()=>{
  const s=createGame(board('sand')),support=Object.values(s.obstacles).find(o=>o.kind==='sand-support')!,castles=Object.values(s.obstacles).filter(o=>o.kind==='sand-castle'&&o.foundry?.group===support.foundry?.group),r=hammer(s,support.anchor);
  expect(r.events.filter(e=>e.kind==='foundry-sand-collapse')).toHaveLength(castles.length);
  for(const o of castles)expect(r.state.obstacles[o.id]?.foundry?.rubble).toBe(true);
  expect(r.state.goals.find(g=>g.kind==='sand-castle')!.remaining).toBe(s.goals.find(g=>g.kind==='sand-castle')!.remaining);
  const cleared=hammer(r.state,castles[0]!.anchor);expect(cleared.state.obstacles[castles[0]!.id]).toBeUndefined();
 });
 it('keeps balloon cargo alive until it leaves the top and preserves cart footprints',()=>{
  let s=createGame(board('balloon')),id=Object.values(s.obstacles).find(o=>o.kind==='sky-basket')!.id;
  const first=hammer(s,s.obstacles[id]!.anchor);s=first.state;expect(s.obstacles[id]?.foundry?.released).toBeUndefined();
  let rises=0;for(let i=0;i<12&&s.obstacles[id];i++){const r=hammer(s,s.obstacles[id]!.anchor);rises+=r.events.filter(e=>e.kind==='foundry-balloon-rise').length;s=r.state;}
  expect(s.obstacles[id]).toBeUndefined();expect(rises).toBeGreaterThan(0);expect(s.goals.find(g=>g.kind==='sky-basket')!.remaining).toBe(0);
  const cart=createGame(board('cart')),o=Object.values(cart.obstacles).find(o=>o.kind==='honey-cart')!,r=hammer(cart,o.anchor),moved=r.state.obstacles[o.id]!;
  expect(moved.anchor).toBe(o.anchor+1);expect(moved.footprint.every(at=>r.state.cells[at]!.obstacleId===o.id&&!r.state.cells[at]!.tile)).toBe(true);
 });
 it('unfolds bridges and tips domino chains automatically after ordinary damage',()=>{
  for(const [kind,event]of [['bridge','foundry-bridge-unfold'],['domino','foundry-domino-tip']] as const){const s=createGame(board(kind)),o=Object.values(s.obstacles)[0]!,r=hammer(s,o.anchor);expect(r.events.some(e=>e.kind===event)).toBe(true);expect(r.state.goals[0]!.remaining).toBeLessThan(s.goals[0]!.remaining-1);}
 });
 it('keeps a newly produced bale visible as a separate remaining target',()=>{
  let s=createGame(board('press'));const id=Object.values(s.obstacles).find(o=>o.kind==='leaf-press')!.id;
  let last=hammer(s,s.obstacles[id]!.anchor);s=last.state;
  for(let i=0;i<6&&s.obstacles[id];i++){last=hammer(s,s.obstacles[id]!.anchor);s=last.state;}
  expect(last.events.some(e=>e.kind==='foundry-bale-flight')).toBe(true);const bale=Object.values(s.obstacles).find(o=>o.kind==='leaf-bale');expect(bale).toBeDefined();expect(s.goals.find(g=>g.kind==='leaf-bale')!.remaining).toBe(1);
 });
 it('still throws the bale at a visible blocker when the bank is above the press',()=>{
  let s=createGame(foundryCandidate({kind:'press',layout:'top',layers:1,intro:true},12345,ENGINE_VERSION));const id=Object.values(s.obstacles).find(o=>o.kind==='leaf-press')!.id;let r=hammer(s,s.obstacles[id]!.anchor);s=r.state;
  while(s.obstacles[id]){r=hammer(s,s.obstacles[id]!.anchor);s=r.state;}
  expect(r.events.some(e=>e.kind==='foundry-bale-flight')).toBe(true);
 });
 it('targets honey floors with flying powers and damages them with row and column tools',()=>{
  const s=createGame(board('cart'));for(const g of s.goals)if(g.kind!=='honey-trail')g.remaining=0;
  expect(s.cells[targetCells(s)[0]!]!.frost).toBeGreaterThan(0);
  for(const item of ['sweep-row','sweep-column'] as const){const r=applyAction(s,{type:'booster',item,at:40});expect(r.accepted).toBe(true);expect(r.events.some(e=>e.type==='hit'&&e.kind==='honey-trail')).toBe(true);expect(r.state.goals.find(g=>g.kind==='honey-trail')!.remaining).toBeLessThan(7);}
 });
 it('starts every cannon board with a real blocker in the marked direction',()=>{
  for(const p of foundryProfiles().filter(p=>p.kind==='cannon')){const s=createGame(foundryCandidate(p,12345,ENGINE_VERSION)),o=Object.values(s.obstacles).find(o=>o.kind==='compass-cannon')!,r=hammer(s,o.anchor);expect(r.events.some(e=>e.kind==='foundry-cannon-flight'),foundryProfileKey(p)).toBe(true);}
 });
 it('synchronizes destination damage to actual flight arrival, and survives JSON resume',()=>{
  for(const kind of FOUNDRY_KINDS){const s=createGame(board(kind)),o=Object.values(s.obstacles)[0]!,action={type:'booster',item:'hammer',at:o.anchor} as const,r=applyAction(s,action),timing=effectTiming(r.events,s,action);
   expect(stateHash(applyAction(JSON.parse(JSON.stringify(s)),action).state)).toBe(stateHash(r.state));
   for(const [i,e]of r.events.entries())if(e.type==='mechanic'&&['foundry-mail-flight','foundry-spin-flight','foundry-cannon-flight','foundry-domino-tip','foundry-sand-collapse','foundry-bridge-unfold'].includes(e.kind??'')){
    const hit=r.events.findIndex((h,j)=>j>i&&h.type==='hit'&&h.effectId===e.effectId);if(hit<0)continue;
    expect(timing.delays[hit],kind).toBeGreaterThanOrEqual(timing.delays[i]!+foundryTravel(e,s.width));
   }
   const steps=impactOverlays(s,r.state,r.events,timing);expect(steps.length).toBeGreaterThan(0);
  }
 });
 it('gates the new ten introductions by engine version and preserves all older introductions',()=>{
  for(const [i,id]of FOUNDRY_INTRODUCTIONS.entries()){expect(publishedLevel(id,ENGINE_VERSION).foundry?.kind).toBe(FOUNDRY_KINDS[i]);expect(publishedLevel(id,MIXED_RAINBOW_ROCKET_ENGINE_VERSION).foundry).toBeUndefined();}
  expect(publishedLevel(1801,ENGINE_VERSION).circuit?.kind).toBe('crystal');
  for(const p of foundryProfiles()){const recipe=(recipes as Record<string,number[]>)[foundryProfileKey(p)]!;expect(recipe,foundryProfileKey(p)).toBeDefined();expect(validateLevel(foundryCandidate(p,recipe[0]!,ENGINE_VERSION))).toEqual([]);}
 });
 it('replays every archived 1.36 profile without inventory, shuffle or hidden tiles',()=>{
  for(const p of foundryProfiles()){
   const key=foundryProfileKey(p),proof=(proofs as Record<string,{seed:number;actions:Action[]}>)[key]!,level=foundryCandidate(p,proof.seed,GARDEN_FOUNDRY_ENGINE_VERSION),r=replay(level,proof.actions);
   expect(proof.actions.every(a=>a.type==='tap'||a.type==='swap'),key).toBe(true);expect(r.accepted,key).toBe(true);expect(r.state.status,key).toBe('won');expect(r.events.some(e=>e.type==='shuffle'),key).toBe(false);
  }
 },90000);
});

import {describe,it,expect} from 'vitest';
import {ENGINE_VERSION,GARDEN_FOUNDRY_PRESSURE_ENGINE_VERSION,type Special} from '@garden/contracts';
import {createGame,applyAction,actionWithFrames,stateHash} from '@garden/core';
import {publishedLevel} from '../apps/api/src/level-content';
import {prepareRunInitial} from '../apps/api/src/run-initial';
import {startGiftPowers} from '../packages/contracts/src/start-gift';
import {rainbowSelections} from '../apps/client/src/rainbow-selection';
import {effectTiming} from '../apps/client/src/visual-timing';
function closed(powered=false,version=ENGINE_VERSION){
 const base=publishedLevel(2402,version),level=prepareRunInitial({...base,...(powered?{powerRainbow:true}: {})},[],false,base.seed,startGiftPowers(3)).level,s=createGame(level);
 for(const cell of s.cells)if(cell.tile?.kind==='normal')cell.tile={id:cell.tile.id,kind:'glider'};
 return s;
}
describe('rainbow with no normal tiles',()=>{
 for(const powered of [false,true])it(`opens the closed board with ${powered?6:3} distinct direct hits`,()=>{
  const before=closed(powered),at=before.cells.findIndex(c=>c.tile?.kind==='rainbow'),hash=stateHash(before),r=actionWithFrames(before,{type:'tap',at});
  const activation=r.events.find(e=>e.type==='special'&&e.kind==='rainbow')!,hits=r.events.filter(e=>e.type==='hit'&&e.effectId===activation.effectId);
  expect(r.accepted).toBe(true);expect(r.state.status).not.toBe('error');expect(activation.rainbowDirect).toBe(true);
  expect(new Set(hits.map(e=>e.obstacleId))).toHaveLength(powered?6:3);
  expect(Object.keys(r.state.obstacles).length).toBeLessThan(Object.keys(before.obstacles).length);
  const selection=[...rainbowSelections(r.events).values()][0]!;expect(selection.targets.length).toBeGreaterThan(0);expect(selection.replacement).toBeUndefined();
  const timing=effectTiming(r.events,before,{type:'tap',at});expect(Number.isFinite(timing.settleAt)).toBe(true);expect(timing.settleAt).toBeLessThan(30000);
  expect(stateHash(before)).toBe(hash);expect(applyAction(JSON.parse(JSON.stringify(before)),{type:'tap',at}).state).toEqual(r.state);
 });
 it.each(['wind-row','wind-column','bomb','glider','beehive'] as Special[])('keeps the %s partner when there is nothing to convert',partner=>{
  const before=closed(true);before.cells[0]!.tile={id:900,kind:'rainbow'};before.cells[1]!.tile={id:901,kind:partner};before.nextTileId=902;
  const r=applyAction(before,{type:'swap',from:0,to:1}),activation=r.events.find(e=>e.type==='special'&&e.kind?.includes('+'))!;
  expect(r.accepted).toBe(true);expect(r.state.status).not.toBe('error');expect(activation.rainbowDirect).toBe(true);
  const selection=rainbowSelections(r.events).get(r.events.indexOf(activation))!;expect(selection.targets.length).toBeGreaterThan(0);expect(selection.replacement).toBeUndefined();expect(selection.children.size).toBe(0);
  expect(r.events.some(e=>e.type==='special'&&e.kind===partner)).toBe(true);
  const child=r.events.findIndex(e=>e.type==='special'&&e.kind===partner&&e.chainId===activation.effectId),timing=effectTiming(r.events,before,{type:'swap',from:0,to:1});
  expect(child).toBeGreaterThan(0);expect(timing.delays[child]).toBeGreaterThan(timing.delays[r.events.indexOf(activation)]!+2500);
 });
 it('rechecks after an earlier blast removes the originally selected color',()=>{
  const before=closed(true);before.cells[0]!.tile={id:900,kind:'rainbow'};before.cells[1]!.tile={id:901,kind:'normal',color:'berry'};before.cells[2]!.tile={id:902,kind:'bomb'};before.nextTileId=903;
  const r=applyAction(before,{type:'tap',at:2}),activation=r.events.find(e=>e.type==='special'&&e.kind==='rainbow')!;
  expect(r.state.status).not.toBe('error');expect(activation.rainbowDirect).toBe(true);expect(r.events.some(e=>e.type==='hit'&&e.effectId===activation.effectId)).toBe(true);
 });
 it('still selects a real normal color when one is available',()=>{
  const before=closed(true),at=before.cells.findIndex(c=>c.tile?.kind==='rainbow'),normal=before.cells.findIndex((c,i)=>c.tile&&i!==at);
  before.cells[normal]!.tile={id:901,kind:'normal',color:'berry'};before.nextTileId=902;
  const r=applyAction(before,{type:'tap',at}),activation=r.events.find(e=>e.type==='special'&&e.kind==='rainbow')!;
  expect(activation.rainbowDirect).toBeUndefined();expect(r.events.some(e=>e.type==='remove'&&e.kind==='berry'&&e.effectId===activation.effectId)).toBe(true);
 });
 it('retains the previous empty-shot semantics for saved 1.37 runs',()=>{
  const before=closed(true,GARDEN_FOUNDRY_PRESSURE_ENGINE_VERSION),at=before.cells.findIndex(c=>c.tile?.kind==='rainbow'),r=applyAction(before,{type:'tap',at}),activation=r.events.find(e=>e.type==='special'&&e.kind==='rainbow')!;
  expect(activation.rainbowDirect).toBeUndefined();expect(r.events.filter(e=>e.type==='hit'&&e.effectId===activation.effectId)).toEqual([]);
 });
 it('lets the combined glider choose a live target after the direct beams land',()=>{
  const before=closed(true);before.obstacles={};before.goals=[{kind:'crate',count:7,remaining:7}];
  // This synthetic targeting board needs a full rectangle, independent of campaign cutouts.
  before.gravity=Array.from({length:before.width},(_,x)=>Array.from({length:before.height},(_,y)=>y*before.width+x));
  for(const cell of before.cells){cell.exists=true;delete cell.obstacleId;cell.frost=0;cell.tile={id:before.nextTileId++,kind:'seed'};}
  for(const at of [54,55,56,57,58,59,60]){const id='target-'+at;before.obstacles[id]={id,kind:'crate',anchor:at,footprint:[at],hp:1,maxHp:1};before.cells[at]!.tile=null;before.cells[at]!.obstacleId=id;}
  before.cells[0]!.tile={id:before.nextTileId++,kind:'rainbow'};before.cells[1]!.tile={id:before.nextTileId++,kind:'glider'};
  const r=applyAction(before,{type:'swap',from:0,to:1});
  expect(r.accepted).toBe(true);expect(r.state.status).toBe('won');expect(r.events.some(e=>e.kind==='glider-flight'&&e.to===60)).toBe(true);
 });
});

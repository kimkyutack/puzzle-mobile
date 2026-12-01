import {describe,it,expect,vi} from 'vitest';
import sharp from 'sharp';
import {ENGINE_VERSION} from '@garden/contracts';
import {createGame,applyAction} from '@garden/core';
import {WATERWORKS_OBSTACLES,waterworksDebrisFamily} from '../packages/contracts/src/garden-waterworks';
import {waterworksCandidate} from '../packages/content/src/garden-waterworks';
vi.mock('../apps/client/src/assets',()=>({assetImage:(id:string)=>id.startsWith('waterworks-')?{naturalWidth:256,naturalHeight:256}:undefined}));
import {createObstacleDebris,type DebrisPose} from '../apps/client/src/obstacle-debris';
import {createFoundryEffects} from '../apps/client/src/foundry-effects';
import {effectTiming} from '../apps/client/src/visual-timing';
import {foundryTravel} from '../apps/client/src/foundry-timing';
import {impactOverlays,obstacleRefillAt,solidObstacleCells} from '../apps/client/src/impact-overlays';
describe('new raster material and transport animation',()=>{
 it('bursts matching new fragments for every obstacle and releases them afterwards',()=>{
  for(const kind of WATERWORKS_OBSTACLES){let painted:readonly DebrisPose[]=[];const fx=createObstacleDebris({bounds:()=>({x:0,y:0,width:430,height:900}),paint:p=>{painted=p},destroy:()=>{}});
   fx.burst(kind,{x:210,y:440},44,100,450,true,4);fx.update(200);expect(painted.length,kind).toBeGreaterThan(0);expect(painted.every(p=>p.art.startsWith(`waterworks-${waterworksDebrisFamily(kind)}-debris-`)),kind).toBe(true);fx.update(3000);expect(painted).toHaveLength(0);fx.destroy();
  }
 });
 it('keeps the assembled fixed wheel body visible instead of exporting an empty alpha image',async()=>{
  const root='packages/assets/garden-waterworks-v2/runtime';
  for(const id of ['waterworks-wheel-base','waterworks-wheel-solid-base',...WATERWORKS_OBSTACLES.map(k=>'waterworks-'+k+'-0')]){
   const image=sharp(root+'/'+id+'.webp'),meta=await image.metadata(),stats=await image.stats();expect(meta.width,id).toBe(256);expect(meta.height,id).toBe(256);expect(meta.hasAlpha,id).toBe(true);expect(stats.channels[3]!.max,id).toBeGreaterThan(200);expect(stats.channels[3]!.mean,id).toBeGreaterThan(8);
  }
 });
 it('masks solid obstacle cells while retaining intentionally transparent tile covers',()=>{
  const before=createGame(waterworksCandidate({kind:'wheel',layout:'bottom',load:0,intro:true},27539,ENGINE_VERSION));
  const blocked=solidObstacleCells(before);expect(blocked.length).toBeGreaterThan(0);expect(blocked.every(at=>before.cells[at]!.tile===null)).toBe(true);
  const at=before.cells.findIndex(c=>!!c.tile);before.cells[at]!.obstacleId='transparent-vine';expect(solidObstacleCells(before)).not.toContain(at);
 });
 it('keeps tile refill behind the complete obstacle movement instead of the old 330ms timeout',()=>{
  const l=waterworksCandidate({kind:'train',layout:'bottom',load:0,intro:true},27539,ENGINE_VERSION),before=createGame(l),wagon=Object.values(before.obstacles).find(o=>o.kind==='seedling-wagon')!;
  const after={...wagon,anchor:wagon.anchor-1,footprint:[wagon.anchor-1]};
  const events=[{type:'mechanic',kind:'foundry-waterworks-train-couple',from:wagon.anchor,to:after.anchor,cells:after.footprint,effectId:1,obstacleId:wagon.id,obstacleAfter:after},{type:'hit',kind:wagon.kind,cells:after.footprint,effectId:2,obstacleId:wagon.id,obstacleAfter:null}] as import('@garden/contracts').GameEvent[];
  const steps=impactOverlays(before,before,events,{delays:[100,120],settleAt:150});
  const travel=steps.find(s=>s.kind==='obstacle'&&s.motionFrom!==undefined)!;
  expect(travel.kind==='obstacle'&&travel.motionMs).toBe(380);
  const removal=steps.find(s=>s.kind==='obstacle'&&s.id===wagon.id&&s.value===null)!;
  expect(removal.delay).toBeGreaterThanOrEqual(480);expect(obstacleRefillAt(before,steps,150)).toBeGreaterThanOrEqual(480);
  expect(obstacleRefillAt(before,[],150)).toBe(150);
 });
 it('shows an actual moving light sprite before contact and a stronger raster burst for item hits',()=>{
  const level=waterworksCandidate({kind:'lens',layout:'bottom',load:0,intro:true},27539,ENGINE_VERSION),before=createGame(level),o=Object.values(before.obstacles).find(o=>o.kind==='droplet-lens')!,a={type:'booster',item:'hammer',at:o.anchor} as const,r=applyAction(before,a),timing=effectTiming(r.events,before,a),impacts:Parameters<ReturnType<typeof createFoundryEffects>['play']>[5][number][]=[];
  impactOverlays(before,r.state,r.events,timing,i=>impacts.push(i));const frames:DebrisPose[][]=[],impulses:number[]=[];const position=(at:number)=>({x:20+(at%9+.5)*42,y:250+(Math.floor(at/9)+.5)*42});
  const fx=createFoundryEffects({bounds:()=>({x:0,y:0,width:430,height:900}),paint:p=>frames.push([...p]),destroy:()=>{}},{position,cellSize:()=>42,impulse:s=>impulses.push(s)});
  const epoch=performance.now();fx.play(r.events,before,r.state,timing,false,impacts);const i=r.events.findIndex(e=>e.kind==='foundry-waterworks-lens-split'),e=r.events[i]!,middle=epoch+timing.delays[i]!+foundryTravel(e,9)*.5;
  fx.update(middle);expect(frames.flat().some(p=>p.art==='waterworks-droplet-lens-projectile'&&p.alpha!>0)).toBe(true);expect(frames.flat().every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.size>0)).toBe(true);fx.update(epoch+20000);fx.destroy();
 });
});

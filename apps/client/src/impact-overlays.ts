import {foundryTravel} from './foundry-timing';
import type {GameEvent,GameState,Obstacle} from '@garden/contracts';
import type {VisualTiming} from './visual-timing';
import {isBreakableObstacle} from '../../../packages/contracts/src/breakable-obstacles';
import {lightRay} from '../../../packages/game-core/src/garden-puzzles';
import {chapterBadgeChanged} from './chapter-obstacle-art';
import {isFoundryObstacle} from '../../../packages/contracts/src/garden-foundry';
export type ImpactOverlay={delay:number;kind:'obstacle';id:string;value:Obstacle|null;fallFrom?:number;motionFrom?:number;motionMs?:number}|{delay:number;kind:'frost';at:number;value:number};
export type ObstacleImpact={eventIndex:number;delay:number;at:number;kind:Obstacle['kind']|'frost'|'garden-gate';broken:boolean};
function goldRefillOrigins(before:GameState,after:GameState){
 const {width}=after;
 const fresh=new Set(Object.values(after.obstacles).filter(coin=>!before.obstacles[coin.id]).map(coin=>coin.anchor));
 const origins=new Map<number,number>();
 for(const first of fresh){
  if(fresh.has(first-width))continue;
  let inlet=first;
  while(fresh.has(inlet))inlet+=width;
  // A stack of new coins enters above its top cell with its spacing intact.
  const distance=inlet-first;
  for(let at=first;at<inlet;at+=width)origins.set(at,at-distance);
 }
 return origins;
}
/** Damage display follows each authoritative hit; the logical state is never modified. */
export function impactOverlays(before:GameState,after:GameState,events:readonly GameEvent[],timing:Pick<VisualTiming,'delays'|'settleAt'>,onHit?:(impact:ObstacleImpact)=>void):ImpactOverlay[]{
 const steps:ImpactOverlay[]=[];
 const sourceRelease=new Map<string,number>();
 for(const [i,event]of events.entries()){
  const kind=event.kind==='foundry-craft-bee-carry'?'bee-waystation':event.kind==='foundry-craft-lotus-seed'?'lotus-head':event.kind==='foundry-craft-music-bird'?'garden-musicbox':undefined;
  if(!kind)continue;const source=Object.values(before.obstacles).find(o=>o.kind===kind&&o.anchor===event.from);if(source)sourceRelease.set(source.id,Math.max(sourceRelease.get(source.id)??0,timing.delays[i]!+80));
 }

 function reportDamage(eventIndex:number,delay:number,previous:Obstacle|null,value:Obstacle|null){
  if(!onHit||!previous)return;
  const event=events[eventIndex]!;
  if(event.type!=='hit'||event.kind!==previous.kind)return;
  const broken=value?.kind!==previous.kind;
  const shrank=previous.kind==='pipe'&&value!==null&&value.footprint.length<previous.footprint.length;
  const phase=(isFoundryObstacle(previous.kind)&&JSON.stringify(previous.foundry)!==JSON.stringify(value?.foundry)||!!previous.hydro&&JSON.stringify(previous.hydro)!==JSON.stringify(value?.hydro)||!!previous.craft&&JSON.stringify(previous.craft)!==JSON.stringify(value?.craft)||!!previous.landmark&&JSON.stringify(previous.landmark)!==JSON.stringify(value?.landmark));
  if(broken||shrank||phase||value!.hp<previous.hp)onHit({eventIndex,delay,at:event.cells[0]??previous.anchor,kind:previous.kind,broken:broken||shrank||!!value?.foundry?.rubble});
 }
 const oldRay=new Set(lightRay(before)),newRay=new Set(lightRay(after));
 const swarmEffects=new Set(events.flatMap(event=>event.type==='special'&&(event.kind==='glider-flight'||event.kind==='glider')&&event.effectId!==undefined?[event.effectId]:[]));
 for(const [id,old]of Object.entries(before.obstacles)){
  const final=after.obstacles[id];
  // Authored mechanics carry exact per-impact geometry: a retracting pipe can
  // change its anchor several times, and a carousel can move without losing HP.
  let previousDelay=0,travelEnds=0,authoredHits=0,previous:Obstacle|null=old;
  const authored=events.flatMap((event,index)=>{
   if(event.obstacleId!==id||event.obstacleAfter===undefined)return [];
   const phaseGap=(event.kind?.startsWith('foundry-craft-')||event.kind?.startsWith('foundry-landmark-'))?0:old.kind==='pipe'?(event.effectId!==undefined&&swarmEffects.has(event.effectId)?16:220):isBreakableObstacle(old.kind)?85:0;
   const siege=event.kind==='beacon-charge'||event.kind==='bloom-unlock'||event.kind==='canopy-unlock';
   const reseal=event.kind==='chapter-reseal',fall=event.kind==='crate-fall';
   const startsNow=reseal||event.kind==='cart-push';
   const foundry=event.kind?.startsWith('foundry-'),moving=foundry&&event.from!==event.to&&['foundry-cart-roll','foundry-spin-step','foundry-balloon-rise','foundry-waterworks-boat-sail','foundry-waterworks-train-couple','foundry-waterworks-wheel-turn','foundry-waterworks-window-descend','foundry-waterworks-chestnut-roll','foundry-waterworks-ant-carry','foundry-craft-snail-walk','foundry-craft-crane-lift','foundry-craft-print-advance','foundry-craft-fan-push','foundry-landmark-lift-descend'].includes(event.kind!);
   let delay=Math.max(previousDelay+(authoredHits>0?phaseGap:0),travelEnds,startsNow?0:event.type==='mechanic'&&!siege&&!foundry?timing.settleAt:timing.delays[index]!+(event.kind==='foundry-waterworks-water-squeeze'?foundryTravel(event,before.width):0));authoredHits++;
   if(event.obstacleAfter===null)delay=Math.max(delay,sourceRelease.get(id)??0);
   previousDelay=delay;const motionMs=moving?((event.kind?.startsWith('foundry-waterworks-')||event.kind?.startsWith('foundry-craft-')||event.kind?.startsWith('foundry-landmark-'))?foundryTravel(event,before.width):330):0;if(event.type==='mechanic'&&!reseal&&!siege)travelEnds=delay+(foundry?motionMs:fall?220:event.kind==='cart-push'?220:320);
   reportDamage(index,delay,previous,event.obstacleAfter);previous=event.obstacleAfter;
   return [{delay,kind:'obstacle' as const,id,value:event.obstacleAfter,...(fall?{fallFrom:event.from}:{}),...(moving?{motionFrom:event.from,motionMs}:{})}];
  });
  if(authored.length){steps.push(...authored);continue;}
  if(final?.kind===old.kind&&final.hp===old.hp&&final.anchor===old.anchor){
   if(old.kind==='shadow-bud'&&oldRay.has(old.anchor)!==newRay.has(old.anchor)||old.kind==='garden-light'&&before.gardenPuzzle?.lightAt!==after.gardenPuzzle?.lightAt||
    old.detonateAt!==undefined&&before.turn!==after.turn||chapterBadgeChanged(old,final,before,after)){
    steps.push({delay:timing.settleAt,kind:'obstacle',id,value:final});
   }
   continue;
  }
  const hits=events.flatMap((event,index)=>event.type==='hit'&&event.kind===old.kind&&event.cells.includes(old.anchor)?[index]:[]).sort((a,b)=>timing.delays[a]!-timing.delays[b]!);
  if(!hits.length){steps.push({delay:timing.settleAt,kind:'obstacle',id,value:final??null});continue;}
  let hp=old.hp;
  for(const [index,eventIndex]of hits.entries()){
   hp--;
   const delay=timing.delays[eventIndex]!,value=index===hits.length-1?(final??null):hp>0?{...old,hp}:null;
   reportDamage(eventIndex,delay,previous,value);previous=value;
   steps.push({delay,kind:'obstacle',id,value});
  }
 }
 const emerging=new Set(events.flatMap(event=>
  (event.kind==='soil-chip-arrival'||event.kind==='crate-pieces-reveal'||event.kind==='foundry-piece-reveal'||event.kind==='foundry-craft-piece-reveal'||event.kind==='foundry-landmark-reveal'||event.kind==='foundry-waterworks-water-squeeze')&&event.obstacleId?[event.obstacleId]:[]));
 const pieceDelays=new Map<string,number>(),pieces=new Map<string,Obstacle|null>();
 for(const [index,event] of events.entries()){
  const id=event.obstacleId;
  if(!id||!emerging.has(id)||event.obstacleAfter===undefined)continue;
  const delay=Math.max(timing.delays[index]!+(event.kind==='foundry-waterworks-water-squeeze'?foundryTravel(event,before.width):0),(pieceDelays.get(id)??-85)+85);
  reportDamage(index,delay,pieces.get(id)??null,event.obstacleAfter);pieces.set(id,event.obstacleAfter);
  steps.push({delay,kind:'obstacle',id,value:event.obstacleAfter,...(event.kind==='crate-fall'?{fallFrom:event.from}:{})});pieceDelays.set(id,delay);
 }
 for(const [index,event]of events.entries())if(event.kind==='foundry-waterworks-train-exit'){
  const engine=Object.values(before.obstacles).find(o=>o.kind==='seedling-train'&&o.anchor===event.to);
  if(engine)steps.push({delay:timing.delays[index]!,kind:'obstacle',id:engine.id,value:null});
 }
 for(const [index,event]of events.entries())if(event.kind==='roller-roll'&&event.obstacleAfter){
  steps.push({delay:timing.delays[index]!,kind:'obstacle',id:event.obstacleAfter.id,value:null});
 }
 const coinOrigins=after.goldGarden?goldRefillOrigins(before,after):undefined;
 for(const [id,value]of Object.entries(after.obstacles))if(!before.obstacles[id]&&!emerging.has(id)){
  const source=coinOrigins?.get(value.anchor);
  steps.push({delay:timing.settleAt,kind:'obstacle',id,value,...(source!==undefined?{fallFrom:source}:{})});
 }
 if(after.hydro?.kind==='sponge'||after.craft?.kind==='snail'){
  const floors=new Map(before.cells.map((c,at)=>[at,c.frost]));
  for(const [index,event]of events.entries()){
   if(event.kind==='foundry-waterworks-water-squeeze'||event.kind==='foundry-craft-slime-lay')for(const at of event.cells){const value=(floors.get(at)??0)+1;floors.set(at,value);steps.push({delay:timing.delays[index]!+(event.kind==='foundry-craft-slime-lay'?0:foundryTravel(event,before.width)),kind:'frost',at,value});}
   else if(event.type==='hit'&&(event.kind==='water-puddle'||event.kind==='snail-slime'))for(const at of event.cells){const value=Math.max(0,(floors.get(at)??0)-1);floors.set(at,value);onHit?.({eventIndex:index,delay:timing.delays[index]!,at,kind:after.craft?.kind==='snail'?'snail-slime':'water-puddle',broken:value===0});steps.push({delay:timing.delays[index]!,kind:'frost',at,value});}
  }
 }
 for(const [at,old]of before.cells.entries()){
  if(after.hydro?.kind==='sponge'||after.craft?.kind==='snail')continue;
  const final=after.cells[at]?.frost??0;if(old.frost===final)continue;
  const floor=before.foundry?.kind==='cart'?'honey-trail':'frost';
  const hits=events.flatMap((event,index)=>event.type==='hit'&&event.kind===floor&&event.cells.includes(at)?[index]:[]).sort((a,b)=>timing.delays[a]!-timing.delays[b]!);
  if(!hits.length){steps.push({delay:timing.settleAt,kind:'frost',at,value:final});continue;}
  let previous=old.frost;
  for(const [index,eventIndex]of hits.entries()){
   const delay=timing.delays[eventIndex]!,value=index===hits.length-1?final:Math.max(final,old.frost-index-1);
   if(value<previous)onHit?.({eventIndex,delay,at,kind:floor,broken:value===0});
   previous=value;
   steps.push({delay,kind:'frost',at,value});
  }
 }
 // A destroyed producer remains visible through its last actual launch.
 // The refill barrier uses these same delayed removal snapshots.
 for(const step of steps)if(step.kind==='obstacle'&&step.value===null)step.delay=Math.max(step.delay,sourceRelease.get(step.id)??0);
 return steps.sort((a,b)=>a.delay-b.delay);
}

/** Wait for solid geometry to leave, independently of decorative debris. */
export function obstacleRefillAt(before:GameState,steps:readonly ImpactOverlay[],settleAt:number):number{
 const geometry=new Map(Object.entries(before.obstacles));let release=settleAt;
 for(const step of steps){if(step.kind!=='obstacle')continue;const old=geometry.get(step.id),next=step.value;
  if(step.motionFrom!==undefined||old&&(!next||old.footprint.some(at=>!next.footprint.includes(at))))release=Math.max(release,step.delay+(step.motionMs??0));
  if(next)geometry.set(step.id,next);else geometry.delete(step.id);
 }
 return release;
}

/** Vines/ice may cover a real tile; solid machine cells may never show one. */
export function solidObstacleCells(state:GameState):number[]{
 return state.cells.flatMap((cell,at)=>cell.obstacleId&&!cell.tile?[at]:[]);
}

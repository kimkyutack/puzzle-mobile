import {supportsGardenFoundry,supportsGardenFoundryPressure,type GameEvent,type GameState,type LevelDefinition,type Obstacle} from '@garden/contracts';
import {FOUNDRY_KINDS,isFoundryObstacle,type FoundryObstacle} from '../../contracts/src/garden-foundry';

export interface FoundryReaction {
 kind:'spin'|'marble'|'lift'|'domino'|'collapse'|'mail'|'cart'|'bridge'|'cannon'|'bale';
 from:number;
 source:string;
 parent:number;
 group?:string;
 direction?:number;
 path?:number[];
 step?:number;
 target?:string;
}
const clone=<T>(value:T):T=>structuredClone(value);
const pieces=(s:GameState)=>Object.values(s.obstacles).sort((a,b)=>a.anchor-b.anchor||a.id.localeCompare(b.id));
const distance=(s:GameState,a:number,b:number)=>Math.abs(a%s.width-b%s.width)+Math.abs(Math.floor(a/s.width)-Math.floor(b/s.width));
const valid=(s:GameState,at:number)=>Number.isInteger(at)&&!!s.cells[at]?.exists;
const owner=(s:GameState,at:number)=>s.obstacles[s.cells[at]?.obstacleId??''];
const collect=(s:GameState,kind:FoundryObstacle)=>{for(const g of s.goals)if(g.kind===kind)g.remaining=Math.max(0,g.remaining-1);};
function erase(s:GameState,o:Obstacle){for(const at of o.footprint)if(s.cells[at]?.obstacleId===o.id)delete s.cells[at]!.obstacleId;delete s.obstacles[o.id];}
function move(s:GameState,o:Obstacle,to:number,events:GameEvent[],effectId:number,kind:string):boolean{
 const from=o.anchor,delta=to-from,next=o.footprint.map(at=>at+delta),previous=[...o.footprint];
 if(!next.every(at=>valid(s,at)&&(!owner(s,at)||owner(s,at)?.id===o.id)))return false;
 if(previous.some((at,i)=>Math.abs(next[i]!%s.width-at%s.width)+Math.abs(Math.floor(next[i]!/s.width)-Math.floor(at/s.width))!==1))return false;
 const incoming=next.filter(at=>!previous.includes(at)),leaving=previous.filter(at=>!next.includes(at));
 if(incoming.some(at=>s.cells[at]!.tile&&s.cells[at]!.tile!.kind!=='normal'))return false;
 // Displace a normal piece into the vacated cell instead of silently deleting it.
 for(const [i,at]of incoming.entries()){
  const dest=leaving[i]!,tile=s.cells[at]!.tile;
  if(tile&&tile.kind!=='normal')return false;
  if(tile){s.cells[dest]!.tile=tile;events.push({type:'fall',kind:'foundry-displace',cells:[at,dest],from:at,to:dest,effectId});}
  s.cells[at]!.tile=null;
 }
 for(const at of previous)if(s.cells[at]!.obstacleId===o.id)delete s.cells[at]!.obstacleId;
 o.anchor=to;o.footprint=next;for(const at of next)s.cells[at]!.obstacleId=o.id;
 events.push({type:'mechanic',kind,from,to,cells:next,obstacleId:o.id,obstacleAfter:clone(o),effectId});
 return true;
}

export function validateFoundryPiece(level:LevelDefinition,o:Obstacle):string[]{
 if(!isFoundryObstacle(o.kind))return o.foundry?['FOUNDRY_FIELDS']:[];
 if(!supportsGardenFoundry(level.engineVersion)||!level.foundry)return ['FOUNDRY_ENGINE'];
 if(!o.foundry||o.color||o.rule||o.chapter||o.cover||o.contents||o.circuit||o.frontier||o.siege||o.link||o.path||o.seeds||o.endOnly||o.charge!==undefined||o.maxHp>(supportsGardenFoundryPressure(level.engineVersion)?8:6)||o.footprint.length>4)return ['FOUNDRY_FIELDS'];
 const path=o.foundry.path??[];
 if(path.some(at=>!Number.isInteger(at)||!level.shape[at])||new Set(path).size!==path.length)return ['FOUNDRY_PATH'];
 if(path.some((at,i)=>i>0&&Math.abs(at%level.width-path[i-1]!%level.width)+Math.abs(Math.floor(at/level.width)-Math.floor(path[i-1]!/level.width))!==1))return ['FOUNDRY_PATH'];
 if(o.foundry.direction!==undefined&&![0,1,2,3].includes(o.foundry.direction))return ['FOUNDRY_DIRECTION'];
 return [];
}
export function validateFoundryBoard(level:LevelDefinition):string[]{
 if(!level.foundry)return [];
 if(!supportsGardenFoundry(level.engineVersion))return ['FOUNDRY_ENGINE'];
 const balance=level.foundry.balance;
 if(balance&&(!supportsGardenFoundryPressure(level.engineVersion)||typeof balance.intro!=='boolean'||!Number.isInteger(balance.load)||balance.load<0||balance.load>8||!Number.isInteger(balance.bareMoves)||balance.bareMoves<1||balance.bareMoves>98||!Number.isInteger(balance.poweredMoves)||balance.poweredMoves<1||balance.poweredMoves>100))return ['FOUNDRY_BALANCE'];
 if(!FOUNDRY_KINDS.includes(level.foundry.kind)||level.siege||level.frontier||level.circuit||level.devices||level.gardenStage||level.gardenPuzzle||level.journey)return ['FOUNDRY_BOARD'];
 if(level.obstacles.some(o=>!isFoundryObstacle(o.kind)))return ['FOUNDRY_BOARD'];
 return [];
}

/** A shell's last hit exposes the next visible phase; it does not collect it. */
export function prepareFoundryHit(o:Obstacle){
 if(!o.foundry||o.hp>0)return;
 if(o.kind==='sky-basket'){o.foundry.released=true;o.hp=o.maxHp=1;}
 else if(o.kind==='sand-castle'&&!o.foundry.rubble){o.foundry.rubble=true;o.hp=o.maxHp=1;}
}
export function foundryAfterHit(s:GameState,o:Obstacle,effectId:number):FoundryReaction[]{
 if(!o.foundry)return [];
 const meta=o.foundry,base={from:o.anchor,source:o.id,parent:effectId,group:meta.group};
 const result:FoundryReaction[]=[];
 if(o.kind==='acorn-spinner'||o.kind==='compass-cannon'){
  result.push({...base,kind:o.kind==='acorn-spinner'?'spin':'cannon',direction:meta.direction??0});
 }else if(o.kind==='marble-dispenser'){
  meta.progress=(meta.progress??0)+1;result.push({...base,kind:'marble',step:meta.progress});
 }else if(o.kind==='sky-basket'&&meta.released)result.push({...base,kind:'lift'});
 else if(o.kind==='postal-sorter')result.push({...base,kind:'mail'});
 else if(o.kind==='honey-cart'&&o.hp>0)result.push({...base,kind:'cart',path:meta.path});
 if(o.hp<=0){
  if(o.kind==='ceramic-domino'){
   const i=(meta.path??[]).indexOf(o.anchor),to=meta.path?.[i+1];
   const target=to===undefined?undefined:owner(s,to);
   if(target?.kind==='ceramic-domino')result.push({...base,kind:'domino',target:target.id});
  }else if(o.kind==='sand-support'){
   for(const castle of pieces(s).filter(p=>p.kind==='sand-castle'&&p.foundry?.group===meta.group&&!p.foundry?.rubble))result.push({...base,kind:'collapse',target:castle.id});
  }else if(o.kind==='folding-bridge'){
   const next=pieces(s).find(p=>p.id!==o.id&&p.kind==='folding-bridge'&&p.foundry?.group===meta.group);
   if(next)result.push({...base,kind:'bridge',target:next.id});
  }else if(o.kind==='leaf-press')result.push({...base,kind:'bale'});
 }
 return result;
}

type Hit=(id:string,collapse?:true)=>boolean;
export function resolveFoundryReaction(s:GameState,r:FoundryReaction,events:GameEvent[],effectId:number,hit:Hit){
 const emit=(kind:string,to:number,cells=[to],extra:Partial<GameEvent>={})=>events.push({type:'mechanic',kind:'foundry-'+kind,from:r.from,to,cells,effectId,chainId:r.parent,obstacleId:r.source,...extra});
 const bank=()=>pieces(s).filter(o=>o.id!==r.source&&o.kind==='garden-stone');
 const nearest=(targets:Obstacle[])=>targets.sort((a,b)=>distance(s,r.from,a.anchor)-distance(s,r.from,b.anchor)||a.anchor-b.anchor)[0];
 if(r.kind==='spin'||r.kind==='cannon'){
  const direction=r.direction??0,dx=[1,0,-1,0][direction]!,dy=[0,1,0,-1][direction]!;
  let target:Obstacle|undefined;
  for(let n=1;n<Math.max(s.width,s.height);n++){
   const x=r.from%s.width+dx*n,y=Math.floor(r.from/s.width)+dy*n;
   if(x<0||x>=s.width||y<0||y>=s.height)break;
   const o=owner(s,y*s.width+x);if(o&&o.id!==r.source){target=o;break;}
  }
  if(r.kind==='spin'&&!target)target=nearest(bank());
  if(target){emit(r.kind+'-flight',target.anchor);hit(target.id);}
  else emit(r.kind+'-empty',r.from);
  const source=s.obstacles[r.source];
  if(source?.foundry){source.foundry.direction=((r.direction??0)+1)%4 as 0|1|2|3;emit('aim',source.anchor,source.footprint,{obstacleAfter:clone(source)});}
  if(r.kind==='spin'&&source){
   const candidate=r.from+dx+dy*s.width;
   if(valid(s,candidate)&&distance(s,r.from,candidate)===1)move(s,source,candidate,events,effectId,'foundry-spin-step');
  }
  return;
 }
 if(r.kind==='marble'){
  const target=nearest(bank()),to=target?.anchor??r.from;
  emit('marble-catch',to,[to],{step:(r.step??1)%3});
  if((r.step??1)%3===0){
   const row=target?Math.floor(target.anchor/s.width):s.height-1;
   const targets=bank().filter(o=>o.footprint.some(at=>Math.floor(at/s.width)===row));
   emit('marble-drop',to,targets.flatMap(o=>o.footprint));for(const o of targets)hit(o.id);
  }
  return;
 }
 if(r.kind==='lift'){
  const o=s.obstacles[r.source];if(!o)return;
  const to=o.anchor-s.width;
  if(to<0){emit('balloon-collect',o.anchor,o.footprint,{obstacleId:o.id,obstacleAfter:null});erase(s,o);collect(s,'sky-basket');}
  else if(!owner(s,to))move(s,o,to,events,effectId,'foundry-balloon-rise');
  return;
 }
 if(r.kind==='domino'||r.kind==='collapse'||r.kind==='bridge'){
  const target=s.obstacles[r.target??''];if(!target)return;
  emit(r.kind==='domino'?'domino-tip':r.kind==='bridge'?'bridge-unfold':'sand-collapse',target.anchor,target.footprint);
  hit(target.id,r.kind==='collapse'?true:undefined);return;
 }
 if(r.kind==='mail'){
  const targets=pieces(s).filter(o=>o.kind==='garden-mailbox');
  const target=nearest(targets.filter(o=>o.hp===o.maxHp))??nearest(targets);
  if(target){emit('mail-flight',target.anchor);hit(target.id);}return;
 }
 if(r.kind==='cart'){
  const o=s.obstacles[r.source];if(!o)return;
  const path=r.path??[],index=path.indexOf(o.anchor),to=path[index+1];
  if(to===undefined)return;
  const target=o.footprint.map(at=>owner(s,at+to-o.anchor)).find(other=>other&&other.id!==o.id);if(target){emit('cart-bump',target.anchor);hit(target.id);}
  move(s,o,to,events,effectId,'foundry-cart-roll');return;
 }
 if(r.kind==='bale'){
  const target=nearest(bank().filter(o=>o.anchor>=r.from+s.width))??nearest(bank());
  if(target){emit('bale-flight',target.anchor);hit(target.id);}
  const landing=[target?.anchor,target?target.anchor-s.width:undefined,r.from].find(at=>at!==undefined&&valid(s,at)&&!owner(s,at)&&(!s.cells[at]!.tile||s.cells[at]!.tile!.kind==='normal'));
  const cell=landing??s.cells.findIndex(c=>c.exists&&!c.obstacleId&&!c.tile);
  if(cell<0)throw new Error('FOUNDRY_BALE_BLOCKED');
  const old=s.cells[cell]!.tile;
  if(old&&old.kind!=='normal')throw new Error('FOUNDRY_BALE_SPECIAL');
  if(old)events.push({type:'remove',kind:old.color,cells:[cell],effectId});
  const o:Obstacle={id:r.source+'/bale',kind:'leaf-bale',anchor:cell,footprint:[cell],hp:1,maxHp:1,foundry:{group:r.group}};
  s.cells[cell]!.tile=null;s.cells[cell]!.obstacleId=o.id;s.obstacles[o.id]=o;
  emit('piece-reveal',cell,[cell],{from:target?.anchor??r.from,obstacleId:o.id,obstacleAfter:clone(o)});return;
 }
}

/** Released balloons rise through actual vacancies before normal gravity fills them. */
export function settleFoundry(s:GameState,events:GameEvent[]){
 if(!s.foundry)return;
 for(const o of pieces(s)){
  if(o.kind!=='sky-basket'||!o.foundry?.released)continue;
  while(s.obstacles[o.id]){
   const to=o.anchor-s.width,id=++s.effectSequence;
   if(to<0){events.push({type:'mechanic',kind:'foundry-balloon-collect',cells:[o.anchor],from:o.anchor,to:o.anchor,effectId:id,obstacleId:o.id,obstacleAfter:null});erase(s,o);collect(s,'sky-basket');break;}
   if(!valid(s,to)||owner(s,to)||s.cells[to]!.tile)break;
   if(!move(s,o,to,events,id,'foundry-balloon-rise'))break;
  }
 }
}

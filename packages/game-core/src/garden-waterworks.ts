import {supportsGardenWaterworks,type GameState,type LevelDefinition,type Obstacle,type GameEvent} from '@garden/contracts';
import {WATERWORKS_KINDS,isWaterworksObstacle,type WaterworksObstacle,type WaterworksPiece} from '../../contracts/src/garden-waterworks';
export interface WaterworksReaction {kind:'sail'|'train'|'glass'|'lens'|'pearl'|'water'|'wheel'|'window'|'roll'|'ants';source:string;from:number;group:string;parent:number;broken:boolean;step?:number;tier?:number}
const clone=<T>(v:T):T=>structuredClone(v);
const pieces=(s:GameState)=>Object.values(s.obstacles).sort((a,b)=>a.anchor-b.anchor||a.id.localeCompare(b.id));
const owner=(s:GameState,at:number)=>s.obstacles[s.cells[at]?.obstacleId??''];
const distance=(s:GameState,a:number,b:number)=>Math.abs(a%s.width-b%s.width)+Math.abs(Math.floor(a/s.width)-Math.floor(b/s.width));
const same=(s:GameState,group:string)=>pieces(s).filter(o=>o.hydro?.group===group);
function erase(s:GameState,o:Obstacle,events:GameEvent[],effectId:number,parent:number,kind='collect'){
 for(const at of o.footprint)if(s.cells[at]?.obstacleId===o.id)delete s.cells[at]!.obstacleId;
 delete s.obstacles[o.id];for(const goal of s.goals)if(goal.kind===o.kind)goal.remaining=Math.max(0,goal.remaining-1);
 events.push({type:'mechanic',kind:'foundry-waterworks-'+kind,from:o.anchor,to:o.anchor,cells:o.footprint,effectId,chainId:parent,obstacleId:o.id,obstacleAfter:null});
}
/** Atomic displacement conserves normal tiles; it never erases an earned item. */
function relocate(s:GameState,mapping:{o:Obstacle;to:number}[],events:GameEvent[],effectId:number,parent:number,kind:string){
 const previous=mapping.flatMap(m=>m.o.footprint),next=mapping.flatMap(m=>m.o.footprint.map(at=>at+m.to-m.o.anchor));
 if(new Set(next).size!==next.length||next.some(at=>!s.cells[at]?.exists||owner(s,at)&&!mapping.some(m=>m.o.id===owner(s,at)?.id)))return false;
 const incoming=next.filter(at=>!previous.includes(at)),leaving=previous.filter(at=>!next.includes(at));
 if(incoming.some(at=>s.cells[at]!.tile&&s.cells[at]!.tile!.kind!=='normal'))return false;
 for(const [i,at]of incoming.entries()){
  const tile=s.cells[at]!.tile,to=leaving[i]!;
  if(tile){s.cells[to]!.tile=tile;events.push({type:'fall',kind:'foundry-displace',from:at,to,cells:[at,to],effectId});}
  s.cells[at]!.tile=null;
 }
 for(const at of previous)delete s.cells[at]!.obstacleId;
 for(const {o,to}of mapping){const from=o.anchor,delta=to-from;o.anchor=to;o.footprint=o.footprint.map(at=>at+delta);if(kind==='wheel-turn'&&o.hydro?.part){const p=o.hydro.part;p.index=(to% s.width-p.origin%s.width)+(Math.floor(to/s.width)-Math.floor(p.origin/s.width))*p.columns;}for(const at of o.footprint)s.cells[at]!.obstacleId=o.id;
  events.push({type:'mechanic',kind:'foundry-waterworks-'+kind,from,to,cells:o.footprint,effectId,chainId:parent,obstacleId:o.id,obstacleAfter:clone(o)});
 }return true;
}
export function validateWaterworksPiece(level:LevelDefinition,o:Obstacle):string[]{
 if(!isWaterworksObstacle(o.kind))return o.hydro?['WATERWORKS_FIELDS']:[];
 const m=o.hydro;if(!supportsGardenWaterworks(level.engineVersion)||!level.hydro)return ['WATERWORKS_ENGINE'];
 if(!m||!m.group||o.foundry||o.siege||o.frontier||o.circuit||o.chapter||o.rule||o.color||o.cover||o.contents||o.link||o.path||o.seeds||o.endOnly||o.charge!==undefined||o.maxHp>8||o.footprint.length>4)return ['WATERWORKS_FIELDS'];
 if(m.water!==undefined&&(!Number.isInteger(m.water)||m.water<0||m.water>8))return ['WATERWORKS_WATER'];
 if(m.path&&(new Set(m.path).size!==m.path.length||o.kind!=='ice-waterwheel'&&!m.path.includes(o.anchor)||m.path.some((at,i)=>!level.shape[at]||o.kind!=='ice-waterwheel'&&i>0&&distance({width:level.width} as GameState,at,m.path![i-1]!)!==1)))return ['WATERWORKS_PATH'];
 if(m.part){const p=m.part;if(!Number.isInteger(p.index)||p.index<0||p.index>=p.columns*p.rows||![2,3].includes(p.columns)||![3].includes(p.rows))return ['WATERWORKS_PART'];}
 return [];
}
export function validateWaterworksBoard(l:LevelDefinition):string[]{
 if(!l.hydro)return [];
 if(!supportsGardenWaterworks(l.engineVersion))return ['WATERWORKS_ENGINE'];
 if(!WATERWORKS_KINDS.includes(l.hydro.kind)||l.foundry||l.siege||l.frontier||l.circuit||l.devices||l.gardenStage||l.gardenPuzzle||l.journey||l.obstacles.some(o=>!isWaterworksObstacle(o.kind)))return ['WATERWORKS_BOARD'];
 const b=l.hydro.balance;if(b&&(!Number.isInteger(b.load)||b.load<0||b.load>8||typeof b.intro!=='boolean'||![b.bareMoves,b.poweredMoves].every(n=>Number.isInteger(n)&&n>0&&n<=98)))return ['WATERWORKS_BALANCE'];
 return l.obstacles.flatMap(o=>validateWaterworksPiece(l,o));
}
/** Perform visible phase changes before recording the hit snapshot. */
export function waterworksAfterHit(s:GameState,o:Obstacle,parent:number):WaterworksReaction[]{
 const m=o.hydro;if(!m)return [];
 const broken=o.hp<=0,base={source:o.id,from:o.anchor,group:m.group,parent,broken,tier:m.tier};
 const r=(kind:WaterworksReaction['kind'],step?:number)=>[{...base,kind,step}];
 if(o.kind==='paper-boat'){o.hp=o.maxHp=1;return r('sail');}
 if(o.kind==='paper-sluice')return r('sail');
 if(o.kind==='seedling-train'){if(same(s,m.group).some(p=>p.kind==='seedling-wagon'))o.hp=o.maxHp=1;return r('train');}
 if(o.kind==='seedling-wagon')return broken?r('train'):[];
 if(o.kind==='glass-dome'&&broken&&!m.opened&&(!m.part||m.part.index>=m.part.columns)){m.opened=true;o.hp=o.maxHp=1;return r('glass');}
 if(o.kind==='droplet-lens')return r('lens');
 if(o.kind==='pearl-fountain'||o.kind==='pearl-bowl'){m.progress=(m.progress??0)+1;return r('pearl',m.progress);}
 if(o.kind==='sea-sponge'&&(m.water??0)>0){if(broken)o.hp=1;return r('water');}
 if(o.kind==='ice-waterwheel'){if(same(s,m.group).some(p=>p.kind==='ice-paddle'))o.hp=o.maxHp=1;return r('wheel');}
 if(o.kind==='ice-paddle'&&broken)return r('wheel');
 if(o.kind==='window-pane'&&broken)return r('window');
 if(o.kind==='chestnut-burr'&&broken&&!m.opened){m.opened=true;o.hp=o.maxHp=1;return r('roll');}
 if(o.kind==='ant-crossing'){if(same(s,m.group).some(p=>p.kind==='ant-cargo'))o.hp=o.maxHp=1;return r('ants');}
 if(o.kind==='ant-cargo'&&broken)return r('ants');
 return [];
}
type Hit=(id:string)=>boolean;
export function resolveWaterworksReaction(s:GameState,r:WaterworksReaction,events:GameEvent[],effectId:number,hit:Hit){
 const emit=(kind:string,to:number,cells=[to],extra:Partial<GameEvent>={})=>events.push({type:'mechanic',kind:'foundry-waterworks-'+kind,from:r.from,to,cells,effectId,chainId:r.parent,obstacleId:r.source,...extra});
 const group=()=>same(s,r.group),source=()=>s.obstacles[r.source];
 const nearest=(list:Obstacle[])=>list.sort((a,b)=>distance(s,r.from,a.anchor)-distance(s,r.from,b.anchor)||a.anchor-b.anchor);
 if(r.kind==='sail'){
  for(const boat of pieces(s).filter(o=>o.kind==='paper-boat')){
   const path=boat.hydro!.path??[],index=path.indexOf(boat.anchor);let to=boat.anchor;
   for(const at of path.slice(index+1)){const blocker=owner(s,at);if(blocker&&blocker.id!==boat.id)break;if(s.cells[at]?.tile&&s.cells[at]!.tile!.kind!=='normal')break;to=at;}
   if(to!==boat.anchor)relocate(s,[{o:boat,to}],events,effectId,r.parent,'boat-sail');
   if(to===path.at(-1))erase(s,boat,events,effectId,r.parent,'boat-dock');
   else if(source()?.kind==='paper-boat'){const at=path[path.indexOf(to)+1],blocker=at===undefined?undefined:owner(s,at);if(blocker){emit('boat-bump',blocker.anchor);hit(blocker.id);}}
  }return;
 }
 if(r.kind==='train'){
  const engine=group().find(o=>o.kind==='seedling-train');if(!engine)return;
  let wagons=group().filter(o=>o.kind==='seedling-wagon').sort((a,b)=>(a.hydro?.tier??0)-(b.hydro?.tier??0));
  if(source()?.kind==='seedling-train'&&wagons.length){const target=wagons[0]!;emit('train-unload',target.anchor);hit(target.id);wagons=group().filter(o=>o.kind==='seedling-wagon').sort((a,b)=>(a.hydro?.tier??0)-(b.hydro?.tier??0));}
  if(!wagons.length){emit('train-exit',engine.anchor);erase(s,engine,events,effectId,r.parent);return;}
  const path=engine.hydro!.path??[],index=path.indexOf(engine.anchor);
  const mapping=wagons.map((o,i)=>({o,to:path[index+i+1]!})).filter(m=>m.to!==undefined&&m.to!==m.o.anchor);
  if(mapping.length)relocate(s,mapping,events,effectId,r.parent,'train-couple');return;
 }
 if(r.kind==='glass'){emit('glass-open',r.from,[r.from],{obstacleAfter:source()?clone(source()!):null});return;}
 if(r.kind==='lens'){
  const targets=nearest(pieces(s).filter(o=>o.kind==='light-receiver'));
  // Branch while glass remains; the final opening sends one straight volley.
  const selected=r.broken?targets.filter(o=>o.anchor%s.width===r.from%s.width||Math.floor(o.anchor/s.width)===Math.floor(r.from/s.width)).slice(0,3):
   [targets.find(o=>o.anchor%s.width<r.from%s.width)??targets[0],targets.find(o=>o.anchor%s.width>=r.from%s.width&&o.id!==targets[0]?.id)??targets[1]];
  const unique=[...new Map((selected.length?selected:targets.slice(0,3)).filter((o):o is Obstacle=>!!o).map(o=>[o.id,o])).values()];
  for(const target of unique){emit(r.broken?'lens-straight':'lens-split',target.anchor);hit(target.id);}return;
 }
 if(r.kind==='pearl'){
  const origin=source(),tier=origin?.hydro?.tier??(r.tier??0),targets=group().filter(o=>o.kind==='pearl-bowl'&&(o.hydro?.tier??0)>tier).sort((a,b)=>(a.hydro?.tier??0)-(b.hydro?.tier??0)||a.anchor-b.anchor);
  const target=targets[0];if(target){emit('pearl-catch',target.anchor,[target.anchor],{step:(r.step??1)%2});if((r.step??1)%2===0||r.broken){emit('pearl-overflow',target.anchor);hit(target.id);}}return;
 }
 if(r.kind==='water'){
  const sponge=source();if(!sponge||!(sponge.hydro?.water))return;
  // Water is a floor layer. It must never consume the limited matching
  // space, erase an earned item, or create another solid blocker.
  const candidates=s.cells.flatMap((c,at)=>c.exists&&!c.obstacleId&&!c.frost?[at]:[]).sort((a,b)=>distance(s,r.from,a)-distance(s,r.from,b)||a-b);
  const at=candidates[0];if(at===undefined)return;
  sponge.hydro.water--;s.cells[at]!.frost=1;
  emit('water-squeeze',at,[at],{step:1});
  emit('sponge-dry',sponge.anchor,sponge.footprint,{obstacleId:sponge.id,obstacleAfter:clone(sponge)});return;
 }
 if(r.kind==='wheel'){
  const hub=group().find(o=>o.kind==='ice-waterwheel');if(!hub)return;
  const paddles=group().filter(o=>o.kind==='ice-paddle');
  if(source()?.kind==='ice-waterwheel'&&paddles.length){const target=paddles[0]!;emit('wheel-strike',target.anchor);hit(target.id);return;}
  const ring=(hub.hydro!.path??[]).filter(at=>at!==hub.anchor);
  if(hub.hydro!.enclosed){
   // An ice blade is part of a single machine. Its broken cell remains wooden
   // chassis, never a new tile inlet. Reassign all nine cells atomically.
   const origin=hub.anchor-s.width-1,envelope=Array.from({length:9},(_,i)=>origin+Math.floor(i/3)*s.width+i%3);
   const mapping=paddles.map(o=>({o,from:o.anchor,to:ring[(ring.indexOf(o.anchor)+1)%ring.length]!}));
   const bladeCells=new Set(mapping.map(m=>m.to));
   hub.footprint=envelope.filter(at=>!bladeCells.has(at));
   for(const at of hub.footprint)s.cells[at]!.obstacleId=hub.id;
   for(const {o,from,to}of mapping){o.anchor=to;o.footprint=[to];const p=o.hydro!.part!;p.index=(to%s.width-p.origin%s.width)+(Math.floor(to/s.width)-Math.floor(p.origin/s.width))*p.columns;s.cells[to]!.obstacleId=o.id;
    events.push({type:'mechanic',kind:'foundry-waterworks-wheel-turn',from,to,cells:[to],effectId,chainId:r.parent,obstacleId:o.id,obstacleAfter:clone(o)});
   }
   emit('wheel-reserve',hub.anchor,hub.footprint,{obstacleId:hub.id,obstacleAfter:clone(hub)});
  }else if(paddles.length){
   relocate(s,paddles.map(o=>({o,to:ring[(ring.indexOf(o.anchor)+1)%ring.length]!})),events,effectId,r.parent,'wheel-turn');
  }
  if(!paddles.length){hub.hydro!.opened=true;emit('wheel-hub-open',hub.anchor,hub.footprint,{obstacleId:hub.id,obstacleAfter:clone(hub)});}
  return;
 }
 if(r.kind==='window'){
  const panes=group().filter(o=>o.kind==='window-pane'&&o.hydro?.part);if(!panes.length)return;
  const origin=panes[0]!.hydro!.part!.origin,width=panes[0]!.hydro!.part!.columns,bottom=Math.floor(origin/s.width)+2;
  const current=Math.max(...panes.map(o=>Math.floor(o.anchor/s.width))),dy=bottom-current;
  if(dy>0)relocate(s,panes.map(o=>({o,to:o.anchor+dy*s.width})),events,effectId,r.parent,'window-descend');
  void width;return;
 }
 if(r.kind==='roll'){
  const nut=source();if(!nut)return;let to=nut.anchor,target:Obstacle|undefined;
  for(let at=nut.anchor+s.width;at<s.cells.length;at+=s.width){if(!s.cells[at]?.exists)break;const o=owner(s,at);if(o){target=o;break;}if(s.cells[at]!.tile&&s.cells[at]!.tile!.kind!=='normal')break;to=at;}
  if(to!==nut.anchor)relocate(s,[{o:nut,to}],events,effectId,r.parent,'chestnut-roll');
  if(target){emit('chestnut-impact',target.anchor);hit(target.id);}return;
 }
 if(r.kind==='ants'){
  const home=group().find(o=>o.kind==='ant-crossing');if(!home)return;
  const cargo=group().filter(o=>o.kind==='ant-cargo');if(!cargo.length){erase(s,home,events,effectId,r.parent,'ant-home');return;}
  const active=cargo.find(o=>o.hydro?.delivered);
  if(active){if(source()?.kind==='ant-crossing'){emit('ant-work',active.anchor);hit(active.id);}return;}
  const waiting=cargo.sort((a,b)=>(a.hydro?.tier??0)-(b.hydro?.tier??0))[0]!,path=home.hydro!.path??[],preferred=path.at(-1),to=preferred===undefined?undefined:s.cells.flatMap((c,at)=>c.exists&&!c.obstacleId&&(!c.tile||c.tile.kind==='normal')?[at]:[]).sort((a,b)=>distance(s,preferred,a)-distance(s,preferred,b)||a-b)[0];
  if(to!==undefined&&relocate(s,[{o:waiting,to}],events,effectId,r.parent,'ant-carry')){waiting.hydro!.delivered=true;emit('ant-arrive',waiting.anchor,waiting.footprint,{obstacleId:waiting.id,obstacleAfter:clone(waiting)});}return;
 }
}

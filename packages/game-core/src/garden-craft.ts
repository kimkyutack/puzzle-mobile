import {supportsGardenCraft,type GameState,type LevelDefinition,type Obstacle,type GameEvent} from '@garden/contracts';
import {CRAFT_KINDS,isCraftObstacle,type CraftObstacle} from '../../contracts/src/garden-craft';
const clone=<T>(v:T):T=>structuredClone(v);
const group=(s:GameState,g:string)=>Object.values(s.obstacles).filter(o=>o.craft?.group===g).sort((a,b)=>(a.craft?.tier??a.anchor)-(b.craft?.tier??b.anchor)||a.id.localeCompare(b.id));
export const craftFloorKind=(s:Pick<GameState,'craft'|'hydro'|'foundry'>)=>s.craft?.kind==='snail'?'snail-slime':s.hydro?.kind==='sponge'?'water-puddle':s.foundry?.kind==='cart'?'honey-trail':'frost';
export interface CraftReaction {kind:'snail'|'bee'|'apple'|'lotus'|'crane'|'ribbon'|'gear'|'print'|'fan'|'music';source:string;subject:Obstacle['kind'];origin?:number;from:number;group:string;parent:number;broken:boolean;stock?:number;footprint:number[];progress?:number;maxHp:number}
export function validateCraftPiece(l:LevelDefinition,o:Obstacle):string[]{
 if(!isCraftObstacle(o.kind))return o.craft?['CRAFT_FIELDS']:[];
 if(!supportsGardenCraft(l.engineVersion)||!l.craft)return ['CRAFT_ENGINE'];
 const m=o.craft;if(!m||!m.group||o.hydro||o.foundry||o.siege||o.frontier||o.circuit||o.rule||o.chapter||o.cover||o.contents||o.color||o.path||o.endOnly||o.seeds||o.link||o.maxHp>8||o.footprint.length>6)return ['CRAFT_FIELDS'];
 if(m.stock!==undefined&&(!Number.isInteger(m.stock)||m.stock<0||m.stock>8))return ['CRAFT_STOCK'];
 if(m.path&&(new Set(m.path).size!==m.path.length||m.path.some((at,i)=>!l.shape[at]||i>0&&Math.abs(at%l.width-m.path![i-1]!%l.width)+Math.abs(Math.floor(at/l.width)-Math.floor(m.path![i-1]!/l.width))!==1)))return ['CRAFT_PATH'];
 if(m.dock!==undefined&&!l.shape[m.dock])return ['CRAFT_DOCK'];
 return [];
}
export function validateCraftBoard(l:LevelDefinition):string[]{
 if(!l.craft)return [];
 if(!supportsGardenCraft(l.engineVersion)||!CRAFT_KINDS.includes(l.craft.kind))return ['CRAFT_ENGINE'];
 if(l.hydro||l.foundry||l.siege||l.frontier||l.circuit||l.gardenStage||l.gardenPuzzle||l.devices||l.journey||l.obstacles.some(o=>!isCraftObstacle(o.kind)))return ['CRAFT_BOARD'];
 const b=l.craft.balance;if(b&&(!Number.isInteger(b.load)||b.load<0||b.load>8||![b.bareMoves,b.poweredMoves].every(n=>Number.isInteger(n)&&n>0&&n<=98)))return ['CRAFT_BALANCE'];
 return l.obstacles.flatMap(o=>validateCraftPiece(l,o));
}
/** Phase changes precede the authoritative impact snapshot. No conditional colours or four-matches. */
export function craftAfterHit(s:GameState,o:Obstacle,parent:number):CraftReaction[]{
 const m=o.craft;if(!m)return [];
 const producer=group(s,m.group).find(p=>p.kind==='bee-waystation'||p.kind==='lotus-head'||p.kind==='garden-musicbox');
 const broken=o.hp<=0,base={source:o.id,subject:o.kind,origin:producer?.anchor,from:o.anchor,group:m.group,parent,broken,stock:m.stock,footprint:[...o.footprint],progress:m.progress,maxHp:o.maxHp};
 const r=(kind:CraftReaction['kind'])=>[{...base,kind}];
 const pending=(kind:CraftObstacle,filter:(o:Obstacle)=>boolean=()=>true)=>group(s,m.group).some(p=>p.kind===kind&&filter(p));
 if(o.kind==='snail-house'){o.hp=Math.max(1,o.hp);return r('snail');}
 if(o.kind==='snail-leaf')return broken?r('snail'):[];
 if(o.kind==='bee-waystation'){if(pending('honey-cup',p=>(p.craft?.progress??0)<2))o.hp=Math.max(1,o.hp);return r('bee');}
 if(o.kind==='honey-cup'&&(m.progress??0)<2){m.progress=(m.progress??0)+1;o.hp=Math.min(o.maxHp,o.hp+1);m.phase=m.progress===2?'filled':'waiting';return r('bee');}
 if(o.kind==='apple-bough'&&broken&&(m.stock??0)>0){m.stock!--;o.hp=m.stock?o.maxHp:1;m.phase=m.stock?'ready':'open';return r('apple');}
 if(o.kind==='apple-fruit'&&broken)return r('apple');
 if(o.kind==='lotus-head'){if(pending('lotus-planter',p=>p.craft?.phase==='waiting'))o.hp=Math.max(1,o.hp);return r('lotus');}
 if(o.kind==='lotus-planter'&&m.phase==='waiting'){m.phase='ready';o.hp=Math.min(o.maxHp,o.hp+1);return r('lotus');}
 if(o.kind==='lotus-planter'&&m.phase==='ready')m.phase='filled';
 if(o.kind==='magnet-crane'){if(pending('crane-block'))o.hp=Math.max(1,o.hp);return r('crane');}
 if(o.kind==='crane-block'&&broken)return r('crane');
 if(o.kind==='ribbon-spool'){if(pending('ribbon-band'))o.hp=Math.max(1,o.hp);return r('ribbon');}
 if(o.kind==='ribbon-band'&&broken)return r('ribbon');
 if(o.kind==='gear-cluster')return r('gear');
 if(o.kind==='garden-printer'){if(pending('print-sheet'))o.hp=Math.max(1,o.hp);return r('print');}
 if(o.kind==='print-sheet'){m.progress=(m.progress??0)+1;return r('print');}
 if(o.kind==='wind-tunnel'){m.progress=(m.progress??0)+1;if(pending('wind-parcel'))o.hp=Math.max(1,o.hp);return r('fan');}
 if(o.kind==='wind-parcel'&&broken)return r('fan');
 if(o.kind==='garden-musicbox'){if(pending('music-lock',p=>p.craft?.phase!=='open'))o.hp=Math.max(1,o.hp);return r('music');}
 if(o.kind==='music-lock'&&m.phase!=='open'){m.phase='open';o.hp=Math.min(o.maxHp,o.hp+1);return r('music');}
 return [];
}
type Hit=(id:string)=>boolean;
export function resolveCraftReaction(s:GameState,r:CraftReaction,events:GameEvent[],effectId:number,hit:Hit){
 const members=()=>group(s,r.group),source=()=>s.obstacles[r.source];
 const delivered=(kind:string)=>events.some(e=>e.kind==='foundry-craft-'+kind&&e.effectId===r.parent&&e.to===r.from);
 const emit=(kind:string,from:number,to:number,extra:Partial<GameEvent>={})=>events.push({type:'mechanic',kind:'foundry-craft-'+kind,from,to,cells:[to],effectId,chainId:r.parent,obstacleId:r.source,...extra});
 const snapshot=(o:Obstacle,kind='phase')=>emit(kind,o.anchor,o.anchor,{obstacleId:o.id,obstacleAfter:clone(o),cells:[...o.footprint]});
 const collect=(o:Obstacle,kind:string)=>{for(const at of o.footprint)if(s.cells[at]?.obstacleId===o.id)delete s.cells[at]!.obstacleId;delete s.obstacles[o.id];for(const g of s.goals)if(g.kind===o.kind)g.remaining=Math.max(0,g.remaining-1);emit(kind,o.anchor,o.anchor,{obstacleId:o.id,obstacleAfter:null,cells:o.footprint});};
 /** Moves never erase tiles/items. Work pads are occupied before clearing and
  * relocation is resolved before refill. Ordinary displaced tiles are conserved. */
 const move=(mapping:{o:Obstacle;to:number}[],kind:string)=>{
  const old=mapping.flatMap(m=>m.o.footprint),next=mapping.flatMap(m=>m.o.footprint.map(at=>at+m.to-m.o.anchor));
  if(new Set(next).size!==next.length||next.some(at=>!s.cells[at]?.exists||s.cells[at]!.obstacleId&&!mapping.some(m=>m.o.id===s.cells[at]!.obstacleId)))return false;
  const incoming=next.filter(at=>!old.includes(at)),leaving=old.filter(at=>!next.includes(at));if(incoming.some(at=>s.cells[at]!.tile&&s.cells[at]!.tile!.kind!=='normal'))return false;
  for(const [i,at]of incoming.entries()){const tile=s.cells[at]!.tile,to=leaving[i]!;if(tile){s.cells[to]!.tile=tile;events.push({type:'fall',kind:'foundry-displace',from:at,to,cells:[at,to],effectId});}s.cells[at]!.tile=null;}
  for(const at of old)if(mapping.some(m=>m.o.id===s.cells[at]?.obstacleId))delete s.cells[at]!.obstacleId;
  for(const {o,to}of mapping){const from=o.anchor,d=to-from;o.anchor=to;o.footprint=o.footprint.map(at=>at+d);for(const at of o.footprint)s.cells[at]!.obstacleId=o.id;emit(kind,from,to,{obstacleId:o.id,obstacleAfter:clone(o),cells:o.footprint});}
  return true;
 };
 if(r.kind==='snail'){
  const snail=members().find(o=>o.kind==='snail-house');if(!snail)return;const path=snail.craft!.path??[];
  const next=path[path.indexOf(snail.anchor)+1],cover=next===undefined?undefined:s.obstacles[s.cells[next]?.obstacleId??''];
  if(source()?.kind==='snail-house'&&cover?.kind==='snail-leaf'){emit('snail-nudge',snail.anchor,cover.anchor);hit(cover.id);return;}
  for(let step=0;step<path.length;step++){
   const from=snail.anchor,to=path[path.indexOf(from)+1];if(to===undefined){collect(snail,'snail-exit');break;}
   if(s.cells[to]?.obstacleId||!move([{o:snail,to}],'snail-walk'))break;
   snail.craft!.stock=Math.max(0,(snail.craft!.stock??0)-1);s.cells[from]!.frost=1;emit('slime-lay',from,from,{step:1,obstacleId:snail.id});snapshot(snail);
   if(to===path.at(-1)){collect(snail,'snail-exit');break;}
  }return;
 }
 if(r.kind==='bee'){
  const station=members().find(o=>o.kind==='bee-waystation'),direct=source();
  if(r.subject==='honey-cup'){if(station){station.craft!.stock=members().filter(o=>o.kind==='honey-cup').reduce((n,o)=>n+Math.max(0,2-(o.craft?.progress??0)),0);if(!station.craft!.stock)station.craft!.phase='open';snapshot(station);}if(!delivered('bee-carry'))emit('bee-carry',station?.anchor??r.origin??r.from,r.from);return;}
  const cup=members().find(o=>o.kind==='honey-cup'&&(o.craft?.progress??0)<2);if(cup){emit('bee-carry',r.from,cup.anchor);hit(cup.id);}
  return;
 }
 if(r.kind==='apple'){
  // The three visible fruits belong to a reserved six-cell bough; harvesting
  // never creates a tile hole inside the surviving tree structure.
  const bough=source(),to=(s.height-1)*s.width+(r.from%s.width);
  if(r.subject==='apple-bough'){const g=s.goals.find(g=>g.kind==='apple-fruit');if(g)g.remaining=Math.max(0,g.remaining-1);if(bough)snapshot(bough);}
  emit('apple-drop',r.subject==='apple-bough'?r.from+s.width+Math.max(0,(r.stock??1)-1):r.from,to,{step:Math.max(0,(r.stock??1)-1)});emit('apple-arrive',to,to);return;
 }
 if(r.kind==='lotus'){
  const head=members().find(o=>o.kind==='lotus-head'),direct=source();
  if(r.subject==='lotus-planter'){if(head){head.craft!.stock=members().filter(o=>o.kind==='lotus-planter'&&o.craft?.phase==='waiting').length;if(!head.craft!.stock)head.craft!.phase='open';snapshot(head);}if(!delivered('lotus-seed'))emit('lotus-seed',head?.anchor??r.origin??r.from,r.from);return;}
  const bed=members().find(o=>o.kind==='lotus-planter'&&o.craft?.phase==='waiting');if(bed){emit('lotus-seed',r.from,bed.anchor);hit(bed.id);}
  return;
 }
 if(r.kind==='crane'){
  const crane=members().find(o=>o.kind==='magnet-crane');if(!crane)return;const loads=members().filter(o=>o.kind==='crane-block'),active=loads.find(o=>o.craft?.delivered);
  if(active){if(source()?.kind==='magnet-crane'){emit('crane-work',crane.anchor,active.anchor);hit(active.id);}return;}
  const next=loads[0],dock=crane.craft!.dock;if(next&&dock!==undefined&&!s.cells[dock]?.obstacleId){next.craft!.delivered=true;if(move([{o:next,to:dock}],'crane-lift'))snapshot(next,'crane-land');else delete next.craft!.delivered;}
  if(!loads.length){crane.craft!.phase='open';snapshot(crane);}return;
 }
 if(r.kind==='ribbon'){
  const spool=members().find(o=>o.kind==='ribbon-spool');if(!spool)return;
  if(source()?.kind==='ribbon-spool'){const band=members().find(o=>o.kind==='ribbon-band');if(band){emit('ribbon-pull',band.anchor,spool.anchor);hit(band.id);}else{spool.craft!.phase='open';snapshot(spool);}}
  else{emit('ribbon-pull',r.from,spool.anchor);if(!members().some(o=>o.kind==='ribbon-band')){spool.craft!.phase='open';snapshot(spool);}}
  return;
 }
 if(r.kind==='gear'){
  emit('gear-pin',r.from,r.from,{step:r.maxHp-(source()?.hp??0)});
  if(r.broken){const bottom=r.footprint.slice().sort((a,b)=>b-a).slice(0,3).sort((a,b)=>a-b);
   for(const [i,at]of bottom.entries()){if(s.cells[at]!.obstacleId||s.cells[at]!.tile)throw Error('CRAFT_GEAR_OCCUPANCY');const o:Obstacle={id:r.source+'-gear-'+i,kind:'loose-gear',anchor:at,footprint:[at],hp:1,maxHp:1,craft:{group:r.group}};s.obstacles[o.id]=o;s.cells[at]!.obstacleId=o.id;snapshot(o,'piece-reveal');}
  }return;
 }
 if(r.kind==='print'){
  const printer=members().find(o=>o.kind==='garden-printer');
  if(source()?.kind==='garden-printer'){source()!.craft!.progress=(source()!.craft!.progress??0)+1;snapshot(source()!);const sheet=members().find(o=>o.kind==='print-sheet');if(sheet){emit('print-stamp',r.from,sheet.anchor);hit(sheet.id);}return;}
  emit(r.broken?'print-roll':'print-mark',printer?.anchor??r.from,r.from);
  if(r.broken&&printer){const path=printer.craft!.path??[],pages=members().filter(o=>o.kind==='print-sheet').sort((a,b)=>path.indexOf(a.anchor)-path.indexOf(b.anchor));const mapping=pages.map((o,i)=>({o,to:path[i]!})).filter(m=>m.to!==undefined&&m.to!==m.o.anchor);if(mapping.length)move(mapping,'print-advance');}
  return;
 }
 if(r.kind==='fan'){
  const fan=members().find(o=>o.kind==='wind-tunnel');if(!fan)return;const path=fan.craft!.path??[];
  if(source()?.kind==='wind-tunnel'){const last=members().filter(o=>o.kind==='wind-parcel').sort((a,b)=>path.indexOf(b.anchor)-path.indexOf(a.anchor))[0];if(last){emit('fan-blow',fan.anchor,last.anchor);hit(last.id);}return;}
  if(r.broken)emit('fan-exit',r.from,r.from);
  const parcels=members().filter(o=>o.kind==='wind-parcel').sort((a,b)=>path.indexOf(b.anchor)-path.indexOf(a.anchor)),mapping=parcels.map(o=>({o,to:path[path.indexOf(o.anchor)+1]!})).filter(m=>m.to!==undefined);
  if(mapping.length)move(mapping,'fan-push');return;
 }
 if(r.kind==='music'){
  const box=members().find(o=>o.kind==='garden-musicbox'),direct=source();
  if(r.subject==='music-lock'){if(box&&!members().some(o=>o.kind==='music-lock'&&o.craft?.phase!=='open')){box.craft!.phase='open';snapshot(box);}if(!delivered('music-bird'))emit('music-bird',box?.anchor??r.origin??r.from,r.from);return;}
  const lock=members().find(o=>o.kind==='music-lock'&&o.craft?.phase!=='open');if(lock){if(box){box.craft!.progress=(box.craft!.progress??0)+1;snapshot(box);}emit('music-bird',r.from,lock.anchor);hit(lock.id);}
 }
}

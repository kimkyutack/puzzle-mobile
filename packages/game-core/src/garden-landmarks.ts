import {supportsGardenLandmarks,type GameState,type LevelDefinition,type Obstacle,type GameEvent} from '@garden/contracts';
import {LANDMARK_KINDS,isLandmarkObstacle,LANDMARK_PRIMARY,type LandmarkObstacle} from '../../contracts/src/garden-landmarks';
const clone=<T>(v:T):T=>structuredClone(v);
const group=(s:GameState,g:string)=>Object.values(s.obstacles).filter(o=>o.landmark?.group===g).sort((a,b)=>(a.landmark?.tier??0)-(b.landmark?.tier??0)||a.anchor-b.anchor);
const seasons=['season-ice','season-leaf','season-fruit','season-autumn'];
export interface LandmarkReaction {source:string;subject:Obstacle['kind'];from:number;group:string;parent:number;broken:boolean;footprint:number[];stock:number;maxHp:number;tier:number}
export function landmarkFutureCount(o:Obstacle,kind:string){return o.landmark?.stock&&((o.kind==='garden-drawer'&&kind==='tool-model')||(o.kind==='terrarium-bottle'&&kind==='crystal-sprout')||(o.kind==='starlight-airship'&&kind==='airship-cargo'))?o.landmark.stock:0;}
export function validateLandmarkPiece(l:LevelDefinition,o:Obstacle):string[]{
 if(!isLandmarkObstacle(o.kind))return o.landmark?['LANDMARK_FIELDS']:[];
 const m=o.landmark;if(!supportsGardenLandmarks(l.engineVersion)||!l.landmark)return ['LANDMARK_ENGINE'];
 if(!m?.group||o.craft||o.hydro||o.foundry||o.siege||o.frontier||o.circuit||o.rule||o.chapter||o.cover||o.contents||o.color||o.path||o.endOnly||o.seeds||o.link||o.maxHp>8||o.footprint.length>9)return ['LANDMARK_FIELDS'];
 if(m.stock!==undefined&&(!Number.isInteger(m.stock)||m.stock<0||m.stock>3))return ['LANDMARK_STOCK'];
 if(m.frame&&m.frame.some(at=>!l.shape[at])||m.sites&&m.sites.some(at=>!o.footprint.includes(at))||m.path&&m.path.some(at=>!l.shape[at]))return ['LANDMARK_RESERVATION'];
 return [];
}
export function validateLandmarkBoard(l:LevelDefinition):string[]{
 if(!l.landmark)return [];
 if(!supportsGardenLandmarks(l.engineVersion)||!LANDMARK_KINDS.includes(l.landmark.kind))return ['LANDMARK_ENGINE'];
 if(l.craft||l.hydro||l.foundry||l.siege||l.frontier||l.circuit||l.gardenStage||l.gardenPuzzle||l.devices||l.obstacles.some(o=>!isLandmarkObstacle(o.kind))||l.journey&&l.landmark.kind!=='waterfall')return ['LANDMARK_BOARD'];
 const b=l.landmark.balance;if(b&&(!Number.isInteger(b.load)||b.load<0||b.load>8||![b.bareMoves,b.poweredMoves].every(n=>Number.isInteger(n)&&n>0&&n<=98)))return ['LANDMARK_BALANCE'];
 return l.obstacles.flatMap(o=>validateLandmarkPiece(l,o));
}
export function landmarkAfterHit(s:GameState,o:Obstacle,parent:number):LandmarkReaction[]{
 const m=o.landmark;if(!m)return [];
 const peers=group(s,m.group),root=peers.find(p=>p.kind===LANDMARK_PRIMARY[s.landmark!.kind]),pending=(kind:string)=>peers.some(p=>p.kind===kind&&p.id!==o.id||p.kind===kind&&p.hp>0);
 const r:LandmarkReaction={source:o.id,subject:o.kind,from:o.anchor,group:m.group,parent,broken:o.hp===0,footprint:[...o.footprint],stock:m.stock??0,maxHp:o.maxHp,tier:m.tier??0};
 if(o.kind==='turtle-fountain'&&pending('turtle-basin')||o.kind==='sun-reflector'&&pending('shade-cover')||o.kind==='grape-arch'&&pending('grape-limb')||o.kind==='starlight-airship'&&pending('mooring-rope')||o.kind==='season-clock'&&peers.some(p=>seasons.includes(p.kind)))o.hp=Math.max(1,o.hp);
 if(o.kind==='bell-tower'&&o.hp===0&&(m.stock??1)>1){m.stock!--;o.hp=o.maxHp;m.progress=(m.progress??0)+1;}
 if(o.kind==='garden-lift'){o.hp=Math.max(1,o.hp);}
 if(o.kind==='lift-pad'){o.hp=Math.max(1,o.hp);}
 if(o.kind==='terrarium-bottle'){
  if(m.phase!=='open'&&o.hp===0){o.hp=1;m.phase='open';}
  else if(m.phase==='open'&&pending('crystal-sprout'))o.hp=Math.max(1,o.hp);
 }
 // All sources remain hit-able; a hit advances a live connected piece rather than being ignored.
 return [r];
}
export function resolveLandmarkReaction(s:GameState,r:LandmarkReaction,events:GameEvent[],effectId:number,hit:(id:string)=>boolean){
 const members=()=>group(s,r.group),source=()=>s.obstacles[r.source],root=()=>members().find(o=>o.kind===LANDMARK_PRIMARY[s.landmark!.kind]);
 const emit=(kind:string,from:number,to:number,extra:Partial<GameEvent>={})=>events.push({type:'mechanic',kind:'foundry-landmark-'+kind,from,to,cells:[to],effectId,chainId:r.parent,obstacleId:r.source,...extra});
 const snapshot=(o:Obstacle,kind='phase',from=o.anchor)=>emit(kind,from,o.anchor,{obstacleId:o.id,obstacleAfter:clone(o),cells:[...o.footprint]});
 const collect=(o:Obstacle,kind='collect')=>{for(const at of o.footprint)if(s.cells[at]?.obstacleId===o.id)delete s.cells[at]!.obstacleId;delete s.obstacles[o.id];for(const g of s.goals)if(g.kind===o.kind)g.remaining=Math.max(0,g.remaining-1);emit(kind,o.anchor,o.anchor,{obstacleId:o.id,obstacleAfter:null,cells:[...o.footprint]});};
 const reveal=(kind:LandmarkObstacle,at:number,hp:number,tier=0)=>{if(s.cells[at]?.obstacleId||s.cells[at]?.tile)throw Error('LANDMARK_REVEAL_OCCUPANCY');const o:Obstacle={id:r.source+'-'+kind+'-'+at,kind,anchor:at,footprint:[at],hp,maxHp:hp,landmark:{group:r.group,tier}};s.obstacles[o.id]=o;s.cells[at]!.obstacleId=o.id;snapshot(o,'reveal');return o;};
 const release=(o:Obstacle,cells:number[],kind:string)=>{for(const at of cells){delete s.cells[at]!.obstacleId;o.footprint=o.footprint.filter(i=>i!==at);}o.anchor=o.footprint[0]!;snapshot(o,kind);};
 const attack=(o:Obstacle|undefined,kind:string,from=r.from)=>{if(o){emit(kind,from,o.anchor,{obstacleId:o.id});hit(o.id);}};
 const primary=root(),direct=source(),m=primary?.landmark;
 const centerAt=(o:Obstacle)=>{const cells=o.landmark?.frame??o.footprint,xs=cells.map(i=>i%s.width),ys=cells.map(i=>Math.floor(i/s.width));return Math.floor((Math.min(...ys)+Math.max(...ys))/2)*s.width+Math.floor((Math.min(...xs)+Math.max(...xs))/2);};
 if(s.landmark!.kind==='turtle'){
  if(r.subject==='turtle-fountain')attack(members().find(o=>o.kind==='turtle-basin'),'water-connect');
  else if(r.subject==='turtle-basin'&&r.broken&&primary){m!.progress=(m!.progress??0)+1;emit('water-connect',r.from,centerAt(primary));snapshot(primary,'shell-lift');}return;
 }
 if(s.landmark!.kind==='bells'){
  if(r.subject==='bell-tower'&&r.broken){emit('bell-drop',r.from,r.from+s.width*2,{step:r.stock});const row=Math.floor(r.from/s.width)+2;for(const o of Object.values(s.obstacles).filter(o=>o.id!==r.source&&o.footprint.some(at=>Math.floor(at/s.width)===row)))attack(o,'bell-ring',r.from+s.width*2);if(direct)snapshot(direct);}
  if(r.subject==='bell-brace'&&r.broken&&primary){emit('brace-release',r.from,primary.anchor);hit(primary.id);}return;
 }
 if(s.landmark!.kind==='lift'){
  if(!primary)return;const stage=m!.progress??0,path=m!.path??[],targets=members().filter(o=>o.kind==='lift-stone'&&o.landmark?.tier===stage+1);
  if(r.subject==='garden-lift'||r.subject==='lift-pad'){if(targets.length){attack(targets[0],'lift-work',primary.anchor);return;}}
  if(members().some(o=>o.kind==='lift-stone'&&o.landmark?.tier===stage+1))return;
  const next=path[stage+1];if(next===undefined){collect(primary,'lift-exit');return;}
  const dest=primary.footprint.map(at=>at+next-primary.anchor),pads=members().filter(o=>o.kind==='lift-pad'&&o.landmark?.tier===stage+1);
  if(dest.some(at=>!s.cells[at]?.exists||s.cells[at]!.tile||s.cells[at]!.obstacleId&&!pads.some(p=>p.id===s.cells[at]!.obstacleId)))throw Error('LANDMARK_LIFT_RESERVATION');
  for(const p of pads)collect(p,'pad-fold');const from=primary.anchor;for(const at of primary.footprint)delete s.cells[at]!.obstacleId;primary.anchor=next;primary.footprint=dest;m!.progress=stage+1;m!.frame=[...dest];for(const at of dest)s.cells[at]!.obstacleId=primary.id;snapshot(primary,'lift-descend',from);return;
 }
 if(s.landmark!.kind==='solar'){
  if(r.subject==='sun-reflector'){if(primary)snapshot(primary,'panel-unfold');attack(members().find(o=>o.kind==='shade-cover'),'sun-flight');}else if(r.broken&&primary){m!.progress=(m!.progress??0)+1;emit('shade-peel',r.from,primary.anchor);snapshot(primary);}return;
 }
 if(s.landmark!.kind==='arch'){
  if(r.subject==='grape-arch')attack(members().find(o=>o.kind==='grape-limb'),'vine-pull');
  else if(r.subject==='grape-limb'&&r.broken&&primary){m!.progress=(m!.progress??0)+1;const releasable=primary.footprint.filter(at=>Math.floor(at/s.width)>Math.floor(m!.frame![0]!/s.width));if(releasable.length){const at=releasable.at(-1)!;emit('arch-collapse',primary.anchor,at);release(primary,[at],'arch-open');}else snapshot(primary);}return;
 }
 if(s.landmark!.kind==='drawer'){
  if(r.subject==='garden-drawer'){if(direct){direct.landmark!.progress=(direct.landmark!.progress??0)+1;snapshot(direct,'drawer-slide');}else if(r.broken){emit('drawer-fold',r.from,r.from+s.width);const sites=[r.footprint.at(-1)!,r.footprint.at(-3)!];for(const at of sites)reveal('tool-model',at,Math.max(1,Math.ceil(r.maxHp/2)));}}return;
 }
 if(s.landmark!.kind==='waterfall'){
  if(r.subject==='waterfall-cliff'){emit('waterfall-pour',r.from,r.from+s.width*2);if(s.journey?.next){const next=s.journey.next,cap=next.obstacles.find(o=>o.kind==='river-cap');if(cap){next.obstacles=next.obstacles.filter(o=>o.id!==cap.id);next.goals=next.goals.map(g=>g.kind==='river-cap'?{...g,count:g.count-1,remaining:g.remaining-1}:g).filter(g=>g.count>0);}}}
  else if(r.broken&&primary)attack(primary,'dam-release');return;
 }
 if(s.landmark!.kind==='bottle'){
  if(r.subject==='terrarium-bottle'&&direct&&direct.landmark!.phase==='open'&&(direct.landmark!.stock??0)>0){const sites=direct.landmark!.sites!;direct.landmark!.stock=0;release(direct,sites,'bottle-open');for(const at of sites)reveal('crystal-sprout',at,Math.max(1,r.maxHp));emit('shelf-descend',r.from,sites[0]!);}
  else if(r.subject==='terrarium-bottle'&&m?.phase==='open')attack(members().find(o=>o.kind==='crystal-sprout'),'bottle-tap');return;
 }
 if(s.landmark!.kind==='airship'){
  if(r.subject==='starlight-airship')attack(members().find(o=>o.kind==='mooring-rope'),'rope-pull');
  else if(r.subject==='mooring-rope'&&r.broken&&primary){m!.progress=(m!.progress??0)+1;snapshot(primary,'airship-rise');if(!members().some(o=>o.kind==='mooring-rope')){const sites=m!.sites!,hp=Math.max(1,Math.ceil(primary.maxHp/2)),origin=primary.anchor;collect(primary,'airship-exit');for(const at of sites){emit('cargo-lower',origin,at,{obstacleId:primary.id});reveal('airship-cargo',at,hp);}}}return;
 }
 if(s.landmark!.kind==='clock'){
  if(r.subject==='season-clock')attack(members().find(o=>seasons.includes(o.kind)),'clock-work');
  else if(seasons.includes(r.subject)&&r.broken&&primary&&!members().some(o=>o.kind===r.subject)&&!m!.completed?.includes(r.subject as LandmarkObstacle)){(m!.completed??=[]).push(r.subject as LandmarkObstacle);m!.progress=m!.completed!.length;emit('season-release',centerAt(primary),r.from);snapshot(primary,'clock-open');}return;
 }
}

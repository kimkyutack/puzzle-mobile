import {COLORS,type LevelDefinition,type Obstacle,type Goal,type Tile} from '@garden/contracts';
import type {FoundryKind,FoundryObstacle} from '../../contracts/src/garden-foundry';
import {foundrySlot,foundryCopy,type FoundryLayout} from './garden-foundry';
import {unsuppliedTileCells} from './refill-corridors';
import {withCampaignMoveBudget} from './campaign-moves';
import recipes from './foundry-pressure-recipes.json';

export const FOUNDRY_PRESSURE_VERSION='foundry-pressure-2026.11.26-v2';
export interface FoundryPressureProfile {kind:FoundryKind;layout:FoundryLayout;load:number;intro:boolean}
const rank={normal:0,hard:1,super:2} as const;
export function foundryPressureProfile(id:number,difficulty:LevelDefinition['difficulty']):FoundryPressureProfile|undefined{
 const slot=foundrySlot(id);if(!slot)return;
 const base=id<3000?1:id<5000?2:id<8000?3:id<12000?4:id<16000?5:6;
 return {kind:slot.kind,layout:slot.layout,load:slot.intro?base-1:base+rank[difficulty],intro:slot.intro};
}
export const foundryPressureKey=(p:FoundryPressureProfile)=>`${p.kind}/${p.layout}/${p.load}/${Number(p.intro)}`;
export function foundryPressureProfiles(grade:(id:number)=>LevelDefinition['difficulty']){
 const profiles=new Map<string,FoundryPressureProfile>();
 for(let id=1901;id<=20000;id++){if(!foundrySlot(id))continue;const p=foundryPressureProfile(id,grade(id))!;profiles.set(foundryPressureKey(p),p);}
 return [...profiles.values()];
}
/** Same three-match rules. Growth is authored into population, visible layers and separate targets. */
export function foundryPressureCandidate(p:FoundryPressureProfile,seed:number,engineVersion:string):LevelDefinition{
 const width=9,at=(x:number,y:number)=>y*9+x,shape=Array<boolean>(81).fill(true),load=p.load;
 const obstacles:Obstacle[]=[],occupied=new Set<number>(),frost:Record<number,number>={};
 const add=(kind:FoundryObstacle,cells:number[],hp:number,meta:NonNullable<Obstacle['foundry']>={})=>{
  if(cells.some(at=>!shape[at]||occupied.has(at)))throw Error('FOUNDRY_PRESSURE_OVERLAP');
  for(const at of cells)occupied.add(at);
  const o:Obstacle={id:`pressure-${kind}-${cells[0]}`,kind,anchor:cells[0]!,footprint:cells,hp,maxHp:hp,foundry:meta};obstacles.push(o);return o;
 };
 const corner=p.layout.startsWith('corner-'),entry=new Set<number>();
 if(corner){const left=p.layout==='corner-left',x=left?0:6;for(let dx=0;dx<3;dx++)entry.add(at(x+dx,2));for(let y=0;y<2;y++)entry.add(at(left?3:5,y));}
 const hpAt=(cell:number)=>entry.has(cell)?1:p.intro?1+Number(cell%3===0):Math.min(8,(load===0?2:load===1?3+Number(cell%2===0):load===2?3+Number(cell%4!==0):load===3?4:load===4?4+Number(cell%4===0):load===5?4+Number(cell%2===0):load===6?4+Number(cell%4!==0):load===7?5:5+Number(cell%4===0))+Number(['sand','post','press'].includes(p.kind))+Number(corner)+Number(p.kind==='spinner'&&p.layout==='sides'&&load>=5)*2);
 const chainedHp=(cell:number)=>entry.has(cell)?1:p.intro?hpAt(cell):Math.min(8,4+Math.floor((load-1)/4)+Number(cell%4<(load-1)%4)+Number(corner));
 const bank:number[]=[],spread=Math.floor((load+1)/2);
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  const chosen=p.layout==='top'?y<Math.min(7,3+spread)&&x>0&&x<8:p.layout==='bottom'?y>=Math.max(2,5-spread):
   p.layout==='sides'?(x<Math.min(3,2+Math.floor(load/2))||x>=9-Math.min(3,2+Math.floor(load/2)))&&y>0:
   p.layout==='center'?x>=(load>=2?1:2)&&x<=(load>=2?7:6)&&y>=(load>=2?1:2)&&y<=(load>=4?8:load>=2?7:6):
   p.layout==='corner-left'?!(x<3&&y<2):p.layout==='corner-right'?!(x>=6&&y<2):
   p.layout==='steps'?y>1&&x<Math.min(9,y+spread):
   (y>=4-Math.floor(load/4)&&y<=4&&x>0&&x<8)||(x>=4&&x<=4+Math.floor(load/4))||y>5&&(x<2||x>6);
  if(chosen)bank.push(at(x,y));
 }
 const square=(a:number)=>[a,a+1,a+9,a+10];
 const primary=corner?at(p.layout==='corner-left'?1:6,3):p.layout==='top'?at(4,Math.min(6,3+spread)):p.layout==='center'?at(p.kind==='cannon'?4:1,0):at(3,Math.max(1,4-spread));
 const sourceKinds:Partial<Record<FoundryKind,FoundryObstacle>>={spinner:'acorn-spinner',marbles:'marble-dispenser',balloon:'sky-basket',post:'postal-sorter',cart:'honey-cart',cannon:'compass-cannon',press:'leaf-press'};
 if(sourceKinds[p.kind]){
  const count=p.intro?1:p.kind==='cart'?Math.min(3,1+Math.ceil(load/3)):Math.min(p.kind==='spinner'?4:p.kind==='balloon'?5:p.kind==='marbles'?2:3,1+Math.ceil(load/2));
  const anchors=[primary,...[at(1,2),at(6,2),at(1,6),at(6,6),at(3,5),at(3,1),at(5,5),at(1,0),at(6,0),at(3,7)]];
  let placed=0;
  for(const proposed of p.kind==='cart'?[at(1,3),at(1,5),at(1,7)]:anchors){
   if(placed>=count)break;
   const cells=p.kind==='cart'?[proposed,proposed+1]:p.kind==='balloon'?[proposed,proposed+9]:p.kind==='spinner'?[proposed]:square(proposed);
   if(cells.some(i=>!shape[i]||occupied.has(i)||entry.has(i)||corner&&(p.layout==='corner-left'?i%9<3:i%9>=6)&&i<18))continue;
   const path=p.kind==='cart'?Array.from({length:6},(_,i)=>proposed+i):undefined;
   add(sourceKinds[p.kind]!,cells,p.kind==='balloon'?2:p.kind==='cart'?6:Math.min(6,p.intro?4:4+Math.floor(load/2)),{group:`source-${placed}`,...(path?{path}:{}),...(['spinner','cannon'].includes(p.kind)?{direction:0 as const}:{})});
   if(path)for(const cell of [...path,path.at(-1)!+1])frost[cell]=p.intro?1:Math.min(4,2+Math.floor(load/3));
   placed++;
  }
  if(placed!==count)throw Error('FOUNDRY_PRESSURE_SOURCE_SPACE');
 }
 if(p.kind==='domino'){
  const remaining=new Set(bank);
  while(remaining.size){const path=[Math.min(...remaining)];remaining.delete(path[0]!);
   while(path.length<5){const from=path.at(-1)!,next=[from+1,from+9,from-1,from-9].find(to=>remaining.has(to)&&Math.abs(to%9-from%9)+Math.abs(Math.floor(to/9)-Math.floor(from/9))===1);if(next===undefined)break;path.push(next);remaining.delete(next);}
   for(const cell of path)add('ceramic-domino',[cell],chainedHp(cell),{group:'domino-'+path[0],path});
  }
 }else if(p.kind==='sand'){
  for(let x=0;x<9;x++){const column=bank.filter(i=>i%9===x);
   const groupSize=load>=4?2:3;
   for(let start=0;start<column.length;start+=groupSize){const cells=column.slice(start,start+groupSize),support=corner?cells[0]!:cells.at(-1)!,group='sand-'+support;
    add('sand-support',[support],hpAt(support),{group});for(const cell of cells.filter(i=>i!==support))add('sand-castle',[cell],hpAt(cell),{group});
   }
  }
 }else if(p.kind==='bridge'){
  for(const cell of bank)add('folding-bridge',[cell],chainedHp(cell),{group:`bridge-${Math.floor(cell/9)}-${Math.floor(cell%9/3)}`});
 }else for(const cell of bank)if(!occupied.has(cell))add(p.kind==='post'?'garden-mailbox':'garden-stone',[cell],hpAt(cell),{group:'bank'});
 // The cart has exactly enough travel charges. Its lane has light blockers;
 // the surrounding bank takes the campaign layers instead of stopping the cart in place.
 if(p.kind==='cart')for(const o of obstacles)if(o.kind==='garden-stone'&&frost[o.anchor])o.hp=o.maxHp=1;
 const template=():LevelDefinition=>({id:1901,version:FOUNDRY_PRESSURE_VERSION,engineVersion,width,height:9,shape,seed,colors:[...COLORS.slice(0,5)],moves:100,difficulty:'normal',obstacles,goals:[],...(p.kind==='cart'?{frost}:{}),foundry:{kind:p.kind,layout:p.layout}});
 // An initially sealed pocket is another visible blocker, never a hidden tile source.
 for(const cell of unsuppliedTileCells(template()))add('garden-stone',[cell],hpAt(cell),{group:'bank'});
 const frontier=new Set<number>();
 if(!p.intro){
  const open=new Set(shape.flatMap((exists,i)=>exists&&!occupied.has(i)?[i]:[]));
  for(const o of obstacles)if(o.footprint.length===1&&!Object.values(sourceKinds).includes(o.kind as FoundryObstacle)){
   const chained=p.kind==='domino'||p.kind==='bridge';if(chained&&!(p.layout==='center'&&load>=2))continue;
   const i=o.anchor,neighbors=[i-9,i+9,...(i%9?[i-1]:[]),...(i%9<8?[i+1]:[])];
   if(neighbors.some(n=>open.has(n))){frontier.add(i);o.hp=o.maxHp=Math.min(o.hp,(i%9+Math.floor(i/9))%2?2:1);}
  }
 }
 // Replacing several bank cells with one machine must not reduce campaign
 // pressure. Preserve the easy entry, and add the missing layers deeper inside.
 if(!p.intro&&load>1){
  const previous=foundryPressureCandidate({...p,load:load-1},seed,engineVersion);
  const hits=(list:Obstacle[],floor:Record<number,number>)=>list.reduce((n,o)=>n+o.hp,0)+Object.values(floor).reduce((n,h)=>n+h,0);
  let missing=hits(previous.obstacles,previous.frost??{})+Math.max(1,Math.floor(occupied.size/18))-hits(obstacles,frost);
  const durable=obstacles.filter(o=>o.footprint.length===1&&!Object.values(sourceKinds).includes(o.kind as FoundryObstacle)&&!entry.has(o.anchor)&&!frontier.has(o.anchor)&&!(p.kind==='cart'&&frost[o.anchor]));
  while(missing>0){let changed=false;for(const o of durable)if(o.hp<8){o.hp++;o.maxHp=o.hp;missing--;changed=true;if(!missing)break;}if(!changed)throw Error('FOUNDRY_PRESSURE_LAYER_CAPACITY');}
 }
 for(const o of obstacles)if(o.kind==='compass-cannon'||o.kind==='acorn-spinner'){
  const direction=[0,1,2,3].find(dir=>{for(let n=1;n<9;n++){const x=o.anchor%9+[1,0,-1,0][dir]!*n,y=Math.floor(o.anchor/9)+[0,1,0,-1][dir]!*n;if(x<0||x>8||y<0||y>8)break;if(obstacles.some(other=>other.id!==o.id&&other.footprint.includes(at(x,y))))return true;}return false;});
  if(direction===undefined&&o.kind==='compass-cannon')throw Error('FOUNDRY_PRESSURE_CANNON_RAY');
  o.foundry!.direction=(direction??0) as 0|1|2|3;
 }
 const counts=new Map<Goal['kind'],number>();for(const o of obstacles)counts.set(o.kind,(counts.get(o.kind)??0)+1);
 if(p.kind==='press')counts.set('leaf-bale',obstacles.filter(o=>o.kind==='leaf-press').length);
 if(p.kind==='cart')counts.set('honey-trail',Object.values(frost).reduce((a,b)=>a+b,0));
 const level=template();level.goals=[...counts].map(([kind,count])=>({kind,count,remaining:count}));
 // Compact openings need frequent ordinary triples. Difficulty lives in the
 // bank, not in running out of matches before its first cells can open.
 const free=81-occupied.size;
 level.colors=[...COLORS.slice(0,corner?(p.kind==='cart'||load>=3?4:3):free<=32?4:5)];
 if(corner){const initial=Array<Tile|null>(81).fill(null),x=p.layout==='corner-left'?0:6;
  for(const [i,color]of [COLORS[1],COLORS[0],COLORS[2],COLORS[0],COLORS[1],COLORS[0]].entries())initial[at(x+i%3,Math.floor(i/3))]={id:i+1,kind:'normal',color};
  level.initial=initial;
 }
 return level;
}
export interface FoundryPressureRecipe {seed:number;bare:number;powered:number}
export function foundryPressureDefinition(source:LevelDefinition,p:FoundryPressureProfile,recipe:FoundryPressureRecipe):LevelDefinition{
 const board=foundryPressureCandidate(p,recipe.seed,source.engineVersion),[name,hint]=foundryCopy[p.kind];
 return withCampaignMoveBudget({...board,id:source.id,approved:true,difficulty:p.intro?'normal':source.difficulty,
  moves:20,foundry:{...board.foundry!,balance:{load:p.load,intro:p.intro,bareMoves:recipe.bare,poweredMoves:recipe.powered}},campaign:{...source.campaign!,beat:p.intro?'introduction':source.campaign!.beat},strategy:{id:'foundry-pressure/'+foundryPressureKey(p),name,hint}});
}
export function pressuredFoundryLevel(source:LevelDefinition):LevelDefinition{
 const p=foundryPressureProfile(source.id,source.difficulty);if(!p)return source;
 const recipe=(recipes as Record<string,FoundryPressureRecipe>)[foundryPressureKey(p)];if(!recipe)throw Error('LEVEL_CONTENT_PENDING');
 return foundryPressureDefinition(source,p,recipe);
}

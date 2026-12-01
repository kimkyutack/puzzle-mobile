import {COLORS,ENGINE_VERSION,type LevelDefinition,type Obstacle,type Goal} from '@garden/contracts';
import {LANDMARK_PRIMARY} from '../../contracts/src/garden-landmarks';
import {topologyRouteCopy} from '../../contracts/src/topology-copy';
import {landmarkCandidate} from './garden-landmarks';
import {landmarkFutureCount} from '../../game-core/src/garden-landmarks';
import {craftCandidate} from './garden-craft';
import {waterworksCandidate} from './garden-waterworks';
import {foundryPressureCandidate} from './foundry-pressure';
import {unsuppliedTileCells} from './refill-corridors';
import {withCampaignMoveBudget} from './campaign-moves';
import recipes from './strategic-topology-recipes.json';

export const STRATEGIC_TOPOLOGY_VERSION='strategic-topology-v1';
export const TOPOLOGY_FORMS=['entry-gate','linked-courts','upper-lock'] as const;
export type TopologyForm=typeof TOPOLOGY_FORMS[number];
export interface TopologyProfile {family:'landmark'|'craft'|'waterworks'|'foundry';kind:string;load:number;form:TopologyForm}
const layouts=['top','bottom','sides','center','corner-left','corner-right','steps','rooms'] as const;
const hash=(s:string)=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17);
export const topologyKey=(p:TopologyProfile)=>`${p.family}/${p.kind}/${p.load}/${p.form}`;
export function topologyProfile(l:LevelDefinition):TopologyProfile|undefined{
 if(l.engineVersion!==ENGINE_VERSION||l.goldGarden||l.tutorial)return;
 const family=l.landmark?'landmark':l.craft?'craft':l.hydro?'waterworks':l.foundry?'foundry':undefined;
 const board=l.landmark??l.craft??l.hydro??l.foundry;
 if(!family||!board?.balance||board.balance.intro)return;
 const load=Math.min(8,Math.max(2,Math.ceil(board.balance.load/2)*2));
 // Returning slots must not lock one mechanic to one geometry forever.
 const variant=(Math.floor(l.id/100)+Math.floor(l.id/10)+l.id%10+hash(board.kind))%3;
 return {family,kind:board.kind,load,form:TOPOLOGY_FORMS[variant]!};
}
const craftPrimary:Record<string,string>={snail:'snail-house',bees:'bee-waystation',apple:'apple-bough',lotus:'lotus-head',crane:'magnet-crane',ribbon:'ribbon-spool',gears:'gear-cluster',printer:'garden-printer',fan:'wind-tunnel',music:'garden-musicbox'};
const hydroPrimary:Record<string,string>={boat:'paper-boat',train:'seedling-train',dome:'glass-dome',lens:'droplet-lens',pearl:'pearl-fountain',sponge:'sea-sponge',wheel:'ice-waterwheel',window:'window-pane',chestnut:'chestnut-burr',ants:'ant-crossing'};
const foundryPrimary:Record<string,string>={spinner:'acorn-spinner',marbles:'marble-dispenser',balloon:'sky-basket',domino:'ceramic-domino',sand:'sand-support',post:'postal-sorter',cart:'honey-cart',bridge:'folding-bridge',cannon:'compass-cannon',press:'leaf-press'};
function source(p:TopologyProfile,seed:number):LevelDefinition{
 const form=TOPOLOGY_FORMS.indexOf(p.form),n=hash(p.kind);
 const layout=layouts[(n+form*3)%layouts.length]!;
 // All roots, revealed contents, reserved machinery and mechanical paths are
 // authored by their original mode. Geometry editing never moves half a machine.
 if(p.family==='landmark')return landmarkCandidate({kind:p.kind as never,layout,load:p.load,intro:false},seed,ENGINE_VERSION);
 if(p.family==='craft')return craftCandidate({kind:p.kind as never,layout,load:p.load,intro:false},seed,ENGINE_VERSION);
 if(p.family==='waterworks')return waterworksCandidate({kind:p.kind as never,layout,load:p.load,intro:false},seed,ENGINE_VERSION);
 return foundryPressureCandidate({kind:p.kind as never,layout,load:p.load,intro:false},seed,ENGINE_VERSION);
}
const distance=(a:number,b:number)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
function shapeArea(base:LevelDefinition,p:TopologyProfile,second=false):LevelDefinition{
 const l=structuredClone(base),n=hash(p.kind),form=(TOPOLOGY_FORMS.indexOf(p.form)+Number(second))%3;
 const primary=p.family==='landmark'?LANDMARK_PRIMARY[p.kind as keyof typeof LANDMARK_PRIMARY]:p.family==='craft'?craftPrimary[p.kind]:p.family==='waterworks'?hydroPrimary[p.kind]:foundryPrimary[p.kind];
 const protectedCells=new Set<number>(),fixedIds=new Set<string>();
 const linkedBank=p.family==='foundry'&&['domino','bridge'].includes(p.kind);
 const reserve=(cells:readonly number[]|undefined)=>cells?.forEach(at=>protectedCells.add(at));
 for(const o of l.obstacles){
  const paths=linkedBank?[]:[o.path,o.landmark?.path,o.craft?.path,o.hydro?.path,o.foundry?.path];
  for(const path of paths)reserve(path);
  reserve(o.landmark?.frame);reserve(o.landmark?.sites);
  if(o.craft?.dock!==undefined)protectedCells.add(o.craft.dock);
  if(o.hydro?.part){const q=o.hydro.part;reserve(Array.from({length:q.columns*q.rows},(_,i)=>q.origin+i%q.columns+Math.floor(i/q.columns)*9));}
  const primaryBody=!linkedBank&&o.kind===primary&&!(p.family==='waterworks'&&['sponge','window','chestnut'].includes(p.kind)&&o.footprint.length===1&&!o.hydro?.part&&!(o.hydro?.water));
  const receiver=(o.kind==='honey-cup'||o.kind==='lotus-planter')&&o.craft?.phase!=='filled';
  const fixed=primaryBody||o.footprint.length>1||o.hydro?.part||paths.some(Boolean)||receiver||o.kind==='lift-pad'||o.kind==='lift-stone'&&(o.landmark?.tier??0)>0;
  if(fixed){fixedIds.add(o.id);reserve(o.footprint);}
 }
 reserve(Object.keys(l.frost??{}).map(Number));reserve(l.exits);
 for(const o of l.obstacles)if(o.footprint.some(at=>protectedCells.has(at)))fixedIds.add(o.id);
 // A balloon's genuine vertical escape lane is not terrain or a filler bank.
 const escape=new Set<number>();
 for(const o of l.obstacles)if(o.kind==='sky-basket')for(let y=0;y<Math.floor(o.anchor/9);y++)escape.add(y*9+o.anchor%9);
 reserve([...escape]);
 const fixed=l.obstacles.filter(o=>fixedIds.has(o.id));
 const blocked=new Set(fixed.flatMap(o=>o.footprint));
 const movable=l.obstacles.filter(o=>!fixedIds.has(o.id));
 if(!movable.length)return l;
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  const at=y*9+x,mirror=n%2?8-x:x;
  const voidCell=form===0?
   (y>=2&&y<=5&&mirror>=3&&mirror<=4)||(y>=6&&mirror===8):
   form===1?((mirror===3||mirror===4)&&y>=2&&y<=3)||((mirror===5||mirror===6)&&y>=5&&y<=6):
   (y>=2&&y<=3&&mirror<2)||(y>=5&&y<=6&&mirror>6)||(y===8&&mirror<2);
  l.shape[at]=!voidCell||protectedCells.has(at);
 }
 const adjacent=(at:number)=>[at-9,at+9,...(at%9?[at-1]:[]),...(at%9<8?[at+1]:[])].filter(i=>l.shape[i]);
 const freeCandidate=(at:number)=>l.shape[at]&&!blocked.has(at);
 // Different modes have different starting ports and connection paths. A path
 // always joins the actual tile inlet; cutouts never become invisible spawners.
 const preferred=form===0?(n%2?6:0):form===1?3:(n%2?0:6);
 const ports=[...new Set([preferred,0,3,6])];
 const portX=ports.sort((a,b)=>{
  const count=(x:number)=>Array.from({length:9},(_,i)=>Math.floor(i/3)*9+x+i%3).filter(freeCandidate).length;
  return count(b)-count(a)||Number(b===preferred)-Number(a===preferred);
 })[0]!;
 const free=new Set<number>(escape);
 for(let y=0;y<3;y++)for(let x=portX;x<portX+3;x++)if(freeCandidate(y*9+x))free.add(y*9+x);
 const queue=[...free],seen=new Set(queue),previous=new Map<number,number>();
 for(let cursor=0;cursor<queue.length;cursor++)for(const at of adjacent(queue[cursor]!))if(freeCandidate(at)&&!seen.has(at)){seen.add(at);previous.set(at,queue[cursor]!);queue.push(at);}
 const roots=fixed.filter(o=>o.kind===primary),target=roots[form%Math.max(1,roots.length)]??fixed[0]??{anchor:45,footprint:[45]};
 const targets=target.footprint.flatMap(adjacent).filter(at=>seen.has(at));
 targets.sort((a,b)=>distance(a,target.anchor)-distance(b,target.anchor)||distance(a,portX)-distance(b,portX));
 if(targets[0]!==undefined){let at=targets[0];while(at!==undefined&&!free.has(at)){free.add(at);at=previous.get(at)!;}}
 const desired=Math.min(seen.size,18+(n+form)%4*2);
 const score=(at:number)=>{
  const x=at%9,y=Math.floor(at/9);
  const route=form===0?Math.abs(x-(n%2?7:1)):form===1?Math.min(Math.abs(y-1),Math.abs(y-4),Math.abs(x-4)):Math.abs(x-(y<4?(n%2?1:7):4));
  return route*4+Math.min(...free.size?[...free].map(i=>distance(i,at)):[99])*2+distance(at,target.anchor)*.2;
 };
 while(free.size<desired){const choices=[...seen].filter(at=>!free.has(at)&&adjacent(at).some(i=>free.has(i))).sort((a,b)=>score(a)-score(b)||a-b);if(!choices.length)break;free.add(choices[0]!);}
 l.obstacles=fixed;
 const peers=movable.map(o=>structuredClone(o));
 const nearest=(at:number)=>roots.slice().sort((a,b)=>distance(a.anchor,at)-distance(b.anchor,at)||a.anchor-b.anchor)[0];
 const add=(at:number,index:number)=>{
  const original=peers[index%peers.length]!,o=structuredClone(original);
  o.id=`topology-${p.kind}-${at}`;o.anchor=at;o.footprint=[at];
  const edge=adjacent(at).some(i=>free.has(i));
  o.hp=o.maxHp=edge?1+(at+form)%2:Math.min(8,2+Math.ceil(p.load/2)+(at+n)%2);
  if(o.landmark){const root=nearest(at);if(root)o.landmark.group=root.landmark!.group;}
  // Keep cargo/recipient group membership. Those references determine the
  // actual remote target and the order in which it is unlocked.
  l.obstacles.push(o);
 };
 let index=0;for(let at=0;at<81;at++)if(l.shape[at]&&!blocked.has(at)&&!free.has(at))add(at,index++);
 // Fill only genuinely stranded cells; the remaining starting play space has
 // a real supply path. No colored tiles exist behind a blocked inlet.
 for(const at of unsuppliedTileCells(l)){free.delete(at);add(at,index++);}
 if(linkedBank){
  const remaining=new Map(l.obstacles.map(o=>[o.anchor,o]));
  while(remaining.size){const start=Math.min(...remaining.keys()),path=[start];while(path.length<5){const last=path.at(-1)!,next=adjacent(last).find(at=>remaining.has(at)&&!path.includes(at));if(next===undefined)break;path.push(next);}for(const at of path){remaining.get(at)!.foundry={group:'route-'+start,path:[...path]};remaining.delete(at);}}
 }
 if(l.initial)delete l.initial;
 l.colors=[...COLORS.slice(0,4)];
 if(l.frost)l.frost=Object.fromEntries(Object.entries(l.frost).filter(([at])=>l.shape[Number(at)]));
 // Recount visible/contained objectives after changing the bank population.
 const counts=new Map<Goal['kind'],number>();
 for(const o of l.obstacles){
  if(!['seedling-train','ant-crossing'].includes(o.kind))counts.set(o.kind,(counts.get(o.kind)??0)+1);
  if(o.hydro?.water)counts.set('water-puddle',(counts.get('water-puddle')??0)+o.hydro.water);
  if(o.kind==='snail-house')counts.set('snail-slime',(counts.get('snail-slime')??0)+(o.craft?.stock??0));
  if(o.kind==='apple-bough')counts.set('apple-fruit',(counts.get('apple-fruit')??0)+(o.craft?.stock??0));
  if(o.kind==='gear-cluster')counts.set('loose-gear',(counts.get('loose-gear')??0)+3);
  for(const kind of ['tool-model','crystal-sprout','airship-cargo'] as const){const future=landmarkFutureCount(o,kind);if(future)counts.set(kind,(counts.get(kind)??0)+future);}
 }
 for(const o of l.obstacles){
  if(o.kind==='turtle-fountain'||o.kind==='sun-reflector'||o.kind==='grape-arch'||o.kind==='starlight-airship'){
   const secondary=o.kind==='turtle-fountain'?'turtle-basin':o.kind==='sun-reflector'?'shade-cover':o.kind==='grape-arch'?'grape-limb':'mooring-rope';o.landmark!.total=l.obstacles.filter(q=>q.kind===secondary&&q.landmark?.group===o.landmark!.group).length;
  }
  if(o.kind==='bee-waystation'||o.kind==='lotus-head')o.craft!.stock=l.obstacles.filter(q=>q.craft?.group===o.craft!.group&&q.craft?.phase!=='filled'&&q.kind===(o.kind==='bee-waystation'?'honey-cup':'lotus-planter')).length*(o.kind==='bee-waystation'?2:1);
 }
 // Preserve existing floor/paint requirements that are not solid pieces.
 for(const g of base.goals)if(!counts.has(g.kind)&&!base.obstacles.some(o=>o.kind===g.kind)&&!['tool-model','crystal-sprout','airship-cargo'].includes(g.kind))counts.set(g.kind,g.count);
 l.goals=[...counts].filter(([,count])=>count>0).map(([kind,count])=>({kind,count,remaining:count}));
 l.moves=100;l.approved=true;l.version=STRATEGIC_TOPOLOGY_VERSION+':'+p.form;
 if(l.journey?.next)l.journey.next=shapeArea(l.journey.next,p,true);
 return l;
}
export const topologyWork=(l:LevelDefinition):number=>l.obstacles.reduce((sum,o)=>sum+o.hp+(o.hydro?.water??0)+(o.kind==='bell-tower'?o.maxHp*((o.landmark?.stock??1)-1):0),0)+Object.values(l.frost??{}).reduce((sum,n)=>sum+n,0)+(l.journey?.next?topologyWork(l.journey.next):0);
export function topologyCandidate(p:TopologyProfile,seed:number){
 const l=shapeArea(source(p,seed),p);
 if(p.load>2){const before=topologyCandidate({...p,load:p.load-2},seed);let remaining=topologyWork(before)+12-topologyWork(l);const deep=[l,...(l.journey?.next?[l.journey.next]:[])].flatMap(b=>b.obstacles).filter(o=>(o.id.startsWith('topology-')||o.kind==='ice-paddle')&&o.hp>2);
  while(remaining>0){let changed=false;for(const o of deep)if(o.hp<8){o.hp++;o.maxHp=o.hp;remaining--;changed=true;if(!remaining)break;}if(!changed)throw Error('TOPOLOGY_LAYER_CAPACITY:'+topologyKey(p));}
 }
 return l;
}
export interface TopologyRecipe {seed:number;bare:number;powered:number}
const publicationTemplates=new Map<string,LevelDefinition>();
export function topologyDefinition(l:LevelDefinition,p:TopologyProfile,recipe:TopologyRecipe):LevelDefinition{
 const key=topologyKey(p)+'/'+recipe.seed;
 let template=publicationTemplates.get(key);
 if(!template){template=topologyCandidate(p,recipe.seed);if(publicationTemplates.size>=192)publicationTemplates.delete(publicationTemplates.keys().next().value!);publicationTemplates.set(key,template);}
 const next=structuredClone(template),balance={load:p.load,intro:false,bareMoves:recipe.bare,poweredMoves:recipe.powered};
 const board=next.landmark??next.craft??next.hydro??next.foundry;board!.balance=balance;
 next.id=l.id;next.difficulty=l.difficulty;next.campaign=l.campaign;next.strategy={...l.strategy!,id:'topology/'+topologyKey(p),hint:(l.strategy?.hint??'')+' '+topologyRouteCopy[p.form][0]};
 next.moves=Math.max(20,Math.max(recipe.bare,recipe.powered)+(l.difficulty==='normal'?2:1));
 if(next.journey?.next)next.journey.next.id=l.id;
 return withCampaignMoveBudget(next);
}
export function strategicTopologyLevel(l:LevelDefinition):LevelDefinition{
 const p=topologyProfile(l);if(!p)return l;
 const recipe=(recipes as Record<string,TopologyRecipe>)[topologyKey(p)];if(!recipe)throw Error('LEVEL_CONTENT_PENDING');
 return topologyDefinition(l,p,recipe);
}

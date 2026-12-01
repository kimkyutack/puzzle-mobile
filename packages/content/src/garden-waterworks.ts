import {COLORS,supportsGardenWaterworks,supportsSolidStructures,type LevelDefinition,type Obstacle,type Goal,type Tile} from '@garden/contracts';
import {WATERWORKS_KINDS,type WaterworksKind,type WaterworksObstacle,type WaterworksPiece} from '../../contracts/src/garden-waterworks';
import {unsuppliedTileCells} from './refill-corridors';
import {withCampaignMoveBudget} from './campaign-moves';
import recipes from './waterworks-recipes.json';
import archivedRecipes from './waterworks-recipes-v139.json';
export const WATERWORKS_INTRODUCTIONS=[3801,4001,4201,4401,4601,4801,5001,5201,5401,5601] as const;
export const WATERWORKS_LAYOUTS=['top','bottom','sides','center','corner-left','corner-right','steps','rooms'] as const;
export type WaterworksLayout=typeof WATERWORKS_LAYOUTS[number];
export interface WaterworksProfile {kind:WaterworksKind;layout:WaterworksLayout;load:number;intro:boolean}
export const waterworksCopy:Record<WaterworksKind,readonly[string,string]>={
 boat:['종이배 수로','수문을 열어 배의 길을 이으세요. 종이배는 열린 물길을 따라 연못까지 흘러가요.'],
 train:['묘목 화물열차','묘목 고정대를 깨면 빈 객차가 빠지고 뒤 객차가 당겨져요. 모든 객차를 비워 기관차를 보내세요.'],
 dome:['유리 온실 돔','유리를 깨서 각 구역을 열고 안에 보이는 새싹 표본까지 수집하세요. 열린 칸으로 타일이 내려와요.'],
 lens:['물방울 렌즈','렌즈를 때리면 두 갈래 빛이 받침을 타격해요. 렌즈가 깨지는 마지막에는 곧은 빛길이 열려요.'],
 pearl:['진주 계단 분수','분수를 때려 진주를 받침으로 보내세요. 진주 두 알이 모이거나 받침이 깨지면 다음 단으로 흘러가요.'],
 sponge:['해면 스펀지','스펀지를 때려 안에 보이는 물방울을 짜내세요. 마른 스펀지와 밖으로 나온 물웅덩이까지 걷어내세요.'],
 wheel:['얼음 수차','얼음 날개를 깨면 수차가 돌아 새 날개가 다가와요. 어느 날개든 타격하고 마지막 중앙 축까지 수집하세요.'],
 window:['색유리 창문','유리색과 상관없이 매치나 아이템으로 깨세요. 아래 줄이 비면 남은 창틀이 내려오며 통로가 열려요.'],
 chestnut:['밤송이 굴리기','가시 껍질을 벗기면 밤알이 아래로 굴러 첫 장애물을 타격해요. 멈춘 밤알도 한 번 더 수집하세요.'],
 ants:['개미 징검길','개미집을 때리면 보이는 흙짐을 작업대로 옮겨요. 도착한 흙짐을 깨면 다음 짐을 가져와요.'],
};
export function waterworksProfile(id:number,difficulty:LevelDefinition['difficulty']):WaterworksProfile|undefined{
 if(id<3801||id>20000||id%10===0)return;
 const lesson=WATERWORKS_INTRODUCTIONS.findIndex(first=>id>=first&&id<first+3),offset=(id-1)%100;
 if(lesson<0&&![26,27,28,56,57,58,86,87,88].includes(offset))return;
 const available=WATERWORKS_INTRODUCTIONS.filter(first=>id>=first).length;
 const index=lesson>=0?lesson:(Math.floor((id-3801)/100)+Math.floor(offset/30))%available;
 const variant=lesson>=0?id-WATERWORKS_INTRODUCTIONS[index]!:Math.floor((id-1)/100)+offset;
 const intro=lesson>=0&&variant===0,base=id<5000?2:id<8000?3:id<12000?4:id<16000?5:6;
 return {kind:WATERWORKS_KINDS[index]!,layout:intro?'bottom':WATERWORKS_LAYOUTS[(index+variant)%8]!,load:intro?0:base+({normal:0,hard:1,super:2}[difficulty]),intro};
}
export const waterworksKey=(p:WaterworksProfile)=>`${p.kind}/${p.layout}/${p.load}/${Number(p.intro)}`;
export function waterworksProfiles(grade:(id:number)=>LevelDefinition['difficulty']){const all=new Map<string,WaterworksProfile>();for(let id=3801;id<=20000;id++){const p=waterworksProfile(id,grade(id));if(p)all.set(waterworksKey(p),p);}return [...all.values()];}
export function waterworksCandidate(p:WaterworksProfile,seed:number,engineVersion:string):LevelDefinition{
 const shape=Array<boolean>(81).fill(true),obstacles:Obstacle[]=[],occupied=new Set<number>(),reserved=new Set<number>(),at=(x:number,y:number)=>9*y+x;
 const add=(kind:WaterworksObstacle,cells:number[],hp:number,meta:WaterworksPiece)=>{if(cells.some(i=>!shape[i]||occupied.has(i)))throw Error('WATERWORKS_OVERLAP');for(const i of cells)occupied.add(i);const o:Obstacle={id:`waterworks-${kind}-${cells[0]}`,kind,anchor:cells[0]!,footprint:cells,hp,maxHp:hp,hydro:meta};obstacles.push(o);return o;};
 const corner=p.layout.startsWith('corner-'),opening=(i:number)=>corner&&(p.layout==='corner-left'?i%9<3:i%9>=6)&&i<18;
 const baseHp=p.intro?1:Math.min(7,2+Math.floor(p.load/2)+Number(p.kind==='pearl')),hp=(i:number)=>p.intro?1:Math.min(8,baseHp+Number((i*7)%5<p.load%2+1));
 const bank:number[]=[];
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  const depth=Math.floor(p.load/2),chosen=p.intro?y>=6&&x>=2&&x<=6:p.layout==='top'?y<Math.min(7,3+depth)&&x>1&&x<8:
   p.layout==='bottom'?y>=Math.max(2,5-depth):p.layout==='sides'?y>0&&(x<Math.min(3,2+Math.floor(p.load/3))||x>=9-Math.min(3,2+Math.floor(p.load/3))):
   p.layout==='center'?x>=1&&x<=7&&y>=2&&y<=Math.min(8,5+depth):corner?!opening(at(x,y)):
   p.layout==='steps'?y>=2&&x<Math.min(9,y+depth):y>=3&&(x<3||x>5)||y===4||x===4&&y>1;
  if(chosen)bank.push(at(x,y));
 }
 const placeable=(cells:number[])=>cells.every(i=>shape[i]&&!occupied.has(i)&&!opening(i)&&!reserved.has(i)&&!(p.layout==='top'&&i%9<2));
 const groupCount=p.intro?1:Math.min(4,1+Math.ceil(p.load/2));
 const squares=[at(0,6),at(6,6),at(0,3),at(6,3),at(3,3),at(3,6),at(0,0),at(6,0),at(3,0)];
 if(p.layout==='top')squares.reverse();
 const primary:Record<WaterworksKind,WaterworksObstacle>={boat:'paper-sluice',train:'seedling-train',dome:'glass-dome',lens:'droplet-lens',pearl:'pearl-fountain',sponge:'sea-sponge',wheel:'ice-waterwheel',window:'window-pane',chestnut:'chestnut-burr',ants:'ant-crossing'};
 const secondary:Record<WaterworksKind,WaterworksObstacle>={boat:'paper-sluice',train:'seedling-wagon',dome:'dome-specimen',lens:'light-receiver',pearl:'pearl-bowl',sponge:'sea-sponge',wheel:'ice-paddle',window:'window-pane',chestnut:'chestnut-burr',ants:'ant-cargo'};
 if(p.kind==='dome'||p.kind==='wheel'||p.kind==='window'){
  let count=0;
  for(const origin of squares){if(count>=groupCount)break;const columns=p.kind==='window'?2:3,rows=3,cells=Array.from({length:columns*rows},(_,i)=>origin+i%columns+Math.floor(i/columns)*9);if(!placeable(cells))continue;
   const group=`structure-${count}`,center=origin+10,ring=[origin,origin+1,origin+2,origin+11,origin+9];
   if(p.kind==='wheel'){
    // The artwork has five visible ice paddles. Its wooden hub and stand
    // occupy the other four real cells and count as one final axle.
    add('ice-waterwheel',[center,origin+18,origin+19,origin+20],1,{group,path:ring,...(supportsSolidStructures(engineVersion)?{enclosed:true as const}:{})});
    for(const cell of ring)add('ice-paddle',[cell],hp(cell),{group,part:{origin,columns,rows,index:(cell%9-origin%9)+(Math.floor(cell/9)-Math.floor(origin/9))*3}});
   }else for(const [index,cell]of cells.entries())add(primary[p.kind],[cell],hp(cell),{group,part:{origin,columns,rows,index}});
   count++;
  }
 }else if(p.kind==='train'){
  const rows=p.intro?[6]:p.layout==='top'?[1,3,5,7]:p.layout==='sides'?[2,4,6,8]:[3,5,7,1];
  for(const [n,y]of rows.slice(0,groupCount).entries()){
   const path=Array.from({length:p.intro?4:Math.min(p.layout==='top'?7:8,4+p.load)},(_,x)=>at(x+(p.layout==='top'?2:0),y));if(!placeable(path))continue;
   add('seedling-train',[path[0]!],1,{group:`train-${n}`,path});for(const [i,cell]of path.slice(1).entries())add('seedling-wagon',[cell],hp(cell),{group:`train-${n}`,tier:i+1});
  }
 }else if(p.kind==='boat'){
  const rows=p.intro?[7]:[3,5,7,1].slice(0,groupCount);
  for(const [n,y]of rows.entries()){
   const path=Array.from({length:p.layout==='top'?7:8},(_,x)=>at(x+(p.layout==='top'?2:0),y));if(!placeable(path))continue;
   add('paper-boat',[path[0]!],1,{group:`canal-${n}`,path});for(const cell of path.slice(1,-1))add('paper-sluice',[cell],hp(cell),{group:`canal-${n}`});
  }
 }else{
  let count=0;
  const anchors=[at(4,5),at(1,3),at(6,3),at(1,6),at(6,6),at(3,1),at(6,1)];
  for(const anchor of anchors){if(count>=groupCount)break;const cells=p.kind==='sponge'||p.kind==='pearl'?[anchor,anchor+1,anchor+9,anchor+10]:[anchor];if(!placeable(cells))continue;
   const group=`device-${count}`,meta:WaterworksPiece={group};
   if(p.kind==='sponge')meta.water=p.intro?2:Math.min(6,2+Math.floor(p.load/2));
   if(p.kind==='pearl')meta.tier=0;
   if(p.kind==='ants'){
    const pad=Array.from({length:81},(_,i)=>i).filter(i=>!bank.includes(i)&&!occupied.has(i)&&!cells.includes(i)&&!reserved.has(i)).sort((a,b)=>Math.abs(a%9-anchor%9)+Math.abs(Math.floor(a/9)-Math.floor(anchor/9))-Math.abs(b%9-anchor%9)-Math.abs(Math.floor(b/9)-Math.floor(anchor/9))||a-b)[0];
    if(pad===undefined)continue;reserved.add(pad);const path=[anchor];let x=anchor%9,y=Math.floor(anchor/9);while(x!==pad%9){x+=Math.sign(pad%9-x);path.push(at(x,y));}while(y!==Math.floor(pad/9)){y+=Math.sign(Math.floor(pad/9)-y);path.push(at(x,y));}meta.path=path;
   }
   add(primary[p.kind],cells,p.kind==='ants'?1:p.intro?2:Math.min(8,3+Math.floor(p.load/2)),meta);
   if(p.kind==='pearl')for(let tier=1;tier<=2;tier++){const cell=anchor+2+tier*9;if(placeable([cell]))add('pearl-bowl',[cell],hp(cell),{group,tier});}
   if(p.kind==='ants')for(let i=0;i<(p.intro?2:3+Math.floor(p.load/2));i++){const cell=[anchor+18,anchor+19,anchor+20,anchor+27,anchor+28,anchor+29][i];if(cell!==undefined&&placeable([cell]))add('ant-cargo',[cell],hp(cell),{group,tier:i});}
   count++;
  }
 }
 // Fill the selected obstacle mass using this mode's own newly authored pieces.
 // Introduction boards retain only their single mechanism and a small local bank.
 const fill=bank.filter(i=>!occupied.has(i)&&!opening(i)&&!reserved.has(i)&&!(p.layout==='top'&&i%9<2));
 for(const cell of p.intro?fill.slice(0,p.kind==='lens'?8:3):fill){
  const kind=secondary[p.kind],group=p.kind==='ants'?(obstacles.find(o=>o.kind==='ant-crossing')?.hydro?.group??'loose'):p.kind==='pearl'?(obstacles.find(o=>o.kind==='pearl-fountain')?.hydro?.group??'loose'):'bank';
  add(kind,[cell],hp(cell),{group,...(kind==='sea-sponge'?{water:0}:{}),...(kind==='pearl-bowl'?{tier:2}:{}),...(kind==='ant-cargo'?{tier:cell}:{} )});
 }
 const template=():LevelDefinition=>({id:3801,version:'garden-waterworks-v2',engineVersion,width:9,height:9,shape,seed,colors:[...COLORS.slice(0,corner?3:4)],moves:100,difficulty:'normal',obstacles,goals:[],hydro:{kind:p.kind,layout:p.layout}});
 for(const cell of unsuppliedTileCells(template()))add(secondary[p.kind],[cell],hp(cell),{group:'sealed',...(p.kind==='sponge'?{water:0}:{})});
 // The first load already rests on a real blocked work cell. Subsequent
 // loads move into that vacated cell, so carrying never consumes the six
 // starting match cells in a tightly packed corner layout.
 if(p.kind==='ants')for(const home of obstacles.filter(o=>o.kind==='ant-crossing')){
  const loads=obstacles.filter(o=>o.kind==='ant-cargo'&&o.hydro?.group===home.hydro!.group);
  const free=shape.flatMap((exists,i)=>exists&&!occupied.has(i)?[i]:[]);
  const score=(o:Obstacle)=>Math.min(...free.map(i=>Math.abs(i%9-o.anchor%9)+Math.abs(Math.floor(i/9)-Math.floor(o.anchor/9))));
  const first=loads.sort((a,b)=>score(a)-score(b)||a.anchor-b.anchor)[0];if(!first)continue;first.hydro!.delivered=true;
  const path=[home.anchor];let x=home.anchor%9,y=Math.floor(home.anchor/9);while(x!==first.anchor%9){x+=Math.sign(first.anchor%9-x);path.push(at(x,y));}while(y!==Math.floor(first.anchor/9)){y+=Math.sign(Math.floor(first.anchor/9)-y);path.push(at(x,y));}home.hydro!.path=path;
 }
 // A light frontier opens the supply while deep layers retain the challenge.
 if(!p.intro){const free=new Set(shape.flatMap((_,i)=>!occupied.has(i)?[i]:[]));for(const o of obstacles){if(o.footprint.length!==1||o.hydro?.part||['seedling-train','paper-boat','ant-crossing'].includes(o.kind))continue;const cell=o.anchor,ns=[cell-9,cell+9,...(cell%9?[cell-1]:[]),...(cell%9<8?[cell+1]:[])];if(ns.some(i=>free.has(i)))o.hp=o.maxHp=Math.min(o.hp,(cell%9+Math.floor(cell/9))%2?2:1);}}
 if(!p.intro&&p.load>1){
  const prior=waterworksCandidate({...p,load:p.load-1},seed,engineVersion);
  const work=(list:Obstacle[])=>list.reduce((n,o)=>n+o.hp+(o.hydro?.water??0)+Number(o.kind==='glass-dome'||o.kind==='chestnut-burr'),0);
  let missing=work(prior.obstacles)+Math.max(2,Math.floor(occupied.size/18))-work(obstacles);
  const deep=obstacles.filter(o=>o.hp>2&&!['seedling-train','paper-boat','ant-crossing','ice-waterwheel'].includes(o.kind));
  while(missing>0){let changed=false;for(const o of deep)if(o.hp<8){o.hp++;o.maxHp=o.hp;missing--;changed=true;if(!missing)break;}if(!changed)throw Error('WATERWORKS_LAYER_CAPACITY');}
 }
 const counts=new Map<Goal['kind'],number>();for(const o of obstacles){if(o.kind!=='seedling-train'&&o.kind!=='ant-crossing')counts.set(o.kind,(counts.get(o.kind)??0)+1);if(o.hydro?.water)counts.set('water-puddle',(counts.get('water-puddle')??0)+o.hydro.water);}
 const level=template();level.colors=[...COLORS.slice(0,p.intro?4:corner?(p.kind==='ants'?3:p.load>=3?4:3):81-occupied.size<=32?4:5)];level.goals=[...counts].map(([kind,count])=>({kind,count,remaining:count}));
 if(corner){const initial=Array<Tile|null>(81).fill(null),x=p.layout==='corner-left'?0:6;for(const [i,color]of [COLORS[1],COLORS[0],COLORS[2],COLORS[0],COLORS[1],COLORS[0]].entries())if(!occupied.has(at(x+i%3,Math.floor(i/3))))initial[at(x+i%3,Math.floor(i/3))]={id:i+1,kind:'normal',color};level.initial=initial;}
 return level;
}
export interface WaterworksRecipe {seed:number;bare:number;powered:number}
export function waterworksDefinition(source:LevelDefinition,p:WaterworksProfile,recipe:WaterworksRecipe){const board=waterworksCandidate(p,recipe.seed,source.engineVersion),[name,hint]=waterworksCopy[p.kind];return withCampaignMoveBudget({...board,id:source.id,approved:true,difficulty:p.intro?'normal':source.difficulty,moves:20,hydro:{...board.hydro!,balance:{load:p.load,intro:p.intro,bareMoves:recipe.bare,poweredMoves:recipe.powered}},campaign:{...source.campaign!,beat:p.intro?'introduction':source.campaign!.beat},strategy:{id:'waterworks/'+waterworksKey(p),name,hint}});}
export function gardenWaterworksLevel(source:LevelDefinition){if(!supportsGardenWaterworks(source.engineVersion))return source;const p=waterworksProfile(source.id,source.difficulty);if(!p)return source;const recipe=((supportsSolidStructures(source.engineVersion)?recipes:archivedRecipes) as Record<string,WaterworksRecipe>)[waterworksKey(p)];if(!recipe)throw Error('LEVEL_CONTENT_PENDING');return waterworksDefinition(source,p,recipe);}

import {COLORS,supportsGardenFoundry,supportsGardenFoundryPressure,type LevelDefinition,type Obstacle,type Goal,type Tile} from '@garden/contracts';
import {FOUNDRY_KINDS,type FoundryKind,type FoundryObstacle} from '../../contracts/src/garden-foundry';
import saved from './garden-foundry-recipes.json';
import {withCampaignMoveBudget} from './campaign-moves';
import {pressuredFoundryLevel} from './foundry-pressure';
export const FOUNDRY_INTRODUCTIONS=[1901,2001,2201,2401,2601,2801,3001,3201,3401,3601] as const;
export const FOUNDRY_LAYOUTS=['top','bottom','sides','center','corner-left','corner-right','steps','rooms'] as const;
export type FoundryLayout=typeof FOUNDRY_LAYOUTS[number];
export interface FoundryProfile {kind:FoundryKind;layout:FoundryLayout;layers:1|2;intro:boolean}
export const foundryCopy:Record<FoundryKind,readonly [string,string]>={
 spinner:['도토리 팽이','3개 이상 매치나 아이템으로 팽이를 때리세요. 팽이가 튕겨 나가 장애물을 치고, 다음 방향으로 돌아요.'],
 marbles:['구슬 분배기','분배기를 때려 구슬 받침을 채우세요. 세 구슬이 모이면 아래 장애물 줄을 함께 타격해요.'],
 balloon:['풍선 바구니','매듭을 풀고 바구니를 위로 올려 보내세요. 매치와 아이템이 바구니를 한 칸씩 밀어 올려요.'],
 domino:['도자기 도미노','도미노 옆에서 3개 이상 맞추거나 아이템으로 때리세요. 쓰러진 조각이 연결된 다음 조각을 타격해요.'],
 sand:['모래성 받침','받침을 깨면 연결된 모래성이 무너져요. 남은 모래 더미까지 매치와 아이템으로 걷어내세요.'],
 post:['우편 분류기','분류기를 때리면 봉투가 남은 우편함으로 날아가요. 열린 우편함을 한 번 더 깨서 수집하세요.'],
 cart:['꿀 운반 수레','수레를 타격해 길을 여세요. 수레가 지나가며 드러낸 꿀도 매치와 아이템으로 걷어내세요.'],
 bridge:['접이식 나무다리','고정쇠를 타격해 다리를 펴세요. 펼쳐진 칸으로 타일이 내려오며 다음 공간을 열 수 있어요.'],
 cannon:['나침반 대포','대포를 때리면 표시된 방향의 첫 장애물을 타격해요. 앞줄을 열고 뒷줄까지 공략하세요.'],
 press:['낙엽 압축기','압축기를 타격해 낙엽을 묶으세요. 나온 묶음이 장애물을 누르고, 마지막 묶음까지 깨면 완료예요.'],
};
export const foundryProfileKey=(p:FoundryProfile)=>`${p.kind}/${p.layout}/${p.layers}/${Number(p.intro)}`;
export function foundrySlot(id:number):FoundryProfile|undefined{
 if(id<1901||id>20000||id%10===0)return;
 const lesson=FOUNDRY_INTRODUCTIONS.findIndex(first=>id>=first&&id<first+3);
 const available=FOUNDRY_INTRODUCTIONS.filter(first=>id>=first).length;
 const offset=(id-1)%100,returning=[16,17,18,46,47,48,76,77,78].includes(offset);
 if(lesson<0&&!returning)return;
 const index=lesson>=0?lesson:(Math.floor((id-1901)/100)+Math.floor(offset/30))%available;
 const variant=lesson>=0?id-FOUNDRY_INTRODUCTIONS[index]!:Math.floor((id-1)/100)+offset;
 const intro=lesson>=0&&variant===0;
 const layout=intro?(FOUNDRY_KINDS[index]==='sand'?'top':FOUNDRY_LAYOUTS[(index*3+1)%4]!):FOUNDRY_LAYOUTS[(index+variant)%FOUNDRY_LAYOUTS.length]!;
 return {kind:FOUNDRY_KINDS[index]!,layout,layers:intro||id<6001?1:2,intro};
}
export function foundryProfiles():FoundryProfile[]{
 const result=new Map<string,FoundryProfile>();
 for(let id=1901;id<=20000;id++){const p=foundrySlot(id);if(p)result.set(foundryProfileKey(p),p);}
 return [...result.values()];
}
export function foundryCandidate(p:FoundryProfile,seed:number,engineVersion:string):LevelDefinition{
 const width=9,height=9,at=(x:number,y:number)=>y*width+x,shape=Array<boolean>(81).fill(true);
 const obstacles:Obstacle[]=[],frost:Record<number,number>={},occupied=new Set<number>();
 const add=(kind:FoundryObstacle,cells:number[],hp:number,meta:NonNullable<Obstacle['foundry']>={})=>{
  for(const cell of cells)occupied.add(cell);
  const o:Obstacle={id:`foundry-${kind}-${cells[0]}`,kind,anchor:cells[0]!,footprint:cells,hp,maxHp:hp,foundry:meta};obstacles.push(o);return o;
 };
 const bank:number[]=[];
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  const selected=p.layout==='top'?y<3&&x>0&&x<8:p.layout==='bottom'?y>=6:
   p.layout==='sides'?(x<2||x>6)&&y>0:p.layout==='center'?x>=2&&x<=6&&y>=2&&y<=6:
   p.layout==='corner-left'?!(x<3&&y<2):p.layout==='corner-right'?!(x>=6&&y<2):
   p.layout==='steps'?y>1&&x<y:y===4&&x>0&&x<8||x===4||y>5&&(x<2||x>6);
  if(selected)bank.push(at(x,y));
 }
 const left=p.layout!=='corner-right';
 const primary=p.layout.startsWith('corner-')?at(left?1:6,2):p.layout==='top'?at(4,3):p.layout==='center'?at(p.kind==='cannon'?4:1,1):at(3,4);
 const square=(anchor:number)=>[anchor,anchor+1,anchor+width,anchor+width+1];
 const body:Record<FoundryKind,FoundryObstacle>={spinner:'acorn-spinner',marbles:'marble-dispenser',balloon:'sky-basket',domino:'ceramic-domino',sand:'sand-support',post:'postal-sorter',cart:'honey-cart',bridge:'folding-bridge',cannon:'compass-cannon',press:'leaf-press'};
 if(!['domino','sand','bridge'].includes(p.kind)){
  const size=['marbles','post','cannon','press'].includes(p.kind)?square(primary):p.kind==='balloon'?[primary,primary+width]:p.kind==='cart'?[at(1,4),at(2,4)]:[primary];
  const path=p.kind==='cart'?Array.from({length:6},(_,i)=>at(i+1,4)):undefined;
  const direction=p.kind==='cannon'?(p.layout==='top'?3:p.layout==='bottom'||p.layout==='center'?1:p.layout==='steps'?2:0):0;
  add(body[p.kind],size,p.kind==='balloon'?2:p.kind==='cart'?6:p.kind==='marbles'?3:3+p.layers-1,{...(path?{path}:{}),...(['spinner','cannon'].includes(p.kind)?{direction:direction as 0|1|2|3}:{}),group:'main'});
  if(p.kind==='cart')for(const cell of Array.from({length:7},(_,i)=>at(i+1,4)))frost[cell]=1;
 }
 if(p.kind==='domino'){
  const remaining=new Set(bank);
  while(remaining.size){
   const path=[Math.min(...remaining)];remaining.delete(path[0]!);
   while(path.length<9){const from=path.at(-1)!,next=[from+1,from+width,from-1,from-width].find(to=>remaining.has(to)&&Math.abs(to%width-from%width)+Math.abs(Math.floor(to/width)-Math.floor(from/width))===1);if(next===undefined)break;path.push(next);remaining.delete(next);}
   for(const [i,cell] of path.entries())add('ceramic-domino',[cell],i%5===4?2:p.layers,{group:'domino-'+path[0],path});
  }
 }else if(p.kind==='sand'){
  for(let x=0;x<9;x++){
   const cells=bank.filter(cell=>cell%width===x);if(!cells.length)continue;
   const support=p.layout.startsWith('corner-')?cells[0]!:cells.at(-1)!;add('sand-support',[support],p.layers,{group:'sand-'+x});
   for(const cell of cells.filter(cell=>cell!==support))add('sand-castle',[cell],p.layers,{group:'sand-'+x});
  }
 }else if(p.kind==='bridge'){
  for(const cell of bank)add('folding-bridge',[cell],p.layers,{group:'bridge-'+Math.floor(cell/width)});
 }else{
  for(const cell of bank)if(!occupied.has(cell))add(p.kind==='post'?'garden-mailbox':'garden-stone',[cell],p.kind==='post'?2:p.layers,{group:'bank'});
 }
 // The cart's translation corridor is visibly open, not a row of invisible blockers.
 if(p.kind==='cart'&&!p.layout.startsWith('corner-'))for(let x=1;x<=7;x++){
  const index=obstacles.findIndex(o=>o.kind==='garden-stone'&&o.anchor===at(x,4));
  if(index>=0)obstacles.splice(index,1);
 }
 const counts=new Map<Goal['kind'],number>();
 for(const o of obstacles)counts.set(o.kind,(counts.get(o.kind)??0)+1);
 if(p.kind==='press')counts.set('leaf-bale',obstacles.filter(o=>o.kind==='leaf-press').length);
 if(p.kind==='cart')counts.set('honey-trail',Object.values(frost).reduce((a,b)=>a+b,0));
 const initial=p.layout.startsWith('corner-')?Array<Tile|null>(81).fill(null):undefined;
 if(initial){
  const x=p.layout==='corner-left'?0:6;
  // Six visible ordinary tiles, no automatic match. A vertical swap makes the
  // lower three match and opens the obstacle boundary without inventory tools.
  for(const [i,color]of [COLORS[1],COLORS[0],COLORS[2],COLORS[0],COLORS[1],COLORS[0]].entries())
   initial[at(x+i%3,Math.floor(i/3))]={id:i+1,kind:'normal',color};
 }
 return {id:1901,version:'garden-2026.11.26-foundry-batch1-v1',engineVersion,width,height,shape,colors:[...COLORS.slice(0,5)],
  seed,moves:100,difficulty:'normal',obstacles,goals:[...counts].map(([kind,count])=>({kind,count,remaining:count})),
  ...(initial?{initial}:{}),...(p.kind==='cart'?{frost}:{}),foundry:{kind:p.kind,layout:p.layout}};
}
export function gardenFoundryLevel(source:LevelDefinition):LevelDefinition{
 if(!supportsGardenFoundry(source.engineVersion))return source;
 if(supportsGardenFoundryPressure(source.engineVersion))return pressuredFoundryLevel(source);
 const p=foundrySlot(source.id);if(!p)return source;
 const recipe=(saved as Record<string,readonly number[]>)[foundryProfileKey(p)];
 if(!recipe)throw Error('LEVEL_CONTENT_PENDING');
 const board=foundryCandidate(p,recipe[0]!,source.engineVersion),[name,hint]=foundryCopy[p.kind];
 return withCampaignMoveBudget({...board,id:source.id,approved:true,moves:Math.max(20,recipe[1]!+(p.intro?8:source.difficulty==='super'?3:source.difficulty==='hard'?5:7)),
  difficulty:p.intro?'normal':source.difficulty,campaign:{...source.campaign!,beat:p.intro?'introduction':source.campaign!.beat},
  strategy:{id:'garden-foundry/'+foundryProfileKey(p),name,hint}});
}

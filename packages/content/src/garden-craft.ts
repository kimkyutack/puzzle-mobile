import {COLORS,supportsGardenCraft,type LevelDefinition,type Obstacle,type Goal,type Tile} from '@garden/contracts';
import {CRAFT_KINDS,type CraftKind,type CraftObstacle,type CraftPiece} from '../../contracts/src/garden-craft';
import {WATERWORKS_LAYOUTS,type WaterworksLayout} from './garden-waterworks';
import {unsuppliedTileCells} from './refill-corridors';
import {withCampaignMoveBudget} from './campaign-moves';
import recipes from './craft-recipes.json';
export const CRAFT_INTRODUCTIONS=[5801,6001,6201,6401,6601,6801,7001,7201,7401,7601] as const;
export const CRAFT_LAYOUTS=WATERWORKS_LAYOUTS;
export interface CraftProfile {kind:CraftKind;layout:WaterworksLayout;load:number;intro:boolean}
export const craftCopy:Record<CraftKind,readonly[string,string]>={
 snail:['달팽이 이삿집','잎 덮개를 걷어 달팽이를 출구까지 보내세요. 지나간 자리에 남은 반짝 점액도 매치와 아이템으로 걷어내세요.'],
 bees:['벌집 정거장','정거장을 때리면 일벌이 꿀을 날라요. 두 칸이 찬 꿀받침을 깨고 빈 정거장도 수집하세요.'],
 apple:['사과 가지','가지에 달린 사과를 떨어뜨려 아래 출구로 보내세요. 마지막에는 빈 가지도 접어 수집하세요.'],
 lotus:['연꽃 씨방','씨방을 때려 보이는 씨앗을 화분에 심으세요. 펼쳐진 연잎 화분도 다시 타격해 수집하세요.'],
 crane:['자석 크레인','작업대의 돌짐을 깨면 자석이 벽의 다음 돌짐을 옮겨와요. 짐을 비우고 크레인도 접으세요.'],
 ribbon:['리본 실패','어느 리본이나 실패를 때려도 리본을 걷을 수 있어요. 모두 감아 올린 뒤 빈 실패를 수집하세요.'],
 gears:['톱니 맞물림판','연결된 톱니를 때려 보이는 고정핀을 빼세요. 분리된 톱니는 각각 한 번 더 수집하세요.'],
 printer:['정원 인쇄기','인쇄기를 때려 종이에 잎을 찍으세요. 완성된 종이가 말려 나가면 다음 종이가 앞으로 와요.'],
 fan:['선풍기 터널','선풍기가 끝의 짐을 밀어 타격해요. 빈자리로 뒤의 짐이 전진하고 끝에서 떨어져 수집돼요.'],
 music:['정원 오르골','오르골을 때리면 금속 새가 순서대로 자물쇠를 열어요. 열린 자물쇠와 빈 오르골을 수집하세요.'],
};
export function craftProfile(id:number,difficulty:LevelDefinition['difficulty']):CraftProfile|undefined{
 if(id<5801||id>20000||id%10===0)return;
 const lesson=CRAFT_INTRODUCTIONS.findIndex(first=>id>=first&&id<first+3),offset=(id-1)%100;
 if(lesson<0&&![36,37,38,66,67,68,96,97,98].includes(offset))return;
 const available=CRAFT_INTRODUCTIONS.filter(first=>id>=first).length,index=lesson>=0?lesson:(Math.floor((id-5801)/100)+Math.floor(offset/30))%available;
 const variant=lesson>=0?id-CRAFT_INTRODUCTIONS[index]!:Math.floor((id-1)/100)+offset,intro=lesson>=0&&variant===0;
 const base=id<8000?3:id<12000?4:id<16000?5:6;
 return {kind:CRAFT_KINDS[index]!,layout:intro?'bottom':CRAFT_LAYOUTS[(index+variant)%8]!,load:intro?0:base+({normal:0,hard:1,super:2}[difficulty]),intro};
}
export const craftKey=(p:CraftProfile)=>`${p.kind}/${p.layout}/${p.load}/${Number(p.intro)}`;
export function craftProfiles(grade:(id:number)=>LevelDefinition['difficulty']){const all=new Map<string,CraftProfile>();for(let id=5801;id<=20000;id++){const p=craftProfile(id,grade(id));if(p)all.set(craftKey(p),p);}return [...all.values()];}
/** Authoring load metric for layers and production phases, not a human move estimate. */
export const craftWork=(obs:readonly Obstacle[])=>obs.reduce((n,o)=>n+o.hp+(o.kind==='apple-bough'?(o.craft?.stock??0)*o.maxHp:o.kind==='gear-cluster'?3:o.kind==='snail-house'?(o.craft?.stock??0):0)+(o.kind==='honey-cup'?Math.max(0,2-(o.craft?.progress??2)):0)+Number(o.kind==='lotus-planter'&&o.craft?.phase==='waiting')+Number(o.kind==='music-lock'&&o.craft?.phase!=='open'),0);
export function craftCandidate(p:CraftProfile,seed:number,engineVersion:string):LevelDefinition{
 const shape=Array<boolean>(81).fill(true),obstacles:Obstacle[]=[],occupied=new Set<number>(),at=(x:number,y:number)=>y*9+x;
 const corner=p.layout.startsWith('corner-'),opening=(i:number)=>corner&&i<18&&(p.layout==='corner-left'?i%9<3:i%9>=6);
 const placeable=(cells:number[])=>cells.every(i=>shape[i]&&!occupied.has(i)&&!opening(i)&&!(p.layout==='top'&&i%9<2));
 const add=(kind:CraftObstacle,cells:number[],hp:number,craft:CraftPiece)=>{if(!placeable(cells))throw Error('CRAFT_OVERLAP:'+kind+':'+cells);for(const i of cells)occupied.add(i);const o:Obstacle={id:`craft-${kind}-${cells[0]}`,kind,anchor:cells[0]!,footprint:cells,hp,maxHp:hp,craft};obstacles.push(o);return o;};
 const hp=(i:number)=>p.intro?1:Math.min(7,2+Math.ceil(p.load/2)+Number((i*7)%5<p.load%2+1));
 const groups=p.intro?1:Math.min(4,1+Math.ceil(p.load/2)),bank:number[]=[];
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){const depth=Math.floor(p.load/2),chosen=p.intro?y>=6&&x>=2&&x<=6:p.layout==='top'?y<Math.min(7,4+depth)&&x>1:p.layout==='bottom'?y>=Math.max(2,5-depth):p.layout==='sides'?y>0&&(x<Math.min(3,2+Math.floor(p.load/3))||x>=9-Math.min(3,2+Math.floor(p.load/3))):p.layout==='center'?x>=1&&x<=7&&y>=2&&y<=Math.min(8,5+depth):corner?!opening(at(x,y)):p.layout==='steps'?y>=2&&x<Math.min(9,y+depth):y>=3&&(x<3||x>5)||y===4||x===4&&y>1;if(chosen)bank.push(at(x,y));}
 const primary:Record<CraftKind,CraftObstacle>={snail:'snail-house',bees:'bee-waystation',apple:'apple-bough',lotus:'lotus-head',crane:'magnet-crane',ribbon:'ribbon-spool',gears:'gear-cluster',printer:'garden-printer',fan:'wind-tunnel',music:'garden-musicbox'};
 const secondary:Record<CraftKind,CraftObstacle>={snail:'snail-leaf',bees:'honey-cup',apple:'apple-fruit',lotus:'lotus-planter',crane:'crane-block',ribbon:'ribbon-band',gears:'loose-gear',printer:'print-sheet',fan:'wind-parcel',music:'music-lock'};
 if(p.kind==='snail'){
  for(const [n,y]of (p.intro?[6]:[3,5,7,1].slice(0,groups)).entries()){
   const start=p.layout==='top'?2:p.intro?2:0,length=p.intro?5:Math.min(8-start,4+p.load),path=Array.from({length},(_,x)=>at(start+x,y));if(!placeable(path))continue;
   const g='snail-'+n;add('snail-house',[path[0]!],1,{group:g,path,stock:path.length-1});for(const [tier,i]of path.slice(1).entries())add('snail-leaf',[i],hp(i),{group:g,tier});
  }
 }else if(p.kind==='fan'){
  for(const [n,y]of (p.intro?[6]:[2,5,7].slice(0,groups)).entries()){
   const mirrored=p.layout==='corner-right',x=mirrored?8:p.intro?2:p.layout==='top'?2:0,root=[at(x,y),at(x,y+1)],path=Array.from({length:p.intro?4:mirrored?8:8-x},(_,i)=>at(x+(mirrored?-1:1)*(i+1),y));if(!placeable([...root,...path]))continue;
   const g='fan-'+n;add('wind-tunnel',root,1,{group:g,path});for(const [tier,i]of path.entries())add('wind-parcel',[i],hp(i),{group:g,tier});
  }
 }else{
  const anchors=[at(3,5),at(0,3),at(6,3),at(0,6),at(6,6),at(3,1),at(6,0),at(0,0),at(3,3)];if(p.layout==='top')anchors.reverse();let count=0;
  for(const anchor of anchors){if(count>=groups)break;const cols=p.kind==='apple'||p.kind==='gears'?3:p.kind==='ribbon'?1:2,rows=p.kind==='ribbon'||p.kind==='bees'?1:2;if(anchor%9+cols>9||Math.floor(anchor/9)+rows>9)continue;
   const cells=Array.from({length:cols*rows},(_,i)=>anchor+i%cols+Math.floor(i/cols)*9);if(!placeable(cells))continue;
   const g='device-'+count,meta:CraftPiece={group:g,...(p.kind==='apple'?{stock:3}:{}),...(p.kind==='gears'?{stock:3}:{})};
   const root=add(primary[p.kind],cells,p.kind==='apple'?p.intro?1:Math.min(7,2+Math.ceil(p.load/2)):p.kind==='gears'?p.intro?2:Math.min(8,3+Math.ceil(p.load/2)):p.kind==='crane'||p.kind==='printer'||p.kind==='ribbon'?1:hp(anchor),meta);
   const candidates=[anchor+2,anchor+11,anchor+18,anchor+19,anchor+20,anchor-1,anchor+3].filter(i=>i>=0&&i<81&&Math.abs(i%9-anchor%9)<=3&&placeable([i]));
   if(p.kind==='bees'||p.kind==='lotus'||p.kind==='music')for(const [tier,i]of candidates.slice(0,p.kind==='lotus'?4:3).entries())add(secondary[p.kind],[i],hp(i),{group:g,tier,...(p.kind==='bees'?{progress:0,phase:'waiting' as const}:{phase:'waiting' as const})});
   if(p.kind==='printer'){
    const path=Array.from({length:Math.min(4,9-anchor%9)},(_,i)=>anchor+18+i).filter(i=>placeable([i]));root.craft!.path=path;
    for(const [tier,i]of path.entries())add('print-sheet',[i],p.intro?3:Math.max(3,hp(i)),{group:g,tier,progress:0});
   }
   if(p.kind==='crane'){
    const dock=candidates[0];if(dock!==undefined){root.craft!.dock=dock;add('crane-block',[dock],hp(dock),{group:g,delivered:true,tier:0});}
    for(const [tier,i]of candidates.slice(1,p.intro?3:6).entries())if(placeable([i]))add('crane-block',[i],hp(i),{group:g,tier:tier+1});
   }
   count++;
  }
 }
 for(const root of obstacles){if(root.kind==='bee-waystation'||root.kind==='lotus-head')root.craft!.stock=obstacles.filter(o=>o.craft?.group===root.craft!.group&&o.kind===(root.kind==='bee-waystation'?'honey-cup':'lotus-planter')).length*(root.kind==='bee-waystation'?2:1);}
 const roots=obstacles.filter(o=>o.kind===primary[p.kind]);if(!roots.length)throw Error('CRAFT_NO_DEVICE:'+p.kind+'/'+p.layout);
 const nearest=(i:number)=>roots.slice().sort((a,b)=>Math.abs(a.anchor%9-i%9)+Math.abs(Math.floor(a.anchor/9)-Math.floor(i/9))-Math.abs(b.anchor%9-i%9)-Math.abs(Math.floor(b.anchor/9)-Math.floor(i/9))||a.anchor-b.anchor)[0]!.craft!.group;
 const extra=(i:number):CraftPiece=>({group:['crane','ribbon','music'].includes(p.kind)?nearest(i):'bank',tier:i,...(p.kind==='bees'?{progress:2,phase:'filled' as const}:p.kind==='lotus'?{phase:'filled' as const}:p.kind==='music'?{phase:p.intro?'open' as const:'waiting' as const}:{}),...(p.kind==='printer'?{progress:0}:{})});
 const fill=bank.filter(i=>placeable([i]));for(const i of p.intro?fill.slice(0,3):fill)add(secondary[p.kind],[i],hp(i),extra(i));
 const template=():LevelDefinition=>({id:5801,version:'garden-craft-v3',engineVersion,width:9,height:9,shape,seed,colors:[...COLORS.slice(0,corner?3:4)],moves:100,difficulty:'normal',obstacles,goals:[],craft:{kind:p.kind,layout:p.layout}});
 for(const i of unsuppliedTileCells(template()))add(secondary[p.kind],[i],hp(i),extra(i));
 if(!p.intro){const free=new Set(shape.flatMap((_,i)=>!occupied.has(i)?[i]:[]));for(const o of obstacles){if(o.footprint.length!==1||o.kind===primary[p.kind])continue;const i=o.anchor,ns=[i-9,i+9,...(i%9?[i-1]:[]),...(i%9<8?[i+1]:[])];if(ns.some(n=>free.has(n))){o.hp=o.maxHp=Math.min(o.hp,(i%9+Math.floor(i/9))%2?2:1);if(o.kind==='honey-cup'){o.craft!.progress=2;o.craft!.phase='filled';}if(o.kind==='lotus-planter')o.craft!.phase='filled';if(o.kind==='music-lock')o.craft!.phase='open';}}}
 if(!p.intro&&p.load>1){const previous=craftCandidate({...p,load:p.load-1},seed,engineVersion);let missing=craftWork(previous.obstacles)+Math.max(3,Math.floor(occupied.size/15))-craftWork(obstacles);const deep=obstacles.filter(o=>o.kind!==primary[p.kind]&&o.hp>2);
  while(missing>0){let changed=false;for(const o of deep)if(o.hp<8){o.hp++;o.maxHp=o.hp;missing--;changed=true;if(!missing)break;}if(!changed)throw Error('CRAFT_LAYER_CAPACITY:'+p.kind+'/'+p.layout+'/'+p.load);}
 }
 const counts=new Map<Goal['kind'],number>();for(const o of obstacles){counts.set(o.kind,(counts.get(o.kind)??0)+1);if(o.kind==='snail-house')counts.set('snail-slime',(counts.get('snail-slime')??0)+(o.craft?.stock??0));if(o.kind==='apple-bough')counts.set('apple-fruit',(counts.get('apple-fruit')??0)+(o.craft?.stock??0));if(o.kind==='gear-cluster')counts.set('loose-gear',(counts.get('loose-gear')??0)+3);}
 const l=template();l.colors=[...COLORS.slice(0,p.intro?4:corner?3:81-occupied.size<=32?4:5)];l.goals=[...counts].filter(([,n])=>n>0).map(([kind,count])=>({kind,count,remaining:count}));
 if(corner){const initial=Array<Tile|null>(81).fill(null),x=p.layout==='corner-left'?0:6;for(const [i,color]of [COLORS[1],COLORS[0],COLORS[2],COLORS[0],COLORS[1],COLORS[0]].entries())if(!occupied.has(at(x+i%3,Math.floor(i/3))))initial[at(x+i%3,Math.floor(i/3))]={id:i+1,kind:'normal',color};l.initial=initial;}
 return l;
}
export interface CraftRecipe {seed:number;bare:number;powered:number}
export function craftDefinition(source:LevelDefinition,p:CraftProfile,recipe:CraftRecipe){const board=craftCandidate(p,recipe.seed,source.engineVersion),[name,hint]=craftCopy[p.kind];return withCampaignMoveBudget({...board,id:source.id,approved:true,difficulty:p.intro?'normal':source.difficulty,moves:20,craft:{...board.craft!,balance:{load:p.load,intro:p.intro,bareMoves:recipe.bare,poweredMoves:recipe.powered}},campaign:{...source.campaign!,beat:p.intro?'introduction':source.campaign!.beat},strategy:{id:'craft/'+craftKey(p),name,hint}});}
export function gardenCraftLevel(source:LevelDefinition){if(!supportsGardenCraft(source.engineVersion))return source;const p=craftProfile(source.id,source.difficulty);if(!p)return source;const recipe=(recipes as Record<string,CraftRecipe>)[craftKey(p)];if(!recipe)throw Error('LEVEL_CONTENT_PENDING');return craftDefinition(source,p,recipe);}

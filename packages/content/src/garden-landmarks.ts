import {COLORS,supportsGardenLandmarks,type LevelDefinition,type Obstacle,type Goal,type Tile} from '@garden/contracts';
import {LANDMARK_KINDS,LANDMARK_PRIMARY,LANDMARK_SECONDARY,type LandmarkKind,type LandmarkObstacle,type LandmarkPiece} from '../../contracts/src/garden-landmarks';
import {landmarkFutureCount} from '../../game-core/src/garden-landmarks';
import {WATERWORKS_LAYOUTS,type WaterworksLayout} from './garden-waterworks';
import {unsuppliedTileCells} from './refill-corridors';
import {withCampaignMoveBudget} from './campaign-moves';
import recipes from './landmark-recipes.json';
export const LANDMARK_INTRODUCTIONS=[7801,8001,8201,8401,8601,8801,9001,9201,9401,9601] as const;
export const LANDMARK_LAYOUTS=WATERWORKS_LAYOUTS;
export interface LandmarkProfile {kind:LandmarkKind;layout:WaterworksLayout;load:number;intro:boolean}
export const landmarkCopy:Record<LandmarkKind,readonly[string,string]>={
 turtle:['거북 분수 광장','물받이를 열어 물줄기를 거북 분수에 모으세요. 돌껍질이 열린 분수도 마지막에 수집하세요.'],
 bells:['풍경 종탑','고정쇠와 종탑을 타격하면 종이 한 단 내려와 가로줄을 울려요. 남은 종을 모두 내려 수집하세요.'],
 lift:['승강 화단','정차한 층의 꽃돌을 깨세요. 발판이 다음 층으로 내려가면 그 층의 꽃돌도 걷어내세요.'],
 solar:['해바라기 태양판','반사판을 펼쳐 그늘 덮개를 걷으세요. 모든 그늘이 사라지면 열린 중심을 수집하세요.'],
 arch:['포도 덩굴 아치','덩굴을 걷으면 아치 돌이 무너져 실제 통로가 열려요. 남은 아치까지 수집하세요.'],
 drawer:['수평 정원 서랍','손잡이를 때려 서랍을 꺼내 접으세요. 처음부터 보이던 나무 도구 모형도 따로 수집하세요.'],
 waterfall:['폭포 절벽','윗 저수조 둑을 깨 물을 아래층으로 보내세요. 남은 횟수로 아래층 수정과 물길 덮개를 수집하세요.'],
 bottle:['병속 정원','병목 봉인을 열면 흙 선반이 내려와요. 두 수정 새싹과 빈 병을 모두 수집하세요.'],
 airship:['별빛 비행선','계류줄을 끊어 비행선을 띄우세요. 내려놓은 두 화물도 다시 타격해 수집하세요.'],
 clock:['계절 정원 시계','눈·새싹·열매·낙엽 구역을 원하는 순서로 걷으세요. 네 부품이 빠지면 열린 중심을 수집하세요.'],
};
export function landmarkProfile(id:number,difficulty:LevelDefinition['difficulty']):LandmarkProfile|undefined{
 if(id<7801||id>20000||id%10===0)return;
 const lesson=LANDMARK_INTRODUCTIONS.findIndex(first=>id>=first&&id<first+3),offset=(id-1)%100;
 if(lesson<0&&![6,7,8].includes(offset))return;
 // The 7–9 slots do not replace any of the first three batches.
 const available=LANDMARK_INTRODUCTIONS.filter(first=>id>=first).length,index=lesson>=0?lesson:Math.floor((id-7801)/100)%available;
 const variant=lesson>=0?id-LANDMARK_INTRODUCTIONS[index]!:Math.floor((id-1)/100)+offset,intro=lesson>=0&&variant===0;
 const base=id<10000?4:id<14000?5:id<18000?6:6;
 return {kind:LANDMARK_KINDS[index]!,layout:intro?'bottom':LANDMARK_LAYOUTS[(index+variant)%8]!,load:intro?0:base+({normal:0,hard:1,super:2}[difficulty]),intro};
}
export const landmarkKey=(p:LandmarkProfile)=>`${p.kind}/${p.layout}/${p.load}/${Number(p.intro)}`;
export function landmarkProfiles(grade:(id:number)=>LevelDefinition['difficulty']){const all=new Map<string,LandmarkProfile>();for(let id=7801;id<=20000;id++){const p=landmarkProfile(id,grade(id));if(p)all.set(landmarkKey(p),p);}return [...all.values()];}
export const landmarkWork=(obs:readonly Obstacle[])=>obs.reduce((n,o)=>n+o.hp+(o.kind==='bell-tower'?o.maxHp*((o.landmark?.stock??1)-1):0)+(o.landmark?.stock??0)*Number(['garden-drawer','terrarium-bottle','starlight-airship'].includes(o.kind)),0);
export function landmarkCandidate(p:LandmarkProfile,seed:number,engineVersion:string,lower=false):LevelDefinition{
 const shape=Array<boolean>(81).fill(true),obstacles:Obstacle[]=[],occupied=new Set<number>(),at=(x:number,y:number)=>y*9+x;
 const corner=p.layout.startsWith('corner-'),opening=(i:number)=>corner&&i<18&&(p.layout==='corner-left'?i%9<3:i%9>=6);
 const placeable=(cells:number[])=>cells.every(i=>i>=0&&i<81&&shape[i]&&!occupied.has(i)&&!opening(i)&&!(p.layout==='top'&&i%9<2));
 const add=(kind:LandmarkObstacle,cells:number[],hp:number,landmark:LandmarkPiece)=>{if(!placeable(cells))throw Error('LANDMARK_OVERLAP:'+kind+':'+cells);for(const i of cells)occupied.add(i);const o:Obstacle={id:`landmark-${kind}-${cells[0]}`,kind,anchor:cells[0]!,footprint:cells,hp,maxHp:hp,landmark};obstacles.push(o);return o;};
 const rect=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>at(x+i%w,y+Math.floor(i/w)));
 const hp=(i:number)=>p.intro?1:Math.min(8,2+Math.ceil(p.load/2)+Number(i%3===0));
 const bank:number[]=[];for(let y=0;y<9;y++)for(let x=0;x<9;x++){const depth=Math.floor(p.load/2),chosen=p.intro?y>=6&&x>=2&&x<=6:p.layout==='top'?y<Math.min(7,3+depth)&&x>1:p.layout==='bottom'?y>=Math.max(2,5-depth):p.layout==='sides'?y>0&&(x<3||x>=6):p.layout==='center'?x>=1&&x<=7&&y>=2&&y<=7:corner?!opening(at(x,y)):p.layout==='steps'?y>=2&&x<Math.min(9,y+depth):y>=3&&(x<3||x>5)||y===4||x===4&&y>1;if(chosen)bank.push(at(x,y));}
 const primary=LANDMARK_PRIMARY[p.kind],secondary=LANDMARK_SECONDARY[p.kind];
 if(p.kind==='lift'){
  const x=p.layout==='corner-right'?4:3,y=2,path=[at(x,y),at(x,y+2),at(x,y+4)],g='lift';add(primary,rect(x,y,2,2),1,{group:g,path,progress:0});
  for(let tier=1;tier<3;tier++)for(const i of rect(x,y+tier*2,2,2))add('lift-pad',[i],1,{group:g,tier});
  for(let tier=1;tier<=3;tier++)for(const dx of [-1,2]){const i=at(x+dx,y+(tier-1)*2);if(placeable([i]))add('lift-stone',[i],hp(i),{group:g,tier});}
 }else{
  const w=p.kind==='bells'?2:3,h=['bells','turtle','arch','waterfall','bottle','clock'].includes(p.kind)?3:2;
  const positions=p.intro?[[3,4]]:p.layout==='top'?[[3,0],[6,3]]:p.layout==='corner-right'?[[0,2],[3,5]]:[[3,3],[0,5],[5,6],[6,1],[2,0]];
  const max=p.intro?1:['bells','drawer','airship'].includes(p.kind)?2:1;let n=0;
  for(const [x,y]of positions){const cells=rect(x!,y!,w,h);if(x!+w>9||y!+h>9||!placeable(cells))continue;const g='device-'+n,sites=['drawer','bottle','airship'].includes(p.kind)?[cells.at(-1)!,cells.at(-3)!]:undefined;
   add(primary,cells,['turtle','solar','arch','airship','clock'].includes(p.kind)?1:p.kind==='bells'?p.intro?1:Math.min(8,3+p.load):hp(cells[0]!),{group:g,frame:cells,...(sites?{sites,stock:2}:{}),...(p.kind==='bells'?{stock:3}:{}),...(p.kind==='bottle'?{phase:'sealed' as const}:{}),progress:0});if(++n>=max)break;
  }
 }
 const roots=obstacles.filter(o=>o.kind===primary);if(!roots.length)throw Error('LANDMARK_NO_DEVICE:'+landmarkKey(p));
 const nearest=(i:number)=>roots.slice().sort((a,b)=>Math.abs(a.anchor%9-i%9)+Math.abs(Math.floor(a.anchor/9)-Math.floor(i/9))-Math.abs(b.anchor%9-i%9)-Math.abs(Math.floor(b.anchor/9)-Math.floor(i/9))||a.anchor-b.anchor)[0]!.landmark!.group;
 const extra=(i:number):LandmarkPiece=>({group:nearest(i),tier:0});
 const filler=(i:number):LandmarkObstacle=>p.kind==='airship'?'mooring-rope':p.kind==='clock'?(['season-ice','season-leaf','season-fruit','season-autumn'] as const)[(i%9+Math.floor(i/9))%4]!:lower&&p.kind==='waterfall'&&i%4===0?'river-gem':secondary;
 for(const i of p.intro?bank.filter(i=>placeable([i])).slice(0,4):bank.filter(i=>placeable([i])))add(filler(i),[i],hp(i),extra(i));
 const template=():LevelDefinition=>({id:7801,version:'garden-landmarks-v4',engineVersion,width:9,height:9,shape,seed,colors:[...COLORS.slice(0,corner?3:4)],moves:100,difficulty:'normal',obstacles,goals:[],landmark:{kind:p.kind,layout:p.layout}});
 for(const i of unsuppliedTileCells(template()))add(filler(i),[i],hp(i),extra(i));
 // Preserve thin approachable skins; deeper layers and density do the high-level work.
 if(!p.intro){const free=new Set(shape.flatMap((_,i)=>!occupied.has(i)?[i]:[]));for(const o of obstacles){if(o.footprint.length!==1||o.kind==='lift-pad')continue;const i=o.anchor,ns=[i-9,i+9,...(i%9?[i-1]:[]),...(i%9<8?[i+1]:[])];if(ns.some(n=>free.has(n)))o.hp=o.maxHp=Math.min(o.hp,(i%9+Math.floor(i/9))%2?(p.kind==='bells'?3:2):(p.kind==='bells'?2:1));}}
 if(!p.intro&&p.load>1){const prev=landmarkCandidate({...p,load:p.load-1},seed,engineVersion,lower);let missing=landmarkWork(prev.obstacles)+3-landmarkWork(obstacles);const deep=obstacles.filter(o=>o.footprint.length===1&&o.hp>2&&o.kind!=='lift-pad');while(missing>0){let changed=false;for(const o of deep)if(o.hp<8){o.hp++;o.maxHp=o.hp;missing--;changed=true;if(!missing)break;}if(!changed)break;}}
 if(p.kind==='clock'&&p.intro){const covers=obstacles.filter(o=>o.kind.startsWith('season-')&&o.kind!=='season-clock'),types=['season-ice','season-leaf','season-fruit','season-autumn'] as const;for(const [i,o]of covers.entries())o.kind=types[i%4]!;}
 for(const r of roots){const kinds=p.kind==='turtle'?['turtle-basin']:p.kind==='solar'?['shade-cover']:p.kind==='arch'?['grape-limb']:p.kind==='airship'?['mooring-rope']:[];r.landmark!.total=p.kind==='clock'?4:Math.max(1,obstacles.filter(o=>o.landmark?.group===r.landmark!.group&&kinds.includes(o.kind)).length);}
 const counts=new Map<Goal['kind'],number>();for(const o of obstacles)counts.set(o.kind,(counts.get(o.kind)??0)+1);for(const kind of ['tool-model','crystal-sprout','airship-cargo'] as const){const future=obstacles.reduce((n,o)=>n+landmarkFutureCount(o,kind),0);if(future)counts.set(kind,(counts.get(kind)??0)+future);}
 const l=template();l.colors=[...COLORS.slice(0,p.intro?4:corner?3:81-occupied.size<=32?4:5)];l.goals=[...counts].filter(([,n])=>n>0).map(([kind,count])=>({kind,count,remaining:count}));
 if(corner){const initial=Array<Tile|null>(81).fill(null),x=p.layout==='corner-left'?0:6;for(const [i,color]of [COLORS[1],COLORS[0],COLORS[2],COLORS[0],COLORS[1],COLORS[0]].entries())if(!occupied.has(at(x+i%3,Math.floor(i/3))))initial[at(x+i%3,Math.floor(i/3))]={id:i+1,kind:'normal',color};l.initial=initial;}
 if(p.kind==='waterfall'&&!lower){const next=landmarkCandidate(p,seed+13759,engineVersion,true);next.journey={stage:2};l.journey={stage:1,next};}
 return l;
}
export interface LandmarkRecipe {seed:number;bare:number;powered:number}
export function landmarkDefinition(source:LevelDefinition,p:LandmarkProfile,recipe:LandmarkRecipe){const board=landmarkCandidate(p,recipe.seed,source.engineVersion),[name,hint]=landmarkCopy[p.kind];if(board.journey?.next)board.journey.next.id=source.id;return withCampaignMoveBudget({...board,id:source.id,approved:true,difficulty:p.intro?'normal':source.difficulty,moves:20,landmark:{...board.landmark!,balance:{load:p.load,intro:p.intro,bareMoves:recipe.bare,poweredMoves:recipe.powered}},campaign:{...source.campaign!,beat:p.intro?'introduction':source.campaign!.beat},strategy:{id:'landmark/'+landmarkKey(p),name,hint}});}
export function gardenLandmarkLevel(source:LevelDefinition){if(!supportsGardenLandmarks(source.engineVersion))return source;const p=landmarkProfile(source.id,source.difficulty);if(!p)return source;const recipe=(recipes as Record<string,LandmarkRecipe>)[landmarkKey(p)];if(!recipe)throw Error('LEVEL_CONTENT_PENDING');return landmarkDefinition(source,p,recipe);}

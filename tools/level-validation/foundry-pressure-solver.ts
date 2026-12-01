import {applyAction,createGame,findMatches,isSpecial,legalActions,stateHash} from '@garden/core';
import type {Action,GameState,LevelDefinition} from '@garden/contracts';
import type {Solution} from './validate';
const remaining=(s:GameState)=>s.goals.reduce((n,g)=>n+g.remaining,0);
function preview(s:GameState,a:Action){
 if(a.type==='tap')return 1000+(s.cells[a.at]?.tile?.kind==='rainbow'?500:0);
 if(a.type!=='swap')return 0;
 const first=s.cells[a.from]!.tile,second=s.cells[a.to]!.tile;
 if(isSpecial(first)&&isSpecial(second))return 10000+(first?.kind==='rainbow'||second?.kind==='rainbow'?500:0);
 if(isSpecial(first)||isSpecial(second))return 1000+Number(first?.kind==='rainbow'||second?.kind==='rainbow')*400;
 s.cells[a.from]!.tile=second;s.cells[a.to]!.tile=first;
 let score=0;
 try{
  const ids=new Set<string>();
  for(const group of findMatches(s)){
   score+=group.cells.length*5+Number(group.cells.length>=4)*20;
   for(const at of group.cells){
    score+=s.cells[at]!.frost*3;
    for(const n of [at-9,at+9,...(at%9?[at-1]:[]),...(at%9<8?[at+1]:[])]){const id=s.cells[n]?.obstacleId;if(id)ids.add(id);}
   }
  }
  for(const id of ids){const o=s.obstacles[id]!;score+=o.hp===1?12:8;if(['marble-dispenser','postal-sorter','compass-cannon','sand-support'].includes(o.kind))score+=7;}
 }finally{s.cells[a.from]!.tile=first;s.cells[a.to]!.tile=second;}
 return score;
}
/** Offline authoring policy: preview all swaps, then simulate the strongest
 * local matches and all real special combinations. No runtime assistance. */
export function solveFoundryPressure(level:LevelDefinition,policy:'goal'|'special'='goal'):Solution{
 let state=createGame(level);const actions:Action[]=[];let shuffles=0;const initialChoices=legalActions(state).length;
 while(state.status==='playing'&&actions.length<100){
  const ranked=legalActions(state).map((a,i)=>({a,i,score:preview(state,a)})).sort((a,b)=>b.score-a.score||a.i-b.i);
  const candidates=ranked.filter((r,i)=>i<8||r.score>=10000||r.a.type==='tap'&&state.cells[r.a.at]?.tile?.kind==='rainbow');
  let best:{a:Action;state:GameState;score:number;shuffles:number}|undefined;
  for(const {a}of candidates){const r=applyAction(state,a);if(!r.accepted||r.state.status==='error')continue;
   const reshuffles=r.events.filter(e=>e.type==='shuffle').length;
   const score=(remaining(state)-remaining(r.state))*100+Number(r.state.status==='won')*100000-Number(r.state.status==='lost')*20000-reshuffles*2000+r.state.cells.filter(c=>isSpecial(c.tile)).length*(policy==='special'?45:12)+r.events.filter(e=>e.type==='hit').length*9+r.events.filter(e=>e.type==='remove').length*(policy==='special'?.5:.1);
   if(!best||score>best.score)best={a,state:r.state,score,shuffles:reshuffles};
  }
  if(!best)break;actions.push(best.a);state=best.state;shuffles+=best.shuffles;
 }
 return {actions,status:state.status,hash:stateHash(state),movesLeft:state.moves,initialChoices,shuffles};
}

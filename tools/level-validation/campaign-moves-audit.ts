/** Offline audit. Never reads or writes player data. */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,type LevelDefinition} from '@garden/contracts';
import {APPROVED_LEVEL_COUNT} from '@garden/content';
import {createGame,validateLevel} from '@garden/core';
import {publishedLevel} from '../../apps/api/src/level-content';
import {campaignMoveBudget,MIN_CAMPAIGN_MOVES} from '../../packages/content/src/campaign-moves';

const argument=(name:string)=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3);
const root=argument('out')??'output/verification/campaign-moves-v127';
await mkdir(root,{recursive:true});
type Previous={id:number;moves:number;boardHash?:string};
const before=await readFile(argument('baseline')??'output/verification/campaign-moves-v125/audit.json','utf8').then(text=>{
 const parsed=JSON.parse(text) as Previous[]|{rows:Previous[]};return Array.isArray(parsed)?parsed:parsed.rows;
}).catch(()=>[] as Previous[]);
const oldMoves=new Map(before.map(level=>[level.id,level.moves]));
const oldHashes=new Map(before.filter(level=>level.boardHash).map(level=>[level.id,level.boardHash]));
type AuditRow=ReturnType<typeof campaignMoveBudget>&{
 id:number;moves:number;before:number|undefined;difficulty:LevelDefinition['difficulty'];family:string;
 obstacles:number;frost:number;gates:number;boardHash:string;
};
const errors:Array<{id:number;issues:string[]}>=[],rows:AuditRow[]=[];
const boardHash=(level:LevelDefinition):string=>{
 const {moves,version,journey,...board}=level;
 return createHash('sha256').update(JSON.stringify({...board,...(journey?{journey:{stage:journey.stage,next:journey.next?boardHash(journey.next):null}}:{})})).digest('hex');
};
for(let id=1;id<=APPROVED_LEVEL_COUNT;id++){
 const level=publishedLevel(id,ENGINE_VERSION),budget=campaignMoveBudget(level),issues=validateLevel(level);
 if(level.moves<MIN_CAMPAIGN_MOVES||level.moves<budget.allowance)issues.push('MOVE_ALLOWANCE');
 if(oldHashes.has(id)&&oldHashes.get(id)!==boardHash(level))issues.push('CHANGED_BOARD');
 try{if(createGame(level).moves!==level.moves)issues.push('INITIAL_MOVE_COUNT');}catch(error){issues.push(String(error));}
 if(issues.length)errors.push({id,issues});
 rows.push({id,moves:level.moves,before:oldMoves.get(id),difficulty:level.difficulty,
  family:level.strategy?.id.split('/')[0]??(level.gardenStage?'route':'ordinary'),...budget,
  obstacles:level.obstacles.length,frost:Object.values(level.frost??{}).reduce((n,hp)=>n+hp,0),
  gates:level.gardenStage?.gates.length??0,boardHash:boardHash(level)});
 if(id===107)await writeFile(root+'/107-after.json',JSON.stringify(level));
 if(id%2000===0)console.log(`Audited ${id}/${APPROVED_LEVEL_COUNT}`);
}
const group=(items:readonly AuditRow[])=>{
 const ordered=items.map(row=>row.moves).sort((a,b)=>a-b);
 return {count:items.length,minimum:ordered[0],median:ordered[Math.floor(ordered.length/2)],p90:ordered[Math.floor(ordered.length*.9)],maximum:ordered.at(-1),
  mean:items.reduce((sum,row)=>sum+row.moves,0)/items.length,beforeMean:items.reduce((sum,row)=>sum+(row.before??row.moves),0)/items.length};
};
const ranges=[[1,100],[101,500],[501,2000],[2001,6000],[6001,12000],[12001,APPROVED_LEVEL_COUNT]];
const byBand=ranges.flatMap(([start,end])=>(['normal','hard','super'] as const).map(difficulty=>({start,end,difficulty,
 ...group(rows.filter(row=>row.id>=start!&&row.id<=end!&&row.difficulty===difficulty))})));
const summary={...group(rows),minimum:Math.min(...rows.map(row=>row.moves)),maximum:Math.max(...rows.map(row=>row.moves)),
 reduced:rows.filter(row=>row.before!==undefined&&row.moves<row.before).length,
 unchanged:rows.filter(row=>row.moves===row.before).length,
 increased:rows.filter(row=>row.before!==undefined&&row.moves>row.before).length,
 previouslyBelowMinimum:before.filter(level=>level.moves<MIN_CAMPAIGN_MOVES).length,
 errors,samples:rows.filter(row=>[1,10,39,50,54,107,357,554,557,558,801,1301,1501,19911,19998,20000].includes(row.id))};
const byDifficulty=(['normal','hard','super'] as const).map(difficulty=>({difficulty,...group(rows.filter(row=>row.difficulty===difficulty))}));
const byFamily=[...new Set(rows.map(row=>row.family))].map(family=>({family,...group(rows.filter(row=>row.family===family))}));
await writeFile(root+'/audit.json',JSON.stringify({summary,byDifficulty,byBand,byFamily,rows},null,2));
console.log(JSON.stringify(summary));if(errors.length)process.exitCode=1;

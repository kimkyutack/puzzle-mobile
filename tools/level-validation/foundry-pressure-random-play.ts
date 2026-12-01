import {readFile,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION,type Action,type LevelDefinition} from '@garden/contracts';
import {replay,stateHash,validateLevel} from '@garden/core';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {solveFoundryPressure} from './foundry-pressure-solver';
import {solve} from './validate';
const root='output/verification/foundry-pressure-v2',report=[];
for(const id of [1902,2402,3002,3602,17477,17577])for(const seed of [17347,89381])for(const powered of [false,true]){
 const source=publishedLevel(id,ENGINE_VERSION),prepared=prepareRunInitial(powered?{...source,powerRainbow:true}:source,[],true,seed,powered?startGiftPowers(3):[]),level=prepared.level;
 if(validateLevel(level).length||JSON.stringify(level.obstacles)!==JSON.stringify(source.obstacles)||powered&&prepared.giftPlacements.length!==4)throw Error('INVALID_RANDOM_START:'+id);
 const results=(['goal','special'] as const).map(p=>solveFoundryPressure(level,p));if(results.some(r=>r.status==='error'))throw Error('RANDOM_ENGINE_ERROR:'+id);
 const result=results.sort((a,b)=>Number(b.status==='won')-Number(a.status==='won')||a.shuffles-b.shuffles||a.actions.length-b.actions.length)[0]!;
 if(result.status==='error')throw Error('RANDOM_ENGINE_ERROR:'+id);const replayed=replay(level,result.actions);if(!replayed.accepted||stateHash(replayed.state)!==result.hash)throw Error('RANDOM_REPLAY_MISMATCH:'+id);
 const row={id,seed,powered,status:result.status,used:result.actions.length,moves:source.moves,shuffles:result.shuffles};report.push(row);console.log(JSON.stringify(row));
}
await writeFile(root+'/random-play.json',JSON.stringify({engine:ENGINE_VERSION,rows:report,note:'Greedy policy outcomes are not human win rates. Losing a random board is allowed; engine errors and illegal starts are not.'},null,2));
const source=publishedLevel(1902,ENGINE_VERSION),seed=17347,prepared=prepareRunInitial({...source,powerRainbow:true},[],true,seed,startGiftPowers(3));
const solutions=[...(['goal','special'] as const).map(p=>solveFoundryPressure(prepared.level,p)),...(['goal','special'] as const).map(p=>solve(prepared.level,p))].filter(r=>r.status==='won'&&!r.shuffles).sort((a,b)=>a.actions.length-b.actions.length);
if(!solutions[0])throw Error('NO_RANDOM_CAPTURE_PATH');
const file=root+'/cases.json',cases=JSON.parse(await readFile(file,'utf8')) as {key:string;level:LevelDefinition;actions:Action[]}[];
const key='1902-random-powered';await writeFile(file,JSON.stringify([...cases.filter(c=>c.key!==key),{key,kind:'spinner',name:'도토리 팽이 · 새 게임 시작',level:prepared.level,actions:solutions[0].actions,expectedHash:solutions[0].hash,powered:true,gifts:prepared.giftPlacements,randomStart:true,runSeed:seed}]));

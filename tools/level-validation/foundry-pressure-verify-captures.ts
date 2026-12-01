import {readFile,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION,type LevelDefinition,type Action} from '@garden/contracts';
import {replay,stateHash} from '@garden/core';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
type Case={key:string;level:LevelDefinition;powered:boolean;actions:Action[];expectedHash:string;randomStart?:boolean;runSeed?:number};
const root='output/verification/foundry-pressure-v2',cases=JSON.parse(await readFile(root+'/cases.json','utf8')) as Case[];
const rows=[];
for(const c of cases){
 const source=publishedLevel(c.level.id,ENGINE_VERSION),prepared=prepareRunInitial(c.powered?{...source,powerRainbow:true}:source,[],c.randomStart??false,c.runSeed??c.level.seed,c.powered?startGiftPowers(3):[]);
 if(JSON.stringify(prepared.level)!==JSON.stringify(c.level))throw Error('NOT_PUBLISHED_DEFINITION:'+c.key);
 const r=replay(c.level,c.actions);if(!r.accepted||r.state.status!=='won'||stateHash(r.state)!==c.expectedHash)throw Error('BAD_PUBLISHED_REPLAY:'+c.key);
 let recorded=false;
 try{const v=JSON.parse(await readFile(`output/playwright/foundry-pressure-v2/${c.key}-verified.json`,'utf8'));if(v.hash!==c.expectedHash||v.steps!==c.actions.length)throw Error('STALE_VIDEO:'+c.key);recorded=true;}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
 rows.push({key:c.key,published:true,recorded,actions:c.actions.length,hash:c.expectedHash});
}
for(const id of [1902,2002,2202,2402,2602,2802,3002,3202,3402,3602])if(!rows.some(r=>r.key===id+'-powered'&&r.recorded))throw Error('MISSING_MODE_CAPTURE:'+id);
await writeFile(root+'/capture-verification.json',JSON.stringify({engine:ENGINE_VERSION,rows},null,2));console.log('Published definitions and browser input hashes verified:',rows.filter(r=>r.recorded).length);

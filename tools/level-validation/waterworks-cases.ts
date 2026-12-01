import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,RAINBOW_FALLBACK_ENGINE_VERSION,type Action} from '@garden/contracts';
import {replay,stateHash,validateLevel} from '@garden/core';
import {WATERWORKS_INTRODUCTIONS,waterworksProfile,waterworksCandidate,waterworksKey,waterworksDefinition,waterworksCopy} from '../../packages/content/src/garden-waterworks';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import type {WaterworksCertificate} from './waterworks-build';
const root='output/verification/waterworks-v2';const all:Record<string,WaterworksCertificate>={};for(let i=0;i<6;i++){try{Object.assign(all,JSON.parse(await readFile(root+'/chunks/worker-'+i+'.json','utf8')));}catch{}}
const hash=createHash('sha256');for(const path of ['packages/game-core/src/garden-waterworks.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])hash.update(await readFile(path));const core=hash.digest('hex');
const cases=[],missing=[];
for(const first of WATERWORKS_INTRODUCTIONS){const id=first+2,source={...publishedLevel(id,RAINBOW_FALLBACK_ENGINE_VERSION),engineVersion:ENGINE_VERSION},p=waterworksProfile(id,source.difficulty)!,key=waterworksKey(p),c=all[key];const signature=createHash('sha256').update(core).update(JSON.stringify(waterworksCandidate(p,27539,ENGINE_VERSION))).digest('hex');if(!c||c.signature!==signature){missing.push({id,key});continue;}
 const plain=waterworksDefinition(source,p,{seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves});if(validateLevel(plain).length)throw Error('INVALID_CASE:'+id);
 const served=publishedLevel(id,ENGINE_VERSION);if(JSON.stringify(served)!==JSON.stringify(plain))throw Error('PUBLIC_DEFINITION_MISMATCH:'+id);
 const prepared=prepareRunInitial({...plain,powerRainbow:true},[],false,c.seed,startGiftPowers(3));const level=prepared.level,r=replay(level,c.powered);if(!r.accepted||r.state.status!=='won'||r.events.some(e=>e.type==='shuffle'))throw Error('CASE_REPLAY:'+id);
 const gifts=(level.initial??[]).flatMap((t,at)=>t&&t.kind!=='normal'&&t.kind!=='seed'?[{at,kind:t.kind}]:[]);if(gifts.length!==4)throw Error('FOUR_GIFTS:'+id);
 cases.push({key:id+'-powered',kind:p.kind,name:waterworksCopy[p.kind][0],level,actions:c.powered,expectedHash:stateHash(r.state),powered:true,gifts,profile:key,publishedLevelHash:createHash('sha256').update(JSON.stringify(served)).digest('hex'),bareMoves:c.bareMoves,poweredMoves:c.poweredMoves});
}
if(!missing.length){await writeFile(root+'/cases.json.tmp',JSON.stringify(cases));await rename(root+'/cases.json.tmp',root+'/cases.json');}console.log(JSON.stringify({ready:cases.map(c=>({id:c.level.id,kind:c.kind,moves:c.level.moves,used:c.actions.length})),missing},null,2));

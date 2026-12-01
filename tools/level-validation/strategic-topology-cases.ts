import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION} from '@garden/contracts';
import {replay,stateHash,validateLevel} from '@garden/core';
import {topologyProfile,topologyDefinition,topologyKey} from '../../packages/content/src/strategic-topology';
import {publishedLevelBase as publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import type {TopologyCertificate} from './strategic-topology-build';
const root='output/verification/strategic-topology',all:Record<string,TopologyCertificate>={};
for(let i=0;i<6;i++)Object.assign(all,JSON.parse(await fs.readFile(root+'/chunks/worker-'+i+'.json','utf8')));
const stages=JSON.parse(await fs.readFile(root+'/stages.json','utf8')) as {id:number;key:string}[];
const wanted=['waterworks/lens/4/entry-gate','waterworks/lens/4/linked-courts','waterworks/lens/4/upper-lock','craft/fan/4/upper-lock','foundry/domino/4/linked-courts','landmark/waterfall/4/linked-courts'];
const cases=[],missing=[];
for(const key of wanted){const c=all[key],stage=stages.find(s=>s.key===key);if(!c||!stage){missing.push(key);continue;}
 const source=publishedLevel(stage.id,ENGINE_VERSION),p=topologyProfile(source)!;if(topologyKey(p)!==key)throw Error('PROFILE_MISMATCH');
 const l=topologyDefinition(source,p,{seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves});if(validateLevel(l).length)throw Error('INVALID_CASE:'+key);
 const prepared=prepareRunInitial({...l,powerRainbow:true},[],false,l.seed,startGiftPowers(3));const r=replay(prepared.level,c.powered);if(!r.accepted||r.state.status!=='won'||r.events.some(e=>e.type==='shuffle')){missing.push(key);continue;}
 const gifts=(prepared.level.initial??[]).flatMap((t,at)=>t&&t.kind!=='normal'&&t.kind!=='seed'?[{at,kind:t.kind}]:[]);if(gifts.length!==4)throw Error('GIFTS');
 cases.push({key:stage.id+'-powered',kind:p.kind,name:l.strategy?.name,level:prepared.level,actions:c.powered,expectedHash:stateHash(r.state),powered:true,gifts,profile:key,publishedLevelHash:createHash('sha256').update(JSON.stringify(l)).digest('hex'),bareMoves:c.bareMoves,poweredMoves:c.poweredMoves});
}
if(process.argv.includes('--regression')){
 const fixture=JSON.parse(await fs.readFile('tests/fixtures/earned-power-machine-collision.json','utf8'));const level={...fixture.level,engineVersion:ENGINE_VERSION};const r=replay(level,fixture.actions);if(!r.accepted||r.state.status==='error')throw Error('COLLISION_REPLAY');
 cases.push({key:'collision-regression',kind:'spinner',name:'획득 아이템 위치 점검',level,actions:fixture.actions,expectedHash:stateHash(r.state),powered:false,gifts:[],profile:'collision-regression',publishedLevelHash:'internal-regression',bareMoves:fixture.actions.length,poweredMoves:fixture.actions.length});
}
await fs.writeFile(root+'/cases.json',JSON.stringify(cases));console.log(JSON.stringify({ready:cases.map(c=>({key:c.key,profile:c.profile,moves:c.level.moves,used:c.actions.length})),missing},null,2));

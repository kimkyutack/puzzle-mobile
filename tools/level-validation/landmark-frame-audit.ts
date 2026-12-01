import {landmarkFutureCount} from '../../packages/game-core/src/garden-landmarks';
import {readFile,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION,type GameState,type Goal,type Action} from '@garden/contracts';
import {actionWithFrames,createGame,validateLevel} from '@garden/core';
import {landmarkCandidate,type LandmarkProfile} from '../../packages/content/src/garden-landmarks';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import type {LandmarkCertificate} from './landmark-build';
const certificates=JSON.parse(await readFile('packages/content/src/landmark-proofs.json','utf8')) as Record<string,LandmarkCertificate>;
function visible(s:GameState,g:Goal){return Object.values(s.obstacles).reduce((n,o)=>n+Number(o.kind===g.kind)+landmarkFutureCount(o,g.kind),0);}
let frameCount=0,actions=0;const rows=[];
for(const [key,c]of Object.entries(certificates)){
 const base=landmarkCandidate(c.profile,c.seed,ENGINE_VERSION);if(validateLevel(base).length)throw Error('INVALID:'+key);
 const powered=prepareRunInitial({...base,powerRainbow:true},[],false,c.seed,startGiftPowers(3)).level;
 for(const [scenario,l,route]of [['ordinary',base,c.bare],['streak3-powered-rainbow',powered,c.powered]] as const){let s=createGame(l),frames=0;
  const check=(s:GameState)=>{frameCount++;frames++;const occupied=new Set<number>();for(const o of Object.values(s.obstacles))for(const at of o.footprint){if(occupied.has(at)||s.cells[at]?.obstacleId!==o.id||s.cells[at]?.tile)throw Error('OWNER_OVERLAP:'+key+':'+scenario+':'+at);occupied.add(at);}for(const [at,cell]of s.cells.entries())if(cell.obstacleId&&(!s.obstacles[cell.obstacleId]||cell.tile))throw Error('CELL_OVERLAP:'+key+':'+at);
   for(const g of s.goals)if(g.remaining!==visible(s,g))throw Error('INVISIBLE_GOAL:'+key+':'+scenario+':'+g.kind+':'+g.remaining+':'+visible(s,g));
  };
  check(s);for(const a of route){if(a.type!=='swap'&&a.type!=='tap')throw Error('INVENTORY:'+key);const r=actionWithFrames(s,a);if(!r.accepted||r.events.some(e=>e.type==='shuffle'))throw Error('INPUT:'+key);for(const f of r.frames)check(f.state);s=r.state;check(s);actions++;}
  if(s.status!=='won')throw Error('NOT_WON:'+key+':'+scenario);rows.push({key,scenario,actions:route.length,frames,status:s.status});
 }
}
const result={engine:ENGINE_VERSION,profiles:Object.keys(certificates).length,scenarios:rows.length,actions,frames:frameCount,solidOverlaps:0,invisibleGoals:0,inventoryActions:0,reshuffles:0,rows};await writeFile('output/verification/landmark-v4/frame-audit.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:undefined}));

import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {ENGINE_VERSION,type GameState,type Goal} from '@garden/contracts';
import {actionWithFrames,createGame,validateLevel} from '@garden/core';
import {topologyCandidate,topologyWork,topologyKey,type TopologyProfile} from '../../packages/content/src/strategic-topology';
import {landmarkFutureCount} from '../../packages/game-core/src/garden-landmarks';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import type {TopologyCertificate} from './strategic-topology-build';
const out='output/verification/strategic-topology';
const all=JSON.parse(await fs.readFile('packages/content/src/strategic-topology-proofs.json','utf8')) as Record<string,TopologyCertificate>;
const worker=process.argv.find(a=>a.startsWith('--worker='))?.slice(9);
if(!worker){
 const count=4;
 const results=await Promise.allSettled(Array.from({length:count},(_,i)=>new Promise<void>((resolve,reject)=>{const child=spawn(process.execPath,['--import','tsx','tools/level-validation/strategic-topology-audit.ts',`--worker=${i}/${count}`],{stdio:['ignore','pipe','pipe']});child.stdout.on('data',b=>process.stdout.write(b));child.stderr.on('data',b=>process.stderr.write(b));child.on('exit',code=>code===0?resolve():reject(Error('AUDIT_WORKER:'+i)));})));
 if(results.some(r=>r.status==='rejected'))throw Error('FRAME_AUDIT_FAILED');
 const parts=[];for(let i=0;i<count;i++)parts.push(JSON.parse(await fs.readFile(out+'/frame-audit-part-'+i+'.json','utf8')));
 const result={engine:ENGINE_VERSION,profiles:parts.reduce((n,p)=>n+p.profiles,0),scenarios:parts.reduce((n,p)=>n+p.scenarios,0),frames:parts.reduce((n,p)=>n+p.frames,0),inputs:parts.reduce((n,p)=>n+p.inputs,0),solidOverlaps:0,invisibleGoals:0,cutoutTiles:0,inventoryInputs:0,reshuffles:0,rows:parts.flatMap(p=>p.rows)};
 await fs.writeFile(out+'/frame-audit.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:undefined}));process.exit(0);
}
const [part,count]=worker.split('/').map(Number),owned=Object.entries(all).filter((_,i)=>i%count===part);
function visible(s:GameState,g:Goal){
 let count=Object.values(s.obstacles).reduce((sum,o)=>sum+Number(o.kind===g.kind)+landmarkFutureCount(o,g.kind)+
  Number(g.kind==='snail-slime'&&o.kind==='snail-house')*(o.craft?.stock??0)+
  Number(g.kind==='apple-fruit'&&o.kind==='apple-bough')*(o.craft?.stock??0)+
  Number(g.kind==='loose-gear'&&o.kind==='gear-cluster')*3+
  Number(g.kind==='water-puddle'&&o.kind==='sea-sponge')*(o.hydro?.water??0)+
  Number(g.kind==='leaf-bale'&&o.kind==='leaf-press'),0);
 if(['frost','honey-trail','snail-slime','water-puddle'].includes(g.kind))count+=s.cells.reduce((sum,c)=>sum+c.frost,0);
 return count;
}
let frames=0,inputs=0;const rows=[];
for(const [key,c]of owned){
 const base=topologyCandidate(c.profile,c.seed);base.moves=Math.min(100,Math.max(20,c.bareMoves,c.poweredMoves)+2);if(validateLevel(base).length)throw Error('STATIC:'+key);
 const gifted=prepareRunInitial({...base,powerRainbow:true},[],false,c.seed,startGiftPowers(3)).level;
 for(const [scenario,level,route]of [['ordinary',base,c.bare],['streak3-powered-rainbow',gifted,c.powered]] as const){
  let s=createGame(level),count=0;
  const check=(state:GameState)=>{frames++;count++;const owners=new Set<number>();for(const o of Object.values(state.obstacles))for(const at of o.footprint){if(owners.has(at)||!state.cells[at]?.exists||state.cells[at]?.obstacleId!==o.id||state.cells[at]?.tile)throw Error('SOLID_OVERLAP:'+key+':'+scenario+':'+at);owners.add(at);}
   for(const [at,cell]of state.cells.entries())if(cell.tile&&!cell.exists||cell.obstacleId&&(!state.obstacles[cell.obstacleId]||cell.tile))throw Error('CELL_OWNERSHIP:'+key+':'+at);
   for(const g of state.goals)if(g.remaining!==visible(state,g))throw Error('INVISIBLE_OBJECTIVE:'+key+':'+scenario+':'+g.kind+':'+g.remaining+':'+visible(state,g));
  };
  check(s);for(const a of route){if(a.type!=='tap'&&a.type!=='swap')throw Error('INVENTORY:'+key);const r=actionWithFrames(s,a);if(!r.accepted||r.events.some(e=>e.type==='shuffle'))throw Error('ACTION:'+key);for(const f of r.frames)check(f.state);s=r.state;check(s);inputs++;}
  if(s.status!=='won')throw Error('NOT_WON:'+key);rows.push({key,scenario,inputs:route.length,frames:count});
 }
}
const groups=new Map<string,TopologyProfile[]>();for(const c of Object.values(all)){const p=c.profile,k=p.family+'/'+p.kind+'/'+p.form;groups.set(k,[...(groups.get(k)??[]),p]);}
for(const [key,ps]of groups){ps.sort((a,b)=>a.load-b.load);let previous=-1;for(const p of ps){const work=topologyWork(topologyCandidate(p,27539));if(work<=previous)throw Error('NON_RISING_WORK:'+topologyKey(p));previous=work;}}
const result={engine:ENGINE_VERSION,profiles:owned.length,scenarios:rows.length,frames,inputs,solidOverlaps:0,invisibleGoals:0,cutoutTiles:0,inventoryInputs:0,reshuffles:0,rows};await fs.writeFile(out+'/frame-audit-part-'+part+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:undefined,worker:part}));

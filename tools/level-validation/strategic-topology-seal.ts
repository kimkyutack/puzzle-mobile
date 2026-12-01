import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION} from '@garden/contracts';
import {topologyCandidate} from '../../packages/content/src/strategic-topology';
import {landmarkCandidate} from '../../packages/content/src/garden-landmarks';
import {craftCandidate} from '../../packages/content/src/garden-craft';
import {waterworksCandidate} from '../../packages/content/src/garden-waterworks';
import type {TopologyCertificate} from './strategic-topology-build';
const root='output/verification/strategic-topology';
const audit=JSON.parse(await fs.readFile(root+'/frame-audit.json','utf8'));
const all=JSON.parse(await fs.readFile('packages/content/src/strategic-topology-proofs.json','utf8')) as Record<string,TopologyCertificate>;
if(audit.engine!==ENGINE_VERSION||audit.profiles!==Object.keys(all).length||audit.scenarios!==Object.keys(all).length*2||audit.solidOverlaps||audit.invisibleGoals||audit.cutoutTiles||audit.inventoryInputs||audit.reshuffles)throw Error('AUDIT_REQUIRED');
const source=createHash('sha256');for(const path of ['packages/game-core/src/garden-landmarks.ts','packages/game-core/src/garden-craft.ts','packages/game-core/src/garden-waterworks.ts','packages/game-core/src/garden-foundry.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])source.update(await fs.readFile(path));const core=source.digest('hex');
for(const [key,c]of Object.entries(all)){
 for(const [scenario,route]of [['ordinary',c.bare],['streak3-powered-rainbow',c.powered]] as const)if(!audit.rows.some((r:{key:string;scenario:string;inputs:number})=>r.key===key&&r.scenario===scenario&&r.inputs===route.length))throw Error('ROUTE_NOT_AUDITED:'+key);
 c.signature=createHash('sha256').update(core).update(JSON.stringify(topologyCandidate(c.profile,27539))).digest('hex');
}
await fs.writeFile('packages/content/src/strategic-topology-proofs.json',JSON.stringify(all)+'\n');
for(let i=0;i<6;i++){const file=root+'/chunks/worker-'+i+'.json',part=JSON.parse(await fs.readFile(file,'utf8'));for(const key of Object.keys(part))if(all[key])part[key]=all[key];await fs.writeFile(file,JSON.stringify(part));}
const summary=JSON.parse(await fs.readFile(root+'/summary.json','utf8'));summary.coreSignature=core;summary.auditedFrames=audit.frames;await fs.writeFile(root+'/summary.json',JSON.stringify(summary,null,2));
if(process.argv.includes('--retained'))for(const [family,candidate]of [['landmark',landmarkCandidate],['craft',craftCandidate],['waterworks',waterworksCandidate]] as const){
 const file='packages/content/src/'+family+'-proofs.json',proofs=JSON.parse(await fs.readFile(file,'utf8'));
 const hash=createHash('sha256');for(const path of ['packages/game-core/src/garden-'+(family==='landmark'?'landmarks':family)+'.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])hash.update(await fs.readFile(path));const retainedCore=hash.digest('hex');
 for(const c of Object.values(proofs) as {profile:never;engineVersion:string;signature:string}[])c.signature=createHash('sha256').update(retainedCore).update(JSON.stringify(candidate(c.profile,27539,c.engineVersion))).digest('hex');
 await fs.writeFile(file,JSON.stringify(proofs)+'\n');
}
console.log('Sealed',Object.keys(all).length,'audited map certificates; engine',ENGINE_VERSION);

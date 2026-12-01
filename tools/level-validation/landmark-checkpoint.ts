/** Publish only certificates whose board and rules exactly match the working tree. */
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION} from '@garden/contracts';
import {landmarkCandidate} from '../../packages/content/src/garden-landmarks';
import type {LandmarkCertificate} from './landmark-build';
const root='output/verification/landmark-v4',all:Record<string,LandmarkCertificate>={};for(let i=0;i<6;i++)try{Object.assign(all,JSON.parse(await readFile(`${root}/chunks/worker-${i}.json`,'utf8')));}catch{}
const h=createHash('sha256');for(const p of ['packages/game-core/src/garden-landmarks.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])h.update(await readFile(p));const core=h.digest('hex'),recipes:Record<string,unknown>={};
for(const [key,c]of Object.entries(all)){const signature=createHash('sha256').update(core).update(JSON.stringify(landmarkCandidate(c.profile,27539,ENGINE_VERSION))).digest('hex');if(c.signature===signature)recipes[key]={seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves};}
const file='packages/content/src/landmark-recipes.json';await writeFile(file+'.checkpoint',JSON.stringify(recipes)+'\n');await rename(file+'.checkpoint',file);console.log('Current verified recipes:',Object.keys(recipes).length);

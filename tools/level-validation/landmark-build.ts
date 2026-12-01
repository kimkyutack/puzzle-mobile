import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,SOLID_STRUCTURES_ENGINE_VERSION,type Action} from '@garden/contracts';
import {createGame,replay,validateLevel,findMatches} from '@garden/core';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {landmarkProfiles,landmarkCandidate,landmarkKey,landmarkProfile,LANDMARK_INTRODUCTIONS,type LandmarkProfile,type LandmarkRecipe} from '../../packages/content/src/garden-landmarks';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {unsuppliedTileCells} from '../../packages/content/src/refill-corridors';
import {solve as exhaustive,type Solution} from './validate';
import {solveFoundryPressure as solve} from './foundry-pressure-solver';
const root='output/verification/landmark-v4';await mkdir(root+'/chunks',{recursive:true});
export type LandmarkCertificate={profile:LandmarkProfile;seed:number;bare:Action[];powered:Action[];bareMoves:number;poweredMoves:number;signature:string;engineVersion:string;revalidatedFrom?:string};
const worker=process.argv.find(a=>a.startsWith('--worker='))?.slice(9),only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
const sourceHash=createHash('sha256');for(const path of ['packages/game-core/src/garden-landmarks.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])sourceHash.update(await readFile(path));const coreSignature=sourceHash.digest('hex');const profileSignature=(p:LandmarkProfile)=>createHash('sha256').update(coreSignature).update(JSON.stringify(landmarkCandidate(p,27539,ENGINE_VERSION))).digest('hex');
const bareFloor=(p:LandmarkProfile)=>p.intro?1:12+p.load,poweredFloor=(p:LandmarkProfile)=>p.intro?1:10+p.load;
function best(a:Solution,b:Solution){return b.status==='won'&&!b.shuffles&&(a.status!=='won'||a.shuffles||b.actions.length<a.actions.length)?b:a;}
if(worker){const [part,count]=worker.split('/').map(Number) as [number,number],profiles=JSON.parse(await readFile(root+'/profiles.json','utf8')) as LandmarkProfile[],file=root+'/chunks/worker-'+part+'.json';
 const cache:Record<string,LandmarkCertificate>={};for(let i=0;i<count;i++)try{Object.assign(cache,JSON.parse(await readFile(root+'/chunks/worker-'+i+'.json','utf8')));}catch{}
 const owned=new Set(profiles.filter((_,i)=>i%count===part).map(landmarkKey));let certificates:Record<string,LandmarkCertificate>=Object.fromEntries(Object.entries(cache).filter(([key])=>owned.has(key)));
 const failures=[];
 for(const [index,p]of profiles.entries()){
  const key=landmarkKey(p),signature=profileSignature(p);if(index%count!==part||only&&only!==key)continue;
  if(certificates[key]?.signature===signature)continue;
  const previous=certificates[key]??cache[key];
  // Reuse an authoring route only after replaying every input against the
  // current board and engine. This also catches changed goals or phase rules.
  if(previous){
   try{const level=landmarkCandidate(p,previous.seed,ENGINE_VERSION),gifted=prepareRunInitial({...level,powerRainbow:true},[],false,previous.seed,startGiftPowers(3)).level;
    const bare=replay(level,previous.bare),powered=replay(gifted,previous.powered);
    if(!validateLevel(level).length&&bare.accepted&&powered.accepted&&bare.state.status==='won'&&powered.state.status==='won'&&!bare.events.some(e=>e.type==='shuffle')&&!powered.events.some(e=>e.type==='shuffle')&&previous.bare.length>=bareFloor(p)&&previous.powered.length>=poweredFloor(p)){
     certificates[key]={...previous,engineVersion:ENGINE_VERSION,signature,revalidatedFrom:previous.signature};await writeFile(file+'.tmp',JSON.stringify(certificates));await rename(file+'.tmp',file);console.log(JSON.stringify({revalidated:key,worker:part}));continue;
    }
   }catch{}
  }
  let accepted:LandmarkCertificate|undefined;const trials=[];
  for(let attempt=0;attempt<20;attempt++){
   const seed=27539+index*7919+attempt*3571;
   try{const level=landmarkCandidate(p,seed,ENGINE_VERSION),errors=validateLevel(level);if(errors.length||unsuppliedTileCells(level).length)throw Error('INVALID:'+errors.join(','));if(findMatches(createGame(level)).length)throw Error('INITIAL_MATCH');
    let plain=best(solve(level,'goal'),solve(level,'special'));
    if(attempt>=16&&(plain.status!=='won'||plain.shuffles||plain.actions.length>98))plain=best(plain,exhaustive(level));
    if(plain.status!=='won'||plain.shuffles||plain.actions.length>98||plain.actions.length<bareFloor(p)){trials.push({attempt,bare:plain.actions.length,status:plain.status,shuffles:plain.shuffles});continue;}
    const gifted=prepareRunInitial({...level,powerRainbow:true},[],false,seed,startGiftPowers(3)).level;
    let enhanced=best(solve(gifted,'goal'),solve(gifted,'special'));
    if(attempt>=16&&(enhanced.status!=='won'||enhanced.shuffles))enhanced=best(enhanced,exhaustive(gifted));
    trials.push({attempt,bare:plain.actions.length,powered:enhanced.actions.length,status:enhanced.status,shuffles:enhanced.shuffles});
    if(enhanced.status!=='won'||enhanced.shuffles||enhanced.actions.length>98||enhanced.actions.length<poweredFloor(p))continue;
    accepted={profile:p,seed,bare:plain.actions,powered:enhanced.actions,bareMoves:plain.actions.length,poweredMoves:enhanced.actions.length,signature,engineVersion:ENGINE_VERSION};break;
   }catch(error){trials.push({attempt,error:String(error)});}
  }
  if(!accepted){await writeFile(root+`/failed-${key.replaceAll('/','-')}.json`,JSON.stringify({key,trials},null,2));failures.push(key);console.log(JSON.stringify({failed:key,worker:part}));continue;}
  certificates[key]=accepted;await writeFile(file+'.tmp',JSON.stringify(certificates));await rename(file+'.tmp',file);console.log(JSON.stringify({worker:part,key,bare:accepted.bareMoves,powered:accepted.poweredMoves,done:Object.keys(certificates).length}));
 }
 if(failures.length)throw Error('LANDMARK_UNCERTIFIED:'+failures.join(','));
}else{
 const priority=LANDMARK_INTRODUCTIONS.map(id=>landmarkKey(landmarkProfile(id+2,publishedLevel(id+2,SOLID_STRUCTURES_ENGINE_VERSION).difficulty)!));
 const rank=(p:LandmarkProfile)=>{const i=priority.indexOf(landmarkKey(p));return i<0?100:i;};
 const profiles=landmarkProfiles(id=>publishedLevel(id,SOLID_STRUCTURES_ENGINE_VERSION).difficulty).sort((a,b)=>rank(a)-rank(b));await writeFile(root+'/profiles.json',JSON.stringify(profiles));
 for(const p of profiles){const l=landmarkCandidate(p,27539,ENGINE_VERSION),e=validateLevel(l);if(e.length||unsuppliedTileCells(l).length)throw Error('STATIC:'+landmarkKey(p)+':'+e.join(','));}
 const count=6;const workers=await Promise.allSettled(Array.from({length:count},(_,part)=>new Promise<void>((resolve,reject)=>{const child=spawn(process.execPath,['--import','tsx','tools/level-validation/landmark-build.ts',`--worker=${part}/${count}`],{stdio:['ignore','pipe','pipe']});child.stdout.on('data',d=>process.stdout.write(d));child.stderr.on('data',d=>process.stderr.write(d));child.on('exit',code=>code===0?resolve():reject(Error('WORKER:'+part+':'+code)));})));
 if(workers.some(r=>r.status==='rejected'))throw Error('LANDMARK_WORKERS_FAILED');
 const all:Record<string,LandmarkCertificate>={};for(let i=0;i<count;i++)Object.assign(all,JSON.parse(await readFile(root+'/chunks/worker-'+i+'.json','utf8')));
 const recipes:Record<string,LandmarkRecipe>={},proofs:Record<string,LandmarkCertificate>={};for(const p of profiles){const key=landmarkKey(p),c=all[key];if(!c||c.signature!==profileSignature(p))throw Error('MISSING:'+key);recipes[key]={seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves};proofs[key]=c;}
 const target='packages/content/src/landmark-recipes.json';await writeFile(target+'.tmp',JSON.stringify(recipes)+'\n');await rename(target+'.tmp',target);await writeFile('packages/content/src/landmark-proofs.json',JSON.stringify(proofs)+'\n');
 await writeFile(root+'/summary.json',JSON.stringify({engine:ENGINE_VERSION,profiles:profiles.length,scenarios:['no-inventory','third-streak-plus-powered-rainbow'],noPurchasedTools:true,noReshuffle:true,note:'Offline authoring routes, not human win rates.'},null,2));console.log('Published landmark profiles:',profiles.length);
}

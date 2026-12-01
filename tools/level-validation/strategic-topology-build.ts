import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,type Action} from '@garden/contracts';
import {validateLevel,replay,createGame,findMatches} from '@garden/core';
import {publishedLevelBase as publishedLevel} from '../../apps/api/src/level-content';
import {topologyProfile,topologyKey,topologyCandidate,topologyWork,type TopologyProfile} from '../../packages/content/src/strategic-topology';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {solveFoundryPressure as solve} from './foundry-pressure-solver';
import {unsuppliedTileCells} from '../../packages/content/src/refill-corridors';
const root='output/verification/strategic-topology';await fs.mkdir(root+'/chunks',{recursive:true});
export interface TopologyCertificate {profile:TopologyProfile;seed:number;bare:Action[];powered:Action[];bareMoves:number;poweredMoves:number;signature:string;work:number;holes:number;free:number}
const hash=createHash('sha256');for(const file of ['packages/game-core/src/garden-landmarks.ts','packages/game-core/src/garden-craft.ts','packages/game-core/src/garden-waterworks.ts','packages/game-core/src/garden-foundry.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])hash.update(await fs.readFile(file));const coreSignature=hash.digest('hex');
const profileSignature=(p:TopologyProfile)=>createHash('sha256').update(coreSignature).update(JSON.stringify(topologyCandidate(p,27539))).digest('hex');
const worker=process.argv.find(a=>a.startsWith('--worker='))?.slice(9);
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
if(worker){
 const [part,count]=worker.split('/').map(Number),profiles=JSON.parse(await fs.readFile(root+'/profiles.json','utf8')) as TopologyProfile[],path=root+'/chunks/worker-'+part+'.json';
 let certificates:Record<string,TopologyCertificate>={};try{certificates=JSON.parse(await fs.readFile(path,'utf8'));}catch{}
 const failures=[];
 for(const [index,p]of profiles.entries()){
  if(index%count!==part||only&&only!==topologyKey(p))continue;const key=topologyKey(p),signature=profileSignature(p);
  if(certificates[key]?.signature===signature)continue;
  const previous=certificates[key];
  if(previous)try{const l=topologyCandidate(p,previous.seed),gifted=prepareRunInitial({...l,powerRainbow:true},[],false,previous.seed,startGiftPowers(3)).level;const a=replay(l,previous.bare),b=replay(gifted,previous.powered);if(!validateLevel(l).length&&a.accepted&&b.accepted&&a.state.status==='won'&&b.state.status==='won'&&!a.events.some(e=>e.type==='shuffle')&&!b.events.some(e=>e.type==='shuffle')){certificates[key]={...previous,signature,work:topologyWork(l),holes:l.shape.filter(x=>!x).length,free:l.shape.filter(Boolean).length-l.obstacles.flatMap(o=>o.footprint).length};await fs.writeFile(path+'.tmp',JSON.stringify(certificates));await fs.rename(path+'.tmp',path);console.log(JSON.stringify({revalidated:key,worker:part}));continue;}}catch{}
  const attempts=[];let accepted:TopologyCertificate|undefined;
  for(let attempt=0;attempt<16;attempt++)try{
   const seed=27539+index*7919+attempt*3571,l=topologyCandidate(p,seed),errors=validateLevel(l);if(errors.length||unsuppliedTileCells(l).length)throw Error('STATIC:'+errors.join(','));if(findMatches(createGame(l)).length)throw Error('INITIAL_MATCH');
   let bare=solve(l);if(bare.status!=='won'||bare.shuffles)bare=solve(l,'special');
   if(bare.status!=='won'||bare.shuffles||bare.actions.length<12+p.load||bare.actions.length>96){attempts.push({attempt,scenario:'bare',status:bare.status,moves:bare.actions.length,shuffles:bare.shuffles});continue;}
   const gifted=prepareRunInitial({...l,powerRainbow:true},[],false,seed,startGiftPowers(3)).level;
   let powered=solve(gifted);if(powered.status!=='won'||powered.shuffles)powered=solve(gifted,'special');
   if(powered.status!=='won'||powered.shuffles||powered.actions.length<9+p.load||powered.actions.length>96){attempts.push({attempt,scenario:'powered',status:powered.status,moves:powered.actions.length,shuffles:powered.shuffles});continue;}
   for(const [level,result]of [[l,bare],[gifted,powered]] as const){const check=replay(level,result.actions);if(!check.accepted||check.state.status!=='won')throw Error('REPLAY');}
   accepted={profile:p,seed,bare:bare.actions,powered:powered.actions,bareMoves:bare.actions.length,poweredMoves:powered.actions.length,signature,work:topologyWork(l),holes:l.shape.filter(x=>!x).length,free:l.shape.filter(Boolean).length-l.obstacles.flatMap(o=>o.footprint).length};break;
  }catch(error){attempts.push({attempt,error:String(error)});}
  if(!accepted){failures.push(key);await fs.writeFile(root+'/failed-'+key.replaceAll('/','-')+'.json',JSON.stringify({key,attempts},null,2));console.log(JSON.stringify({failed:key,worker:part}));continue;}
  certificates[key]=accepted;await fs.writeFile(path+'.tmp',JSON.stringify(certificates));await fs.rename(path+'.tmp',path);console.log(JSON.stringify({worker:part,key,bare:accepted.bareMoves,powered:accepted.poweredMoves,done:Object.keys(certificates).length}));
 }
 if(failures.length)throw Error('UNCERTIFIED:'+failures.join(','));
}else{
 const profiles=new Map<string,TopologyProfile>(),stages=[];
 for(let id=1;id<=20000;id++){const l=publishedLevel(id,ENGINE_VERSION),p=topologyProfile(l);if(!p)continue;profiles.set(topologyKey(p),p);stages.push({id,key:topologyKey(p)});}
 const list=[...profiles.values()];await fs.writeFile(root+'/profiles.json',JSON.stringify(list));await fs.writeFile(root+'/stages.json',JSON.stringify(stages));
 console.log(JSON.stringify({profiles:list.length,stages:stages.length,modes:new Set(list.map(p=>p.family+'/'+p.kind)).size}));
 const count=6;const results=await Promise.allSettled(Array.from({length:count},(_,part)=>new Promise<void>((resolve,reject)=>{const child=spawn(process.execPath,['--import','tsx','tools/level-validation/strategic-topology-build.ts',`--worker=${part}/${count}`],{stdio:['ignore','pipe','pipe']});child.stdout.on('data',b=>process.stdout.write(b));child.stderr.on('data',b=>process.stderr.write(b));child.on('exit',code=>code===0?resolve():reject(Error('WORKER:'+part)));})));
 if(results.some(r=>r.status==='rejected'))throw Error('TOPOLOGY_BUILD_FAILED');
 const certificates:Record<string,TopologyCertificate>={};for(let i=0;i<count;i++)Object.assign(certificates,JSON.parse(await fs.readFile(root+'/chunks/worker-'+i+'.json','utf8')));
 const recipes:Record<string,{seed:number;bare:number;powered:number}>={},proofs:Record<string,TopologyCertificate>={};for(const p of list){const key=topologyKey(p),c=certificates[key];if(c?.signature!==profileSignature(p))throw Error('MISSING:'+key);recipes[key]={seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves};proofs[key]=c;}
 for(const [file,data]of [['strategic-topology-recipes',recipes],['strategic-topology-proofs',proofs]] as const){const path='packages/content/src/'+file+'.json';await fs.writeFile(path+'.tmp',JSON.stringify(data)+'\n');await fs.rename(path+'.tmp',path);}
 await fs.writeFile(root+'/summary.json',JSON.stringify({coreSignature,engine:ENGINE_VERSION,profiles:list.length,stages:stages.length,modes:new Set(list.map(p=>p.family+'/'+p.kind)).size,scenarios:list.length*2,noInventory:true,noReshuffle:true,note:'Offline authoring certificates, not human win rates.'},null,2));
 console.log('Strategic topology catalogue ready:',list.length);
}

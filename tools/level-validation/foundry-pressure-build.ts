import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,GARDEN_FOUNDRY_ENGINE_VERSION,type Action} from '@garden/contracts';
import {createGame,replay,validateLevel,findMatches} from '@garden/core';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {foundryPressureProfiles,foundryPressureCandidate,foundryPressureKey,type FoundryPressureProfile,type FoundryPressureRecipe} from '../../packages/content/src/foundry-pressure';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {unsuppliedTileCells} from '../../packages/content/src/refill-corridors';
import {solve as exhaustive,type Solution} from './validate';
import {solveFoundryPressure as solve} from './foundry-pressure-solver';

const root='output/verification/foundry-pressure-v2';await mkdir(root+'/chunks',{recursive:true});
type Certificate={profile:FoundryPressureProfile;seed:number;bare:Action[];powered:Action[];bareMoves:number;poweredMoves:number;signature:string;engineVersion?:string};
const worker=process.argv.find(a=>a.startsWith('--worker='))?.slice(9),only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
export const poweredFloor=(p:FoundryPressureProfile)=>p.intro?6:8+p.load;
export const bareFloor=(p:FoundryPressureProfile)=>p.intro?8:10+Math.ceil(p.load*1.5);
const policySource=await readFile('tools/level-validation/foundry-pressure-solver.ts');
const profileSignature=(p:FoundryPressureProfile)=>createHash('sha256').update(JSON.stringify(foundryPressureCandidate(p,17347,ENGINE_VERSION))).update(policySource).digest('hex');
function best(a:Solution,b:Solution){return b.status==='won'&&!b.shuffles&&(a.status!=='won'||a.shuffles||b.actions.length<a.actions.length)?b:a;}
if(worker){
 const [part,count]=worker.split('/').map(Number) as [number,number];
 const profiles=JSON.parse(await readFile(root+'/profiles.json','utf8')) as FoundryPressureProfile[];
 const file=root+'/chunks/worker-'+part+'.json';let certificates:Record<string,Certificate>={};
 try{certificates=JSON.parse(await readFile(file,'utf8'));}catch{}
 const ownKeys=new Set(profiles.filter((_,i)=>i%count===part).map(foundryPressureKey));
 certificates=Object.fromEntries(Object.entries(certificates).filter(([key])=>ownKeys.has(key)));
 const previous:Record<string,Certificate>=JSON.parse(await readFile(root+'/cache.json','utf8'));
 for(const [i,p]of profiles.entries())if(i%count===part&&previous[foundryPressureKey(p)])certificates[foundryPressureKey(p)]=previous[foundryPressureKey(p)]!;
 const failures:string[]=[];
 for(const [index,p]of profiles.entries()){
  const key=foundryPressureKey(p);if(index%count!==part||only&&only!==key)continue;
  if(certificates[key]?.signature===profileSignature(p)){const c=certificates[key]!,l=foundryPressureCandidate(p,c.seed,ENGINE_VERSION),g=prepareRunInitial({...l,powerRainbow:true},[],false,c.seed,startGiftPowers(3)).level;
   const bare=replay(l,c.bare),power=replay(g,c.powered);
   if(bare.accepted&&power.accepted&&bare.state.status==='won'&&power.state.status==='won'&&!bare.events.some(e=>e.type==='shuffle')&&!power.events.some(e=>e.type==='shuffle')&&c.bare.length>=bareFloor(p)&&c.powered.length>=poweredFloor(p))continue;
  }
  let accepted:Certificate|undefined;const trials=[];
  for(let attempt=0;attempt<24;attempt++){
   if(attempt>0&&attempt%4===0)console.log(JSON.stringify({search:key,worker:part,attempt}));
   const seed=17347+index*7919+attempt*3571;
   try{
    const level=foundryPressureCandidate(p,seed,ENGINE_VERSION),errors=validateLevel(level);
    if(errors.length||unsuppliedTileCells(level).length)throw Error('INVALID:'+errors.join(','));
    if(findMatches(createGame(level)).length)throw Error('INITIAL_MATCH');
    let plain=solve(level,'goal');
    if(plain.status!=='won'||plain.shuffles)plain=best(plain,solve(level,'special'));
    if(attempt>=16&&(plain.status!=='won'||plain.shuffles||plain.actions.length>98))plain=best(plain,exhaustive(level));
    if(plain.status!=='won'||plain.shuffles||plain.actions.length>98||plain.actions.length<bareFloor(p)){trials.push({attempt,bare:plain.actions.length,status:plain.status,shuffles:plain.shuffles});continue;}
    const gifted=prepareRunInitial({...level,powerRainbow:true},[],false,seed,startGiftPowers(3)).level;
    let enhanced=solve(gifted,'goal');enhanced=best(enhanced,solve(gifted,'special'));
    if(attempt>=16&&(enhanced.status!=='won'||enhanced.shuffles||enhanced.actions.length>plain.actions.length+2))enhanced=best(enhanced,exhaustive(gifted));
    trials.push({attempt,bare:plain.actions.length,powered:enhanced.actions.length,status:enhanced.status,shuffles:enhanced.shuffles});
    if(enhanced.status!=='won'||enhanced.shuffles||enhanced.actions.length<poweredFloor(p))continue;
    accepted={profile:p,seed,bare:plain.actions,powered:enhanced.actions,bareMoves:plain.actions.length,poweredMoves:enhanced.actions.length,signature:profileSignature(p),engineVersion:ENGINE_VERSION};break;
   }catch(error){trials.push({attempt,error:String(error)});}
  }
  if(!accepted){await writeFile(root+`/failed-${key.replaceAll('/','-')}.json`,JSON.stringify({key,trials},null,2));failures.push(key);console.log(JSON.stringify({failed:key,worker:part}));continue;}
  certificates[key]=accepted;
  await writeFile(file+'.tmp',JSON.stringify(certificates));await rename(file+'.tmp',file);
  console.log(JSON.stringify({worker:part,key,bare:accepted.bareMoves,powered:accepted.poweredMoves,done:Object.keys(certificates).length}));
 }
 if(failures.length)throw Error('FOUNDRY_PRESSURE_UNCERTIFIED:'+failures.join(','));
}else{
 const profiles=foundryPressureProfiles(id=>publishedLevel(id,GARDEN_FOUNDRY_ENGINE_VERSION).difficulty);
 await writeFile(root+'/profiles.json',JSON.stringify(profiles));
 // Static geometry errors are content bugs, not seed-search failures.
 for(const p of profiles){const l=foundryPressureCandidate(p,17347,ENGINE_VERSION),e=validateLevel(l);if(e.length||unsuppliedTileCells(l).length)throw Error('STATIC:'+foundryPressureKey(p)+':'+e.join(','));}
 const previous:Record<string,Certificate>={};for(let i=0;i<6;i++){try{Object.assign(previous,JSON.parse(await readFile(root+'/chunks/worker-'+i+'.json','utf8')));}catch{}}
 await writeFile(root+'/cache.json',JSON.stringify(previous));
 const count=6;
 const workers=await Promise.allSettled(Array.from({length:count},(_,part)=>new Promise<void>((resolve,reject)=>{
  const child=spawn(process.execPath,['--import','tsx','tools/level-validation/foundry-pressure-build.ts',`--worker=${part}/${count}`],{stdio:['ignore','pipe','pipe']});
  child.stdout.on('data',d=>process.stdout.write(d));child.stderr.on('data',d=>process.stderr.write(d));child.on('exit',code=>code===0?resolve():reject(Error('WORKER:'+part+':'+code)));
 })));
 if(workers.some(r=>r.status==='rejected'))throw Error('FOUNDRY_PRESSURE_WORKERS_FAILED');
 const all:Record<string,Certificate>={};for(let i=0;i<count;i++)Object.assign(all,JSON.parse(await readFile(root+'/chunks/worker-'+i+'.json','utf8')));
 const recipes:Record<string,FoundryPressureRecipe>={};const proofs:Record<string,Certificate>={};
 for(const p of profiles){const key=foundryPressureKey(p),c=all[key];if(!c)throw Error('MISSING:'+key);recipes[key]={seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves};proofs[key]=c;}
 const target='packages/content/src/foundry-pressure-recipes.json';await writeFile(target+'.tmp',JSON.stringify(recipes)+'\n');await rename(target+'.tmp',target);
 await writeFile('packages/content/src/foundry-pressure-proofs.json',JSON.stringify(proofs)+'\n');
 await writeFile(root+'/summary.json',JSON.stringify({engine:ENGINE_VERSION,profiles:profiles.length,scenariosPerProfile:['no-inventory','third-streak-plus-powered-rainbow'],noPurchasedTools:true,noReshuffle:true,poweredMinimum:'introduction 6; ordinary 8 + load',note:'Automated certification, not human win rates.'},null,2));
 console.log('Published balanced profiles:',profiles.length);
}

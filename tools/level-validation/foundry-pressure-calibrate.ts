import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {ENGINE_VERSION,type Action,type LevelDefinition} from '@garden/contracts';
import {replay} from '@garden/core';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {foundryPressureCandidate,type FoundryPressureProfile} from '../../packages/content/src/foundry-pressure';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {solveFoundryPressure} from './foundry-pressure-solver';
import {solve} from './validate';
const root='output/verification/foundry-pressure-v2/calibration';await mkdir(root,{recursive:true});
type Certificate={profile:FoundryPressureProfile;seed:number;signature:string;bare:Action[];powered:Action[];bareMoves:number;poweredMoves:number;calibrated?:number};
const input=JSON.parse(await readFile('packages/content/src/foundry-pressure-proofs.json','utf8')) as Record<string,Certificate>,entries=Object.entries(input);
const worker=process.argv.find(a=>a.startsWith('--worker='))?.slice(9);
const samples=await readFile('output/verification/foundry-pressure-v2/cases.json','utf8').then(JSON.parse).catch(()=>[]) as {level:LevelDefinition;powered:boolean;actions:Action[]}[];
function best(level:LevelDefinition,current:Action[],next:Action[]){if(next.length>=current.length)return current;const r=replay(level,next);return r.accepted&&r.state.status==='won'&&!r.events.some(e=>e.type==='shuffle')?next:current;}
if(worker){
 const part=Number(worker),file=root+`/worker-${part}.json`;let output:Record<string,Certificate>={};try{output=JSON.parse(await readFile(file,'utf8'));}catch{}
 for(const [index,[key,c]]of entries.entries())if(index%6===part){
  if(output[key]?.signature===c.signature&&output[key]?.seed===c.seed&&output[key]?.calibrated===1)continue;
  const level=foundryPressureCandidate(c.profile,c.seed,ENGINE_VERSION),gifted=prepareRunInitial({...level,powerRainbow:true},[],false,c.seed,startGiftPowers(3)).level;
  let bare=best(level,c.bare,solveFoundryPressure(level,'special').actions),powered=c.powered;
  for(const sample of samples)if(sample.level.seed===c.seed&&JSON.stringify(sample.level.obstacles)===JSON.stringify(level.obstacles)){
   if(sample.powered)powered=best(gifted,powered,sample.actions);else bare=best(level,bare,sample.actions);
  }
  const limit=30+c.profile.load*3;
  if(bare.length>limit)bare=best(level,bare,solve(level).actions);
  if(powered.length>bare.length||powered.length>limit)powered=best(gifted,powered,solve(gifted).actions);
  const result={...c,bare,powered,bareMoves:bare.length,poweredMoves:powered.length,calibrated:1};output[key]=result;
  await writeFile(file+'.tmp',JSON.stringify(output));await rename(file+'.tmp',file);
  console.log(JSON.stringify({worker:part,key,bare:bare.length,powered:powered.length,oldBare:c.bareMoves}));
 }
}else{
 if(entries.length!==598)throw Error('INCOMPLETE_AUTHORING_CATALOGUE');
 await Promise.all(Array.from({length:6},(_,part)=>new Promise<void>((resolve,reject)=>{
  const child=spawn(process.execPath,['--import','tsx','tools/level-validation/foundry-pressure-calibrate.ts',`--worker=${part}`],{stdio:['ignore','pipe','pipe']});child.stdout.on('data',d=>process.stdout.write(d));child.stderr.on('data',d=>process.stderr.write(d));child.on('exit',code=>code===0?resolve():reject(Error('CALIBRATION_WORKER:'+part)));
 })));
 const calibrated:Record<string,Certificate>={};for(let part=0;part<6;part++)Object.assign(calibrated,JSON.parse(await readFile(root+`/worker-${part}.json`,'utf8')));
 const proofs:Record<string,Certificate>={},recipes:Record<string,{seed:number;bare:number;powered:number}>={};
 for(const [key,c]of entries){const row=calibrated[key];if(!row||row.signature!==c.signature||row.seed!==c.seed)throw Error('MISSING_CALIBRATION:'+key);proofs[key]=row;recipes[key]={seed:row.seed,bare:row.bareMoves,powered:row.poweredMoves};}
 for(const [file,data]of [['packages/content/src/foundry-pressure-proofs.json',proofs],['packages/content/src/foundry-pressure-recipes.json',recipes]] as const){await writeFile(file+'.tmp',JSON.stringify(data)+'\n');await rename(file+'.tmp',file);}
 console.log('Calibrated move budgets:',Object.keys(proofs).length);
}

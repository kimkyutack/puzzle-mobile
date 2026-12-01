import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {ENGINE_VERSION,type Action} from '@garden/contracts';
import {createGame,findMatches,legalActions,replay,validateLevel} from '@garden/core';
import {foundryCandidate,foundryProfiles,foundryProfileKey,type FoundryProfile} from '../../packages/content/src/garden-foundry';
import {solve} from './validate';

const output='output/verification/foundry-batch1';
await mkdir(output,{recursive:true});
const saved:Record<string,[number,number]>={};
const proof:Record<string,{seed:number;actions:Action[];moves:number}>={};
let cached:typeof proof={};try{cached=JSON.parse(await readFile('packages/content/src/garden-foundry-proofs.json','utf8'));}catch{}
try{Object.assign(cached,JSON.parse(await readFile(output+'/proofs-checkpoint.json','utf8')));}catch{}
const profiles=foundryProfiles();
const only=process.argv.find(s=>s.startsWith('--kind='))?.split('=')[1];
let attempts=0;
for(const [index,p]of profiles.entries()){
 if(only&&p.kind!==only)continue;
 const key=foundryProfileKey(p);
 let found=false;
 const previous=cached[key]??cached[`${p.kind}/${p.layout}/${p.layers}/0`];
 if(previous){try{
  const level=foundryCandidate(p,previous.seed,ENGINE_VERSION),r=replay(level,previous.actions);
  if(r.accepted&&r.state.status==='won'&&!r.events.some(e=>e.type==='shuffle')){saved[key]=[previous.seed,previous.moves];proof[key]=previous;found=true;}
  else for(const policy of ['goal','special'] as const){const repaired=solve(level,policy,previous.actions);if(repaired.status==='won'&&!repaired.shuffles&&repaired.actions.length<=80){saved[key]=[previous.seed,repaired.actions.length];proof[key]={seed:previous.seed,actions:repaired.actions,moves:repaired.actions.length};found=true;break;}}
 }catch{}}
 for(let attempt=0;!found&&attempt<140;attempt++){
  attempts++;
  if(attempt>0&&attempt%10===0)console.log('search',key,attempt);
  const seed=42137+(index+1)*7919+attempt*3571;
  try{
   const level=foundryCandidate(p,seed,ENGINE_VERSION);
   if(validateLevel(level).length)throw Error(validateLevel(level).join(','));
   const state=createGame(level);
   if(findMatches(state).length||!legalActions(state).length)continue;
   const result=solve(level,attempt%2?'special':'goal');
   if(result.status!=='won'||result.shuffles||result.actions.length>80)continue;
   const replayed=replay(level,result.actions);if(!replayed.accepted||replayed.state.status!=='won')throw Error('REPLAY_FAILED');
   saved[key]=[seed,result.actions.length];proof[key]={seed,actions:result.actions,moves:result.actions.length};found=true;break;
  }catch(error){
   if(attempt===0)console.log('candidate issue',key,String(error));
  }
 }
 if(!found){await writeFile(output+'/failed.json',JSON.stringify({key,attempts,saved},null,2));throw Error('UNSOLVED_FOUNDRY:'+key);}
 console.log(Object.keys(saved).length+'/'+profiles.length,key,saved[key]![1]);
 await writeFile(output+'/recipes-checkpoint.json',JSON.stringify(saved));
 await writeFile(output+'/proofs-checkpoint.json',JSON.stringify(proof));
}
await writeFile('packages/content/src/garden-foundry-recipes.json',JSON.stringify(saved)+'\n');
await writeFile(output+'/proofs.json',JSON.stringify(proof)+'\n');
await writeFile(output+'/summary.json',JSON.stringify({engine:ENGINE_VERSION,profiles:Object.keys(saved).length,attempts,note:'Deterministic no-purchase solutions, not human win rates.'},null,2));
console.log('Published foundry recipes:',Object.keys(saved).length);

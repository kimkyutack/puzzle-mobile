/** Stratified, offline gameplay checks. No purchased/starting/streak items. */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION,type Action,type LevelDefinition} from '@garden/contracts';
import {replay,stateHash} from '@garden/core';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {solve} from './validate';

const values=(key:string,fallback:number[])=>process.argv.find(value=>value.startsWith('--'+key+'='))?.split('=')[1]!.split(',').map(Number)??fallback;
const ids=values('levels',[54,104,107,108,114,118,154,198,254,554,558,812,1148,1308,1518,1616,2054,6058,12054,19911,19998]);
const seeds=values('seeds',[17347,89381]);
const root='output/verification/campaign-moves-v127';await mkdir(root,{recursive:true});
const cachedFile=process.argv.find(value=>value.startsWith('--reuse='))?.slice(8);
type Cached={id:number;label:string;seed:number|null;moves:number;policy:string;actions:Action[]};
const cached=cachedFile?await readFile(cachedFile,'utf8').then(text=>(JSON.parse(text) as {rows:Cached[]}).rows):[];
const rows=[];
for(const id of ids){
 const template=publishedLevel(id,ENGINE_VERSION);
 const attempts:Array<{label:string;seed:number|null;level:LevelDefinition}>=[
  ...(id===107?[{label:'authored',seed:null,level:template}]:[]),
  ...seeds.map(seed=>({label:'randomized',seed,level:prepareRunInitial(template,[],true,seed).level})),
 ];
 for(const attempt of attempts){
  const prior=cached.find(row=>row.id===id&&row.label===attempt.label&&row.seed===attempt.seed);
  const cachedReplay=prior?replay(attempt.level,prior.actions):undefined;
  const reuse=prior&&cachedReplay?.accepted&&(cachedReplay.state.status==='won'||prior.moves===template.moves);
  let proof=reuse?{actions:prior.actions,status:cachedReplay.state.status,hash:stateHash(cachedReplay.state)}:solve(attempt.level,'goal'),policy=reuse?'replayed-'+prior.policy:'goal';
  if(proof.status!=='won'&&!reuse){
   const alternative=solve(attempt.level,'special');
   if(alternative.status==='won'){proof=alternative;policy='special';}
  }
  const result=replay(attempt.level,proof.actions);
  if(!result.accepted||stateHash(result.state)!==proof.hash)throw Error('REPLAY:'+id+'/'+attempt.seed);
  const row={id,label:attempt.label,seed:attempt.seed,difficulty:template.difficulty,
   family:template.strategy?.id.split('/')[0]??(template.gardenStage?'route':'ordinary'),
   moves:template.moves,policy,status:proof.status,used:proof.actions.length,left:result.state.moves,
   remaining:result.state.goals.reduce((sum,goal)=>sum+goal.remaining,0),actions:proof.actions};
  rows.push(row);console.log(JSON.stringify({...row,actions:undefined}));
  await writeFile(root+'/play.json',JSON.stringify({disclaimer:'Automated policies are not measured human win rates.',rows},null,2));
 }
}
console.log(JSON.stringify({attempts:rows.length,cleared:rows.filter(row=>row.status==='won').length}));

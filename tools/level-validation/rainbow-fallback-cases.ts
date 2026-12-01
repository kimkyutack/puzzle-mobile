import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createGame,applyAction,stateHash} from '@garden/core';
import {ENGINE_VERSION,GARDEN_FOUNDRY_PRESSURE_ENGINE_VERSION,type LevelDefinition,type Action} from '@garden/contracts';
import {rainbowSelections} from '../../apps/client/src/rainbow-selection';
const root='output/verification/rainbow-fallback';await mkdir(root,{recursive:true});
const source=(JSON.parse(await readFile('output/verification/foundry-pressure-v2/cases.json','utf8')) as {key:string;level:LevelDefinition;actions:Action[];gifts:unknown[]}[]).find(c=>c.key==='2402-powered')!;
const rows=[];
for(const [key,version,name]of [['before',GARDEN_FOUNDRY_PRESSURE_ENGINE_VERSION,'수정 전 · 타일 없는 무지개등'],['after',ENGINE_VERSION,'수정 후 · 장애물 직접 타격']]){
 const level={...structuredClone(source.level),engineVersion:version!},action=source.actions[0]!,r=applyAction(createGame(level),action),selections=[...rainbowSelections(r.events).values()];
 if(!r.accepted||r.state.status==='error')throw Error('INVALID_REPRO');
 console.log(JSON.stringify({key,rainbowTargets:selections.map(s=>s.targets.length),remaining:r.state.goals.map(g=>g.remaining)}));
 rows.push({key,name,kind:'domino',level,actions:[action],expectedHash:stateHash(r.state),powered:true,gifts:source.gifts});
}
await writeFile(root+'/cases.json',JSON.stringify(rows));

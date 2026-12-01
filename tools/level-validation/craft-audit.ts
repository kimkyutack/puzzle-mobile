import {readFile,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION,SOLID_STRUCTURES_ENGINE_VERSION,type LevelDefinition} from '@garden/contracts';
import {validateLevel} from '@garden/core';
import {publishedLevel} from '../../apps/api/src/level-content';
import {CRAFT_KINDS} from '../../packages/contracts/src/garden-craft';
import {CRAFT_INTRODUCTIONS,CRAFT_LAYOUTS,craftCandidate,craftProfile,craftCopy,craftWork} from '../../packages/content/src/garden-craft';
const root='output/verification/craft-v3',proofs=JSON.parse(await readFile('packages/content/src/craft-proofs.json','utf8'));
const burden=(l:LevelDefinition)=>craftWork(l.obstacles);
const growth=[];
for(const kind of CRAFT_KINDS)for(const layout of CRAFT_LAYOUTS){const rows=[];for(let load=1;load<=8;load++){const l=craftCandidate({kind,layout,load,intro:false},27539,ENGINE_VERSION);rows.push({load,work:burden(l),cells:new Set(l.obstacles.flatMap(o=>o.footprint)).size});}for(let i=1;i<rows.length;i++)if(rows[i]!.work<=rows[i-1]!.work)throw Error('NONINCREASING_WORK:'+kind+'/'+layout+':'+JSON.stringify(rows));growth.push({kind,layout,rows});}
let stages=0;for(let id=5801;id<=20000;id++){const old=publishedLevel(id,SOLID_STRUCTURES_ENGINE_VERSION),p=craftProfile(id,old.difficulty);if(!p)continue;const l=publishedLevel(id,ENGINE_VERSION),errors=validateLevel(l);if(errors.length)throw Error('PUBLIC:'+id+':'+errors.join(','));if(l.moves<20||l.moves>100)throw Error('BUDGET:'+id);stages++;}
const lessons=CRAFT_INTRODUCTIONS.map((id,i)=>({kind:CRAFT_KINDS[i],name:craftCopy[CRAFT_KINDS[i]!][0],levels:[id,id+1,id+2].map(levelId=>{const l=publishedLevel(levelId,ENGINE_VERSION);return {id:levelId,layout:l.craft!.layout,load:l.craft!.balance!.load,intro:l.craft!.balance!.intro,moves:l.moves,obstacles:l.obstacles.length,cells:new Set(l.obstacles.flatMap(o=>o.footprint)).size,work:burden(l),goals:l.goals.map(g=>({kind:g.kind,count:g.count})),bare:l.craft!.balance!.bareMoves,powered:l.craft!.balance!.poweredMoves};})}));
const report={engine:ENGINE_VERSION,introductions:CRAFT_INTRODUCTIONS,profiles:Object.keys(proofs).length,certifiedScenarios:Object.keys(proofs).length*2,publishedStages:stages,minimumMoves:20,scenario:'Four stage-three streak gifts and powered rainbow; no purchased or inventory tools.',note:'Automated authoring and browser-input verification are not human win-rate measurements.',lessons,growth};
await writeFile(root+'/audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify({profiles:report.profiles,scenarios:report.certifiedScenarios,stages,growthChecks:growth.length*7,lessons:lessons.map(l=>({name:l.name,work:l.levels.map(r=>r.work),moves:l.levels.map(r=>r.moves)}))},null,2));

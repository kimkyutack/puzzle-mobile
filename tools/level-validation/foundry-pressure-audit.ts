import {mkdir,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION,GARDEN_FOUNDRY_ENGINE_VERSION} from '@garden/contracts';
import {validateLevel} from '@garden/core';
import {publishedLevel} from '../../apps/api/src/level-content';
import {foundrySlot,FOUNDRY_INTRODUCTIONS} from '../../packages/content/src/garden-foundry';
import {unsuppliedTileCells} from '../../packages/content/src/refill-corridors';
const root='output/verification/foundry-pressure-v2';await mkdir(root,{recursive:true});
const rows=[];let unchanged=0;
for(let id=1;id<=20000;id++){
 const slot=foundrySlot(id);if(!slot)continue;
 const l=publishedLevel(id,ENGINE_VERSION),old=publishedLevel(id,GARDEN_FOUNDRY_ENGINE_VERSION),errors=validateLevel(l);
 if(errors.length||unsuppliedTileCells(l).length||l.moves<20||l.moves>100)throw Error('INVALID_PUBLISHED:'+id+':'+errors.join(','));
 if(JSON.stringify(l.obstacles)===JSON.stringify(old.obstacles))unchanged++;
 rows.push({id,kind:l.foundry!.kind,layout:l.foundry!.layout,difficulty:l.difficulty,intro:l.foundry!.balance!.intro,load:l.foundry!.balance!.load,moves:l.moves,obstacles:l.obstacles.length,occupied:new Set(l.obstacles.flatMap(o=>o.footprint)).size,hits:l.obstacles.reduce((n,o)=>n+o.hp,0),honeyLayers:Object.values(l.frost??{}).reduce((a,b)=>a+b,0),oldHits:old.obstacles.reduce((n,o)=>n+o.hp,0)});
}
const introductions=rows.filter(r=>r.intro);if(introductions.length!==FOUNDRY_INTRODUCTIONS.length||introductions.some(r=>!FOUNDRY_INTRODUCTIONS.includes(r.id as typeof FOUNDRY_INTRODUCTIONS[number])))throw Error('EXCESS_TEACHING_STAGES');
const bands=[];
for(const [from,to]of [[1901,2999],[3000,4999],[5000,7999],[8000,11999],[12000,15999],[16000,20000]])for(const grade of ['normal','hard','super']){
 const group=rows.filter(r=>!r.intro&&r.id>=from!&&r.id<=to!&&r.difficulty===grade);if(!group.length)continue;
 const mean=(key:'hits'|'occupied'|'moves'|'oldHits')=>Math.round(group.reduce((a,r)=>a+r[key],0)/group.length*10)/10;
 bands.push({from,to,grade,count:group.length,meanHits:mean('hits'),meanOldHits:mean('oldHits'),meanOccupied:mean('occupied'),meanMoves:mean('moves'),loads:[...new Set(group.map(r=>r.load))]});
}
const report={engine:ENGINE_VERSION,total:rows.length,unchanged,introductions: introductions.map(r=>r.id),bands,rows,note:'Geometry and deterministic simulations do not measure human win rates.'};
await writeFile(root+'/campaign-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify({total:rows.length,unchanged,introductions:introductions.length,bands},null,2));

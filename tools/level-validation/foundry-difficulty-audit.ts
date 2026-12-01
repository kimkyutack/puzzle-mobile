import {mkdir,writeFile} from 'node:fs/promises';
import {ENGINE_VERSION} from '@garden/contracts';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {foundrySlot,foundryProfileKey,FOUNDRY_INTRODUCTIONS} from '../../packages/content/src/garden-foundry';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {solve} from './validate';
const root='output/verification/foundry-difficulty-20261126';await mkdir(root,{recursive:true});
const population:{id:number;difficulty:string;intro:boolean;key:string;layers:number;moves:number;pieces:number;hits:number}[]=[];
for(let id=1901;id<=20000;id++){
 const profile=foundrySlot(id);if(!profile)continue;const l=publishedLevel(id,ENGINE_VERSION);
 population.push({id,difficulty:l.difficulty,intro:profile.intro,key:foundryProfileKey(profile),layers:profile.layers,moves:l.moves,pieces:l.obstacles.length,hits:l.obstacles.reduce((n,o)=>n+o.hp,0)});
}
const bands=[[1901,1999],[2000,3999],[4000,5999],[6000,9999],[10000,20000]].map(([from,to])=>{
 const rows=population.filter(r=>r.id>=from!&&r.id<=to!&&!r.intro),mean=(key:'moves'|'pieces'|'hits')=>Math.round(rows.reduce((n,r)=>n+r[key],0)/rows.length*10)/10;
 return {from,to,count:rows.length,meanMoves:mean('moves'),meanPieces:mean('pieces'),meanHits:mean('hits'),layerVariants:[...new Set(rows.map(r=>r.layers))]};
});
const repeated=[];
for(const row of population.filter(r=>!r.intro&&r.id>=3000&&r.id<6001)){
 const previous=population.find(p=>!p.intro&&p.key===row.key&&p.id<=row.id-1000);
 if(previous){repeated.push({earlier:previous.id,later:row.id,profile:row.key});if(repeated.length===5)break;}
}
const play=[];
for(const id of FOUNDRY_INTRODUCTIONS){
 const source=publishedLevel(id,ENGINE_VERSION);
 for(const powered of [false,true]){
  const prepared=prepareRunInitial(powered?{...source,powerRainbow:true}:source,[],true,17347,powered?startGiftPowers(3):[]);
  const result=solve(prepared.level,'goal');
  const row={id,kind:source.foundry!.kind,scenario:powered?'three-streak-and-powered-rainbow':'bare',seed:17347,status:result.status,moves:source.moves,used:result.actions.length,left:result.movesLeft,inventoryTools:0,shuffles:result.shuffles};
  play.push(row);console.log(JSON.stringify(row));
 }
}
await writeFile(root+'/report.json',JSON.stringify({engine:ENGINE_VERSION,bands,repeated,play,note:'Deterministic automated play, not measured human win rates.'},null,2));
console.log(JSON.stringify({bands,repeated}));

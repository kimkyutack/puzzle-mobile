import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {actionWithFrames,createGame} from '@garden/core';
import type {Action,LevelDefinition,GameState} from '@garden/contracts';
type Case={key:string;kind:string;level:LevelDefinition;actions:Action[]};
const report:{dataset:string;key:string;kind:string;engine:string;actions:number;frames:number;status:string;overlaps:number}[]=[];
for(const dataset of ['foundry-pressure-v2','waterworks-v2','craft-v3']){
 const cases=JSON.parse(await readFile(`output/verification/${dataset}/cases.json`,'utf8')) as Case[];
 for(const row of cases){let state=createGame(row.level),frames=0;
  const check=(s:GameState)=>{frames++;for(const [at,c]of s.cells.entries())if(c.tile&&c.obstacleId)throw Error(`SOLID_TILE_OVERLAP:${row.key}:${at}`);
   for(const hub of Object.values(s.obstacles).filter(o=>o.kind==='ice-waterwheel'&&o.hydro?.enclosed)){const origin=hub.anchor-s.width-1;for(let y=0;y<3;y++)for(let x=0;x<3;x++){const at=origin+y*s.width+x;if(s.cells[at]!.tile||!s.cells[at]!.obstacleId)throw Error(`WHEEL_ENCLOSURE:${row.key}:${at}`);}}
   for(const o of Object.values(s.obstacles))for(const at of o.footprint)if(s.cells[at]?.obstacleId!==o.id)throw Error(`OWNER_MISMATCH:${row.key}:${at}`);
  };
  check(state);
  for(const action of row.actions){const r=actionWithFrames(state,action);if(!r.accepted)throw Error('REJECTED:'+row.key);for(const frame of r.frames)check(frame.state);state=r.state;check(state);}
  if(state.status!=='won')throw Error('NOT_WON:'+row.key);
  report.push({dataset,key:row.key,kind:row.kind,engine:row.level.engineVersion,actions:row.actions.length,frames,status:state.status,overlaps:0});
 }
}
const result={cases:report.length,frames:report.reduce((n,r)=>n+r.frames,0),actions:report.reduce((n,r)=>n+r.actions,0),overlaps:0,report};await mkdir('output/verification/obstacle-overlap',{recursive:true});await writeFile('output/verification/obstacle-overlap/frame-audit.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));

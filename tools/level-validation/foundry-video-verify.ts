import fs from 'node:fs';
import {createGame,applyAction,stateHash} from '@garden/core';
import type {Action,GameEvent,LevelDefinition} from '@garden/contracts';
const base='output/verification/foundry-batch1';
const cases=JSON.parse(fs.readFileSync(base+'/cases.json','utf8')) as {kind:string;level:LevelDefinition}[];
const expected:Record<string,string[]>={spinner:['foundry-spin-flight','foundry-spin-step'],marbles:['foundry-marble-drop'],balloon:['foundry-balloon-collect'],domino:['foundry-domino-tip'],sand:['foundry-sand-collapse'],post:['foundry-mail-flight'],cart:['foundry-cart-roll'],bridge:['foundry-bridge-unfold'],cannon:['foundry-cannon-flight','foundry-aim'],press:['foundry-bale-flight','foundry-piece-reveal']};
const report=cases.map(c=>{
 const text=fs.readFileSync(`${base}/videos/${c.kind}-trace.txt`,'utf8'),match=text.match(/### Result\n([\s\S]*?)\n### Ran/);
 if(!match)throw Error('MISSING_VIDEO_TRACE:'+c.kind);
 const log=JSON.parse(match[1]!) as {trace:{input:Action;events:GameEvent[];hash:string}}[];
 let state=createGame(c.level);
 for(const entry of log){const result=applyAction(state,entry.trace.input);if(!result.accepted||stateHash(result.state)!==entry.trace.hash)throw Error('VIDEO_STATE_MISMATCH:'+c.kind);state=result.state;}
 const mechanics=[...new Set(log.flatMap(e=>e.trace.events.filter(e=>e.type==='mechanic'&&e.kind?.startsWith('foundry-')).map(e=>e.kind!)))];
 if(expected[c.kind]!.some(kind=>!mechanics.includes(kind)))throw Error('MISSING_VISIBLE_MECHANIC:'+c.kind);
 return {kind:c.kind,level:c.level.id,inputs:log.length,acceptedAndHashMatched:true,status:state.status,mechanics};
});
fs.writeFileSync(base+'/video-verification.json',JSON.stringify(report,null,2));
console.log('All ten recorded games match current engine, published boards and demonstrated mechanics.');

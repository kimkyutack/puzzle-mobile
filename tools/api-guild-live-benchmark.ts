import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,chmod,unlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import type {AuthResponse,Envelope,Run,Player} from '@garden/contracts';
import {applyAction,legalActions,isSpecial} from '@garden/core';
import type {GameState,Action} from '@garden/contracts';
import deployment from '../config/deployment.json';
const phase=process.argv[2],statePath=join(tmpdir(),'guild-live-benchmark-20261127.json'),out='output/deploy/guild-realtime-20261127';
type State={users:AuthResponse[];guild?:string;engine?:string};
let state:State={users:[]};try{state=JSON.parse(await readFile(statePath,'utf8'));}catch{}
const save=async()=>{await writeFile(statePath,JSON.stringify(state),{mode:0o600});await chmod(statePath,0o600);};
type Measurement={ms:number;serverTiming:string|null;dbCalls:number;colo:string|null};
async function call<T>(path:string,user?:AuthResponse,body?:unknown,method=body?'POST':'GET'){
 const start=performance.now(),r=await fetch(deployment.apiUrl+path,{method,headers:{'Content-Type':'application/json',Origin:'capacitor://localhost',...(user?{Authorization:'Bearer '+user.accessToken}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const json=await r.json() as Envelope<T>&{error?:unknown};assert.equal(r.status,200,path+':'+JSON.stringify(json.error));
 return {data:json.data,timing:{ms:performance.now()-start,serverTiming:r.headers.get('server-timing'),dbCalls:Number(r.headers.get('x-d1-calls')),colo:r.headers.get('cf-ray')?.split('-').at(-1)??null} as Measurement};
}
await mkdir(out,{recursive:true});
if(phase==='prepare'){
 assert(!state.guild,'Benchmark guild is already prepared');
 state.engine=(await call<{latestEngineVersion:string}>('/health')).data.latestEngineVersion;
 const solve=(initial:GameState)=>{
  let game=initial;const actions:Action[]=[];const remaining=(s:GameState)=>s.goals.reduce((n,g)=>n+g.remaining,0);
  while(game.status==='playing'&&actions.length<100){
   let best:{action:Action;state:GameState;score:number}|undefined;
   for(const action of legalActions(game)){
    const r=applyAction(game,action);if(!r.accepted)continue;
    const score=(remaining(game)-remaining(r.state))*100+Number(r.state.status==='won')*1e6-Number(r.state.status==='lost')*1e6+r.state.cells.filter(c=>isSpecial(c.tile)).length*10+r.events.filter(e=>e.type==='hit').length*4;
    if(!best||score>best.score)best={action,state:r.state,score};
   }
   if(!best)break;actions.push(best.action);game=best.state;
  }
  assert.equal(game.status,'won','Actual server board must have a winning local replay');return actions;
 };
 for(let n=0;n<2;n++){
  const user=state.users[n]??(await call<AuthResponse>('/auth/guest',undefined,{})).data;
  if(!state.users[n]){state.users.push(user);await save();}
  let profile=(await call<{player:Player;activeRun:Run|null}>('/me',user)).data;
  while(profile.player.level<5){
   const run:Run=profile.activeRun??(await call<{run:Run}>('/runs/start',user,{key:crypto.randomUUID(),engineVersion:state.engine,preBoosters:[]})).data.run;
   if(run.state.status==='playing'){
    const result:{run:Run}=(await call<{run:Run}>(`/runs/${run.id}/actions`,user,{key:crypto.randomUUID(),sequence:run.sequence,actions:solve(run.state)})).data;assert.equal(result.run.state.status,'won');
   }
   const finished=(await call<{player:Player}>(`/runs/${run.id}/finish`,user,{key:crypto.randomUUID()})).data;
   profile={player:finished.player,activeRun:null};user.player=finished.player;await save();
  }
  await save();console.log('Prepared disposable guild-eligible player',n+1);
 }
 const guild=(await call<{guild:{id:string}}>('/guilds',state.users[0],{key:crypto.randomUUID(),name:'응답검증 '+Date.now().toString().slice(-6),description:'일시적인 운영 응답 검증용 길드',mode:'open',minLevel:5,emblem:0})).data.guild.id;state.guild=guild;await save();
 await call('/guilds/'+guild+'/join',state.users[1],{key:crypto.randomUUID()});
 // Stop public admission after our second disposable account has joined.
 await call('/guild',state.users[0],{key:crypto.randomUUID(),mode:'approval'},'PATCH');
 console.log('Prepared private benchmark guild');
}else if(phase==='cleanup'){
 for(const user of [...state.users]){await call('/account',user,{confirmation:'DELETE'},'DELETE');state.users=state.users.filter(u=>u.player.id!==user.player.id);await save();}
 await unlink(statePath);console.log('Deleted disposable benchmark accounts and credentials');
}else{
 assert(['before','after'].includes(phase),'Use prepare, before, after or cleanup');assert.equal(state.users.length,2);assert(state.guild);
 const metrics:Record<string,Measurement[]>={guildRead:[],chatAck:[]},pushes:Array<{protocol:number;visibleMs:number;notificationMs:number;direct:boolean}>=[];
 const summary=(values:number[])=>{const a=[...values].sort((a,b)=>a-b);return {count:a.length,medianMs:a[Math.floor(a.length/2)],p95Ms:a[Math.min(a.length-1,Math.ceil(a.length*.95)-1)],minMs:a[0],maxMs:a.at(-1)};};
 const streams:Array<{protocol:number;ws:WebSocket;packets:Array<{at:number;data:{type?:string;message?:{id:string}}}>}>=[];
 try{
  for(let i=0;i<12;i++){metrics.guildRead.push((await call('/guild',state.users[1])).timing);if(i%4===3)console.log(phase,'guild read',i+1+'/12');}
  for(const protocol of [1,2]){
   const {ticket}=(await call<{ticket:string}>('/guild/socket-ticket',state.users[1],{})).data;
   const url=new URL(deployment.apiUrl.replace(/^http/,'ws')+'/guild/socket');url.searchParams.set('ticket',ticket);url.searchParams.set('protocol',String(protocol));
   const ws=new WebSocket(url.href),packets:Array<{at:number;data:{type?:string;message?:{id:string}}}>=[];
   ws.addEventListener('message',e=>{try{packets.push({at:performance.now(),data:JSON.parse(String(e.data))});}catch{}});
   await new Promise<void>((resolve,reject)=>{ws.addEventListener('open',()=>resolve(),{once:true});ws.addEventListener('error',()=>reject(Error('Socket connection failed')),{once:true});setTimeout(()=>reject(Error('Socket connection timeout')),15000).unref();});streams.push({protocol,ws,packets});
  }
  await new Promise(r=>setTimeout(r,1500));
  for(let i=0;i<6;i++){
   const start=performance.now(),sent=await call<{message:{id:string}}>('/guild/chat',state.users[0],{key:crypto.randomUUID(),text:`응답 검증 ${phase} ${i+1}`});metrics.chatAck.push(sent.timing);
   await Promise.all(streams.map(async stream=>{
    let packet:typeof stream.packets[number]|undefined;
    for(let n=0;n<300&&!packet;n++){packet=stream.packets.find(p=>p.at>=start&&(p.data.type==='refresh'||p.data.type==='chat'&&p.data.message?.id===sent.data.message.id));if(!packet)await new Promise(r=>setTimeout(r,20));}
    assert(packet,'Notification timeout');let visible=packet.at-start;
    if(packet.data.type!=='chat'){const snapshot=await call<{messages:Array<{id:string}>}>('/guild',state.users[1]);assert(snapshot.data.messages.some(m=>m.id===sent.data.message.id));visible=performance.now()-start;}
    pushes.push({protocol:stream.protocol,visibleMs:visible,notificationMs:packet.at-start,direct:packet.data.type==='chat'});
   }));
   console.log(phase,'chat',i+1+'/6',Math.round(sent.timing.ms)+'ms acknowledgement');await new Promise(r=>setTimeout(r,2100));
  }
 }finally{
  for(const stream of streams)stream.ws.close(1000);
  const report={phase,at:new Date().toISOString(),notes:'Same two disposable accounts and private guild; same live test network; includes HTTP/WSS transit. Synthetic recipient applies protocol-2 delta or legacy snapshot fallback. Installed apps are not changed.',metrics,pushes,summary:{guildRead:summary(metrics.guildRead.map(s=>s.ms)),chatAck:summary(metrics.chatAck.map(s=>s.ms)),legacyVisible:summary(pushes.filter(p=>p.protocol===1).map(p=>p.visibleMs)),v2Visible:summary(pushes.filter(p=>p.protocol===2).map(p=>p.visibleMs))}};
  await writeFile(`${out}/benchmark-${phase}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report.summary,null,2));
 }
}

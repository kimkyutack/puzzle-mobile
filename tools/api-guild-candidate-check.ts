import assert from 'node:assert/strict';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {unstable_splitSqlQuery} from 'wrangler';
const root='output/deploy/guild-realtime-20261127',version=JSON.parse(await readFile(root+'/version.json','utf8'));
const vars=Object.fromEntries(version.resources.bindings.filter((b:{type:string})=>b.type==='plain_text').map((b:{name:string;text:string})=>[b.name,b.text]));
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:await readFile(root+'/candidate/index.js','utf8'),compatibilityDate:version.resources.script_runtime.compatibility_date,compatibilityFlags:version.resources.script_runtime.compatibility_flags,port:0,d1Databases:{DB:'candidate-private'},r2Buckets:['ASSETS'],serviceBindings:{ADMIN_ASSETS:()=>new Response('missing',{status:404})},durableObjects:{GUILD_ROOMS:{className:'GuildRoom',useSQLite:true}},bindings:{...vars,ENVIRONMENT:'development',AGE_ACCESS_REQUIRED:'false',CLIENT_ORIGINS:'capacitor://localhost'}}));
try{
 const db=await mf.getD1Database('DB');
 for(const f of (await readdir('apps/api/migrations')).filter(f=>f.endsWith('.sql')).sort())await db.batch(unstable_splitSqlQuery(await readFile('apps/api/migrations/'+f,'utf8')).map(q=>db.prepare(q)));
 const call=async(path:string,token?:string,body?:unknown)=>{const r=await mf.dispatchFetch('http://test/api'+path,{method:body?'POST':'GET',headers:{Origin:'capacitor://localhost','Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const j=await r.json() as {data:any;error?:unknown};assert.equal(r.status,200,path+':'+JSON.stringify(j.error));return {data:j.data,calls:Number(r.headers.get('x-d1-calls'))};};
 const users=[];
 for(let i=0;i<2;i++){const u=(await call('/auth/guest',undefined,{})).data;await db.prepare("UPDATE players SET data=json_set(data,'$.level',5) WHERE id=?").bind(u.player.id).run();users.push(u);}
 const guild=(await call('/guilds',users[0].accessToken,{key:crypto.randomUUID(),name:'후보 격리 검증',mode:'open',minLevel:5,emblem:0})).data.guild.id;
 await call('/guilds/'+guild+'/join',users[1].accessToken,{key:crypto.randomUUID()});
 const view=await call('/guild',users[1].accessToken);assert.equal(view.data.members.length,2);assert(view.calls<10);
 const ticket=(await call('/guild/socket-ticket',users[1].accessToken,{})).data.ticket;
 const response=await mf.dispatchFetch('http://test/api/guild/socket?protocol=2&ticket='+ticket,{headers:{Upgrade:'websocket'}});assert.equal(response.status,101);const ws=response.webSocket!,packets:any[]=[];ws.addEventListener('message',e=>packets.push(JSON.parse(String(e.data))));ws.accept();
 const sent=(await call('/guild/chat',users[0].accessToken,{key:crypto.randomUUID(),text:'운영 후보 번들 실제 소켓 검사'})).data;assert(sent.player);assert(sent.message);
 for(let i=0;i<300&&!packets.some(p=>p.type==='chat'&&p.message.id===sent.message.id);i++)await new Promise(r=>setTimeout(r,10));
 assert(packets.some(p=>p.type==='ready'));assert(packets.some(p=>p.type==='chat'&&p.message.id===sent.message.id));
 ws.close(1000);
 const report={at:new Date().toISOString(),baseline:version.id,checks:['full isolated production candidate starts','real authenticated guest/guild routes work','protocol negotiation passes through real Worker gateway','committed message reaches real WebSocket through actual outbox','chat acknowledgement retains player','guild snapshot D1 calls reduced'],guildRequestD1Calls:view.calls};
 await writeFile(root+'/candidate-checks.json',JSON.stringify(report,null,2));console.log(report);
}finally{await mf.dispose();}

import assert from 'node:assert/strict';
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {unstable_splitSqlQuery} from 'wrangler';
import {newPlayer,readPlayer,sql,uid,day,type ApiEnv} from '../apps/api/src/db';
import {createGuild,joinGuild,requestSupport,help,chat} from '../apps/api/src/guild';
import {requestFriend,respondFriend,requestHearts,helpHearts,friends} from '../apps/api/src/friends';
import {events} from '../apps/api/src/economy';
import {requestTiming} from '../apps/api/src/request-timing';
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:"export default{fetch(){return new Response('isolated')}}",compatibilityDate:'2026-11-02',d1Databases:{DB:'social-latency-private'}}));
const checks:string[]=[],counts:Record<string,number>={};
const record=(s:string)=>{checks.push(s);console.log('PASS '+s);};
try{
 const db=await mf.getD1Database('DB');
 for(const f of (await readdir('apps/api/migrations')).filter(f=>f.endsWith('.sql')).sort())await db.batch(unstable_splitSqlQuery(await readFile('apps/api/migrations/'+f,'utf8')).map(q=>db.prepare(q)));
 const env={DB:db,ENVIRONMENT:'development',AGE_ACCESS_REQUIRED:'false'} as ApiEnv,now=Date.now();
 const users=Array.from({length:3},()=>{const p=newPlayer(uid(),now);p.level=5;return p;});const [a,b,c]=users;
 a!.inventory.hammer={normal:0,bound:2};
 for(const p of users)await sql(db,'INSERT INTO players(id,data,version,created_at) VALUES(?,?,1,?)',p.id,JSON.stringify(p),now).run();
 const guild=(await createGuild(env,a!.id,{key:uid(),name:'성능 검증',mode:'open',minLevel:5,emblem:0})).guild.id;
 for(const p of users.slice(1))await joinGuild(env,p.id,guild,{key:uid()});
 const measured=async<T>(name:string,work:(e:ApiEnv)=>Promise<T>)=>{const timing=requestTiming(db);const result=await work({...env,DB:timing.db});counts[name]=timing.snapshot().dbCalls;return result;};
 await measured('chat',e=>chat(e,a!.id,{key:uid(),text:'검증'}));assert.equal(counts.chat,3);
 const racedChat=await Promise.allSettled([chat(env,c!.id,{key:uid(),text:'동시 채팅 하나'}),chat(env,c!.id,{key:uid(),text:'동시 채팅 둘'})]);
 assert.equal(racedChat.filter(r=>r.status==='fulfilled').length,1);assert.equal((racedChat.find(r=>r.status==='rejected') as PromiseRejectedResult).reason.code,'CHAT_RATE_LIMIT');
 record('concurrent distinct chat commands still enforce the two-second rate limit atomically');
 const request=await measured('guildRequest',e=>requestSupport(e,b!.id,{key:uid(),kind:'heart'}));assert.equal(counts.guildRequest,3);
 const key=uid(),sent=await measured('guildHelp',e=>help(e,a!.id,request.requestId,{key}));assert.equal(counts.guildHelp,6);
 const retry=await help(env,a!.id,request.requestId,{key});assert.deepEqual(retry,sent);
 assert.equal((await readPlayer(db,a!.id)).hearts,5);assert.equal((await sql(db,'SELECT received FROM support_requests WHERE id=?',request.requestId).first<{received:number}>())?.received,1);
 record('guild request/help and chat use fewer round trips; retry grants once and helping preserves own hearts');
 const item=await requestSupport(env,c!.id,{key:uid(),kind:'hammer'});
 await assert.rejects(()=>help(env,a!.id,item.requestId,{key:uid()}),e=>(e as {code:string}).code==='ITEMS_EMPTY');assert.equal((await readPlayer(db,a!.id)).inventory.hammer.bound,2);
 const simultaneous=await Promise.allSettled([help(env,b!.id,item.requestId,{key:uid()}),help(env,b!.id,item.requestId,{key:uid()})]);assert.equal(simultaneous.filter(r=>r.status==='fulfilled').length,1);
 assert.equal((await sql(db,'SELECT count(*) n FROM donations WHERE request_id=?',item.requestId).first<{n:number}>())?.n,1);
 record('bound items cannot be donated and concurrent item helpers cannot double-grant');
 await sql(db,"INSERT INTO gifts VALUES(?,?,?,?, 'heart',20,0,?,?)",uid(),c!.id,null,'검증','mailbox-cap',now).run();
 await assert.rejects(()=>requestSupport(env,c!.id,{key:uid(),kind:'heart'}),e=>(e as {code:string}).code==='MAILBOX_FULL');
 await assert.rejects(()=>requestSupport(env,b!.id,{key:uid(),kind:'heart'}),e=>(e as {code:string}).code==='REQUEST_COOLDOWN');
 record('guild mailbox capacity and separate request cooldown remain enforced');
 assert((await requestFriend(env,a!.id,{key:uid(),userId:b!.id})).player);
 assert((await respondFriend(env,b!.id,{key:uid(),userId:a!.id,accept:true})).player);
 const heart=await measured('friendRequest',e=>requestHearts(e,b!.id,{key:uid()}));assert.equal(counts.friendRequest,3);assert(heart.player);assert.equal(heart.request.helped,false);
 await assert.rejects(()=>requestHearts(env,b!.id,{key:uid()}),e=>(e as {code:string}).code==='REQUEST_COOLDOWN');
 const friendKey=uid(),donation=await measured('friendHelp',e=>helpHearts(e,a!.id,heart.requestId,{key:friendKey}));assert.equal(counts.friendHelp,7);assert(donation.player);
 assert.deepEqual(await helpHearts(env,a!.id,heart.requestId,{key:friendKey}),donation);assert.equal((await readPlayer(db,a!.id)).hearts,5);
 await assert.rejects(()=>helpHearts(env,a!.id,heart.requestId,{key:uid()}),e=>(e as {code:string}).code==='ALREADY_HELPED');
 record('friend acknowledgement includes player/cooldown; duplicate heart help is rejected without consuming own hearts');
 for(let i=0;i<9;i++){
  const req=uid(),gift=uid();await db.batch([
   sql(db,'INSERT INTO friend_heart_requests VALUES(?,?,0,?,?)',req,b!.id,now-1000,now+3600000),
   sql(db,"INSERT INTO gifts VALUES(?,?,?,?, 'heart',0,0,?,?)",gift,b!.id,a!.id,'검증','cap-'+req,now),
   sql(db,'INSERT INTO friend_heart_help VALUES(?,?,?,?,?)',req,a!.id,b!.id,day(now),gift)
  ]);
 }
 const fresh=uid();await sql(db,'INSERT INTO friend_heart_requests VALUES(?,?,0,?,?)',fresh,b!.id,now,now+3600000).run();
 await assert.rejects(()=>helpHearts(env,a!.id,fresh,{key:uid()}),e=>(e as {code:string}).code==='SUPPORT_DAILY_LIMIT');
 await sql(db,'INSERT INTO blocks VALUES(?,?)',b!.id,a!.id).run();
 await assert.rejects(()=>helpHearts(env,a!.id,fresh,{key:uid()}),e=>(e as {code:string}).code==='PLAYER_UNAVAILABLE');
 assert.equal((await friends(env,a!.id)).friends.length,0);
 record('daily heart limits and two-way blocks survive the batched checks');
 await sql(db,'UPDATE seasons SET ends_at=?',now-86400000).run();const season=uid();await sql(db,'INSERT INTO seasons VALUES(?,?,?)',season,now-86400000,now+86400000).run();
 await sql(db,'INSERT INTO season_owners VALUES(?,?,?)',a!.id,season,'premium-'+season).run();
 const awardedAt=Date.now()+10;
 for(const p of [a!,b!])for(let i=1;i<=3;i++){
  const id=uid();await sql(db,"INSERT INTO runs VALUES(?,?,?,'won',0,?,?)",id,p.id,'{}',now+10000,id).run();
  await sql(db,'INSERT INTO level_rewards VALUES(?,?,?,50,1,?)',p.id,i,id,awardedAt).run();
 }
 await sql(db,'INSERT INTO reward_claims VALUES(?,?,?,?)',a!.id,'daily',String(day(now)),now).run();
 const pass=await measured('events',e=>events(e,a!.id));assert.equal(counts.events,1);assert.equal(pass.pass.points,30);assert.equal(pass.pass.premium,true);assert.equal(pass.guild.progress,6);assert.equal(pass.dailyClaimed,true);
 await sql(db,'UPDATE guild_members SET joined_at=? WHERE user_id=?',awardedAt+1,b!.id).run();assert.equal((await events(env,a!.id)).guild.progress,3);
 await sql(db,'UPDATE seasons SET ends_at=? WHERE id=?',now-1,season).run();const expired=await events(env,a!.id);assert.equal(expired.pass.points,0);assert.equal(expired.pass.premium,false);assert.equal(expired.season,null);
 record('one-batch event snapshot preserves pass points, premium, daily claims, guild join boundary and season expiry');
 await mkdir('output/verification/social-latency-v3',{recursive:true});await writeFile('output/verification/social-latency-v3/checks.json',JSON.stringify({at:new Date().toISOString(),environment:'isolated real D1 with all migrations; no production writes',checks,counts},null,2));console.log(counts);
}finally{await mf.dispose();}

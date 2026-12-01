import { DurableObject } from 'cloudflare:workers';
import {one,sql,type ApiEnv} from './db';
import {publicPlayerAgeSQL} from './age-access';
import type {ChatMessage} from '@garden/contracts';

/** D1 retains moderation/economy authority; SQLite durably deduplicates room events. */
export class GuildRoom extends DurableObject<ApiEnv> {
  constructor(ctx:DurableObjectState,env:ApiEnv){
    super(ctx,env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS realtime_events(event_id TEXT PRIMARY KEY,created_at INTEGER NOT NULL)');
  }
  async fetch(request:Request){
    if(request.headers.get('Upgrade')!=='websocket')return new Response('WebSocket required',{status:426});
    const userId=request.headers.get('x-garden-user');const guildId=request.headers.get('x-garden-guild');
    if(!userId||!guildId||!await one(this.env.DB,'SELECT 1 FROM guild_members WHERE user_id=? AND guild_id=?',userId,guildId))return new Response('Forbidden',{status:403});
    const protocol=request.headers.get('x-garden-protocol')==='2'?2:1;
    const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1],[userId]);pair[1].serializeAttachment({userId,guildId,protocol});
    if(protocol===2)pair[1].send(JSON.stringify({type:'ready',protocol:2}));
    return new Response(null,{status:101,webSocket:pair[0]});
  }
  async broadcast(eventId:string,guildId:string){
    if(this.ctx.storage.sql.exec('SELECT event_id FROM realtime_events WHERE event_id=?',eventId).toArray().length)return true;
    // One consistent round trip, independent of the number of connected guild members.
    const snapshot=await this.env.DB.batch<Record<string,unknown>>([
      sql(this.env.DB,`SELECT m.user_id FROM guild_members m JOIN players p ON p.id=m.user_id WHERE m.guild_id=? AND p.deleted_at IS NULL AND ${publicPlayerAgeSQL(this.env)}`,guildId),
      sql(this.env.DB,'SELECT b.user_id,b.blocked_id FROM blocks b JOIN guild_members m ON m.user_id=b.user_id WHERE m.guild_id=?',guildId),
      sql(this.env.DB,`SELECT c.id,c.user_id,c.nickname,c.text,c.created_at,i.owner_id FROM chat_messages c JOIN players p ON p.id=c.user_id LEFT JOIN garden_invitation_shares i ON i.message_id=c.id
        WHERE c.guild_id=? AND c.id=(SELECT json_extract(payload,'$.messageId') FROM outbox WHERE id=? AND topic=?)
        AND p.deleted_at IS NULL AND ${publicPlayerAgeSQL(this.env)} AND NOT EXISTS(SELECT 1 FROM deleted_chat_messages d WHERE d.message_id=c.id)`,guildId,eventId,guildId)
    ]);
    const members=new Set(snapshot[0]!.results.map(r=>String(r.user_id)));
    const blocked=new Set(snapshot[1]!.results.map(r=>r.user_id+'\0'+r.blocked_id));
    const row=snapshot[2]!.results[0];
    const message:ChatMessage|undefined=row?{id:String(row.id),userId:String(row.user_id),nickname:String(row.nickname),text:String(row.text),createdAt:Number(row.created_at),...(row.owner_id?{gardenInvite:{ownerId:String(row.owner_id)}}:{})}:undefined;
    // A concurrent retry may have completed while this call awaited D1.
    if(this.ctx.storage.sql.exec('SELECT event_id FROM realtime_events WHERE event_id=?',eventId).toArray().length)return true;
    this.ctx.storage.sql.exec('INSERT INTO realtime_events(event_id,created_at) VALUES(?,?)',eventId,Date.now());
    this.ctx.storage.sql.exec('DELETE FROM realtime_events WHERE event_id NOT IN (SELECT event_id FROM realtime_events ORDER BY created_at DESC,event_id DESC LIMIT 256)');
    for(const socket of this.ctx.getWebSockets()){
      const a=socket.deserializeAttachment() as {userId:string;guildId:string;protocol?:number}|null;
      if(!a||a.guildId!==guildId||!members.has(a.userId)){
        try{socket.serializeAttachment(null);socket.close(1008,'Membership changed');}catch{/* Already closed. */}continue;
      }
      try{
        if(message&&a.protocol===2){
          if(!blocked.has(a.userId+'\0'+message.userId))socket.send(JSON.stringify({type:'chat',eventId,message}));
        }else socket.send(JSON.stringify({type:'refresh',eventId}));
      }catch{/* Closed peers resynchronize on their next connection. Other peers must still receive. */}
    }
    return true;
  }
  webSocketMessage(ws:WebSocket,message:string|ArrayBuffer){if(message==='ping')ws.send('pong');}
  webSocketClose(ws:WebSocket,code:number){ws.close(code);}
  webSocketError(ws:WebSocket){ws.close(1011);}
}

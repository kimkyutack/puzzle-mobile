// Isolated integration-test entrypoint only; production uses apps/api/src/index.ts.
import {GuildRoom} from '../apps/api/src/guild-room';
import type {ApiEnv} from '../apps/api/src/db';
export class TestGuildRoom extends GuildRoom{
 diagnostics(){return {events:this.ctx.storage.sql.exec<{n:number}>('SELECT count(*) n FROM realtime_events').one().n,sockets:this.ctx.getWebSockets().map(s=>s.deserializeAttachment())};}
}
export default{async fetch(request:Request,env:ApiEnv){
 const url=new URL(request.url),guild=url.searchParams.get('guild')!;
 const room=env.GUILD_ROOMS.getByName(guild) as unknown as DurableObjectStub<TestGuildRoom>;
 if(url.pathname==='/socket')return room.fetch(new Request('https://room/',{headers:{Upgrade:'websocket','x-garden-user':url.searchParams.get('user')!,'x-garden-guild':guild,'x-garden-protocol':url.searchParams.get('protocol')??'2'}}));
 if(url.pathname==='/broadcast')return Response.json(await room.broadcast(url.searchParams.get('event')!,guild));
 return Response.json(await room.diagnostics());
}};

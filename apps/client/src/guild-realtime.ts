import type {ChatMessage} from '@garden/contracts';

export function guildChatMessage(value:unknown):value is ChatMessage{
 if(!value||typeof value!=='object')return false;
 const m=value as Partial<ChatMessage>;
 return typeof m.id==='string'&&typeof m.userId==='string'&&typeof m.nickname==='string'&&typeof m.text==='string'&&Number.isFinite(m.createdAt)&&
  (m.gardenInvite===undefined||typeof m.gardenInvite?.ownerId==='string');
}
export function mergeGuildMessages(existing:ChatMessage[],incoming:ChatMessage[]):ChatMessage[]{
 const messages=new Map(existing.map(m=>[m.id,m]));
 for(const m of incoming)messages.set(m.id,m);
 return [...messages.values()].sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id)).slice(-50);
}

/** Preserve only pushes received during a snapshot read; older pushes must not resurrect moderated messages. */
export class GuildChatUpdates{
 private revision=0;
 private invalidations=0;
 private updates=new Map<string,{revision:number;message:ChatMessage}>();
 private blocked=new Set<string>();
 get version(){return this.revision;}
 get epoch(){return this.invalidations;}
 add(message:ChatMessage){
  if(this.blocked.has(message.userId))return false;
  this.updates.set(message.id,{revision:++this.revision,message});
  while(this.updates.size>100)this.updates.delete(this.updates.keys().next().value!);
  return true;
 }
 block(userId:string){this.blocked.add(userId);this.invalidate();}
 invalidate(){this.updates.clear();this.revision++;this.invalidations++;}
 merge(messages:ChatMessage[],startedAt:number){
  return mergeGuildMessages(messages,[...this.updates.values()].filter(v=>v.revision>startedAt).map(v=>v.message)).filter(m=>!this.blocked.has(m.userId));
 }
}

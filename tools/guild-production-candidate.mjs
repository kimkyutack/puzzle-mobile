import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {transform} from 'esbuild';
import MagicString from 'magic-string';
const root='output/deploy/guild-realtime-20261127',baseline=await fs.readFile(root+'/baseline/index.js','utf8'),source=new MagicString(baseline),changes=[];
const digest=s=>createHash('sha256').update(s).digest('hex');
function range(name){const start=baseline.indexOf(`async function ${name}(`),end=baseline.indexOf(`\n__name(${name}, "${name}");`,start);if(start<0||end<0||baseline.indexOf(`async function ${name}(`,start+1)>=0)throw Error('AMBIGUOUS_FUNCTION:'+name);return {start,end,code:baseline.slice(start,end)};}
function patch(name,start,end,code){source.overwrite(start,end,code);changes.push({name,start,end,beforeSha256:digest(baseline.slice(start,end)),afterSha256:digest(code)});}
function changedFunction(name,edit){const r=range(name),code=edit(r.code);if(code===r.code)throw Error('NO_PATCH:'+name);patch(name,r.start,r.end,code);}
const guild=await fs.readFile('apps/api/src/guild.ts','utf8'),a=guild.indexOf('export async function guildView('),b=guild.indexOf('\nexport async function createGuild(',a);
const compiled=(await transform(guild.slice(a,b).replace(/^export /,''),{loader:'ts',target:'es2022'})).code.trim();
const view=range('guildView');patch('guildView',view.start,view.end,compiled);
changedFunction('chat',old=>{
 for(const required of ['tx.notify(m.guild_id, { type: "chat" });','return { message: message2 };'])if(!old.includes(required))throw Error('CHAT_BASELINE_DRIFT');
 return old.replace('tx.notify(m.guild_id, { type: "chat" });','tx.notify(m.guild_id, { type: "chat", messageId: message2.id });').replace('return { message: message2 };','return { player: tx.player, message: message2 };').replace(/\}\);\n\}$/,'}, { touchPlayer: false });\n}');
});
changedFunction('shareGardenInvite',old=>old.replace('tx.notify(member.guild_id, { type: "chat" });','tx.notify(member.guild_id, { type: "chat", messageId: message2.id });'));
changedFunction('socket',old=>old.replace('  return env.GUILD_ROOMS.getByName(ticket.guild_id).fetch(', '  if (url2.searchParams.get("protocol") === "2") headers.set("x-garden-protocol", "2");\n  return env.GUILD_ROOMS.getByName(ticket.guild_id).fetch('));
const room=await fs.readFile('apps/api/src/guild-room.ts','utf8'),body=room.slice(room.indexOf('export class GuildRoom')).replace(/^export /,'');
const roomCode=(await transform(body,{loader:'ts',target:'es2022'})).code.trim().replace(/^class GuildRoom /,'var GuildRoom = class ')+';\n\n';
const start=baseline.indexOf('var GuildRoom = class extends DurableObject'),end=baseline.indexOf('// apps/api/src/request-timing.ts',start);if(start<0||end<0)throw Error('ROOM_BASELINE_DRIFT');patch('GuildRoom',start,end,roomCode);
// The old source map cannot describe inserted code. Preserve it in baseline, not the candidate.
const mapComment=/^\/\/# sourceMappingURL=.*$/mg;for(const match of baseline.matchAll(mapComment))patch('remove-stale-source-map',match.index,match.index+match[0].length,'');
const candidate=source.toString();await fs.mkdir(root+'/candidate',{recursive:true});await fs.writeFile(root+'/candidate/index.js',candidate);
await transform(candidate,{loader:'js',target:'es2022',format:'esm'});
await fs.writeFile(root+'/candidate-report.json',JSON.stringify({baselineVersion:'b7a1c167-e548-4bf1-959a-81ad27f4b50d',baselineSha256:digest(baseline),candidateSha256:digest(candidate),changes},null,2));
console.log('Prepared isolated candidate:',changes.map(c=>c.name).join(', '));

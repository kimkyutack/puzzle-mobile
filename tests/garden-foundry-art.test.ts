import {describe,it,expect} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import sharp from 'sharp';
import {FOUNDRY_OBSTACLES,foundryArt} from '../packages/contracts/src/garden-foundry';
describe('new kinetic obstacle bitmap assets',()=>{
 it('ships intact, damaged and broken states plus four physical fragments per obstacle',()=>{
  const report=JSON.parse(readFileSync('packages/assets/garden-foundry-v1/runtime-report.json','utf8'));
  const ids=new Set(report.sprites.map((s:{id:string})=>s.id));expect(report.count).toBe(130);
  for(const kind of FOUNDRY_OBSTACLES){
   for(let stage=0;stage<3;stage++)expect(ids.has(`foundry-${kind}-${stage}`)).toBe(true);
   for(let i=0;i<4;i++)expect(ids.has(`foundry-${kind}-debris-${i}`)).toBe(true);
  }
  for(const id of ids)expect(existsSync(`packages/assets/garden-foundry-v1/runtime/${id}.webp`)).toBe(true);
 });
 it('keeps alpha margins around the new bodies and projectile sprites',async()=>{
  const report=JSON.parse(readFileSync('packages/assets/garden-foundry-v1/runtime-report.json','utf8'));
  for(const {id}of report.sprites){const {data,info}=await sharp(`packages/assets/garden-foundry-v1/runtime/${id}.webp`).ensureAlpha().raw().toBuffer({resolveWithObject:true});expect(info.width).toBe(256);expect(info.height).toBe(256);expect(data[3],id).toBe(0);expect(data[data.length-1],id).toBe(0);expect(data.some((v,i)=>i%4===3&&v>200),id).toBe(true);}
 });
 it('uses released baskets and rubble images for phase changes even when HP resets',()=>{
  expect(foundryArt({kind:'sky-basket',hp:1,maxHp:1,foundry:{released:true}})).toBe('foundry-sky-basket-2');
  expect(foundryArt({kind:'sand-castle',hp:1,maxHp:1,foundry:{rubble:true}})).toBe('foundry-sand-castle-2');
 });
});

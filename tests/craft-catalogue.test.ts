import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,GARDEN_LANDMARK_ENGINE_VERSION,SOLID_STRUCTURES_ENGINE_VERSION,COLORS,type Action} from '@garden/contracts';
import {createGame,replay,validateLevel} from '@garden/core';
import {startGiftPowers} from '../packages/contracts/src/start-gift';
import {craftCandidate,craftKey,craftProfile,craftProfiles,type CraftProfile} from '../packages/content/src/garden-craft';
import {publishedLevel} from '../apps/api/src/level-content';
import {prepareRunInitial} from '../apps/api/src/run-initial';
type Certificate={profile:CraftProfile;seed:number;bare:Action[];powered:Action[];bareMoves:number;poweredMoves:number;signature:string;engineVersion:string};
const proofs=JSON.parse(readFileSync('packages/content/src/craft-proofs.json','utf8')) as Record<string,Certificate>;
const hash=createHash('sha256');for(const p of ['packages/game-core/src/garden-craft.ts','packages/game-core/src/index.ts','tools/level-validation/foundry-pressure-solver.ts'])hash.update(readFileSync(p));const core=hash.digest('hex');
describe('current third-ten campaign publication certificates',()=>{
 it('covers every live profile with the current board and rules signature',()=>{
  const ps=craftProfiles(id=>publishedLevel(id,SOLID_STRUCTURES_ENGINE_VERSION).difficulty);expect(Object.keys(proofs).sort()).toEqual(ps.map(craftKey).sort());
  for(const p of ps){const c=proofs[craftKey(p)]!;expect(c.engineVersion).toBe(GARDEN_LANDMARK_ENGINE_VERSION);expect(c.signature,craftKey(p)).toBe(createHash('sha256').update(core).update(JSON.stringify(craftCandidate(p,27539,c.engineVersion))).digest('hex'));}
 });
 it.each(Object.entries(proofs))('%s wins with ordinary play and with four streak gifts plus powered rainbow',(key,c)=>{
  const level=craftCandidate(c.profile,c.seed,c.engineVersion);expect(validateLevel(level),key).toEqual([]);const gifted=prepareRunInitial({...level,powerRainbow:true},[],false,c.seed,startGiftPowers(3)).level;
  expect((gifted.initial??[]).filter(t=>t&&t.kind!=='normal'&&t.kind!=='seed')).toHaveLength(4);
  for(const [definition,actions]of [[level,c.bare],[gifted,c.powered]] as const){expect(actions.some(a=>a.type==='booster'),key).toBe(false);const r=replay(definition,actions);expect(r.accepted,key).toBe(true);expect(r.state.status,key).toBe('won');expect(r.events.some(e=>e.type==='shuffle'),key).toBe(false);}
 });
 it('publishes every scheduled stage with visible counted objectives and at least twenty moves',()=>{
  let stages=0;
  for(let id=5801;id<=20000;id++){const archived=publishedLevel(id,SOLID_STRUCTURES_ENGINE_VERSION),p=craftProfile(id,archived.difficulty);if(!p)continue;const l=publishedLevel(id,ENGINE_VERSION);expect(l.craft?.kind,String(id)).toBe(p.kind);expect(l.craft?.balance?.intro).toBe(p.intro);expect(l.moves).toBeGreaterThanOrEqual(20);expect(l.moves).toBeLessThanOrEqual(100);expect(validateLevel(l),String(id)).toEqual([]);expect(l.foundry).toBeUndefined();
   for(const g of l.goals){expect(COLORS.includes(g.kind as typeof COLORS[number]),String(id)).toBe(false);expect(l.obstacles.some(o=>o.kind===g.kind)||g.kind==='snail-slime'&&l.obstacles.some(o=>o.kind==='snail-house'&&(o.craft?.stock??0)>0)||g.kind==='apple-fruit'&&l.obstacles.some(o=>o.kind==='apple-bough'&&(o.craft?.stock??0)>0)||g.kind==='loose-gear'&&l.obstacles.some(o=>o.kind==='gear-cluster'),String(id)+' '+g.kind).toBe(true);}
   stages++;
  }
  expect(stages).toBeGreaterThan(1200);
 });
});

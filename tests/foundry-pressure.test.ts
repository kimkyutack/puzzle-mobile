import {describe,it,expect} from 'vitest';
import {ENGINE_VERSION,GARDEN_FOUNDRY_ENGINE_VERSION,GARDEN_FOUNDRY_PRESSURE_ENGINE_VERSION,type Action,type LevelDefinition} from '@garden/contracts';
import {createGame,applyAction,legalActions,validateLevel,replay,stateHash} from '@garden/core';
import {FOUNDRY_KINDS} from '../packages/contracts/src/garden-foundry';
import {FOUNDRY_INTRODUCTIONS,FOUNDRY_LAYOUTS} from '../packages/content/src/garden-foundry';
import {foundryPressureProfile,foundryPressureCandidate,foundryPressureProfiles,foundryPressureKey} from '../packages/content/src/foundry-pressure';
import {publishedLevel} from '../apps/api/src/level-content';
import {prepareRunInitial} from '../apps/api/src/run-initial';
import {startGiftPowers} from '../packages/contracts/src/start-gift';
import {unsuppliedTileCells} from '../packages/content/src/refill-corridors';
import recipes from '../packages/content/src/foundry-pressure-recipes.json';
import certificates from '../packages/content/src/foundry-pressure-proofs.json';
const profileList=()=>foundryPressureProfiles(id=>publishedLevel(id,GARDEN_FOUNDRY_ENGINE_VERSION).difficulty);
const board=(kind:typeof FOUNDRY_KINDS[number],load:number,intro=false)=>foundryPressureCandidate({kind,layout:'bottom',load,intro},17347,ENGINE_VERSION);
describe('campaign pressure for new kinetic modes',()=>{
 it('softens only the first introduction and immediately restores campaign pressure',()=>{
  for(const id of FOUNDRY_INTRODUCTIONS){const intro=foundryPressureProfile(id,'normal')!,practice=foundryPressureProfile(id+1,'normal')!;expect(intro.intro).toBe(true);expect(practice.intro).toBe(false);expect(practice.load).toBeGreaterThan(intro.load);expect(foundryPressureProfile(id+2,'normal')!.intro).toBe(false);}
 });
 it('raises load across level bands and normal, hard and super grades',()=>{
  for(const id of [1917,3177,5117,8117,12117,16117]){const ps=['normal','hard','super'].map(d=>foundryPressureProfile(id,d as LevelDefinition['difficulty'])!);expect(ps[1]!.load).toBe(ps[0]!.load+1);expect(ps[2]!.load).toBe(ps[1]!.load+1);}
  const ids=[1917,3117,5117,8117,12117,16117];for(let i=1;i<ids.length;i++)expect(foundryPressureProfile(ids[i]!,'normal')!.load).toBeGreaterThan(foundryPressureProfile(ids[i-1]!,'normal')!.load);
 });
 it('increases occupied area and physical layers instead of reducing moves below twenty',()=>{
  for(const kind of FOUNDRY_KINDS){let previous=board(kind,1);for(const load of [3,5,7]){const next=board(kind,load),occupied=(l:LevelDefinition)=>new Set(l.obstacles.flatMap(o=>o.footprint)).size,hits=(l:LevelDefinition)=>l.obstacles.reduce((n,o)=>n+o.hp,0);expect(occupied(next),kind+load).toBeGreaterThanOrEqual(occupied(previous));expect(hits(next),kind+load).toBeGreaterThanOrEqual(hits(previous));previous=next;}}
 });
 it('keeps the same pressure and move allowance whether starting gifts are owned or not',()=>{
  for(const kind of FOUNDRY_KINDS){const l=board(kind,4),prepared=prepareRunInitial({...l,powerRainbow:true},[],false,l.seed,startGiftPowers(3));expect(prepared.giftPlacements).toHaveLength(4);expect(prepared.level.obstacles).toEqual(l.obstacles);expect(prepared.level.goals).toEqual(l.goals);expect(prepared.level.moves).toBe(l.moves);}
 });
 it('never decreases area or total layers on the same layout at a higher load',()=>{
  for(const kind of FOUNDRY_KINDS)for(const layout of FOUNDRY_LAYOUTS){let previous:LevelDefinition|undefined;
   for(let load=1;load<=8;load++){const next=foundryPressureCandidate({kind,layout,load,intro:false},17347,ENGINE_VERSION),hits=(l:LevelDefinition)=>l.obstacles.reduce((n,o)=>n+o.hp,0)+Object.values(l.frost??{}).reduce((n,h)=>n+h,0);
    if(previous){expect(new Set(next.obstacles.flatMap(o=>o.footprint)).size,kind+'/'+layout+'/'+load).toBeGreaterThanOrEqual(new Set(previous.obstacles.flatMap(o=>o.footprint)).size);expect(hits(next),kind+'/'+layout+'/'+load).toBeGreaterThan(hits(previous));}previous=next;
   }
  }
 });
 it('opens a real route from six initial tiles without inventory or spawning inside a wall',()=>{
  for(const kind of FOUNDRY_KINDS){const level=foundryPressureCandidate({kind,layout:'corner-left',load:5,intro:false},17347,ENGINE_VERSION),s=createGame(level);expect(s.cells.filter(c=>c.tile)).toHaveLength(6);const a=legalActions(s).find(a=>a.type==='swap'&&a.from===1&&a.to===10||a.type==='swap'&&a.from===10&&a.to===1)!;expect(a).toBeDefined();const r=applyAction(s,a);expect(r.accepted).toBe(true);expect(Object.keys(r.state.obstacles).length,kind).toBeLessThan(Object.keys(s.obstacles).length);expect(r.state.cells.every(c=>!c.obstacleId||!c.tile)).toBe(true);}
 });
 it('keeps every layered opening valid, supplied and within the existing ordinary-match rules',()=>{
  for(const p of profileList()){const l=foundryPressureCandidate(p,17347,ENGINE_VERSION);expect(validateLevel(l),foundryPressureKey(p)).toEqual([]);expect(unsuppliedTileCells(l),foundryPressureKey(p)).toEqual([]);expect(l.obstacles.every(o=>!o.rule&&!o.chapter&&!o.color)).toBe(true);expect(l.obstacles.every(o=>o.hp<=8&&o.hp>=1)).toBe(true);}
 });
 it('preserves the original 1.36 definitions and saved simulation states',()=>{
  const old=publishedLevel(3201,GARDEN_FOUNDRY_ENGINE_VERSION);expect(old.moves).toBe(20);expect(old.obstacles).toHaveLength(32);expect(old.obstacles.every(o=>o.hp===1)).toBe(true);
  const s=createGame(old),a=legalActions(s)[0]!;expect(stateHash(applyAction(s,a).state)).toBe(stateHash(applyAction(JSON.parse(JSON.stringify(s)),a).state));
 });
 it('publishes only certified pressure recipes and retains the twenty-move floor',()=>{
  for(const p of profileList()){const key=foundryPressureKey(p),recipe=(recipes as Record<string,{seed:number;bare:number;powered:number}>)[key];expect(recipe,key).toBeDefined();expect(recipe.powered,key).toBeGreaterThan(0);expect(recipe.bare,key).toBeGreaterThan(0);}
  for(const id of [...FOUNDRY_INTRODUCTIONS,...FOUNDRY_INTRODUCTIONS.map(i=>i+1),3177,8117,12117,16117]){const level=publishedLevel(id,ENGINE_VERSION);expect(level.moves).toBeGreaterThanOrEqual(20);expect(level.moves).toBeLessThanOrEqual(100);expect(validateLevel(level),String(id)).toEqual([]);}
 });
 // Chunked so every serialized certificate is independently replayed without a
 // single long test obscuring which mode/pressure failed.
 const entries=Object.entries(certificates) as [string,{profile:Parameters<typeof foundryPressureCandidate>[0];seed:number;bare:Action[];powered:Action[];engineVersion?:string}][];
 for(let start=0;start<entries.length;start+=40)it(`replays bare and earned-tool certificates ${start+1}–${Math.min(start+40,entries.length)}`,()=>{
  // These serialized routes were certified with 1.37; newer targeting rules
  // have their own regressions and must not rewrite an archived replay.
  for(const [key,c]of entries.slice(start,start+40)){const level=foundryPressureCandidate(c.profile,c.seed,c.engineVersion??GARDEN_FOUNDRY_PRESSURE_ENGINE_VERSION),powered=prepareRunInitial({...level,powerRainbow:true},[],false,c.seed,startGiftPowers(3));expect(powered.giftPlacements).toHaveLength(4);
   for(const [l,actions]of [[level,c.bare],[powered.level,c.powered]] as const){expect(actions.every(a=>a.type==='swap'||a.type==='tap')).toBe(true);const r=replay(l,actions);expect(r.accepted,key).toBe(true);expect(r.state.status,key).toBe('won');expect(r.events.some(e=>e.type==='shuffle'),key).toBe(false);}
  }
 },90000);
});

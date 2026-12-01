import {describe,it,expect} from 'vitest';
import {COLORS,ENGINE_VERSION,LEGACY_ENGINE_VERSION,type LevelDefinition} from '@garden/contracts';
import {APPROVED_LEVEL_COUNT} from '@garden/content';
import {createGame,validateLevel} from '@garden/core';
import {publishedLevel} from '../apps/api/src/level-content';
import {campaignMoveBudget,withCampaignMoveBudget} from '../packages/content/src/campaign-moves';

function board(moves=8):LevelDefinition{
 return {id:107,version:'move-test',engineVersion:ENGINE_VERSION,width:9,height:9,
  colors:[...COLORS.slice(0,5)],moves,seed:71837,shape:Array(81).fill(true),difficulty:'normal',
  obstacles:[{id:'crate',kind:'crate',hp:1,maxHp:1,anchor:80,footprint:[80]}],
  goals:[{kind:'crate',count:1,remaining:1}]};
}
describe('campaign move allowance',()=>{
 it('gives even short authored boards and introductions at least twenty turns',()=>{
  for(const source of [board(),
   {...board(),tutorial:{text:'Match',from:0,to:1,feature:'swap'}}]){
   expect(withCampaignMoveBudget(source).moves).toBeGreaterThanOrEqual(20);
  }
 });
 it('preserves the historical engine catalogues used to certify old replays',()=>{
  const retained={...board(),engineVersion:LEGACY_ENGINE_VERSION};expect(withCampaignMoveBudget(retained)).toBe(retained);
 });
 it('never trims an existing allowance or mutates a saved level or its already-started game',()=>{
  const source=board(),saved=structuredClone(source),started=createGame(source),next=withCampaignMoveBudget(source);
  expect(source).toEqual(saved);expect(started.moves).toBe(8);expect(next.moves).toBeGreaterThan(started.moves);
  expect(withCampaignMoveBudget(next)).toBe(next);
  const generous=board(85);expect(withCampaignMoveBudget(generous)).toBe(generous);
 });
 it('adds turns as obstacle layers, contained pieces and frost increase',()=>{
  const light=board(20),dense={...light,obstacles:Array.from({length:24},(_,at)=>({
   id:'crate-'+at,kind:'supply-crate' as const,hp:3,maxHp:3,anchor:at,footprint:[at],contents:{kind:'urn' as const,hp:2,innerCrateHp:1},
  })),frost:{72:2,73:2,74:2}};
  expect(campaignMoveBudget(dense).allowance).toBeGreaterThan(campaignMoveBudget(light).allowance);
  expect(withCampaignMoveBudget(dense).moves).toBeGreaterThanOrEqual(30);
 });
 it('does not use normal, hard or super labels to cut the same board allowance',()=>{
  const source=publishedLevel(107,ENGINE_VERSION);
  const budgets=(['normal','hard','super'] as const).map(difficulty=>campaignMoveBudget({...source,difficulty}).allowance);
  expect(new Set(budgets).size).toBe(1);
 });
 it('allows extra repeated hits for endpoint pipes and third-layer frost without inflating the reference board',()=>{
  const reference=publishedLevel(107,ENGINE_VERSION);
  expect(reference.moves).toBe(22);
  const deepIce={...reference,frost:Object.fromEntries(Object.keys(reference.frost!).map(at=>[at,3]))};
  expect(campaignMoveBudget(deepIce).allowance).toBeGreaterThan(campaignMoveBudget(reference).allowance);
  const pipes=publishedLevel(198,ENGINE_VERSION),unrestricted={...pipes,obstacles:pipes.obstacles.map(obstacle=>({...obstacle,endOnly:undefined}))};
  expect(campaignMoveBudget(pipes).allowance).toBeGreaterThan(campaignMoveBudget(unrestricted).allowance);
 });
 it('accounts for the second area before a shared-move expedition begins',()=>{
  const first=publishedLevel(1501,ENGINE_VERSION);expect(first.journey?.next).toBeTruthy();
  const firstOnly={...first,journey:undefined};
  expect(campaignMoveBudget(first).phases).toBe(2);
  expect(campaignMoveBudget(first).allowance).toBeGreaterThan(campaignMoveBudget(firstOnly).allowance);
 });
 it('budgets separate attack phases for revealed contents and blocked shelf groups',()=>{
  const shells=publishedLevel(19911,ENGINE_VERSION);
  const withoutContents={...shells,obstacles:shells.obstacles.map(obstacle=>({...obstacle,contents:undefined}))};
  expect(campaignMoveBudget(shells).allowance).toBeGreaterThan(campaignMoveBudget(withoutContents).allowance);
  const shelf=publishedLevel(2054,ENGINE_VERSION),openSlots={...shelf,frontier:undefined};
  expect(campaignMoveBudget(shelf).allowance).toBeGreaterThan(campaignMoveBudget(openSlots).allowance);
 });
 it('keeps the separate coin-only bonus rules untouched',()=>{
  const bonus={...board(8),goldGarden:true as const};expect(withCampaignMoveBudget(bonus)).toBe(bonus);
 });
 it('uses the same calibrated policy across all levels and publishes the reference board at twenty-two turns',()=>{
  for(let id=1;id<=APPROVED_LEVEL_COUNT;id++){
   const level=publishedLevel(id,ENGINE_VERSION);
   expect(level.moves,String(id)).toBeGreaterThanOrEqual(20);
   expect(level.moves,String(id)).toBeLessThanOrEqual(100);
   expect(level.moves,String(id)).toBeGreaterThanOrEqual(campaignMoveBudget(level).allowance);
   expect(validateLevel(level),String(id)).not.toContain('MOVES');
  }
  expect(publishedLevel(107,ENGINE_VERSION).moves).toBe(22);
 },60_000);
});

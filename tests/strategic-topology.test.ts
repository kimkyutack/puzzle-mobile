import {describe,it,expect} from 'vitest';
import {ENGINE_VERSION,SOLID_STRUCTURES_ENGINE_VERSION,GARDEN_LANDMARK_ENGINE_VERSION} from '@garden/contracts';
import {validateLevel} from '@garden/core';
import {topologyCandidate,topologyProfile,topologyWork,TOPOLOGY_FORMS,type TopologyProfile} from '../packages/content/src/strategic-topology';
import {unsuppliedTileCells} from '../packages/content/src/refill-corridors';
import {publishedLevel,publishedLevelBase} from '../apps/api/src/level-content';
import {translateCopy} from '../apps/client/src/localized-copy';
const modes=[['landmark','bells'],['landmark','clock'],['landmark','lift'],['waterworks','lens'],['waterworks','wheel'],['waterworks','chestnut'],['craft','fan'],['craft','crane'],['foundry','domino'],['foundry','bridge']] as const;
describe('authored strategic campaign geometry',()=>{
 it.each(modes)('%s/%s uses distinct starting spaces with real cutouts and reachable tile supply',(family,kind)=>{
  const profiles=TOPOLOGY_FORMS.map(form=>({family,kind,load:4,form} satisfies TopologyProfile));
  const signatures=[];
  for(const p of profiles){const level=topologyCandidate(p,27539);expect(validateLevel(level),p.form).toEqual([]);expect(unsuppliedTileCells(level),p.form).toEqual([]);expect(level.shape.some(v=>!v),p.form).toBe(true);
   const solid=new Set(level.obstacles.flatMap(o=>o.footprint)),free=level.shape.flatMap((v,i)=>v&&!solid.has(i)?[i]:[]);expect(free.length,p.form).toBeGreaterThanOrEqual(6);signatures.push(JSON.stringify([level.shape,free]));
   for(const o of level.obstacles)for(const at of o.landmark?.frame??o.footprint)expect(level.shape[at],o.id).toBe(true);
  }
  expect(new Set(signatures).size).toBe(3);
 });
 it.each(modes)('%s/%s raises physical work through all normal difficulty bands',(family,kind)=>{
  for(const form of TOPOLOGY_FORMS){const work=[2,4,6,8].map(load=>topologyWork(topologyCandidate({family,kind,load,form},27539)));for(let i=1;i<work.length;i++)expect(work[i],form).toBeGreaterThan(work[i-1]!);}
 });
 it('keeps the first introduction and historical engine definitions out of the new geometry catalogue',()=>{
  for(const id of [1901,3801,5801,7801,8001,9601])expect(topologyProfile(publishedLevel(id,ENGINE_VERSION))).toBeUndefined();
  expect(topologyProfile(publishedLevel(8003,SOLID_STRUCTURES_ENGINE_VERSION))).toBeUndefined();
 });
 it('does not change a saved level while creating a new authored geometry',()=>{
  const old=publishedLevel(8003,ENGINE_VERSION),saved=structuredClone(old),profile=topologyProfile(old)!;topologyCandidate(profile,old.seed);expect(old).toEqual(saved);
 });
 it('returns independent definitions from its bounded publication cache',()=>{
  const first=publishedLevel(4458,ENGINE_VERSION),saved=structuredClone(first);first.obstacles[0]!.hp=0;first.shape[0]=false;expect(publishedLevel(4458,ENGINE_VERSION)).toEqual(saved);
 });
 it('retains 1.42 content for installed clients and saved runs',()=>{
  for(const id of [1902,4458,7402,8003,9603])expect(publishedLevel(id,GARDEN_LANDMARK_ENGINE_VERSION)).toEqual(publishedLevelBase(id,GARDEN_LANDMARK_ENGINE_VERSION));
 });
 it('localizes combined mechanic and route instructions for both translated languages',()=>{
  for(const id of [4458,4628,4528]){const hint=publishedLevel(id,ENGINE_VERSION).strategy!.hint;for(const locale of ['en','ja'] as const)expect(translateCopy(hint,locale)).not.toMatch(/[가-힣]/);}
 });
});

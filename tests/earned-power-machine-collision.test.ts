import {describe,it,expect} from 'vitest';
import {STRATEGIC_TOPOLOGY_ENGINE_VERSION,type LevelDefinition,type Action} from '@garden/contracts';
import {createGame,actionWithFrames} from '@garden/core';
import fixture from './fixtures/earned-power-machine-collision.json';
describe('earned power placement after moving machinery',()=>{
 it('keeps newly earned powers outside solid bodies through every actual cascade snapshot',()=>{
  const level={...fixture.level,engineVersion:STRATEGIC_TOPOLOGY_ENGINE_VERSION} as LevelDefinition;
  let state=createGame(level),earned=0;
  for(const action of fixture.actions as Action[]){const result=actionWithFrames(state,action);expect(result.accepted).toBe(true);expect(result.state.status).not.toBe('error');earned+=result.events.filter(e=>e.type==='spawn'&&e.kind==='rainbow').length;
   for(const s of [...result.frames.map(f=>f.state),result.state])for(const o of Object.values(s.obstacles))for(const at of o.footprint){expect(s.cells[at]!.obstacleId).toBe(o.id);expect(s.cells[at]!.tile,o.id+':'+at).toBeNull();}
   state=result.state;
  }
  expect(earned).toBeGreaterThan(0);
 });
 it('retains the archived 1.42 simulation when replaying an already saved run',()=>{
  let state=createGame(fixture.level as LevelDefinition),overlap=false;
  for(const action of fixture.actions as Action[]){const r=actionWithFrames(state,action);expect(r.accepted).toBe(true);overlap ||=r.frames.some(f=>f.state.cells.some(c=>c.obstacleId&&c.tile));state=r.state;}
  expect(overlap).toBe(true);
 });
});

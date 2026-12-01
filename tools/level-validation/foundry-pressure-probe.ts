import {ENGINE_VERSION} from '@garden/contracts';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {FOUNDRY_INTRODUCTIONS} from '../../packages/content/src/garden-foundry';
import {foundryPressureProfile,foundryPressureCandidate} from '../../packages/content/src/foundry-pressure';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {solve} from './validate';
for(const id of FOUNDRY_INTRODUCTIONS){
 const p=foundryPressureProfile(id,'normal')!,source=foundryPressureCandidate(p,17347,ENGINE_VERSION);
 for(const powered of [false,true]){
  const level=prepareRunInitial(powered?{...source,powerRainbow:true}:source,[],false,17347,powered?startGiftPowers(3):[]).level;
  const r=solve(level);console.log(JSON.stringify({id,powered,load:p.load,status:r.status,used:r.actions.length,shuffles:r.shuffles}));
 }
}

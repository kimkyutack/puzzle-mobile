import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ENGINE_VERSION,GARDEN_FOUNDRY_ENGINE_VERSION,type Action} from '@garden/contracts';
import {replay,stateHash} from '@garden/core';
import {startGiftPowers} from '../../packages/contracts/src/start-gift';
import {foundryCopy} from '../../packages/content/src/garden-foundry';
import {foundryPressureProfile,foundryPressureKey,foundryPressureCandidate,foundryPressureDefinition,type FoundryPressureProfile} from '../../packages/content/src/foundry-pressure';
import {publishedLevel} from '../../apps/api/src/level-content';
import {prepareRunInitial} from '../../apps/api/src/run-initial';
import {solve} from './validate';
const root='output/verification/foundry-pressure-v2';await mkdir(root,{recursive:true});
type Certificate={profile:FoundryPressureProfile;seed:number;bare:Action[];powered:Action[];bareMoves:number;poweredMoves:number;signature:string};
const certs:Record<string,Certificate>={};for(let i=0;i<6;i++)Object.assign(certs,JSON.parse(await readFile(root+`/chunks/worker-${i}.json`,'utf8')));
const calibrated:Record<string,Certificate>={};for(let i=0;i<6;i++)try{Object.assign(calibrated,JSON.parse(await readFile(root+`/calibration/worker-${i}.json`,'utf8')));}catch{}
for(const [key,c]of Object.entries(calibrated))if(c.signature===certs[key]?.signature&&c.seed===certs[key]?.seed)certs[key]=c;
const policy=await readFile('tools/level-validation/foundry-pressure-solver.ts');
const previous:Record<string,{level:Parameters<typeof replay>[0];actions:Action[]}>=Object.fromEntries((await readFile(root+'/cases.json','utf8').then(JSON.parse).catch(()=>[]) as {key:string;level:Parameters<typeof replay>[0];actions:Action[]}[]).map(c=>[c.key,c]));
const ids=[1901,1902,2002,2202,2402,2602,2802,3002,3201,3202,3402,3602];
// Compare the same geometry and mechanism at substantially later campaign bands.
for(const kind of ['bridge','cannon'] as const)for(const band of [[6000,7999],[16000,20000]]){
 for(let id=band[0]!;id<=band[1]!;id++){const l=publishedLevel(id,GARDEN_FOUNDRY_ENGINE_VERSION),p=foundryPressureProfile(id,l.difficulty);if(p?.kind===kind&&p.layout===(kind==='bridge'?'bottom':'center')&&l.difficulty==='normal'&&certs[foundryPressureKey(p)]){ids.push(id);break;}}
}
const cases=[];const report=[];
for(const id of ids){
 const source={...publishedLevel(id,GARDEN_FOUNDRY_ENGINE_VERSION),engineVersion:ENGINE_VERSION},p=foundryPressureProfile(id,source.difficulty)!,c=certs[foundryPressureKey(p)];
 if(!c||process.argv.includes('--calibrated')&&!calibrated[foundryPressureKey(p)])continue;const signature=createHash('sha256').update(JSON.stringify(foundryPressureCandidate(p,17347,ENGINE_VERSION))).update(policy).digest('hex');if(c.signature!==signature)continue;
 const base=foundryPressureDefinition(source,p,{seed:c.seed,bare:c.bareMoves,powered:c.poweredMoves});
 for(const powered of id===1901||id===3201?[true]:[false,true]){
  const prepared=prepareRunInitial(powered?{...base,powerRainbow:true}:base,[],false,c.seed,powered?startGiftPowers(3):[]),level=prepared.level;
  const cached=previous[String(id)+(powered?'-powered':'-bare')],checked=cached?replay(level,cached.actions):undefined,reuse=checked?.accepted&&checked.state.status==='won'&&!checked.events.some(e=>e.type==='shuffle')?cached:undefined;
  const candidates=[{actions:powered?c.powered:c.bare,...replaySummary(level,powered?c.powered:c.bare)},...(reuse?[{actions:reuse.actions,...replaySummary(level,reuse.actions)}]:(['goal','special'] as const).map(policy=>solve(level,policy)))].filter(r=>r.status==='won'&&!r.shuffles).sort((a,b)=>a.actions.length-b.actions.length);
  const best=candidates[0];if(!best)throw Error('NO_WIN:'+id);const r=replay(level,best.actions);if(!r.accepted||r.state.status!=='won')throw Error('BAD_REPLAY:'+id);
  const row={id,kind:p.kind,layout:p.layout,load:p.load,intro:p.intro,powered,moves:base.moves,used:best.actions.length,left:r.state.moves,obstacles:base.obstacles.length,hits:base.obstacles.reduce((n,o)=>n+o.hp,0),honeyLayers:Object.values(base.frost??{}).reduce((n,h)=>n+h,0),shuffles:0};report.push(row);console.log(JSON.stringify(row));
  cases.push({key:String(id)+(powered?'-powered':'-bare'),kind:p.kind,name:foundryCopy[p.kind][0],level,actions:best.actions,expectedHash:stateHash(r.state),powered,gifts:prepared.giftPlacements});
  await writeFile(root+'/cases.json.tmp',JSON.stringify(cases));await rename(root+'/cases.json.tmp',root+'/cases.json');await writeFile(root+'/sample-play.json',JSON.stringify(report,null,2));
 }
}
function replaySummary(level:Parameters<typeof replay>[0],actions:Action[]){const r=replay(level,actions);return {status:r.state.status,shuffles:r.events.filter(e=>e.type==='shuffle').length};}
await writeFile(root+'/cases.json.tmp',JSON.stringify(cases));await rename(root+'/cases.json.tmp',root+'/cases.json');await writeFile(root+'/sample-play.json',JSON.stringify(report,null,2));

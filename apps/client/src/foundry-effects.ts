import {isLandmarkObstacle,landmarkDebrisFamily} from '../../../packages/contracts/src/garden-landmarks';
import {isCraftObstacle,craftDebrisFamily} from '../../../packages/contracts/src/garden-craft';
import {isWaterworksObstacle,waterworksDebrisFamily} from '../../../packages/contracts/src/garden-waterworks';
import type {GameEvent,GameState} from '@garden/contracts';
import {isFoundryObstacle} from '../../../packages/contracts/src/garden-foundry';
import type {VisualTiming} from './visual-timing';
import {foundryTravel} from './foundry-timing';
import {isMatchImpact} from './tile-impact';
import type {ObstacleImpact} from './impact-overlays';
import type {DebrisPose,DebrisSurface} from './obstacle-debris';
type Point={x:number;y:number};
type Flight={art:string;from:Point;to:Point;start:number;duration:number;size:number;arc:number;spin:number;mode:'flight'|'dust'|'tip'|'fold'|'lift'|'sail'|'roll'|'turn';power?:boolean};
/** Bitmap-only prop animation. This surface is game-sized, deliberately outside the board mask. */
export function createFoundryEffects(surface:DebrisSurface,layout:{position:(at:number)=>Point;cellSize:()=>number;impulse:(strength:number,duration:number)=>void}){
 let flights:Flight[]=[],shakes:{at:number;power:boolean}[]=[],painted=false;
 const center=(state:GameState|undefined,id:string|undefined,at:number)=>{
  const o=id?state?.obstacles[id]:undefined;if(o?.kind==='ice-waterwheel')return layout.position(o.anchor);const points=o?.footprint.map(layout.position);
  return points?.length?{x:points.reduce((n,p)=>n+p.x,0)/points.length,y:points.reduce((n,p)=>n+p.y,0)/points.length}:layout.position(at);
 };
 function play(events:readonly GameEvent[],before:GameState|undefined,after:GameState,timing:VisualTiming,reduced:boolean,impacts:readonly ObstacleImpact[]){
  if(!after.foundry&&!after.hydro&&!after.craft&&!after.landmark)return;const epoch=performance.now(),cell=layout.cellSize();
  for(const impact of impacts){
   if(!isLandmarkObstacle(impact.kind)&&!isFoundryObstacle(impact.kind)&&!isWaterworksObstacle(impact.kind)&&!isCraftObstacle(impact.kind))continue;
   const event=events[impact.eventIndex]!,power=!isMatchImpact(event,timing),at=layout.position(impact.at);
   flights.push({art:isLandmarkObstacle(impact.kind)?`landmark-${landmarkDebrisFamily(impact.kind)}-dust`:isCraftObstacle(impact.kind)?`craft-${craftDebrisFamily(impact.kind)}-dust`:isWaterworksObstacle(impact.kind)?`waterworks-${waterworksDebrisFamily(impact.kind)}-dust`:power?'foundry-power-impact':'foundry-contact',from:at,to:{x:at.x,y:at.y-cell*.14},start:epoch+impact.delay,duration:reduced?140:power?340:220,size:cell*(power?1.1:.62),arc:0,spin:0,mode:'dust',power});
   if(power&&!reduced)shakes.push({at:epoch+impact.delay,power:impact.broken});
   // Extra recognizable chips for item hits, in addition to the material burst.
   if(power&&!reduced)for(let i=0;i<3;i++){
    const a=i*2.399+impact.at;
    flights.push({art:isLandmarkObstacle(impact.kind)?`landmark-${landmarkDebrisFamily(impact.kind)}-debris-${i}`:isCraftObstacle(impact.kind)?`craft-${craftDebrisFamily(impact.kind)}-debris-${i}`:isWaterworksObstacle(impact.kind)?`waterworks-${waterworksDebrisFamily(impact.kind)}-debris-${i}`:`foundry-${impact.kind}-debris-${i}`,from:at,to:{x:at.x+Math.cos(a)*cell*1.8,y:at.y+Math.sin(a)*cell*1.2+cell*.65},start:epoch+impact.delay+i*12,duration:440+i*35,size:cell*(.22+i*.05),arc:cell*.6,spin:(i%2?1:-1)*4,mode:'flight'});
   }
  }
  if(reduced)return;
  for(const [i,e]of events.entries()){
   if(e.type!=='mechanic'||!e.kind?.startsWith('foundry-')||e.from===undefined)continue;
   const start=epoch+timing.delays[i]!,duration=foundryTravel(e,after.width),to=layout.position(e.to??e.from),from=center(before,e.obstacleId,e.from);
   const emitter=(kind:string)=>{const o=Object.values(before?.obstacles??{}).find(o=>o.kind===kind&&o.anchor===e.from);return o?center(before,o.id,e.from!):layout.position(e.from!);};
   const push=(art:string,origin:Point,dest:Point,size:number,arc:number,spin=0,mode:Flight['mode']='flight',delay=0,ms=duration)=>flights.push({art,from:origin,to:dest,start:start+delay,duration:ms,size,arc,spin,mode});
   switch(e.kind){
    case 'foundry-landmark-water-connect':push('landmark-turtle-fountain-projectile',from,to,cell*.85,cell*.7,.08,'sail');break;
    case 'foundry-landmark-shell-lift':push('landmark-turtle-fountain-1',to,{x:to.x,y:to.y-cell*.45},cell*1.3,cell*.12,.08,'lift');break;
    case 'foundry-landmark-bell-drop':push('landmark-bell-tower-projectile',{x:layout.position(e.from).x+cell*.5,y:layout.position(e.from).y+cell*.2},{x:to.x+cell*.5,y:to.y},cell*1.12,0,.15,'flight');break;
    case 'foundry-landmark-bell-ring':push('landmark-bell-tower-dust',from,to,cell*.85,0,0,'sail');break;
    case 'foundry-landmark-brace-release':push('landmark-bell-brace-2',from,to,cell*.65,cell*.3,.7,'tip');break;
    case 'foundry-landmark-lift-work':push('landmark-garden-lift-projectile',from,to,cell*.95,cell*.2,.05,'sail');break;
    case 'foundry-landmark-panel-unfold':push('landmark-sun-reflector-projectile',to,to,cell*1.1,0,.5,'fold',0,420);break;
    case 'foundry-landmark-sun-flight':push('landmark-sun-reflector-projectile',from,to,cell*.82,cell*.8,1,'flight');break;
    case 'foundry-landmark-shade-peel':push('landmark-shade-cover-2',layout.position(e.from),to,cell*.78,cell*.3,.8,'fold');break;
    case 'foundry-landmark-vine-pull':push('landmark-grape-limb-1',from,to,cell*.75,cell*.25,1,'roll');break;
    case 'foundry-landmark-arch-collapse':push('landmark-grape-arch-projectile',layout.position(e.from),{x:to.x,y:to.y+cell*.6},cell*.85,cell*.25,1.4);break;
    case 'foundry-landmark-drawer-slide':push('landmark-garden-drawer-projectile',from,{x:from.x+cell*.5,y:from.y},cell*1.6,0,.03,'sail',0,400);break;
    case 'foundry-landmark-drawer-fold':push('landmark-garden-drawer-projectile',from,to,cell*1.8,cell*.2,.6,'fold');break;
    case 'foundry-landmark-waterfall-pour':push('landmark-waterfall-cliff-projectile',from,to,cell*2.0,0,0,'sail');break;
    case 'foundry-landmark-dam-release':push('landmark-river-cap-2',from,to,cell*.75,cell*.3,.5);break;
    case 'foundry-landmark-shelf-descend':push('landmark-terrarium-bottle-projectile',from,to,cell*1.6,0,.1,'sail');break;
    case 'foundry-landmark-bottle-tap':push('landmark-crystal-sprout-0',from,to,cell*.65,cell*.5,.1);break;
    case 'foundry-landmark-rope-pull':push('landmark-mooring-rope-1',from,to,cell*.7,cell*.4,.8);break;
    case 'foundry-landmark-airship-rise':push('landmark-starlight-airship-1',from,{x:from.x,y:from.y-cell*.5},cell*1.7,cell*.12,0,'lift',0,420);break;
    case 'foundry-landmark-airship-exit':push('landmark-starlight-airship-2',from,{x:from.x+cell,y:-cell*2},cell*2.1,cell*.2,0,'lift',0,1050);break;
    case 'foundry-landmark-cargo-lower':push('landmark-starlight-airship-projectile',from,to,cell*.95,0,0,'sail');break;
    case 'foundry-landmark-clock-work':push('landmark-season-clock-projectile',from,to,cell*.75,cell*.5,2,'roll');break;
    case 'foundry-landmark-season-release':push('landmark-season-clock-projectile',layout.position(e.from),to,cell*.9,cell*1.1,Math.PI*3,'roll');break;

    case 'foundry-craft-snail-walk':push('craft-snail-house-projectile',layout.position(e.from),to,cell*.98,cell*.07,0,'sail');break;
    case 'foundry-craft-snail-exit':push('craft-snail-house-2',layout.position(e.from),{x:to.x+cell*.65,y:to.y-cell*.65},cell*.95,cell*.25,.08,'lift',0,500);break;
    case 'foundry-craft-snail-nudge':push('craft-snail-leaf-projectile',from,to,cell*.45,cell*.16,.2);break;
    case 'foundry-craft-slime-lay':push('craft-snail-slime-0',to,to,cell*.75,0,0,'fold',0,250);break;
    case 'foundry-craft-bee-carry':push('craft-bee-waystation-projectile',emitter('bee-waystation'),to,cell*.74,cell*.8,.1,'sail');break;
    case 'foundry-craft-apple-drop':push('craft-apple-bough-projectile',layout.position(e.from),to,cell*.65,cell*.15,1,'roll');break;
    case 'foundry-craft-lotus-seed':push('craft-lotus-head-projectile',emitter('lotus-head'),to,cell*.55,cell*.8,.8);break;
    case 'foundry-craft-crane-lift':push('craft-magnet-crane-projectile',layout.position(e.from),to,cell*1.08,cell*1.4,.04,'sail');break;
    case 'foundry-craft-crane-work':push('craft-magnet-crane-projectile',from,to,cell*.70,cell*.35,0);break;
    case 'foundry-craft-ribbon-pull':push('craft-ribbon-spool-projectile',layout.position(e.from),to,cell*.85,cell*.35,Math.PI*2,'roll');break;
    case 'foundry-craft-gear-pin':push('craft-gear-cluster-projectile',from,{x:from.x+cell*.5,y:from.y-cell*.9},cell*.60,cell*.4,2,'flight');break;
    case 'foundry-craft-piece-reveal':push('craft-loose-gear-0',to,to,cell*.88,0,.4,'turn',0,260);break;
    case 'foundry-craft-print-stamp':case 'foundry-craft-print-mark':push('craft-garden-printer-projectile',from,to,cell*.68,cell*.5,.05,'fold');break;
    case 'foundry-craft-print-roll':push('craft-garden-printer-projectile',layout.position(e.to!),{x:to.x,y:to.y-cell*1.2},cell*.85,cell*.2,.5,'lift');break;
    case 'foundry-craft-fan-blow':push('craft-wind-tunnel-dust',from,to,cell*.75,cell*.10,0,'sail');break;
    case 'foundry-craft-fan-exit':push('craft-wind-tunnel-projectile',layout.position(e.from),{x:to.x+cell*.2,y:to.y+cell*1.3},cell*.9,cell*.15,1.3,'roll');break;
    case 'foundry-craft-music-bird':push('craft-garden-musicbox-projectile',emitter('garden-musicbox'),to,cell*.84,cell*1.1,.1,'sail');break;
    case 'foundry-waterworks-boat-sail':push('waterworks-paper-sluice-projectile',layout.position(e.from),to,cell*.9,cell*.08,.06,'sail');break;
    case 'foundry-waterworks-boat-dock':push('waterworks-paper-sluice-dust',from,to,cell*.9,0,0,'dust');break;
    case 'foundry-waterworks-boat-bump':push('waterworks-paper-sluice-dust',to,to,cell*.9,0,0,'dust');break;
    case 'foundry-waterworks-train-unload':push('waterworks-seedling-train-projectile',from,to,cell*.75,cell*.35,.12);break;
    case 'foundry-waterworks-train-exit':push('waterworks-seedling-train-0',to,{x:surface.bounds().x-cell*2,y:to.y},cell*1.05,0,0,'sail');break;
    case 'foundry-waterworks-glass-open':push('waterworks-glass-dome-projectile',to,{x:to.x+cell*.25,y:to.y-cell*.35},cell*.75,cell*.3,.4,'fold');break;
    case 'foundry-waterworks-lens-split':case 'foundry-waterworks-lens-straight':push('waterworks-droplet-lens-projectile',from,to,cell*.65,e.kind.endsWith('split')?cell*.55:0,.1);break;
    case 'foundry-waterworks-pearl-catch':push('waterworks-pearl-fountain-projectile',from,to,cell*.40,cell*.5,1.3,'roll');break;
    case 'foundry-waterworks-pearl-overflow':for(let n=0;n<3;n++)push('waterworks-pearl-fountain-projectile',{x:from.x+(n-1)*cell*.12,y:from.y},to,cell*.36,cell*(.5+n*.1),2,'roll',n*35);break;
    case 'foundry-waterworks-water-squeeze':push('waterworks-sea-sponge-projectile',from,to,cell*.72,cell*.65,.2);break;
    case 'foundry-waterworks-wheel-turn':if(!events.slice(0,i).some(v=>v.kind===e.kind&&v.effectId===e.effectId)){const group=before?.obstacles[e.obstacleId??'']?.hydro?.group,hub=Object.values(before?.obstacles??{}).find(o=>o.kind==='ice-waterwheel'&&o.hydro?.group===group),point=layout.position(hub?.anchor??e.from);push('waterworks-ice-waterwheel-projectile',point,point,cell*.85,0,Math.PI*2,'turn');}break;
    case 'foundry-waterworks-wheel-strike':push('waterworks-ice-waterwheel-projectile',from,to,cell*.55,cell*.15,1);break;
    case 'foundry-waterworks-wheel-hub-open':push('waterworks-ice-waterwheel-projectile',to,to,cell*.95,0,.3,'fold',0,320);break;
    case 'foundry-waterworks-wheel-hub':push('waterworks-ice-waterwheel-projectile',from,{x:from.x,y:from.y-cell*1.2},cell*.9,cell*.3,2,'lift');break;
    case 'foundry-waterworks-window-descend':break;
    case 'foundry-waterworks-chestnut-roll':push('waterworks-chestnut-burr-projectile',layout.position(e.from),to,cell*.92,0,Math.PI*3,'roll');break;
    case 'foundry-waterworks-chestnut-impact':push('waterworks-chestnut-burr-projectile',from,to,cell*.85,cell*.12,Math.PI,'roll');break;
    case 'foundry-waterworks-ant-carry':push('waterworks-ant-crossing-projectile',layout.position(e.from),to,cell*1.35,cell*.18,0,'sail');break;
    case 'foundry-waterworks-ant-work':push('waterworks-ant-crossing-projectile',from,to,cell*1.1,cell*.2,0,'sail');break;

    case 'foundry-spin-flight':push('foundry-acorn-spinner-projectile',from,to,cell*.78,cell*1.05,Math.PI*6);break;
    case 'foundry-cannon-flight':push('foundry-seedball',from,to,cell*.55,cell*.3,Math.PI*2);break;
    case 'foundry-mail-flight':push('foundry-postal-sorter-projectile',from,to,cell*.72,cell*1.5,.45);break;
    case 'foundry-marble-catch':{
     const dest={x:from.x+cell*(Number(e.step??1)-1)*.25,y:from.y+cell*.38};
     push('foundry-marble-dispenser-projectile',{x:from.x,y:from.y-cell*.25},dest,cell*.34,cell*.9,2);break;
    }
    case 'foundry-marble-drop':for(const [n,at]of e.cells.entries())push('foundry-marble-dispenser-projectile',from,layout.position(at),cell*.38,cell*(.7+n%3*.2),3);break;
    case 'foundry-domino-tip':push('foundry-ceramic-domino-projectile',layout.position(e.from),to,cell*.95,0,1.1,'tip');break;
    case 'foundry-sand-collapse':push('foundry-sand-castle-projectile',{x:to.x,y:to.y-cell*.65},to,cell*.72,0,.6,'flight');break;
    case 'foundry-bridge-unfold':push('foundry-folding-bridge-projectile',to,to,cell*.95,0,0,'fold');break;
    case 'foundry-bale-flight':push('foundry-leaf-press-projectile',from,to,cell*.9,cell*.8,.2);break;
    case 'foundry-piece-reveal':if(e.from!==e.to)push('foundry-leaf-press-projectile',layout.position(e.from),to,cell*.86,cell*.35,.1,'flight',-110,110);break;
    case 'foundry-balloon-collect':push('foundry-sky-basket-2',from,{x:from.x+cell*.5,y:surface.bounds().y-cell*2},cell*1.6,0,.06,'lift',0,500);break;
    case 'foundry-cart-bump':push('foundry-honey-splash',to,{x:to.x,y:to.y-cell*.15},cell*.9,0,0,'dust');break;
   }
  }
 }
 function update(now:number){
  if(!flights.length&&!painted)return;
  for(const shake of shakes.filter(s=>s.at<=now&&now-s.at<100))layout.impulse(shake.power?4.8:2.8,150);
  shakes=shakes.filter(s=>s.at>now);
  flights=flights.filter(f=>now<f.start+f.duration);
  const pieces:DebrisPose[]=[];
  for(const f of flights){
   if(now<f.start)continue;
   const t=Math.max(0,Math.min(1,(now-f.start)/f.duration)),u=['flight','roll','sail','turn'].includes(f.mode)?t*t*(3-2*t):t;
   const dust=f.mode==='dust',tip=f.mode==='tip',fold=f.mode==='fold';
   const scale=dust?.55+.65*(1-(1-t)**2):f.mode==='lift'?1-.16*t:1+.12*Math.sin(Math.PI*t);
   const art=f.art==='craft-garden-musicbox-projectile'?(Math.floor(t*12)%2?'craft-music-bird-up':'craft-music-bird-down'):f.art;
   pieces.push({art,x:f.from.x+(f.to.x-f.from.x)*u,y:f.from.y+(f.to.y-f.from.y)*u-Math.sin(Math.PI*t)*f.arc,
    size:f.size*scale,rotation:tip?f.spin*t:f.spin*u*(dust?.15:1),tilt:fold?.25+.75*Math.sin(t*Math.PI/2):1,
    alpha:dust?(1-t)**1.2:Math.min(1,t*12,Math.max(0,(1-t)*14))});
  }
  if(pieces.length||painted)surface.paint(pieces);painted=pieces.length>0;
 }
 function clear(){flights=[];shakes=[];surface.paint([]);painted=false;}
 return {play,update,clear,destroy(){clear();surface.destroy();}};
}

import type {GameEvent} from '@garden/contracts';
import {FOUNDRY_BEATS} from '../../../packages/contracts/src/garden-foundry';
import type {VisualTiming} from './visual-timing';

export const foundryTravel=(event:GameEvent,width:number)=>{
 const distance=Math.abs((event.to??0)%width-(event.from??0)%width)+Math.abs(Math.floor((event.to??0)/width)-Math.floor((event.from??0)/width));
 if(event.kind?.startsWith('foundry-landmark-')){if(event.kind==='foundry-landmark-lift-descend')return 680;if(event.kind==='foundry-landmark-airship-exit')return 1050;return Math.min(1150,560+distance*45);}
 if(event.kind==='foundry-craft-snail-walk')return 560;
 if(event.kind==='foundry-craft-crane-lift')return Math.min(1250,700+distance*40);
 if(event.kind==='foundry-craft-print-advance')return 380;
 if(event.kind==='foundry-craft-fan-push')return 360;
 if(event.kind==='foundry-craft-gear-pin')return 320;
 if(event.kind==='foundry-craft-music-bird')return Math.min(1150,660+distance*38);
 if(event.kind==='foundry-craft-bee-carry'||event.kind==='foundry-craft-lotus-seed')return Math.min(1000,540+distance*35);
 if(event.kind==='foundry-craft-apple-drop')return Math.min(1100,520+distance*45);
 if(event.kind==='foundry-waterworks-wheel-turn')return 420;
 if(event.kind==='foundry-waterworks-ant-carry')return Math.min(850,520+distance*30);
 if(event.kind==='foundry-waterworks-window-descend'||event.kind==='foundry-waterworks-train-couple')return 380;
 if(event.kind==='foundry-waterworks-boat-sail')return Math.min(900,420+distance*50);
 if(event.kind==='foundry-waterworks-chestnut-roll')return Math.min(780,380+distance*55);
 if(event.kind==='foundry-domino-tip')return FOUNDRY_BEATS.step;
 if(event.kind==='foundry-sand-collapse')return FOUNDRY_BEATS.collapse;
 if(event.kind==='foundry-bridge-unfold')return 300;
 if(event.kind==='foundry-marble-catch')return 360;
 if(event.kind==='foundry-marble-drop')return 380;
 return Math.min(760,FOUNDRY_BEATS.flight+distance*24);
};
const craftDelivery=(kind:string|undefined)=>kind==='foundry-craft-bee-carry'?'honey-cup':kind==='foundry-craft-lotus-seed'?'lotus-planter':kind==='foundry-craft-music-bird'?'music-lock':undefined;
export function foundryTiming(events:readonly GameEvent[],original:VisualTiming,width:number):VisualTiming{
 if(!events.some(e=>e.kind?.startsWith('foundry-')))return original;
 const delays=[...original.delays],impacts=new Map<number,number>(),moves=new Map<string,number>();
 const waterBirths=new Map<number,number>(),targetArrivals=new Map<number,number>(),sourceLaunches=new Map<string,number>();
 const firstRemovalAt=new Map(original.firstRemovalAt);
 let end=original.circuitEnd??0,lastDamage=0;
 for(const [index,event]of events.entries()){
  const id=event.effectId;
  if(event.type==='hit'||event.type==='remove'){
   if(event.kind==='water-puddle'||event.kind==='snail-slime')delays[index]=Math.max(delays[index]!,...event.cells.map(at=>(waterBirths.get(at)??0)+30));
   const contact=id===undefined?undefined:impacts.get(id);
   if(contact!==undefined){delays[index]=Math.max(delays[index]!,contact);lastDamage=Math.max(lastDamage,delays[index]!);}
   if(id!==undefined)impacts.set(id,Math.max(impacts.get(id)??0,delays[index]!));
   if(event.type==='remove'||event.obstacleAfter===null)for(const at of event.cells){
    const current=firstRemovalAt.get(at);if(current===undefined||delays[index]!<current)firstRemovalAt.set(at,delays[index]!);
   }
   continue;
  }
  if(event.type!=='mechanic'||!event.kind?.startsWith('foundry-'))continue;
  const source=craftDelivery(event.kind)?'craft-emitter-'+event.from:event.obstacleId??String(event.from),parent=event.chainId===undefined?0:impacts.get(event.chainId)??0;
  if(event.kind?.startsWith('foundry-landmark-')&&['phase','shell-lift','arch-open','clock-open','bottle-open','panel-unfold'].some(k=>event.kind==='foundry-landmark-'+k)){delays[index]=Math.max(parent,moves.get(source)??0,id===undefined?0:impacts.get(id)??0);end=Math.max(end,delays[index]!+180);continue;}
  if(['foundry-craft-phase','foundry-craft-crane-land','foundry-craft-apple-arrive','foundry-craft-slime-lay'].includes(event.kind)){
   delays[index]=Math.max(parent,moves.get(source)??0,id===undefined?0:impacts.get(id)??0);
   if(event.kind==='foundry-craft-slime-lay')for(const at of event.cells)waterBirths.set(at,delays[index]!);
   end=Math.max(end,delays[index]!+100);continue;
  }
  if(event.kind==='foundry-piece-reveal'||event.kind==='foundry-craft-piece-reveal'||event.kind==='foundry-landmark-reveal'){
   delays[index]=Math.max(parent,id===undefined?0:impacts.get(id)??0)+FOUNDRY_BEATS.landing;
   end=Math.max(end,delays[index]!+140);continue;
  }
  if(event.kind==='foundry-waterworks-ant-arrive'){delays[index]=Math.max(parent,moves.get(source)??0);end=Math.max(end,delays[index]!+110);continue;}
  if(event.kind==='foundry-aim'){delays[index]=(id===undefined?parent:impacts.get(id)??parent)+80;end=Math.max(end,delays[index]!+120);continue;}
  if(['foundry-spin-step','foundry-cart-roll','foundry-balloon-rise','foundry-waterworks-boat-sail','foundry-waterworks-train-couple','foundry-waterworks-wheel-turn','foundry-waterworks-window-descend','foundry-waterworks-chestnut-roll','foundry-waterworks-ant-carry','foundry-craft-snail-walk','foundry-craft-crane-lift','foundry-craft-print-advance','foundry-craft-fan-push','foundry-landmark-lift-descend'].includes(event.kind)){
   const contact=id===undefined?0:impacts.get(id)??0;
   const start=Math.max(parent,contact,moves.get(source)??0)+45;
   delays[index]=start;const ms=(event.kind.startsWith('foundry-waterworks-')||event.kind.startsWith('foundry-craft-')||event.kind.startsWith('foundry-landmark-'))?foundryTravel(event,width):FOUNDRY_BEATS.move;moves.set(source,start+ms);end=Math.max(end,start+ms);continue;
  }
  if(['foundry-waterworks-boat-dock','foundry-waterworks-collect','foundry-waterworks-wheel-hub','foundry-waterworks-ant-home','foundry-craft-snail-exit'].includes(event.kind)){
   delays[index]=Math.max(parent,moves.get(source)??0,id===undefined?0:impacts.get(id)??0)+45;end=Math.max(end,delays[index]!+420);continue;
  }
  if(event.kind==='foundry-balloon-collect'){
   delays[index]=Math.max(parent,moves.get(source)??0)+45;end=Math.max(end,delays[index]!+500);continue;
  }
  const already=id===undefined?0:impacts.get(id)??0;
  let start=Math.max(parent+FOUNDRY_BEATS.windup,sourceLaunches.get(source)??0);
  if(event.kind==='foundry-marble-drop')start=Math.max(start,already+70);
  const travel=event.kind.endsWith('-empty')?130:foundryTravel(event,width);
  const arrival=Math.max(start+travel,event.to===undefined?0:(targetArrivals.get(event.to)??-1000)+FOUNDRY_BEATS.spacing);
  start=arrival-travel;delays[index]=start;
  sourceLaunches.set(source,start+45);
  if(id!==undefined)impacts.set(id,arrival);
  if(event.to!==undefined)targetArrivals.set(event.to,arrival);
  if(event.kind==='foundry-waterworks-water-squeeze')for(const at of event.cells)waterBirths.set(at,arrival);
  end=Math.max(end,arrival+FOUNDRY_BEATS.landing);
 }
 // A direct match on a receiver requests delivery. Its visual phase changes
 // when the carrier lands, even if the source broke later in the same combo.
 for(const [i,flight]of events.entries()){
  const receiver=craftDelivery(flight.kind);if(!receiver||flight.chainId===undefined)continue;
  const arrival=delays[i]!+foundryTravel(flight,width);
  const hit=events.findIndex((e,j)=>j<i&&e.type==='hit'&&e.kind===receiver&&e.effectId===flight.chainId&&e.obstacleId===flight.obstacleId&&e.cells.includes(flight.to!));
  if(hit>=0)delays[hit]=Math.max(delays[hit]!,arrival);
 }
 const receiverEnd=new Map<string,number>();
 for(const [i,event]of events.entries())if(event.type==='hit'&&event.obstacleId&&['honey-cup','lotus-planter','music-lock'].includes(event.kind??'')){
  delays[i]=Math.max(delays[i]!,receiverEnd.get(event.obstacleId)??0);receiverEnd.set(event.obstacleId,delays[i]!+85);lastDamage=Math.max(lastDamage,delays[i]!);end=Math.max(end,delays[i]!+180);
  if(event.obstacleAfter===null)for(const at of event.cells)firstRemovalAt.set(at,delays[i]!);
 }
 return {...original,delays,firstRemovalAt,circuitEnd:end,settleAt:Math.max(original.settleAt,lastDamage+70)};
}

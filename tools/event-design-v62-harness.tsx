// Local visual/interaction fixture. All API calls are synthetic and fail closed.
import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
import {newPlayer} from '../apps/api/src/db';
import {defaultOperationsRuntime} from '../packages/contracts/src/operations';
import {weeklyEvent,weeklyRoundId,type WeeklyEventId} from '../packages/contracts/src/weekly-events';
import {configuredExpeditionRound,animalExpeditionLevel} from '../packages/content/src/animal-expedition';
import {missionPeriod,treasureDeck,replayTreasure} from '@garden/content';
import {SEASON_EVENT_GOALS} from '../packages/content/src/season-event';
import {POWER_FESTIVAL_STAGES,emptyPowerUses,addPowerUses} from '../packages/content/src/power-festival';
import {OperationsProvider,useOperations} from '../apps/client/src/OperationsUI';
import {ActivityProvider} from '../apps/client/src/Activity';import {PowerFestivalProvider} from '../apps/client/src/PowerFestival';
import WeeklyEventPage from '../apps/client/src/WeeklyEventPage';import EventsContent from '../apps/client/src/EventsContent';import type {EventTabId} from '../apps/client/src/event-tabs';
import HomeHub from '../apps/client/src/HomeHub';import UnlimitedToolsModal from '../apps/client/src/UnlimitedTools';import {projectLiveGarden} from '../packages/garden-world/src/live';
import HubPage from '../apps/client/src/HubPage';import HubNavigation from '../apps/client/src/HubNavigation';
import CommunityMenus from '../apps/client/src/CommunityMenus';
import {Button,Icon,Modal} from '../apps/client/src/ui';import {prepareAssets} from '../apps/client/src/assets';import {configureSound} from '../apps/client/src/sound';import {setLocale} from '../apps/client/src/i18n';
import {eventDesignArt} from '../apps/client/src/event-design-art';
import {request} from '../apps/client/src/api';
import '../apps/client/src/style.css';import '../apps/client/src/fonts.css';import '../apps/client/src/ui-v3.css';import '../apps/client/src/ui-v4.css';import '../apps/client/src/ui-v5.css';import '../apps/client/src/ui-v6.css';import '../apps/client/src/ui-v7.css';import '../apps/client/src/ui-v8.css';import '../apps/client/src/ui-v9.css';import '../apps/client/src/context-v9.css';import '../apps/client/src/home-hub.css';import '../apps/client/src/friends.css';import '../apps/client/src/event-design-v62.css';
const q=new URLSearchParams(location.search),weekly=q.get('weekly'),slot=weekly==='acorn-pinball'?1:weekly==='greenhouse-water'?2:0;
const stamp=Date.UTC(2026,10,16+7*slot,q.get('rushWaiting')==='1'?4:3),start=performance.now();Date.now=()=>stamp+performance.now()-start;
const now=Date.now(),runtime=defaultOperationsRuntime(),period=missionPeriod('daily',now),events:any={daily:{available:true,coins:200,nextReset:period.endsAt},attendance:{total:5,claimedDays:5,cycleDay:6,bonusItem:'hammer',bonusQuantity:1},season:{id:'visual-season',starts_at:now-1000,ends_at:now+5*86400000},personal:{progress:8,target:10,coins:200,reward:SEASON_EVENT_GOALS.personal.reward,claimed:false},guild:{progress:24,target:30,coins:0,reward:SEASON_EVENT_GOALS.guild.reward,claimed:false},pass:{points:120,premium:false,guildGifts:[],tiers:Array.from({length:30},(_,i)=>({tier:i+1,points:(i+1)*10,free:{coins:25},premium:{coins:75,hammer:(i+1)%5===0?1:0,decoration:i===14?{id:'season-gardener',name:'시즌 정원사 문장',asset:'star'}:null,guildGift:i===29?{item:'hammer',quantityPerMember:1}:null},freeClaimed:false,premiumClaimed:false}))}};
if(q.get('passOwned')==='1')events.pass.premium=true;if(q.get('passGifts')==='1')events.pass.guildGifts=[{seasonId:'visual-season',item:'hammer',quantityPerMember:1,sent:false}];
runtime.gameEvents.animalExpedition.animal='panda';runtime.startBoosterRush.enabled=true;runtime.startBoosterRush.dailyTimes=['12:00','18:00','21:00'];
let player=newPlayer('event-design-v62-local-only',now);player.level=476;player.guildId='visual-guild';player.settings={...player.settings,sound:false,music:false,haptics:false};player.powerFestival={id:'visual-festival',day:period.id,startedAt:now,endsAt:now+1800000,counts:{rocket:3,bomb:2,glider:3,rainbow:0},claimedStages:0};
player.flowerFestival=q.get('flowerNew')==='1'?undefined:{id:'flowerlight-invitation-v1',startedAt:now-1000,endsAt:q.get('expired')==='1'?now-1000:now+86400000,petals:Number(q.get('petals')??8),restoredStages:Number(q.get('flowerStage')??1)};
if(q.get('seasonReady')==='1'){events.personal.progress=10;events.guild.progress=30;}
if(q.get('seasonExpired')==='1')events.season.ends_at=now-1;
if(q.get('noSeason')==='1')events.season=null;
if(q.get('powerNew')==='1'||!['powerActive','powerReady','powerDone','powerExpired','powerStage'].some(flag=>q.has(flag)))player.powerFestival=undefined;
if(q.has('powerStage'))player.powerFestival!.claimedStages=Math.max(0,Math.min(5,Number(q.get('powerStage'))));
if(q.get('powerReady')==='1')player.powerFestival!.counts={...POWER_FESTIVAL_STAGES[0]!.targets};
if(q.get('powerDone')==='1'){player.powerFestival!.claimedStages=5;player.powerFestival!.counts=POWER_FESTIVAL_STAGES.reduce((sum,s)=>addPowerUses(sum,s.targets),emptyPowerUses());}
if(q.get('powerExpired')==='1')player.powerFestival!.endsAt=now-1;
const offers=[{id:'visual-reward',kind:'reward',status:'published',title:'정원에 도착한 선물',description:'퍼즐과 함께 모은 선물을 받아 주세요.',reward:{coins:200,stars:2,hearts:0,items:{hammer:1}},claimed:false,startsAt:now-1000,endsAt:now+86400000}];
if(q.get('rewardCount')==='0')offers.splice(0);
if(q.get('rewardCount')==='3')offers.push(...[1,2].map(i=>({...offers[0]!,id:'visual-reward-'+i,title:i===1?'꽃빛축제 선물':'길드 응원 선물',description:'정원사님을 위한 선물이 도착했어요.',reward:{coins:100*i,stars:i,hearts:0,items:{'wind-row':i}}})));
if(q.get('rewardsClaimed')==='1')offers.forEach(event=>event.claimed=true);
let treasureRemaining=q.get('treasureEmpty')==='1'?0:3;
let activeTreasure:any=q.get('treasureResume')==='1'?{id:'local-treasure-resume-v72',day:period.id,deck:['berry','drop','sun','acorn','flower','sprout','berry','acorn','flower','sprout','sun','drop'],maxTurns:12,startedAt:now,expiresAt:period.endsAt,status:'playing'}:null;
if(activeTreasure){treasureRemaining=2;localStorage.setItem('cloud-garden-treasure-'+activeTreasure.id,JSON.stringify([{first:0,second:2},{first:1,second:11}]));}
const original=fetch.bind(globalThis);
globalThis.fetch=async(input,init)=>{
 const url=new URL(input instanceof Request?input.url:String(input),location.href);if(!url.pathname.includes('/api/'))return original(input,init);
 const path=url.pathname.slice(url.pathname.indexOf('/api/')+4),body=typeof init?.body==='string'?JSON.parse(init.body):{};const ok=(data:unknown)=>Response.json({data,serverNow:Date.now()});
 if(path==='/operations/bootstrap'||path==='/operations')return ok({settings:runtime,events:offers,notices:[],revision:1,maintenanceActive:false});
 if(path==='/events')return ok(events);
 if(path==='/pass/claim'){const item=events.pass.tiers.find((tier:any)=>tier.tier===body.tier);if(item&&events.pass.points>=item.points&&(body.track==='free'||events.pass.premium))item[body.track+'Claimed']=true;return ok({player});}
 if(path==='/pass/claim-all'){const claimed:any[]=[];for(const tier of events.pass.tiers){if(events.pass.points<tier.points)continue;for(const track of events.pass.premium?['free','premium']:['free'])if(!tier[track+'Claimed']){tier[track+'Claimed']=true;claimed.push({tier:tier.tier,track});}}return ok({player,claimed,reason:'CLAIMED'});}
 if(path==='/pass/guild-gift'){events.pass.guildGifts.forEach((gift:any)=>gift.sent=true);return ok({player});}

 if(path==='/progression')return ok({player,daily:{endsAt:period.endsAt,missions:[]},weekly:{endsAt:period.endsAt,missions:[]},milestone:{progress:1,owned:0},minigame:{remaining:treasureRemaining,maximum:3,active:activeTreasure?.status==='playing'?activeTreasure:null,nextReset:period.endsAt},notifications:{},eventRewards:events});
 if(path==='/garden/world')return ok({world:projectLiveGarden(player,null),prices:{}});
 if(path==='/catalog')return ok({products:[]});
 if(path==='/power-festival/start'){player=structuredClone(player);player.powerFestival={id:'local-power-'+crypto.randomUUID(),day:period.id,startedAt:Date.now(),endsAt:Date.now()+1800000,counts:emptyPowerUses(),claimedStages:0};player.version++;return ok({player});}
 if(path==='/power-festival/claim'){player=structuredClone(player);if(player.powerFestival)player.powerFestival.claimedStages=Math.min(5,Number(body.stage));player.version++;return ok({player,granted:true});}
 if(path==='/flowerlight/start'){player=structuredClone(player);player.flowerFestival={id:'flowerlight-invitation-v1',startedAt:now,endsAt:now+86400000,petals:0,restoredStages:0};player.version++;return ok({player});}
 if(path==='/flowerlight/restore'){player=structuredClone(player);if(player.flowerFestival)player.flowerFestival.restoredStages=Math.min(5,Number(body.stage));player.version++;return ok({player,granted:true,decoration:{installed:['local-flower-gift'],stored:[]}});}
 if(path==='/minigames/treasure/start'){if(activeTreasure?.status==='playing')return ok({player,attempt:activeTreasure});treasureRemaining=Math.max(0,treasureRemaining-1);activeTreasure={id:'local-treasure-'+crypto.randomUUID(),day:period.id,deck:treasureDeck(62),maxTurns:12,startedAt:now,expiresAt:period.endsAt,status:'playing'};return ok({player,attempt:activeTreasure});}
 if(path.startsWith('/minigames/treasure/')&&path.endsWith('/finish')&&activeTreasure){const result=replayTreasure(activeTreasure.deck,body.pairs,activeTreasure.maxTurns);if(!result.valid||result.status==='playing')return Response.json({error:{code:'LOCAL_NOT_FINISHED',message:'Not finished'}},{status:409});activeTreasure={...activeTreasure,status:result.status,reward:result.status==='won'?{coins:25,items:{hammer:1}}:undefined};return ok({player,attempt:activeTreasure});}
 if(path.endsWith('/start')&&path.startsWith('/minigames/')){const game=path.includes('acorn-pinball')?'acorn-pinball':'greenhouse-water',roundId=weeklyRoundId(runtime.gameEvents[game].roundId,Date.now());player=structuredClone(player);player.gardenGames??={};player.gardenGames[game]={rounds:{[roundId]:{completed:0,tickets:2,grandPrize:runtime.gameEvents[game].grandPrize,attempt:{id:'local-'+game+'-'+crypto.randomUUID(),stage:1,seed:62,startedAt:now,expiresAt:now+600000,pinballPhysics:body.pinballPhysics}}},freeDay:period.id};player.version++;return ok({player});}
 if(path==='/animal-expedition/start'){player=structuredClone(player);player.animalExpedition={...configuredExpeditionRound(runtime),completedStages:0,completedAttempts:[],attempt:{id:'local-expedition',stage:1,variant:0,startedAt:now,level:animalExpeditionLevel(1)}};player.version++;return ok({player});}
 if(path==='/offers')return ok({offers:q.get('homeOffers')==='1'?['limited','chain'].map(kind=>({status:'available',startsAt:now-1000,endsAt:now+86400000,product:{id:'local-'+kind,offer:{kind}}})):[]});
 if(path==='/me')return ok({player});
 return Response.json({error:{code:'LOCAL_FIXTURE_BLOCKED',message:'Fixture blocked '+path}},{status:400});
};
function ReadyEvents(props:React.ComponentProps<typeof EventsContent>){const {data}=useOperations();return data?<EventsContent {...props}/>:null;}
function Fixture(){const [current,update]=useState(player),[route,setRoute]=useState(weekly||q.get('page')||'events'),[working,setWorking]=useState(false),[,refresh]=useState(0);const onPlayer=(p:typeof player)=>{player=p;update(p)};
 const pass=route==='pass';return <OperationsProvider><PowerFestivalProvider player={current} run={null} confirmedRun={null} onPlayer={onPlayer} beforeRequest={async()=>{}}><ActivityProvider player={current} active onPlayer={onPlayer}><main className="game-shell" data-art-root>
 {route==='home'||route==='start-rush'?<><HomeHub player={current} onPlayer={onPlayer} story={null} styleBusy={false} onStyle={()=>{}} onStory={()=>{}} area={0} editing={false} selected="" visual={null} busy={false} resume={false} menu={route==='start-rush'?route:''} onMenu={setRoute} onPlay={()=>setRoute('start')} onArea={()=>{}} onSelect={()=>{}} onRestore={()=>{}} onCloseEditor={()=>{}}/><HubNavigation active="home" onTab={setRoute}/>{route==='start-rush'&&<UnlimitedToolsModal onClose={()=>setRoute('home')} onPlay={()=>setRoute('start')}/>}</>:weeklyEvent(Date.now()).id===route?<WeeklyEventPage event={route as WeeklyEventId} player={current} onPlayer={onPlayer} onHome={()=>setRoute('home')} onPage={setRoute}/>:route==='events'?<><HubPage page="events" player={current}><ReadyEvents initialTab={(['attendance','flowerlight','treasure','power-festival','season','live-events'] as string[]).includes(q.get('event')??'')?q.get('event') as EventTabId:undefined} player={current} mutate={async(path)=>{const event=offers.find(event=>event.id===path.split('/').at(-2));if(q.get('rewardError')==='1'&&event?.id==='visual-reward-1')throw new Error('검수용 연결 오류');if(event)event.claimed=true;refresh(v=>v+1);return {}}} {...events} hasGuild={q.get('noGuild')!=='1'} working={working} onPage={setRoute} onClaimSeason={kind=>{events[kind].claimed=true;refresh(v=>v+1)}} onClaim={()=>{events.daily.available=false;events.attendance.claimedDays=6;refresh(v=>v+1)}}/></HubPage><HubNavigation active="events" onTab={setRoute}/></>:pass?<Modal rasterFrame={false} title="정원 패스" theme="pass" className="garden-pass-modal" onClose={()=>setRoute('home')}><CommunityMenus page="pass" player={current} mutate={(path,body)=>request(path,body)} refresh={async()=>{}} notify={()=>{}} onPage={setRoute}/></Modal>:<div style={{padding:35,color:'#fff'}} data-fixture-route={route}><h1>{route==='home'?'홈':'레벨 시작 화면'}</h1><Button onClick={()=>setRoute('events')}>이벤트</Button><Button onClick={()=>setRoute('pass')}>정원 패스</Button></div>}
 </main></ActivityProvider></PowerFestivalProvider></OperationsProvider>;
}
await request('/operations/bootstrap');
setLocale(q.get('lang')==='en'?'en':q.get('lang')==='ja'?'ja':'ko');configureSound(false,false,false);await prepareAssets(()=>{});await document.fonts.load('16px Jua');await document.fonts.load('18px "Lilita One"');const fixtureWindow=window as Window & {eventDesignFixtureRoot?:ReturnType<typeof createRoot>};const fixtureRoot=fixtureWindow.eventDesignFixtureRoot??=createRoot(document.getElementById('root')!);fixtureRoot.render(<Fixture/>);import.meta.hot?.dispose(()=>{fixtureRoot.unmount();delete fixtureWindow.eventDesignFixtureRoot});

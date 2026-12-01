import {childAccount} from './platform/account-age';
import type {NotificationCounts,Player,ProgressionResponse} from '@garden/contracts';
import type {OperationsSnapshot} from '../../../packages/contracts/src/operations';
import {passClaimable,powerFestivalAttention,treasureAttention} from '../../../packages/content/src/attention';
import {expeditionCanResume} from './expedition-progress';
import {eventTabs} from './event-tabs';
import {GARDEN_GAMES} from '../../../packages/contracts/src/garden-games';

const empty:NotificationCounts={missions:0,events:0,pass:0,gifts:0,friends:0,guild:0,minigame:0,shop:0,flowerlight:0,expedition:0,festival:0};
export function attentionState(player:Player|null,data:ProgressionResponse|null,operations:OperationsSnapshot|null,now:number){
 const enabled=(id:keyof NonNullable<OperationsSnapshot>['settings']['features'])=>operations?.settings.features[id]!==false;
 const snapshot=data&&data.player.id===player?.id?data:null,rewards=snapshot?.eventRewards;
 const fallback={progress:0,target:1,claimed:true};
 const minigame=!!snapshot&&treasureAttention(snapshot.minigame,now);
 const tabs=player?eventTabs({socialAllowed:!childAccount(),invitationClaimable:!!snapshot?.notifications.invitation,player,now,dailyAvailable:!!rewards&&rewards.daily.available&&now<rewards.daily.nextReset,treasureRemaining:minigame?1:0,treasurePlaying:false,season:rewards?.season??null,personal:rewards?.personal??fallback,guild:rewards?.guild??fallback,hasGuild:!!player.guildId,features:operations?.settings.features,settings:operations?.settings,expeditionCanResume:expeditionCanResume(player),startRush:operations?.settings.startBoosterRush,rewards:operations?.events.filter(event=>event.kind==='reward')}):[];
 const tab=(id:string)=>Number(tabs.some(value=>value.id===id&&value.attention));
 const regularMissions=snapshot?[snapshot.daily,snapshot.weekly].filter(window=>window&&now<window.endsAt).reduce((count,window)=>count+window.missions.filter(mission=>!mission.claimed&&mission.progress>=mission.target).length,0):0;
 const missions=enabled('missions')?regularMissions:0;
 const friendInvites=enabled('friends')&&!childAccount()?(snapshot?.notifications.friendInvites??0):0;
 const counts:NotificationCounts={...empty,missions,invitation:tab('garden-invite'),events:tab('attendance')+tab('season')+tab('garden-invite'),minigame:tab('treasure')+GARDEN_GAMES.reduce((sum,game)=>sum+tab(game),0),flowerlight:tab('flowerlight'),expedition:tab('animal-expedition'),festival:player?Number(powerFestivalAttention(player,now,operations?.settings)):0,pass:enabled('pass')&&player&&rewards?passClaimable(rewards,player,now):0,friendInvites,gifts:(snapshot?.giftCounts?snapshot.giftCounts.items+(player&&player.hearts<5?snapshot.giftCounts.hearts:0):snapshot?.notifications.gifts??0)+friendInvites,friends:enabled('friends')?(snapshot?.notifications.friends??0)+friendInvites:0,guild:enabled('guild')&&player?.guildId&&player.level>=5?(snapshot?.notifications.guild??0):0};
 return {counts,contentEvents:tab('flowerlight')+tab('animal-expedition'),liveEvents:tab('live-events'),footer:{shop:0,friends:counts.friends,home:counts.missions+counts.pass+counts.gifts+(counts.festival??0),guild:counts.guild,events:tabs.filter(value=>value.attention).length}};
}

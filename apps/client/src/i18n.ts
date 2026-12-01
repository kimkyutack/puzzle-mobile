import { useSyncExternalStore } from 'react';
import {translateCopy} from './localized-copy';
import errorEnglish from './locales/errors.en.json';
import errorJapanese from './locales/errors.ja.json';
import japanese from './locales/messages.ja.json';
import {isAppLocale,readLanguagePreference,saveLanguagePreference,preferredDeviceLocale,type SupportedLocale} from './locale-preference';
export type Locale=SupportedLocale;
const ko={
 'waterfall.routePreview':'폭포 정원 전체 지도','waterfall.upperArea':'1 · 위 저수조','waterfall.lowerArea':'2 · 아래 폭포',
 'waterfall.upperComplete':'저수조 개방!', 'waterfall.lowerEnter':'아래 폭포 정원으로',
 "item.turtle-fountain":"거북 분수","item.turtle-basin":"거북 물받이","item.bell-tower":"풍경 종탑","item.bell-brace":"종탑 고정쇠","item.garden-lift":"승강 화단","item.lift-stone":"꽃돌","item.lift-pad":"승강 정차대","item.sun-reflector":"해바라기 태양판","item.shade-cover":"그늘 덮개","item.grape-arch":"포도 덩굴 아치","item.grape-limb":"포도 덩굴","item.garden-drawer":"정원 서랍","item.tool-model":"나무 도구 모형","item.waterfall-cliff":"폭포 절벽","item.river-cap":"물길 돌덮개","item.river-gem":"강 수정","item.terrarium-bottle":"병속 정원","item.crystal-sprout":"수정 새싹","item.starlight-airship":"별빛 비행선","item.mooring-rope":"계류줄","item.airship-cargo":"씨앗 화물","item.season-clock":"계절 정원 시계","item.season-ice":"겨울 얼음","item.season-leaf":"봄 새싹","item.season-fruit":"여름 열매","item.season-autumn":"가을 낙엽",
 "item.snail-house":"달팽이 이삿집","item.snail-leaf":"잎 덮개","item.snail-slime":"반짝 점액","item.bee-waystation":"벌집 정거장","item.honey-cup":"꿀받침","item.apple-bough":"사과 가지","item.apple-fruit":"사과","item.lotus-head":"연꽃 씨방","item.lotus-planter":"연잎 화분","item.magnet-crane":"자석 크레인","item.crane-block":"크레인 돌짐","item.ribbon-spool":"리본 실패","item.ribbon-band":"리본 덮개","item.gear-cluster":"톱니 맞물림판","item.loose-gear":"분리된 톱니","item.garden-printer":"정원 인쇄기","item.print-sheet":"잎 도감 종이","item.wind-tunnel":"선풍기 터널","item.wind-parcel":"가벼운 나무짐","item.garden-musicbox":"정원 오르골","item.music-lock":"잎 자물쇠",
 'home.progress.gift':'연승 선물','home.progress.unlock':'Lv.{level} 오픈',
 'home.menu.collapse':'홈 메뉴 접기','home.menu.expand':'홈 메뉴 펼치기',
 'home.short.festival':'도구 축제','home.short.festivalReady':'30분 도전','home.short.limited':'한정 패키지','home.short.chain':'연쇄 패키지','home.short.story':'기록','home.short.pass':'패스','home.short.rescue':'동물 구출','home.short.unlimited':'아이템 무제한','home.short.pinball':'도토리 핀볼','home.short.water':'온실 물길','home.short.gift':'루미의 연승 선물',
 "item.paper-sluice":"종이배 수문","item.paper-boat":"종이배","item.seedling-train":"묘목 기관차","item.seedling-wagon":"묘목 객차","item.glass-dome":"돔 유리 구역","item.dome-specimen":"표본 화분","item.droplet-lens":"물방울 렌즈","item.light-receiver":"빛 받침","item.pearl-fountain":"진주 계단 분수","item.pearl-bowl":"진주 받침","item.sea-sponge":"해면 스펀지","item.water-puddle":"물웅덩이","item.ice-waterwheel":"수차 중앙축","item.ice-paddle":"얼음 날개","item.stained-window":"색유리 창문","item.window-pane":"색유리","item.chestnut-burr":"밤송이","item.chestnut":"밤알","item.ant-crossing":"개미집","item.ant-cargo":"개미 흙짐",
 "item.acorn-spinner":"도토리 팽이","item.marble-dispenser":"구슬 분배기","item.sky-basket":"풍선 바구니","item.ceramic-domino":"도자기 도미노","item.sand-support":"모래성 받침","item.sand-castle":"모래성","item.postal-sorter":"우편 분류기","item.garden-mailbox":"정원 우편함","item.honey-cart":"꿀 운반 수레","item.honey-trail":"꿀 자국","item.folding-bridge":"접이식 나무다리","item.compass-cannon":"나침반 대포","item.leaf-press":"낙엽 압축기","item.leaf-bale":"낙엽 묶음","item.garden-stone":"정원 돌벽",
 'item.rail-pot':'운반 화분','item.boomerang-pod':'꽃잎 꼬투리','item.boomerang-bell':'덩굴 정원종','item.linked-crystal':'연결 꽃수정',
 'item.shelf-vase':'선반 꽃병','item.canopy-orchid':'온실 난초','item.awning-crank':'차양 태엽','item.journey-vine':'입구 꽃덩굴','item.journey-relic':'호박 연꽃','journey.progress':'{stage}/2 구역','journey.enter':'온실 안으로!','journey.complete':'입구를 정리했어요',
 'item.seed-cocoon':'꽃고치 장벽','item.dandelion-turret':'민들레 발사대','item.pottery-nest':'겹항아리 덮개','item.ceramic-pot':'꽃항아리',
 'item.thorn-barricade':'가시 장벽','item.roller-pin':'롤러 고정핀','item.garden-roller':'정원 롤러','item.dew-cache':'이슬 캡슐','item.garden-beacon':'대형 정원등','item.bloom-bud':'개화 꽃봉오리',
 'item.tea-caddy':'꽃차 찻통','item.honeycomb':'황금 밀랍집','item.acorn-nest':'도토리 둥지','item.cloud-pillow':'별구름 쿠션','item.petal-launcher':'꽃잎 발사기','item.sun-gate':'태양 정원문','item.mushroom-cluster':'통통 버섯','item.crystal-geode':'별수정 원석','item.star-core':'별수정',
 'runExit.title':'이번 판을 끝낼까요?',
 'runExit.retry':'다시하기',
 'runExit.exit':'종료',
 'runExit.heartUsed':'하트 1개를 사용해요.',
 'runExit.heartKept':'추가로 사용하는 하트는 없어요.',
 "startGift.name":"루미의 연승 선물",
 "startGift.first":"한 판 이기면 선물을 받아요",
 "startGift.ready":"다음 판에 무료 배치",
 "startGift.next":"다음 판 선물",
 "startGift.stage":"{count}단계",
 "startGift.wins":"{count}연승",
 "startGift.help":"연승할수록 선물이 풍성해져요!",
 "startGift.keep":"3단계부터는 이길 때마다 같은 선물을 받아요.",
 "startGift.resetRule":"실패하거나 포기하면 연승 선물이 초기화돼요.",
 "startGift.reset":"이번 판을 포기하면 연승 선물이 초기화돼요.",
 "startGift.continue":"이어해서 이기면 연승 선물을 유지해요.",
 "startGift.free":"보유 도구는 차감되지 않아요.",
 "startGift.arrived":"루미의 선물 도착!",
 "startGift.info":"연승 선물 안내",
 "startGift.unlock":"{level}레벨부터, 승리할 때마다 단계가 올라가요.",
 'powerRainbow.name':"강화 무지개등",
 'powerRainbow.ready':"강화 적용 중",
 'powerRainbow.streak':"{count}/{target} 연승",
 'powerRainbow.locked':"{level}레벨부터 열려요",
 'powerRainbow.unlocked':"10연승! 다음 판부터 강화 무지개등이 나와요.",
 'powerRainbow.help':"200레벨부터 열려요. 그 뒤 10연승하면 다음 판부터 무지개등이 강화 무지개등으로 바뀌어요. 두 색을 지우고, 다른 특수 블록과 합치면 두 색의 블록이 특수 블록으로 변해요.",
 'powerRainbow.forfeit':"지금까지 이어온 연승이 끊겨요.",
 'powerRainbow.forfeitActive':"이어해서 이기면 강화 무지개등이 유지돼요. 포기하면 연승과 강화가 초기화돼요.",
 'brand.name':'구름정원','brand.subtitle':'루미의 초대장','brand.title':'구름정원: 루미의 초대장','brand.description':'루미와 함께 퍼즐을 풀고 구름 위 정원을 되살리는 이야기',
 'language.choose':'언어를 선택해 주세요','language.changeLater':'설정에서 언제든 바꿀 수 있어요.',
 'menu.shop':'상점','menu.hearts':'하트 충전','menu.garden':'정원 가꾸기','menu.guild':'우리 길드','menu.gifts':'선물함','menu.settings':'설정','menu.profile':'나의 정원사','menu.events':'무료 선물','menu.pass':'정원 패스',
 'nav.shop':'상점','nav.home':'홈','nav.guild':'길드','nav.settings':'설정','nav.profile':'내 프로필',
 'common.close':'닫기','common.cancel':'취소','common.claim':'받기','common.done':'완료','common.language':'언어','common.on':'켜짐','common.off':'꺼짐','common.skip':'건너뛰기','common.coins':'코인','common.stars':'별','common.hearts':'하트','common.back':'돌아가기','common.wait':'불러오는 중…',
 'hud.goals':'목표','hud.moves':'이동 횟수','hud.level':'레벨 {level}','hud.count':'{count}개','hud.points':'{points}점',
 'start.trialStock':'무료 1회','start.trialHint':'가로 로켓을 한 번 무료로 선택할 수 있어요. 시작하면 상자 줄에 놓여요.',
 'start.rocketHint':'가로 로켓을 선택하면 장애물이 모인 줄에서 시작해요.',
 'start.bombHint':'꽃폭탄을 선택하면 장애물이 모인 곳에서 시작해요.',
 'start.trialPlayHint':'가로 로켓을 눌러 상자 줄을 터뜨려 보세요!',
 'start.rushSchedule':'무제한 시간',
 'start.animalGuide':'흙마개 위 타일을 맞춰 토끼를 집까지 보내세요.',
 'button.play':'플레이','button.resume':'이어서 플레이','button.continue':'계속 플레이','button.next':'다음 레벨','button.garden':'정원으로','button.endRun':'이번 판 종료','button.okay':'좋아요!','button.retry':'다시 연결','button.continueCost':'계속 플레이 · {coins} 코인','button.refillCost':'하트 채우기 · {coins} 코인','button.restoreCost':'별 {stars}개','button.restoreDone':'복원 완료','button.freeUnlimited':'무료 30분 무제한 받기','button.freeLocked':'4판 완료 후 무료 무제한','button.freeIn':'무료 수령까지 {time}','button.adHeart':'광고 보고 하트 +1','button.guildHeart':'길드에 하트 요청','button.storedGifts':'보관된 선물 보기','button.rewardStatus':'보상 상태 확인','button.noStore':'스토어 연결 필요',
 'settings.nickname':'닉네임','settings.saveName':'이름 저장','settings.comfort':'편안한 플레이','settings.sound':'효과음','settings.music':'배경 음악','settings.haptics':'진동','settings.reducedMotion':'연출 줄이기','settings.replayTutorial':'튜토리얼 다시 보기','settings.saveProgress':'진행 안전하게 보관하기','settings.recoverPurchases':'구매 내역 동기화','settings.adPrivacy':'광고 개인정보 설정','settings.account':'계정 관리','settings.delete':'계정 삭제',
 'home.sky':'하늘 정원','home.greenhouse':'온실 작업실','home.terrace':'분수 테라스','home.subtitle':'구름 위에 피어나는, 우리들의 이야기','home.otherGarden':'다른 정원 보기','home.restored':'{count} / 18 복원 완료','home.stars':'{count}개의 별','home.resumeCaption':'가꾸던 퍼즐로 돌아가기','home.unlockGuild':'레벨 5 해금','home.free30':'무료 30분',
 'status.play':'작은 한 수가 정원을 바꿔요','status.saving':'진행 저장 중…','status.endingRun':'이번 판을 종료하고 있어요.','status.continuing':'이동 횟수 확인 중…','status.offline':'연결 대기 · 진행은 이 기기에 저장돼요','status.win':'멋져요! 정원에 생기가 돌아왔어요.','status.ready':'정원 준비 중…','status.unlimited':'무제한 이용 중 · 하트 소모 없음','status.heartCost':'실패할 때만 하트 1개','status.invalidSwap':'같은 색 블록 3개를 연결해 보세요.','status.neighbor':'바로 옆 칸과 바꿔 주세요.',
 'title.win':'정원이 활짝 피었어요!','title.fail':'조금만 더 가꿔볼까요?','title.pause':'잠깐 쉬어가기','title.found':'{item} 발견!',
 'guild.search':'길드 찾기','guild.join':'가입','guild.apply':'가입 신청','guild.create':'길드 만들기','guild.chat':'대화','guild.help':'도움','guild.members':'멤버','guild.send':'보내기','guild.requestHeart':'하트 도움 요청','guild.request':'요청','guild.donate':'도와주기','guild.approve':'승인','guild.kick':'추방','guild.leave':'길드 탈퇴','guild.mail':'선물함 열기',
 'events.claimDaily':'오늘의 무료 선물 받기','events.dailyDone':'오늘 수령 완료','events.passPoints':'정원 패스 · {points}점','events.premium':'프리미엄 패스 보기',
 'item.garden-water':'물 주기','item.garden-route':'동물 길 안내',
 'item.urn':'항아리','item.statue':'토끼 석상','item.supply-crate':'보관 상자','item.crystal':'수정',
 'item.starlight-lantern':'별빛 등불','item.wind-pod':'바람 씨앗 주머니','item.windmill':'잎새 풍차',
 'item.greenhouse-sluice':'온실 수문','item.vine-knot':'덩굴 매듭','item.rotating-shelf':'회전 선반','item.garden-planter':'꽃 화분',
 'item.domino-slat':'도미노 판자','item.harvest-cart':'정원 수레','item.soil-clod':'큰 흙덩이','item.soil-chip':'작은 흙 조각',
 'item.garden-light':'정원 조명','item.shadow-bud':'그림자 꽃봉오리','item.wire-planter':'철망 화분','item.fence-thicket':'덤불',
 'item.berry':'빨강 블록','item.drop':'파랑 블록','item.sun':'노랑 블록','item.sprout':'초록 블록','item.flower':'보라 블록','item.acorn':'주황 블록','item.crate':'상자','item.vine':'덩굴','item.frost':'서리','item.seed':'씨앗 주머니','item.pot':'색상 화분','item.moss':'이끼','item.cabinet':'씨앗 저장함','item.pipe':'접이식 물관','item.magnet-rail':'자석 레일','item.bud':'씨앗 꽃봉오리','item.carousel':'회전 화분대','item.curtain':'온실 차양','item.wind-row':'가로 로켓','item.wind-column':'세로 로켓','item.bomb':'꽃폭탄','item.glider':'씨앗비행기','item.rainbow':'무지개등','item.beehive':'꿀벌집','item.hammer':'망치','item.sweep-row':'가로 쓸기','item.sweep-column':'세로 쓸기','item.shuffle':'섞기','item.sweep-border':'테두리 폭죽','item.world-bomb':'별빛 대폭탄','item.cross-firework':'십자 폭죽','item.color-magnet':'색상 자석','item.move-hourglass':'모래시계','item.combo':'특수 조합','item.special':'특수 타일','item.flower-seal':'꽃문장 석판',
} as const;
export type MessageKey=keyof typeof ko;
const en:Record<MessageKey,string>={
 'waterfall.routePreview':'Full waterfall garden map','waterfall.upperArea':'1 · Upper reservoir','waterfall.lowerArea':'2 · Lower waterfall',
 'waterfall.upperComplete':'Reservoir opened!', 'waterfall.lowerEnter':'Down to the waterfall garden',
 "item.turtle-fountain":"Turtle fountain","item.turtle-basin":"Turtle basin","item.bell-tower":"Garden bell tower","item.bell-brace":"Bell brace","item.garden-lift":"Garden lift","item.lift-stone":"Flower stone","item.lift-pad":"Lift landing pad","item.sun-reflector":"Sun reflector","item.shade-cover":"Shade cover","item.grape-arch":"Grape vine arch","item.grape-limb":"Grape vine limb","item.garden-drawer":"Garden drawer","item.tool-model":"Wooden tool model","item.waterfall-cliff":"Waterfall cliff","item.river-cap":"River channel cap","item.river-gem":"River crystal","item.terrarium-bottle":"Bottle garden","item.crystal-sprout":"Crystal sprout","item.starlight-airship":"Starlight airship","item.mooring-rope":"Mooring rope","item.airship-cargo":"Seed cargo","item.season-clock":"Season garden clock","item.season-ice":"Winter ice","item.season-leaf":"Spring sprout","item.season-fruit":"Summer fruit","item.season-autumn":"Autumn leaf",
 "item.snail-house":"Snail moving house","item.snail-leaf":"Leaf parcel","item.snail-slime":"Shiny snail trail","item.bee-waystation":"Bee waystation","item.honey-cup":"Honey cup","item.apple-bough":"Apple bough","item.apple-fruit":"Apple","item.lotus-head":"Lotus seed head","item.lotus-planter":"Lotus planter","item.magnet-crane":"Magnetic crane","item.crane-block":"Stone shipment","item.ribbon-spool":"Ribbon spool","item.ribbon-band":"Ribbon band","item.gear-cluster":"Interlocked gears","item.loose-gear":"Loose gear","item.garden-printer":"Garden printing press","item.print-sheet":"Leaf print sheet","item.wind-tunnel":"Wind tunnel","item.wind-parcel":"Light parcel","item.garden-musicbox":"Garden music box","item.music-lock":"Leaf padlock",
 'home.progress.gift':'Win gifts','home.progress.unlock':'Lv.{level}',
 'home.menu.collapse':'Collapse home menus','home.menu.expand':'Expand home menus',
 'home.short.festival':'Festival','home.short.festivalReady':'30 min','home.short.limited':'Limited','home.short.chain':'Chain','home.short.story':'Journal','home.short.pass':'Pass','home.short.rescue':'Rescue','home.short.unlimited':'Unlimited','home.short.pinball':'Pinball','home.short.water':'Waterways','home.short.gift':"Lumi’s gifts",
 "item.paper-sluice":"Paper sluice","item.paper-boat":"Paper boat","item.seedling-train":"Seedling locomotive","item.seedling-wagon":"Seedling wagon","item.glass-dome":"Dome section","item.dome-specimen":"Specimen pot","item.droplet-lens":"Droplet lens","item.light-receiver":"Light receiver","item.pearl-fountain":"Pearl fountain","item.pearl-bowl":"Pearl bowl","item.sea-sponge":"Sea sponge","item.water-puddle":"Water puddle","item.ice-waterwheel":"Waterwheel axle","item.ice-paddle":"Ice paddle","item.stained-window":"Stained-glass window","item.window-pane":"Glass pane","item.chestnut-burr":"Chestnut burr","item.chestnut":"Chestnut","item.ant-crossing":"Ant crossing","item.ant-cargo":"Ant cargo",
 "item.acorn-spinner":"Acorn spinner","item.marble-dispenser":"Marble dispenser","item.sky-basket":"Balloon basket","item.ceramic-domino":"Ceramic domino","item.sand-support":"Sand support","item.sand-castle":"Sandcastle","item.postal-sorter":"Postal sorter","item.garden-mailbox":"Garden mailbox","item.honey-cart":"Honey cart","item.honey-trail":"Honey trail","item.folding-bridge":"Folding bridge","item.compass-cannon":"Compass cannon","item.leaf-press":"Leaf press","item.leaf-bale":"Leaf bale","item.garden-stone":"Garden stone",
 'item.rail-pot':'Conveyor flowerpot','item.boomerang-pod':'Petal pod','item.boomerang-bell':'Vine garden bell','item.linked-crystal':'Linked flower crystal',
 'item.shelf-vase':'Shelf vase','item.canopy-orchid':'Greenhouse orchid','item.awning-crank':'Awning winch','item.journey-vine':'Gate vines','item.journey-relic':'Amber lotus','journey.progress':'Area {stage}/2','journey.enter':'Into the greenhouse!','journey.complete':'The entrance is clear',
 'item.seed-cocoon':'Blossom cocoon','item.dandelion-turret':'Dandelion turret','item.pottery-nest':'Pottery nursery','item.ceramic-pot':'Tulip pot',
 'item.thorn-barricade':'Thorn barricade','item.roller-pin':'Roller latch','item.garden-roller':'Garden roller','item.dew-cache':'Dew capsule','item.garden-beacon':'Lotus beacon','item.bloom-bud':'Blooming bud',
 'item.tea-caddy':'Flower tea caddy','item.honeycomb':'Golden honeycomb','item.acorn-nest':'Acorn nest','item.cloud-pillow':'Starcloud cushion','item.petal-launcher':'Petal launcher','item.sun-gate':'Sun garden gate','item.mushroom-cluster':'Bouncy mushrooms','item.crystal-geode':'Star geode','item.star-core':'Star crystal',

 'runExit.title':'End this puzzle?',
 'runExit.retry':'Try again',
 'runExit.exit':'End puzzle',
 'runExit.heartUsed':'This uses 1 heart.',
 'runExit.heartKept':'This uses no extra hearts.',
 "startGift.name":"Lumi’s Winning Gifts",
 "startGift.first":"Win a level to earn your first gift",
 "startGift.ready":"Free for your next level",
 "startGift.next":"Next level’s gift",
 "startGift.stage":"Stage {count}",
 "startGift.wins":"{count} wins in a row",
 "startGift.help":"Win to grow Lumi’s gift.",
 "startGift.keep":"At stage 3, keep winning for the full gift.",
 "startGift.resetRule":"Failing or giving up resets your gift.",
 "startGift.reset":"Ending this level resets your winning gift.",
 "startGift.continue":"Continue and win to keep your winning gift.",
 "startGift.free":"No tools are spent.",
 "startGift.arrived":"Lumi’s gift is here!",
 "startGift.info":"About winning gifts",
 "startGift.unlock":"Level {level}+: win to advance.",
 'powerRainbow.name':"Enhanced Rainbow Lantern",
 'powerRainbow.ready':"Power active",
 'powerRainbow.streak':"{count}/{target} wins in a row",
 'powerRainbow.locked':"Opens at level {level}",
 'powerRainbow.unlocked':"10 wins in a row! Enhanced Rainbow Lanterns appear starting next level.",
 'powerRainbow.help':"Opens at level 200. Then win 10 puzzles in a row and every Rainbow Lantern becomes a Enhanced Rainbow Lantern starting next level. It clears two colors or converts both colors into the power-up you combine it with.",
 'powerRainbow.forfeit':"Ending this puzzle resets your win streak.",
 'powerRainbow.forfeitActive':"Continue and win to keep Enhanced Rainbow Lanterns. Ending this puzzle resets your streak and the power.",
 'brand.name':'Cloud Garden','brand.subtitle':"Lumi's Invitation",'brand.title':"Cloud Garden: Lumi's Invitation",'brand.description':'Solve puzzles with Lumi and bring a garden above the clouds back to life.',
 'language.choose':'Choose your language','language.changeLater':'You can change this anytime in Settings.', 
 'menu.shop':'Shop','menu.hearts':'Hearts','menu.garden':'Restore garden','menu.guild':'Your guild','menu.gifts':'Mailbox','menu.settings':'Settings','menu.profile':'Your gardener','menu.events':'Free gifts','menu.pass':'Garden pass',
 'nav.shop':'Shop','nav.home':'Home','nav.guild':'Guild','nav.settings':'Settings','nav.profile':'Your profile',
 'common.close':'Close','common.cancel':'Cancel','common.claim':'Claim','common.done':'Done','common.language':'Language','common.on':'On','common.off':'Off','common.skip':'Skip','common.coins':'Coins','common.stars':'Stars','common.hearts':'Hearts','common.back':'Back','common.wait':'Loading…',
 'hud.goals':'Goals','hud.moves':'Moves','hud.level':'Level {level}','hud.count':'{count}','hud.points':'{points} pts',
 'start.trialStock':'Free once','start.trialHint':'Try a free Row Rocket. It starts in the same row as the crates.',
 'start.rocketHint':'Pick a Row Rocket to start in a row lined with obstacles.',
 'start.bombHint':'Pick a Flower Bomb to start next to a cluster of obstacles.',
 'start.trialPlayHint':'Tap the Row Rocket to blast the crates!',
 'start.rushSchedule':'Unlimited time',
 'start.animalGuide':'Match tiles over the dirt plugs to guide the rabbit home.',
 'button.play':'Play','button.resume':'Resume','button.continue':'Keep playing','button.next':'Next level','button.garden':'Back to garden','button.endRun':'End this puzzle','button.okay':'Got it!','button.retry':'Reconnect','button.continueCost':'Continue · {coins} coins','button.refillCost':'Refill · {coins} coins','button.restoreCost':'{stars} stars','button.restoreDone':'Restored','button.freeUnlimited':'Free 30 min of hearts','button.freeLocked':'Unlock after 4 clears','button.freeIn':'Free in {time}','button.adHeart':'Watch an ad · +1 heart','button.guildHeart':'Request guild hearts','button.storedGifts':'View stored gifts','button.rewardStatus':'Check reward status','button.noStore':'Store setup required',
 'settings.nickname':'Nickname','settings.saveName':'Save name','settings.comfort':'Comfort settings','settings.sound':'Sound effects','settings.music':'Music','settings.haptics':'Haptics','settings.reducedMotion':'Reduce motion','settings.replayTutorial':'Replay tutorials','settings.saveProgress':'Keep your progress safe','settings.recoverPurchases':'Sync purchases','settings.adPrivacy':'Ad privacy options','settings.account':'Account','settings.delete':'Delete account',
 'home.sky':'Sky garden','home.greenhouse':'Greenhouse workshop','home.terrace':'Fountain terrace','home.subtitle':'A little story blooming above the clouds','home.otherGarden':'View another garden','home.restored':'{count} / 18 restored','home.stars':'{count} stars','home.resumeCaption':'Return to your puzzle','home.unlockGuild':'Unlock at level 5','home.free30':'Free 30 min',
 'status.play':'Every little move grows your garden','status.saving':'Saving your progress…','status.endingRun':'Ending this puzzle…','status.continuing':'Confirming extra moves…','status.offline':'Offline · moves saved on this device','status.win':'Lovely! Your garden is blooming.','status.ready':'Getting ready…','status.unlimited':'Unlimited hearts · no heart cost','status.heartCost':'Uses 1 heart only on failure','status.invalidSwap':'Connect 3 blocks of the same color.','status.neighbor':'Swap with a neighboring piece.',
 'title.win':'Your garden is blooming!','title.fail':'A few more moves?','title.pause':'Take a little break','title.found':'{item} discovered!',
 'guild.search':'Find a guild','guild.join':'Join','guild.apply':'Request to join','guild.create':'Create guild','guild.chat':'Chat','guild.help':'Help','guild.members':'Members','guild.send':'Send','guild.requestHeart':'Request hearts','guild.request':'Request','guild.donate':'Help out','guild.approve':'Approve','guild.kick':'Remove','guild.leave':'Leave guild','guild.mail':'Open mailbox',
 'events.claimDaily':'Claim daily gift','events.dailyDone':'Claimed today','events.passPoints':'Garden pass · {points} pts','events.premium':'View premium pass',
 'item.garden-water':'Water flowers','item.garden-route':'Guide the rabbit',
 'item.urn':'Urn','item.statue':'Rabbit statue','item.supply-crate':'Supply crate','item.crystal':'Crystal',
 'item.starlight-lantern':'Starlight lantern','item.wind-pod':'Wind seed pouch','item.windmill':'Leaf windmill',
 'item.greenhouse-sluice':'Greenhouse sluice','item.vine-knot':'Vine knot','item.rotating-shelf':'Rotating shelf','item.garden-planter':'Flower pot',
 'item.domino-slat':'Domino slat','item.harvest-cart':'Garden cart','item.soil-clod':'Soil clod','item.soil-chip':'Soil piece',
 'item.garden-light':'Garden lamp','item.shadow-bud':'Shadow bud','item.wire-planter':'Wire-covered pot','item.fence-thicket':'Thicket',
 'item.berry':'Red block','item.drop':'Blue block','item.sun':'Yellow block','item.sprout':'Green block','item.flower':'Purple block','item.acorn':'Orange block','item.crate':'Crate','item.vine':'Vine','item.frost':'Frost','item.seed':'Seed pouch','item.pot':'Color pot','item.moss':'Moss','item.cabinet':'Seed chest','item.pipe':'Retracting pipe','item.magnet-rail':'Magnet rail','item.bud':'Seed bud','item.carousel':'Moving planter','item.curtain':'Greenhouse shade','item.wind-row':'Horizontal Rocket','item.wind-column':'Vertical Rocket','item.bomb':'Flower bomb','item.glider':'Seed glider','item.rainbow':'Rainbow lantern','item.beehive':'Beehive','item.hammer':'Hammer','item.sweep-row':'Row sweep','item.sweep-column':'Column sweep','item.shuffle':'Shuffle','item.sweep-border':'Border fireworks','item.world-bomb':'Starlight bomb','item.cross-firework':'Cross fireworks','item.color-magnet':'Color magnet','item.move-hourglass':'Hourglass','item.combo':'Power-up combos','item.special':'Power-ups','item.flower-seal':'Flower tablet',
};
const ja:Record<MessageKey,string>={
 'waterfall.routePreview':'滝の庭の全体地図','waterfall.upperArea':'1 · 上の貯水池','waterfall.lowerArea':'2 · 下の滝',
 'waterfall.upperComplete':'貯水池が開きました！', 'waterfall.lowerEnter':'下の滝の庭へ',
 "item.turtle-fountain":"カメの噴水","item.turtle-basin":"噴水の水受け","item.bell-tower":"庭の鐘楼","item.bell-brace":"鐘楼の留め具","item.garden-lift":"昇降花壇","item.lift-stone":"花の石","item.lift-pad":"昇降機の足場","item.sun-reflector":"ヒマワリ反射板","item.shade-cover":"日よけカバー","item.grape-arch":"ブドウのアーチ","item.grape-limb":"ブドウのつる","item.garden-drawer":"庭の引き出し","item.tool-model":"木の道具模型","item.waterfall-cliff":"滝の崖","item.river-cap":"水路の石ぶた","item.river-gem":"川の水晶","item.terrarium-bottle":"ボトルガーデン","item.crystal-sprout":"水晶の芽","item.starlight-airship":"星明かりの飛行船","item.mooring-rope":"係留ロープ","item.airship-cargo":"種の荷物","item.season-clock":"四季の庭時計","item.season-ice":"冬の氷","item.season-leaf":"春の芽","item.season-fruit":"夏の実","item.season-autumn":"秋の落ち葉",...japanese,
 "item.snail-house":"カタツムリのお引っ越し","item.snail-leaf":"葉の包み","item.snail-slime":"きらめくぬめり","item.bee-waystation":"ハチの中継所","item.honey-cup":"はちみつ受け","item.apple-bough":"リンゴの枝","item.apple-fruit":"リンゴ","item.lotus-head":"ハスの種房","item.lotus-planter":"ハスの植木鉢","item.magnet-crane":"磁石クレーン","item.crane-block":"石の荷物","item.ribbon-spool":"リボンの糸巻き","item.ribbon-band":"リボンカバー","item.gear-cluster":"かみ合う歯車","item.loose-gear":"外れた歯車","item.garden-printer":"庭の印刷機","item.print-sheet":"葉の標本紙","item.wind-tunnel":"送風トンネル","item.wind-parcel":"軽い木の荷物","item.garden-musicbox":"庭のオルゴール","item.music-lock":"葉の南京錠",
 'home.progress.gift':'連勝ギフト','home.progress.unlock':'Lv.{level}',
 'home.menu.collapse':'ホームメニューを閉じる','home.menu.expand':'ホームメニューを開く',
 'home.short.festival':'道具祭り','home.short.festivalReady':'30分挑戦','home.short.limited':'限定パック','home.short.chain':'連続パック','home.short.story':'記録','home.short.pass':'パス','home.short.rescue':'動物救出','home.short.unlimited':'無制限','home.short.pinball':'ピンボール','home.short.water':'温室水路','home.short.gift':'ルミのギフト',
 "item.paper-sluice":"紙舟の水門","item.paper-boat":"紙舟","item.seedling-train":"苗木の機関車","item.seedling-wagon":"苗木の貨車","item.glass-dome":"ドームの区画","item.dome-specimen":"標本の鉢","item.droplet-lens":"しずくレンズ","item.light-receiver":"光の受け台","item.pearl-fountain":"真珠の階段噴水","item.pearl-bowl":"真珠の受け皿","item.sea-sponge":"海綿スポンジ","item.water-puddle":"水たまり","item.ice-waterwheel":"水車の軸","item.ice-paddle":"氷の羽根","item.stained-window":"ステンドグラス窓","item.window-pane":"色ガラス","item.chestnut-burr":"いが栗","item.chestnut":"栗の実","item.ant-crossing":"アリの巣","item.ant-cargo":"アリの土荷物",
 "item.acorn-spinner":"どんぐりのこま","item.marble-dispenser":"ビー玉の分配機","item.sky-basket":"風船のかご","item.ceramic-domino":"陶器のドミノ","item.sand-support":"砂の土台","item.sand-castle":"砂のお城","item.postal-sorter":"郵便の仕分け機","item.garden-mailbox":"庭のポスト","item.honey-cart":"はちみつの荷車","item.honey-trail":"はちみつの跡","item.folding-bridge":"折りたたみ橋","item.compass-cannon":"コンパス砲","item.leaf-press":"落ち葉の圧縮機","item.leaf-bale":"落ち葉の束","item.garden-stone":"庭の石壁",
 'item.rail-pot':'運搬する植木鉢','item.boomerang-pod':'花びらのさや','item.boomerang-bell':'つるの庭園ベル','item.linked-crystal':'つながる花水晶',
 'item.shelf-vase':'棚の花瓶','item.canopy-orchid':'温室のラン','item.awning-crank':'日よけの巻き上げ機','item.journey-vine':'入口の花づる','item.journey-relic':'琥珀のハス','journey.progress':'エリア {stage}/2','journey.enter':'温室の中へ！','journey.complete':'入口を片づけました',
 'item.seed-cocoon':'花まゆの壁','item.dandelion-turret':'タンポポ発射台','item.pottery-nest':'重ね鉢のカバー','item.ceramic-pot':'花のつぼ',
 'item.thorn-barricade':'いばらの壁','item.roller-pin':'ローラーの留め具','item.garden-roller':'庭園ローラー','item.dew-cache':'しずくカプセル','item.garden-beacon':'大きな庭園灯','item.bloom-bud':'開花のつぼみ',
 'item.tea-caddy':'花茶の缶','item.honeycomb':'黄金の蜜ろう','item.acorn-nest':'どんぐりの巣','item.cloud-pillow':'星雲クッション','item.petal-launcher':'花びら発射機','item.sun-gate':'太陽の庭園門','item.mushroom-cluster':'ぽんぽんキノコ','item.crystal-geode':'星の原石','item.star-core':'星の結晶',
};
export const messages={ko,en,ja};
let locale:Locale=readLanguagePreference()?.language??preferredDeviceLocale();const listeners=new Set<()=>void>();
export const getLocale=()=>locale;
export function setLocale(next:Locale){if(!isAppLocale(next))return;if(typeof document!=='undefined'){document.documentElement.lang=next;document.title=messages[next]['brand.title'];document.querySelector('meta[name="description"]')?.setAttribute('content',messages[next]['brand.description']);}if(locale===next)return;locale=next;for(const fn of listeners)fn();}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function t(key:MessageKey,values:Record<string,string|number>={},language:Locale=locale):string{return messages[language][key].replace(/\{(\w+)\}/g,(whole,name:string)=>String(values[name]??whole));}
export function itemName(id:string,language:Locale=locale):string{const key=`item.${id}` as MessageKey;return key in ko?t(key,{},language):id;}
const literalKeys=new Map<string,MessageKey>(Object.entries(ko).filter(([,value])=>!value.includes('{')).map(([key,value])=>[value,key as MessageKey]));
/** Migration bridge for existing first-party button/title literals. Unknown/user text stays unchanged. */
export function translateText(value:string,language:Locale=locale):string {
 if(language==='ko')return value;const trimmed=value.trim(),key=literalKeys.get(trimmed);
 let m:RegExpMatchArray|null;
 if((m=trimmed.match(/^레벨 (\d+)$/)))return t('hud.level',{level:m[1]!},language);
 if((m=trimmed.match(/^계속 플레이 · ([\d,]+) 코인$/)))return t('button.continueCost',{coins:m[1]!},language);
 if((m=trimmed.match(/^하트 채우기 · ([\d,]+) 코인$/)))return t('button.refillCost',{coins:m[1]!},language);
 if((m=trimmed.match(/^별 (\d+)개$/)))return t('button.restoreCost',{stars:m[1]!},language);
 if((m=trimmed.match(/^무료 수령까지 (.+)$/)))return t('button.freeIn',{time:m[1]!},language);
 if((m=trimmed.match(/^정원 패스 · (\d+)점$/)))return t('events.passPoints',{points:m[1]!},language);
 if((m=trimmed.match(/^(\d+)점$/)))return t('hud.points',{points:m[1]!},language);
 if((m=trimmed.match(/^(\d+)개$/)))return t('hud.count',{count:m[1]!},language);
 if((m=trimmed.match(/^(.+) 발견!$/)))return t('title.found',{item:literalKeys.has(m[1]!)?t(literalKeys.get(m[1]!)!,{},language):m[1]!},language);
 const copied=translateCopy(value,language);if(copied!==value)return copied;
 return key?value.replace(trimmed,t(key,{},language)):value;
}
export function useI18n(){const current=useSyncExternalStore(subscribe,getLocale,()=> 'ko' as Locale);return {locale:current,t:(key:MessageKey,values?:Record<string,string|number>)=>t(key,values,current),translate:(value:string)=>translateText(value,current)};}

export function selectLanguage(language:Locale){saveLanguagePreference(language);setLocale(language)}
export function applyPlayerLanguage(player:{id:string;settings:{language:Locale}}){const saved=readLanguagePreference();if(saved?.pending){setLocale(saved.language);if(saved.language===player.settings.language)saveLanguagePreference(saved.language,false,player.id);}else{saveLanguagePreference(player.settings.language,false,player.id);setLocale(player.settings.language);}}

const tileCopy:Record<string,string>={
 '열매를 옮겨 같은 모양 3개를 이어요!':'빨강 블록을 옮겨 같은 색 3개를 이어요!',
 '물방울 4개를 이으면 줄바람이 생겨요!':'파랑 블록 4개를 이으면 로켓이 생겨요!',
 '방패 4개를 이으면 줄바람이 생겨요!':'파랑 블록 4개를 이으면 로켓이 생겨요!',
 '파랑 블록 4개를 이으면 줄바람이 생겨요!':'파랑 블록 4개를 이으면 로켓이 생겨요!',
 '여러 층의 상자를 줄바람과 조합으로 무너뜨려요.':'여러 층의 상자를 로켓과 조합으로 무너뜨려요.',
 '방패 40개 모으기':'파랑 블록 40개 모으기','방패 300개 모으기':'파랑 블록 300개 모으기',
 '루비 40개 모으기':'빨강 블록 40개 모으기','루비 300개 모으기':'빨강 블록 300개 모으기'
};
export function tr(source:string|null|undefined,values:Record<string,string|number|null|undefined>={}){
 if(source==null)return '';
 const normalized=tileCopy[source]??source;
 const translated=translateCopy(normalized,locale,values);
 const key=locale==='ja'&&translated===normalized?literalKeys.get(normalized):undefined;
 return key?t(key):translated;
}
const formatLocales={ko:'ko-KR',en:'en-US',ja:'ja-JP'} as const;
export function formatLocale(){return formatLocales[locale]}

export function localizeApiError(code:string,message:string){
 if(locale==='ko')return message;
 const known=translateText(message,locale);
 if(!/[가-힣]/.test(known))return known;
 const errors:Record<string,string>=locale==='ja'?errorJapanese:errorEnglish;
 return errors[code]||tr('요청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.');
}

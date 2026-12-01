import {supportsContinuousRefill,type LevelDefinition} from '@garden/contracts';

export const CAMPAIGN_MOVE_BUDGET_VERSION='campaign-moves-v127';
export const MIN_CAMPAIGN_MOVES=20;

/** Calibrated to the user's 22-turn reference for level 107, without an ID override.
 * Matches, cascades and board-created powers can hit several targets together;
 * the old 16 setup turns plus four hits/turn overcounted the required allowance.
 * This is an authoring target, not a prediction of human win rate. */
export function campaignMoveBudget(level:LevelDefinition){
 let physical=0,objectives=0,layout=0,phases=0,constraints=0;
 const kinds=new Set<string>();
 for(let area:LevelDefinition|undefined=level;area;area=area.journey?.next){
  phases++;
  for(const obstacle of area.obstacles){
   kinds.add(obstacle.kind);
   physical+=obstacle.hp+(obstacle.wire??0);
   // Retracting pipes accept hits at their ends; their length cannot be cleared
   // as one large, simultaneous group of ordinary adjacent obstacles.
   if(obstacle.endOnly)constraints+=obstacle.hp*2;
   if(obstacle.contents){
    const contents=(obstacle.contents.hp+(obstacle.contents.innerCrateHp??0))*obstacle.footprint.length;
    physical+=contents;
    // Revealed contents need another attack phase; the opening blow cannot
    // spend the same impact on both the shell and the object inside it.
    constraints+=contents;
   }
   if(obstacle.kind==='shelf-vase')constraints+=obstacle.hp;
  }
  physical+=Object.values(area.frost??{}).reduce((sum,hp)=>sum+hp,0);
  // A third ice layer is a repeated local task, rather than more broad targets.
  constraints+=Object.values(area.frost??{}).reduce((sum,hp)=>sum+Math.max(0,hp-2)*3,0);
  physical+=(area.gardenStage?.gates.length??0)*2;
  physical+=(area.devices??[]).reduce((sum,device)=>sum+device.target*2,0);
  objectives+=area.goals.reduce((sum,goal)=>sum+goal.count*(goal.kind==='seed'?2:goal.kind==='special'||goal.kind==='combo'?3:1),0);
  layout+=Math.ceil(area.shape.filter(exists=>!exists).length/area.width);
  // A shelf keeps its emptied cells blocked until the entire group is gone.
  if(area.frontier?.kind==='shelf')layout+=area.frontier.groups.length;
 }
 const work=Math.max(physical,objectives)+constraints;
 // Kinetic boards have chain damage and deliberately fewer colors in tight
 // openings. Counting every layer as direct work over-grants turns there.
 // Use the shorter verified ordinary and earned-power routes, plus a small
 // margin that covers both. Inventory never changes the user's stage definition.
 const certified=level.landmark?.balance??level.craft?.balance??level.hydro?.balance??level.foundry?.balance;
 const allowance=certified?Math.min(100,Math.max(MIN_CAMPAIGN_MOVES,Math.max(certified.bareMoves,certified.poweredMoves)+(certified.intro?3:level.difficulty==='normal'?2:1))):
  Math.max(MIN_CAMPAIGN_MOVES,8+Math.ceil(work/6)+layout+Math.max(0,kinds.size-1)+(phases-1)*3);
 return {minimum:MIN_CAMPAIGN_MOVES,allowance,work,physical,objectives,layout,phases,kinds:kinds.size,constraints};
}

/** Only new level definitions change. Saved Run.level and replay rules stay intact. */
export function withCampaignMoveBudget(level:LevelDefinition):LevelDefinition{
 // Retained pre-1.29 catalogues are replay certificates, not current content.
 if(level.goldGarden||!supportsContinuousRefill(level.engineVersion))return level;
 const moves=Math.max(level.moves,campaignMoveBudget(level).allowance);
 if(moves===level.moves)return level;
 return {...level,moves,version:level.version.includes(CAMPAIGN_MOVE_BUDGET_VERSION)?level.version:level.version+':'+CAMPAIGN_MOVE_BUDGET_VERSION};
}

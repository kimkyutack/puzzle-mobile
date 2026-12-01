/** First ten kinetic-garden obstacle families. Ordinary matches and direct powers are valid. */
export const FOUNDRY_KINDS=['spinner','marbles','balloon','domino','sand','post','cart','bridge','cannon','press'] as const;
export type FoundryKind=typeof FOUNDRY_KINDS[number];
export const FOUNDRY_OBSTACLES=[
 'acorn-spinner','marble-dispenser','sky-basket','ceramic-domino','sand-support','sand-castle',
 'postal-sorter','garden-mailbox','honey-cart','honey-trail','folding-bridge','compass-cannon','leaf-press','leaf-bale','garden-stone',
] as const;
export type FoundryObstacle=typeof FOUNDRY_OBSTACLES[number];
export interface FoundryPiece {
 group?:string;
 /** Ordered real cells; never inferred from a decorative line. */
 path?:number[];
 direction?:0|1|2|3;
 progress?:number;
 released?:true;
 rubble?:true;
}
export interface FoundryBoard {kind:FoundryKind;layout:string;balance?:{load:number;intro:boolean;bareMoves:number;poweredMoves:number}}
export const isFoundryObstacle=(kind:string):kind is FoundryObstacle=>FOUNDRY_OBSTACLES.some(v=>v===kind);
export const FOUNDRY_BEATS={windup:110,flight:480,step:170,move:330,collapse:380,landing:110,spacing:85} as const;
export const foundryArt=(o:{kind:string;hp:number;maxHp:number;foundry?:FoundryPiece})=>
 isFoundryObstacle(o.kind)?`foundry-${o.kind}-${o.kind==='sky-basket'?(o.foundry?.released?2:o.hp===o.maxHp?0:1):o.foundry?.rubble?2:o.hp===o.maxHp?0:o.hp<=Math.ceil(o.maxHp/3)?2:1}`:undefined;

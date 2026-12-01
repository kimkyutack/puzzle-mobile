/** Original campaign concepts 21–30. All accept ordinary triples and item hits. */
export const CRAFT_KINDS=['snail','bees','apple','lotus','crane','ribbon','gears','printer','fan','music'] as const;
export type CraftKind=typeof CRAFT_KINDS[number];
export const CRAFT_OBSTACLES=['snail-house','snail-leaf','snail-slime','bee-waystation','honey-cup','apple-bough','apple-fruit','lotus-head','lotus-planter','magnet-crane','crane-block','ribbon-spool','ribbon-band','gear-cluster','loose-gear','garden-printer','print-sheet','wind-tunnel','wind-parcel','garden-musicbox','music-lock'] as const;
export type CraftObstacle=typeof CRAFT_OBSTACLES[number];
export interface CraftPiece {group:string;path?:number[];stock?:number;progress?:number;tier?:number;phase?:'ready'|'waiting'|'filled'|'open';dock?:number;delivered?:true}
export interface CraftBoard {kind:CraftKind;layout:string;balance?:{load:number;intro:boolean;bareMoves:number;poweredMoves:number}}
export const isCraftObstacle=(kind:string):kind is CraftObstacle=>CRAFT_OBSTACLES.some(v=>v===kind);
export const CRAFT_ART_FAMILY:Record<CraftObstacle,string>={'snail-house':'snail-house','snail-leaf':'snail-house','snail-slime':'snail-house','bee-waystation':'bee-waystation','honey-cup':'bee-waystation','apple-bough':'apple-bough','apple-fruit':'apple-bough','lotus-head':'lotus-head','lotus-planter':'lotus-head','magnet-crane':'magnet-crane','crane-block':'magnet-crane','ribbon-spool':'ribbon-spool','ribbon-band':'ribbon-spool','gear-cluster':'gear-cluster','loose-gear':'gear-cluster','garden-printer':'garden-printer','print-sheet':'garden-printer','wind-tunnel':'wind-tunnel','wind-parcel':'wind-tunnel','garden-musicbox':'garden-musicbox','music-lock':'garden-musicbox'};
export const craftArt=(o:{kind:string;hp:number;maxHp:number;craft?:CraftPiece})=>{
 if(!isCraftObstacle(o.kind))return;
 let stage=o.hp===o.maxHp?0:o.hp<=Math.ceil(o.maxHp/3)?2:1;
 if(o.kind==='snail-house')stage=(o.craft?.stock??8)<=3?1:0;
 if(o.kind==='bee-waystation'||o.kind==='lotus-head')stage=o.craft?.phase==='open'?2:(o.craft?.stock??8)<=2?1:0;
 if(o.kind==='garden-printer')stage=(o.craft?.progress??0)%3;
 if(o.kind==='garden-musicbox')stage=o.craft?.phase==='open'?2:Math.min(1,o.craft?.progress??0);
 if(o.kind==='honey-cup')stage=Math.min(2,o.craft?.progress??0);
 if(o.kind==='lotus-planter')stage=o.craft?.phase==='waiting'?0:o.craft?.phase==='ready'?1:2;
 if(o.kind==='music-lock')stage=o.craft?.phase==='open'?1:0;
 if(o.kind==='ribbon-spool')stage=o.craft?.phase==='open'?2:stage;
 if(o.kind==='print-sheet')stage=Math.min(2,Math.floor((o.craft?.progress??0)*3/o.maxHp));
 // Fruits and pins are independent raster pieces, so their quantity is exact.
 if(o.kind==='apple-bough'||o.kind==='gear-cluster')stage=2;
 return `craft-${o.kind}-${stage}`;
};

export const craftDebrisFamily=(kind:CraftObstacle)=>['snail-leaf','snail-slime','honey-cup','apple-fruit','lotus-planter','crane-block','ribbon-band','print-sheet','wind-parcel','music-lock','loose-gear'].includes(kind)?kind:CRAFT_ART_FAMILY[kind];

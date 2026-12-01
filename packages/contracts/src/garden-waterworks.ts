/** Campaign concepts 11–20. All use ordinary triples and direct item hits. */
export const WATERWORKS_KINDS=['boat','train','dome','lens','pearl','sponge','wheel','window','chestnut','ants'] as const;
export type WaterworksKind=typeof WATERWORKS_KINDS[number];
export const WATERWORKS_OBSTACLES=['paper-sluice','paper-boat','seedling-train','seedling-wagon','glass-dome','dome-specimen','droplet-lens','light-receiver','pearl-fountain','pearl-bowl','sea-sponge','water-puddle','ice-waterwheel','ice-paddle','stained-window','window-pane','chestnut-burr','chestnut','ant-crossing','ant-cargo'] as const;
export type WaterworksObstacle=typeof WATERWORKS_OBSTACLES[number];
export interface WaterworksPiece {
 group:string;
 /** The machine reserves its complete enclosure until its final collection. */
 enclosed?:true;
 path?:number[];
 opened?:true;
 delivered?:true;
 water?:number;
 progress?:number;
 tier?:number;
 /** A real fragment of one continuous structure, not nine repeated miniature props. */
 part?:{origin:number;columns:number;rows:number;index:number};
}
export interface WaterworksBoard {kind:WaterworksKind;layout:string;balance?:{load:number;intro:boolean;bareMoves:number;poweredMoves:number}}
export const isWaterworksObstacle=(kind:string):kind is WaterworksObstacle=>WATERWORKS_OBSTACLES.some(v=>v===kind);
export const WATERWORKS_ART_FAMILY:Record<WaterworksObstacle,string>={
 'paper-sluice':'paper-sluice','paper-boat':'paper-sluice','seedling-train':'seedling-train','seedling-wagon':'seedling-train',
 'glass-dome':'glass-dome','dome-specimen':'glass-dome','droplet-lens':'droplet-lens','light-receiver':'droplet-lens',
 'pearl-fountain':'pearl-fountain','pearl-bowl':'pearl-fountain','sea-sponge':'sea-sponge','water-puddle':'sea-sponge',
 'ice-waterwheel':'ice-waterwheel','ice-paddle':'ice-waterwheel','stained-window':'stained-window','window-pane':'stained-window',
 'chestnut-burr':'chestnut-burr','chestnut':'chestnut-burr','ant-crossing':'ant-crossing','ant-cargo':'ant-crossing',
};
export const waterworksArt=(o:{kind:string;hp:number;maxHp:number;hydro?:WaterworksPiece})=>{
 if(!isWaterworksObstacle(o.kind))return;
 if(o.kind==='ice-waterwheel'&&o.hydro)return o.hydro.enclosed?'waterworks-wheel-solid-base':'waterworks-wheel-base';
 if(o.kind==='chestnut-burr'&&o.hydro?.opened)return 'waterworks-chestnut-0';
 let stage=o.hydro?.opened||o.kind==='sea-sponge'&&o.hydro?.water===0?2:o.hp===o.maxHp?0:o.hp<=Math.ceil(o.maxHp/3)?2:1;
 if((o.kind==='glass-dome'&&!o.hydro?.opened)||o.kind==='ice-paddle'||o.kind==='window-pane'&&o.hydro?.part||o.kind==='ant-cargo')stage=Math.min(stage,1);
 return `waterworks-${o.kind}-${stage}`+(o.hydro?.part?`-part-${o.hydro.part.index}`:'');
};

/** Floor water and ivory vessels use their own material, never sponge or lens chips. */
export const waterworksDebrisFamily=(kind:WaterworksObstacle)=>['water-puddle','dome-specimen','light-receiver'].includes(kind)?kind:WATERWORKS_ART_FAMILY[kind];

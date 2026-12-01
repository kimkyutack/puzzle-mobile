/** Campaign concepts 31–40. Ordinary triples and every direct power remain valid. */
export const LANDMARK_KINDS=['turtle','bells','lift','solar','arch','drawer','waterfall','bottle','airship','clock'] as const;
export type LandmarkKind=typeof LANDMARK_KINDS[number];
export const LANDMARK_OBSTACLES=['turtle-fountain','turtle-basin','bell-tower','bell-brace','garden-lift','lift-stone','lift-pad','sun-reflector','shade-cover','grape-arch','grape-limb','garden-drawer','tool-model','waterfall-cliff','river-cap','river-gem','terrarium-bottle','crystal-sprout','starlight-airship','mooring-rope','airship-cargo','season-clock','season-ice','season-leaf','season-fruit','season-autumn'] as const;
export type LandmarkObstacle=typeof LANDMARK_OBSTACLES[number];
export interface LandmarkPiece {group:string;tier?:number;total?:number;progress?:number;completed?:LandmarkObstacle[];stock?:number;phase?:'sealed'|'open';path?:number[];frame?:number[];sites?:number[]}
export interface LandmarkBoard {kind:LandmarkKind;layout:string;balance?:{load:number;intro:boolean;bareMoves:number;poweredMoves:number}}
export const isLandmarkObstacle=(kind:string):kind is LandmarkObstacle=>LANDMARK_OBSTACLES.some(v=>v===kind);
export const LANDMARK_PRIMARY:Record<LandmarkKind,LandmarkObstacle>={turtle:'turtle-fountain',bells:'bell-tower',lift:'garden-lift',solar:'sun-reflector',arch:'grape-arch',drawer:'garden-drawer',waterfall:'waterfall-cliff',bottle:'terrarium-bottle',airship:'starlight-airship',clock:'season-clock'};
export const LANDMARK_SECONDARY:Record<LandmarkKind,LandmarkObstacle>={turtle:'turtle-basin',bells:'bell-brace',lift:'lift-stone',solar:'shade-cover',arch:'grape-limb',drawer:'tool-model',waterfall:'river-cap',bottle:'crystal-sprout',airship:'airship-cargo',clock:'season-leaf'};
export const LANDMARK_FAMILY:Record<LandmarkObstacle,string>={'turtle-fountain':'turtle-fountain','turtle-basin':'turtle-fountain','bell-tower':'bell-tower','bell-brace':'bell-tower','garden-lift':'garden-lift','lift-stone':'garden-lift','lift-pad':'garden-lift','sun-reflector':'sun-reflector','shade-cover':'sun-reflector','grape-arch':'grape-arch','grape-limb':'grape-arch','garden-drawer':'garden-drawer','tool-model':'garden-drawer','waterfall-cliff':'waterfall-cliff','river-cap':'waterfall-cliff','river-gem':'terrarium-bottle','terrarium-bottle':'terrarium-bottle','crystal-sprout':'terrarium-bottle','starlight-airship':'starlight-airship','mooring-rope':'starlight-airship','airship-cargo':'starlight-airship','season-clock':'season-clock','season-ice':'season-clock','season-leaf':'season-clock','season-fruit':'season-clock','season-autumn':'season-clock'};
export function landmarkArt(o:{kind:string;hp:number;maxHp:number;landmark?:LandmarkPiece}){
 if(!isLandmarkObstacle(o.kind))return;
 let stage=o.hp===o.maxHp?0:o.hp<=Math.ceil(o.maxHp/3)?2:1;
 if(['turtle-fountain','sun-reflector','grape-arch','starlight-airship','season-clock'].includes(o.kind))stage=(o.landmark?.progress??0)>=(o.landmark?.total??4)?2:(o.landmark?.progress??0)>0?1:0;
 if(o.kind==='bell-tower')stage=Math.min(2,3-(o.landmark?.stock??3));
 if(o.kind==='garden-lift')stage=Math.min(2,o.landmark?.progress??0);
 if(o.kind==='terrarium-bottle')stage=o.landmark?.phase==='open'?2:0;
 return `landmark-${o.kind}-${stage}`;
}
export const landmarkDebrisFamily=(kind:LandmarkObstacle)=>kind;

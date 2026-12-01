import {homeIconUrls} from './home-icon-art';
import {mobileObstacleArt} from './mobile-obstacle-art';
import {isSiegeObstacle,gardenSiegeArt} from '../../../packages/contracts/src/garden-siege';
import {isVariedObstacle,variedObstacleArt} from '../../../packages/contracts/src/varied-obstacles';
import missionsIcon from '../../../packages/assets/garden-v51/runtime/missions.webp';
import rankingIcon from '../../../packages/assets/garden-v51/runtime/ranking.webp';
import levelCompletedIcon from '../../../packages/assets/level-v61/runtime/level-completed.webp';
import tutorialHandBack from '../../../packages/assets/tutorial-hand-v121/runtime/hand-back.webp';
import {assets as bundledAssets} from '../../../packages/assets/asset-manifest.json';
import {COLORS,supportsVisibleTargets,type Obstacle} from '@garden/contracts';
import gardenDog from '../../../packages/garden-world/art/runtime/residents-v22/dog-0.png';
import gardenRabbit from '../../../packages/garden-world/art/runtime/residents-v22/rabbit-0.png';
import {mechanicArtId} from './mechanic-ids';
import {guildEmblems} from './guild-emblems';
import {Texture} from 'pixi.js';
import {Capacitor} from '@capacitor/core';
import {AssetLoadingSession,VerifiedImageLoader,loadInBatches} from './asset-loading';
export interface AssetEntry {id:string;runtimePath:string;width:number;height:number;alpha:boolean;contentHash:string;sliceInsets?:{left:number;right:number;top:number;bottom:number};titleCenter?:{x:number;y:number};frames?:string[];fps?:number}
interface Sequence {id:string;frames:string[];contentHashes:string[];fps:number;loop:boolean}
export interface Manifest {version:string;assets:AssetEntry[];sequences:Sequence[]}
// The admission dialogs mount before App prepares the game artwork.
const admissionFrameIds = new Set(['panel_guild_v3', 'panel', 'button_play', 'button_secondary']);
const admissionFrames = new Map<string, AssetEntry>(bundledAssets
 .filter(asset => admissionFrameIds.has(asset.id))
 .map(asset => [asset.id, asset]));
let manifest:Manifest;
const metadata=new Map<string,AssetEntry>();
const urls=new Map<string,string>([
 ...Object.entries(homeIconUrls),
 ['missions_menu_v51',missionsIcon],['ranking_trophy_v51',rankingIcon],['level_completed_v61',levelCompletedIcon],
 ['garden-route',gardenRabbit],['dog-route',gardenDog],
 ...guildEmblems.map(({icon,url})=>[icon,url] as const),
]);
const textures=new Map<string,Texture>();
const images=new Map<string,HTMLImageElement>();
const sequences=new Map<string,Texture[]>();
const textureOwners=new Map<string,number>();
function prepareTileGlows(){
 const size=128,inset=3;
 for(const color of COLORS){
  const id=tileArt('normal',color),source=images.get(id);
  if(!source||textures.has(`${id}-glow`))continue;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const context=canvas.getContext('2d')!;
  context.drawImage(source,0,0,size,size);
  const image=context.getImageData(0,0,size,size),glow=context.createImageData(size,size);
  const alpha=(x:number,y:number)=>x>=0&&x<size&&y>=0&&y<size?image.data[(y*size+x)*4+3]!:0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const center=alpha(x,y),neighbors=[alpha(x-inset,y),alpha(x+inset,y),alpha(x,y-inset),alpha(x,y+inset)];
   const inside=Math.min(center,...neighbors),outside=Math.max(center,...neighbors);
   const pixel=(y*size+x)*4;
   glow.data[pixel]=glow.data[pixel+1]=glow.data[pixel+2]=255;
   glow.data[pixel+3]=center*.19+(center-inside)*.79+(outside-center)*.42;
  }
  context.putImageData(glow,0,0);
  textures.set(`${id}-glow`,Texture.from(canvas));
 }
}
const obstacleSprites={...import.meta.glob('../../../packages/assets/garden-landmarks-v4/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/garden-craft-v3/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/garden-waterworks-v2/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/garden-foundry-v1/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/obstacle-redesign/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/breakable-obstacles/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/garden-siege/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/varied-obstacles/runtime/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../../../packages/assets/obstacle-fill-v5/runtime/*.webp',{eager:true,query:'?url',import:'default'})} as Record<string,string>;
const CACHE='cloud-garden-verified-special-v25';
const publicOrigin=(import.meta.env.VITE_ASSET_ORIGIN||'').replace(/\/$/,'');
const assetVersion=import.meta.env.VITE_ASSET_VERSION||'garden-2026.11.04-campaign-v20';
const assetUrl=(path:string)=>publicOrigin?`${publicOrigin}/${manifest?.version||assetVersion}${path}`:path;
let activeAssetSession:AssetLoadingSession|undefined;
export async function prepareAssets(progress:(n:number)=>void){
 activeAssetSession?.cancel();
 const session=new AssetLoadingSession();activeAssetSession=session;
 const loader=new VerifiedImageLoader(session,Capacitor.isNativePlatform()&&!publicOrigin,CACHE);
 try{
 const response=await loader.response(assetUrl('/assets/asset-manifest.json'));
 const manifestResponse=response.clone();
 manifest=await response.json();
 metadata.clear();for(const asset of manifest.assets)metadata.set(asset.id,asset);
 const essentials=manifest.assets.filter(a=>!a.id.startsWith('frame_'));
 // Later artwork packages override older art before work is queued.
 const sources=new Map(Object.entries(obstacleSprites).map(([path,url])=>[path.split('/').at(-1)!.slice(0,-5),url]));
 const files=new Map<string,ReturnType<typeof loader.verified>>();
 let complete=0;const total=essentials.length+(manifest.sequences?.reduce((n,s)=>n+s.frames.length,0)||0)+sources.size+3;
 const advanced=()=>{if(!session.signal.aborted)progress(++complete/total);};
 await loadInBatches(essentials,async asset=>{
  // Pin the tutorial hand to this client build, including with an older cached pack.
  if(asset.id==='hand'){
   const image=await session.retry('hand',attempt=>loader.image(tutorialHandBack,'hand',attempt));
   urls.set(asset.id,tutorialHandBack);textures.set(asset.id,Texture.from(image));images.set(asset.id,image);
   advanced();return;
  }
  const fileKey=asset.runtimePath+'#'+asset.contentHash;
  let file=files.get(fileKey);if(!file){file=loader.verified(assetUrl(asset.runtimePath),asset.contentHash);files.set(fileKey,file);}
  const loaded=await file;
  urls.set(asset.id,loaded.url);textures.set(asset.id,Texture.from(loaded.image));images.set(asset.id,loaded.image);
  advanced();
 });
 for(const sequence of manifest.sequences||[]){
  const frames:Texture[]=Array(sequence.frames.length);
  await loadInBatches(sequence.frames.map((path,index)=>({path,index})),async({path,index})=>{
   const loaded=await loader.verified(assetUrl(path),sequence.contentHashes[index]!);frames[index]=Texture.from(loaded.image);advanced();
  });
  sequences.set(sequence.id,frames);
 }
 prepareTileGlows();
 advanced();
 await loadInBatches([...sources],async([id,url])=>{
  const image=await session.retry(url,attempt=>loader.image(url,url,attempt));
  urls.set(id,url);textures.set(id,Texture.from(image));images.set(id,image);advanced();
 });
 for(const font of ['18px Jua','18px "Lilita One"']){
  try{await session.step('font',font,()=>document.fonts.load(font),4000);}catch(error){if(session.signal.aborted)throw error;session.emit('skipped','font',font,1,'using-fallback-font');}
  advanced();
 }
 // Only a completely verified pack becomes the fallback. A run never changes its loaded pack.
 await loader.optionalCache('cache-write','garden-verified-manifest',cache=>cache.put('garden-verified-manifest',manifestResponse));
 session.signal.throwIfAborted();
 session.emit('complete','artwork','all');
 }catch(error){session.cancel();throw error;}
}
export const art=(id:string)=>urls.get(id)||admissionFrames.get(id)?.runtimePath||'';
export function texture(id:string){const result=textures.get(id);if(!result)throw new Error(`Missing asset: ${id}`);return result;}
export const assetInfo=(id:string)=>metadata.get(id)||admissionFrames.get(id);
export const assetImage=(id:string)=>images.get(id);
export const hasArt=(id:string)=>textures.has(id);
export const animationTextures=(id:string)=>sequences.get(id)||[];
/** Shared images may be visible in both the scene and a popup. Release GPU copies only at zero owners. */
export function retainSceneTexture(id:string){textureOwners.set(id,(textureOwners.get(id)||0)+1);return texture(id);}
export function releaseSceneTexture(id:string){const remaining=Math.max(0,(textureOwners.get(id)||1)-1);textureOwners.set(id,remaining);if(!remaining)textures.get(id)?.source.unload();}
export const POWER_RAINBOW_ART='rainbow_enhanced';
export const tileArt=(kind:string,color?:string,powered=false)=>kind==='normal'?`tile_${color}`:kind==='rainbow'&&powered?POWER_RAINBOW_ART:kind;
export function goalArt(kind:string,board?:{obstacles:Record<string,Obstacle>|Obstacle[];engineVersion?:string}){
 if(kind==='gear-cluster')return 'craft-gear-cluster-0';
 if(kind==='apple-bough')return 'craft-apple-bough-0';
 if(kind==='ice-waterwheel')return 'waterworks-ice-waterwheel-projectile';
 if(kind==='glass-dome')return 'waterworks-glass-dome-projectile';
 const revised=kind==='frost'?'mobile-frost-0':kind==='device'?'mobile-garden-gate-0':mobileObstacleArt({kind:kind as Obstacle['kind'],hp:1,maxHp:1});if(revised&&hasArt(revised))return revised;
 if(isSiegeObstacle(kind))return gardenSiegeArt({kind,hp:1,maxHp:1})!;
 if(isVariedObstacle(kind))return variedObstacleArt({kind,hp:1,maxHp:1})!;
 if(kind==='starlight-lantern')return 'starlight-lantern-open';
 if(kind==='device')return 'stage_mud_gate_v33';
 if(kind==='pipe'&&board&&Object.values(board.obstacles).some(obstacle=>obstacle.endOnly))return 'magnet_rail_end_v39';
 if(kind==='garden-water')return 'stage_flower_bloom_v33';
 if(kind==='garden-route')return 'garden-route';
 if(kind==='special')return 'bundle_tools_v7';
 if(kind==='frost'&&board?.engineVersion&&supportsVisibleTargets(board.engineVersion))return 'frost-thick';
 return mechanicArtId(kind)||(kind==='combo'?'cross-firework':COLORS.some(color=>color===kind)?`tile_${kind}`:kind==='crate'?'crate_1':kind);
}

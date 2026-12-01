import {useMemo} from 'react';
import {createGame} from '@garden/core';
import type {LevelDefinition} from '@garden/contracts';
import {landmarkArt} from '../../../packages/contracts/src/garden-landmarks';
import {art,goalArt,tileArt} from './assets';
import {t} from './i18n';
import './landmark-journey-preview.css';
/** A read-only view of both real definitions; includes the goals in the lower area. */
export default function LandmarkJourneyPreview({level}:{level:LevelDefinition}){
 const boards=useMemo(()=>[level,level.journey!.next!].map(l=>({level:l,state:createGame(l)})),[level]);
 return <div className="landmark-route-preview" aria-label={t('waterfall.routePreview')}>
  {boards.map(({level:l,state:s},index)=><div className="landmark-route-area" key={index}>
   <strong>{t(index?'waterfall.lowerArea':'waterfall.upperArea')}</strong>
   <div className="landmark-mini-board" aria-hidden="true">
    {s.cells.map((c,at)=>c.tile&&!c.obstacleId?<img key={'tile'+at} src={art(tileArt(c.tile.kind,c.tile.kind==='normal'?c.tile.color:undefined))} style={{left:at%9/9*100+'%',top:Math.floor(at/9)/9*100+'%',width:100/9+'%',height:100/9+'%'}}/>:null)}
    {l.obstacles.map(o=>{const cells=o.landmark?.frame??o.footprint,xs=cells.map(i=>i%9),ys=cells.map(i=>Math.floor(i/9));return <img key={o.id} src={art(index&&o.kind==='waterfall-cliff'?'landmark-waterfall-cliff-2':landmarkArt(o)!)} style={{left:Math.min(...xs)/9*100+'%',top:Math.min(...ys)/9*100+'%',width:(Math.max(...xs)-Math.min(...xs)+1)/9*100+'%',height:(Math.max(...ys)-Math.min(...ys)+1)/9*100+'%'}}/>;})}
   </div>
   <div className="landmark-route-goals">{l.goals.map(g=><span key={g.kind}><img src={art(goalArt(g.kind,l))} alt={t(('item.'+g.kind) as Parameters<typeof t>[0])}/><b>×{g.count}</b></span>)}</div>
  </div>)}
 </div>;
}

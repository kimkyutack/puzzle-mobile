import {describe,expect,it} from 'vitest';
import {boardClip,boardGeometry,cellIndex,type BoardGeometry} from '../apps/client/src/board-geometry';

/** The original per-pixel sampling contract, including fractional cell edges. */
function sampledMask(geometry:BoardGeometry,exists:boolean[],resolution:number){
 const width=Math.ceil(geometry.width*resolution),height=Math.ceil(geometry.height*resolution),pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const at=cellIndex({x:(x+.5)/resolution,y:(y+.5)/resolution},geometry);
  if(at!==null&&exists[at])pixels.fill(255,(y*width+x)*4,(y*width+x+1)*4);
 }
 return pixels;
}
describe('solid obstacle mask span rasterization',()=>{
 it('preserves exact pixels for irregular boards, blocked cells and fractional widths',()=>{
  for(const [columns,rows,width]of [[9,9,137.25],[7,9,123],[9,6,145.67]])for(const resolution of [1,1.5,2,3]){
   const geometry=boardGeometry(width!,columns!,rows!,{left:12,right:17,top:8,bottom:19});
   const exists=Array.from({length:columns!*rows!},(_,i)=>i%4!==1&&i%7!==0);
   const actual=boardClip(geometry,exists,null,{left:0,right:0,top:0,bottom:0},resolution);
   expect(Buffer.from(actual.pixels).equals(Buffer.from(sampledMask(geometry,exists,resolution)))).toBe(true);
  }
 });
 it('leaves removed solid cells transparent while adjacent cells stay fully visible',()=>{
  const geometry=boardGeometry(180,3,3,{left:0,right:0,top:0,bottom:0}),exists=Array<boolean>(9).fill(true);exists[4]=false;
  const mask=boardClip(geometry,exists,null,{left:0,right:0,top:0,bottom:0});
  const alpha=(column:number,row:number)=>mask.pixels[(Math.floor((geometry.face.y+(row+.5)*geometry.cell)*2)*mask.width+Math.floor((geometry.face.x+(column+.5)*geometry.cell)*2))*4+3];
  expect(alpha(1,1)).toBe(0);for(const [x,y]of [[0,1],[1,0],[2,1],[1,2]])expect(alpha(x!,y!)).toBe(255);
 });
});

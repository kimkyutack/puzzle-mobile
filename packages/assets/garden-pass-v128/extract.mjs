import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./',import.meta.url));
const clean=root+'source/clean-plate.png',current=root+'source/current-plate.png',original=root+'source/selected-garden-path.png',out=root+'runtime/';
async function cut(source,name,left,top,width,height){await sharp(source).extract({left,top,width,height}).webp({lossless:true}).toFile(out+name+'.webp');}
await cut(clean,'hero',40,278,774,171);
await cut(clean,'progress-band',40,449,774,78);
await cut(clean,'track-head',40,527,774,86);
await cut(clean,'row-a',40,613,774,200);
await cut(clean,'row-b',40,813,774,200);
await cut(clean,'row-c',40,1013,774,200);
await cut(clean,'row-d',40,1213,774,200);
await cut(current,'row-current',40,813,774,200);
await cut(clean,'button-green',49,1590,372,125);
await cut(clean,'button-gold',430,1590,372,125);
await cut(clean,'time-pill',135,540,204,62);
await cut(original,'calendar',432,371,40,39);
const frame=await sharp(clean).extract({left:14,top:150,width:824,height:1615}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let y=0;y<frame.info.height;y++)for(let x=0;x<frame.info.width;x++){
 const i=(y*frame.info.width+x)*4;
 const radius=82,dx=Math.max(radius-x,0,x-(frame.info.width-radius-1)),dy=Math.max(radius-y,0,y-(frame.info.height-radius-1));
 if((dx&&dy&&dx*dx+dy*dy>radius*radius)||(x>33&&x<790&&y>129&&y<1566))frame.data[i+3]=0;
}
await sharp(frame.data,{raw:frame.info}).webp({lossless:true}).toFile(out+'frame.webp');
console.log('extracted garden pass assets');
// Immutable Korean display labels retain the selected mock's raster lettering.
await cut(original,'hero-ko',40,278,774,171);
await cut(original,'track-head-ko',40,527,774,86);
await cut(original,'title-ko',315,188,225,65);
await cut(original,'button-green-ko',49,1590,372,125);
await cut(original,'button-gold-ko',430,1590,372,125);
async function maskedCrop(name,rect,inside){
 const image=await sharp(original).extract(rect).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let y=0;y<rect.height;y++)for(let x=0;x<rect.width;x++)if(!inside(x+.5,y+.5))image.data[(y*rect.width+x)*4+3]=0;
 await sharp(image.data,{raw:image.info}).trim().webp({lossless:true}).toFile(out+name+'.webp');
}
await maskedCrop('check',{left:280,top:709,width:75,height:75},(x,y)=>((x-37.3)/29.8)**2+((y-33.6)/30.5)**2<=1);
await maskedCrop('lock',{left:673,top:617,width:50,height:60},(x,y)=>{
 const arch=((x-25)/16.8)**2+((y-21)/17)**2<=1&&y<=24;
 const dx=Math.max(11-x,0,x-38),dy=Math.max(25-y,0,y-43);
 return arch||(x>=4&&x<=45&&y>=18&&y<=50&&dx*dx+dy*dy<=49);
});
// Matte the exact approved current row rather than replacing its stone path.
// The generated transparent attempt is retained in source; its canvas shifted.
const active=await sharp(current).extract({left:40,top:813,width:774,height:200}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const ellipse=(x,y,cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1;
const rounded=(x,y,l,t,w,h,r)=>{const dx=Math.max(l+r-x,0,x-(l+w-r)),dy=Math.max(t+r-y,0,y-(t+h-r));return x>=l&&x<=l+w&&y>=t&&y<=t+h&&dx*dx+dy*dy<=r*r;};
for(let y=0;y<200;y++)for(let x=0;x<774;x++){
 const i=(y*774+x)*4,r=active.data[i],g=active.data[i+1],b=active.data[i+2];
 const body=rounded(x,y,74,18,227,141,30)||rounded(x,y,59,133,253,44,13)||ellipse(x,y,81,128,32,27)||ellipse(x,y,290,130,31,28)||rounded(x,y,455,18,235,141,30)||rounded(x,y,445,133,265,44,13)||ellipse(x,y,464,129,31,29)||ellipse(x,y,690,128,31,29)||ellipse(x,y,379,90,60,39);
 const around=rounded(x,y,42,0,289,195,45)||rounded(x,y,427,0,305,195,45)||ellipse(x,y,379,90,80,57);
 active.data[i+3]=body?255:around&&r>150&&g>110&&b<175?Math.min(255,Math.max(0,(r-g+9)*5)):0;
}
await sharp(active.data,{raw:active.info}).webp({lossless:true}).toFile(out+'current-overlay.webp');
// Soften the generated lawn veil into a UI alpha transition, preserving its paint.
const veilMeta=await sharp(root+'source/foreground-veil.png').metadata();
const veil=await sharp(root+'source/foreground-veil.png').extract({left:0,top:veilMeta.height-120,width:veilMeta.width,height:120}).resize(774,80).ensureAlpha().raw().toBuffer({resolveWithObject:true});
await sharp(veil.data,{raw:veil.info}).webp({lossless:true}).toFile(out+'footer-ground.webp');
for(let y=0;y<80;y++){const t=y/79,alpha=Math.round(220*t*t*(3-2*t));for(let x=0;x<774;x++)veil.data[(y*774+x)*4+3]=alpha;}
await sharp(veil.data,{raw:veil.info}).webp({lossless:true}).toFile(out+'foreground-veil.webp');
const pointsLabel=await sharp(original).extract({left:40,top:449,width:248,height:78}).toBuffer();
await sharp(out+'progress-band.webp').composite([{input:pointsLabel,left:0,top:0}]).webp({lossless:true}).toFile(out+'progress-band-ko.webp');
await cut(original,'meter-fill',365,466,55,38);
// Exact blue time chip, not the free-track label. Preserve original outer pixels.
const chip=await sharp(original).extract({left:409,top:359,width:245,height:58}).toBuffer();
const empty=await sharp(root+'source/time-chip-clean-plate.png').extract({left:409,top:359,width:245,height:58}).toBuffer();
const textFace=await sharp(empty).extract({left:64,top:10,width:172,height:36}).toBuffer();
const calendarFace=await sharp(empty).extract({left:81,top:8,width:44,height:43}).toBuffer();
await sharp(chip).composite([{input:textFace,left:64,top:10},{input:calendarFace,left:18,top:8}]).webp({lossless:true}).toFile(out+'time-chip.webp');
await cut(original,'time-label-ko',474,370,116,36);
await cut(original,'calendar',432,369,38,43);
// Keep the selected painting's RGB everywhere except the actual removed content.
const clamp=n=>Math.max(0,Math.min(1,n));
function rectMask(x,y,l,t,w,h,r=10){const qx=Math.abs(x-l-w/2)-(w/2-r),qy=Math.abs(y-t-h/2)-(h/2-r);const d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;return clamp((4-d)/8);}
for(const[index,name]of['row-a','row-b','row-c','row-d'].entries()){
 const rect={left:40,top:613+index*200,width:774,height:200},base=await sharp(original).extract(rect).raw().toBuffer({resolveWithObject:true}),repair=await sharp(clean).extract(rect).raw().toBuffer();
 for(let y=0;y<200;y++)for(let x=0;x<774;x++){
  let a=Math.max(rectMask(x,y,80,29,215,120,18),rectMask(x,y,462,29,220,120,18),rectMask(x,y,109,130,172,33,4),rectMask(x,y,626,1,62,62,8),clamp((1.1-Math.hypot((x-379)/34,(y-90)/26))/.2));
  if(index===0)a=Math.max(a,rectMask(x,y,234,94,81,77,9));
  const i=(y*774+x)*3;
  if(index===1){const halo=Math.max(rectMask(x,y,42,-8,289,203,45),rectMask(x,y,427,-8,305,203,45),clamp((1.1-Math.hypot((x-379)/80,(y-90)/57))/.2));const[r,g,b]=base.data.subarray(i,i+3),light=clamp((r-150)/40)*clamp((235-b)/30)*clamp((r-g+22)/22);a=Math.max(a,halo*light);}
  for(let c=0;c<3;c++)base.data[i+c]=Math.round(base.data[i+c]*(1-a)+repair[i+c]*a);
 }
 await sharp(base.data,{raw:base.info}).webp({lossless:true}).toFile(out+name+'.webp');
}
const frameRect={left:14,top:150,width:824,height:1615},frameOriginal=await sharp(original).extract(frameRect).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let y=0;y<1615;y++)for(let x=0;x<824;x++){
 const i=(y*824+x)*4,dx=Math.max(82-x,0,x-741),dy=Math.max(82-y,0,y-1532),r=frameOriginal.data[i],g=frameOriginal.data[i+1],b=frameOriginal.data[i+2];
 const close=x>=737&&y>=20&&y<=100&&r>g+40&&r>b+40;
 if((dx&&dy&&dx*dx+dy*dy>82*82&&!close)||(x>33&&x<790&&y>129&&y<1566))frameOriginal.data[i+3]=0;
}
const frameKo=await sharp(frameOriginal.data,{raw:frameOriginal.info}).png().toBuffer();
await sharp(frameKo).webp({lossless:true}).toFile(out+'frame-ko.webp');
const blankTitle=await sharp(clean).extract({left:315,top:188,width:225,height:65}).toBuffer();
await sharp(frameKo).composite([{input:blankTitle,left:301,top:38}]).webp({lossless:true}).toFile(out+'frame.webp');
// Ground/fade colors also come from the approved painting, not a re-rendered wash.
const ground=await sharp(original).extract({left:40,top:1583,width:774,height:6}).resize(774,80).ensureAlpha().raw().toBuffer({resolveWithObject:true});
await sharp(ground.data,{raw:ground.info}).webp({lossless:true}).toFile(out+'footer-ground.webp');
for(let y=0;y<80;y++){const t=y/79;for(let x=0;x<774;x++)ground.data[(y*774+x)*4+3]=Math.round(220*t*t*(3-2*t));}
await sharp(ground.data,{raw:ground.info}).webp({lossless:true}).toFile(out+'foreground-veil.webp');
// Stop before the first digit: the original label ends at local x170, not x181.
await cut(original,'time-label-ko',474,370,106,36);

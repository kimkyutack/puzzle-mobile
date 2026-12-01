// Retain the supplied RGB artwork. Inpainted pixels are restricted to live fields.
import sharp from 'sharp';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url)),src=root+'source/',out=root+'runtime/';
await mkdir(out,{recursive:true});
const rect=(left,top,width,height)=>({left,top,width,height});
const regions={
 locked:[rect(137,316,297,52),rect(484,316,234,52),rect(64,1337,724,111),rect(64,1466,724,130),rect(212,1676,432,81)],
 complete:[rect(137,316,297,52),rect(484,316,234,52),rect(64,1376,724,103),rect(64,1495,724,122),rect(259,1690,345,80)],
};
function maskPng(a,w,h){const rgba=Buffer.alloc(w*h*4,255);for(let i=0;i<a.length;i++)rgba[i*4+3]=a[i];return sharp(rgba,{raw:{width:w,height:h,channels:4}}).png().toBuffer();}
function feather(w,h,n=7){const a=Buffer.alloc(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=Math.round(255*Math.min(1,x/n,y/n,(w-1-x)/n,(h-1-y)/n));return maskPng(a,w,h);}
for(const state of ['locked','complete']){
 const original=src+state+'.png',clean=src+state+'-clean.png';
 const patches=[];for(const r of regions[state])patches.push({input:await sharp(clean).extract(r).ensureAlpha().composite([{input:await feather(r.width,r.height),blend:'dest-in'}]).png().toBuffer(),left:r.left,top:r.top});
 await sharp(original).composite(patches).webp({lossless:true}).toFile(out+state+'.webp');
 // Only the animal region is repaired for rotating non-panda rounds.
 const animal=state==='locked'?rect(277,647,294,299):rect(261,680,330,392);
 await sharp(clean).extract(animal).ensureAlpha().composite([{input:await feather(animal.width,animal.height),blend:'dest-in'}]).webp({lossless:true}).toFile(out+state+'-empty.webp');
 const status=state==='locked'?rect(174,1009,506,58):rect(239,1096,374,58);
 await sharp(clean).extract(status).webp({lossless:true}).toFile(out+state+'-status.webp');
 const button=state==='locked'?rect(212,1676,432,81):rect(259,1690,345,80);
 await sharp(original).extract(button).webp({lossless:true}).toFile(out+state+'-cta-ko.webp');
}
// Exact source pill artwork, separated from its mutable label.
const pill=rect(72,1350,169,84),p=await sharp(src+'locked.png').extract(pill).png().toBuffer();
await sharp(p).webp({lossless:true}).toFile(out+'stage-one-ko.webp');
const fill=await sharp(p).extract(rect(20,4,1,75)).resize(117,75,{kernel:'nearest'}).png().toBuffer();
await sharp(p).composite([{input:fill,left:28,top:4}]).webp({lossless:true}).toFile(out+'stage-pill.webp');
await sharp(src+'locked.png').extract(rect(72,1482,169,80)).webp({lossless:true}).toFile(out+'finish-ko.webp');
// Source gate metal is kept in front of the rotating animal, never across the whole image.
const w=294,h=299,alpha=Buffer.alloc(w*h);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const gx=x+277,gy=y+647;
 if(gx>=365&&gx<=384||gx>=499&&gx<=517||gy>=934||gx>=537&&gy>=780&&gy<=876)alpha[y*w+x]=255;
}
await sharp(src+'locked-clean.png').extract(rect(277,647,w,h)).ensureAlpha().composite([{input:await maskPng(alpha,w,h),blend:'dest-in'}]).webp({lossless:true}).toFile(out+'gate-foreground.webp');
// Gold stones are genuine painted pieces with alpha feathering at the grass edge.
for(let i=1;i<10;i++){
 const r=rect(143+i*70-70,1181,82,57);
 await sharp(src+'complete.png').extract(r).ensureAlpha().composite([{input:await feather(r.width,r.height,9),blend:'dest-in'}]).webp({lossless:true}).toFile(out+`stone-${i+1}.webp`);
}
for(const [animal,file]of [['fox','fennec'],['red-panda','red-panda']]){
 const image=src+file+'-poses.png',m=await sharp(image).metadata();
 for(const [i,state]of ['locked','complete'].entries()){
  const half=await sharp(image).extract(rect(i*m.width/2,0,m.width/2,m.height)).png().toBuffer();
  const piece=await sharp(half).trim({threshold:25}).png().toBuffer();
  await sharp(piece).resize({height:state==='locked'?560:720}).webp({lossless:true}).toFile(out+animal+'-'+state+'.webp');
 }
}
for(const [name,r] of [['title-blank',rect(196,174,474,95)],['rewards-title-blank',rect(330,1247,200,61)]])await sharp(src+'titles-clean.png').extract(r).ensureAlpha().composite([{input:await feather(r.width,r.height),blend:'dest-in'}]).webp({lossless:true}).toFile(out+name+'.webp');
await sharp(src+'forest-backdrop.png').resize({width:852}).webp({quality:90}).toFile(out+'forest-backdrop.webp');
const inventory=await import('node:fs/promises');const files=await inventory.readdir(out);
await writeFile(root+'manifest.json',JSON.stringify({reference:{width:852,height:1846},regions,encoding:'lossless WebP; source RGB retained outside masked live fields',files},null,2)+'\n');

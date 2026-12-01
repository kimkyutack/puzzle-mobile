import fs from 'node:fs/promises';
import sharp from 'sharp';
const root='packages/assets/garden-waterworks-v2',manifest=JSON.parse(await fs.readFile(root+'/generation.json','utf8'));
await fs.mkdir(root+'/runtime',{recursive:true});const report=[];
function cut(counts,at){let best=at,score=Infinity;for(let i=Math.max(1,Math.floor(at-counts.length*.055));i<Math.min(counts.length-1,Math.ceil(at+counts.length*.055));i++){const s=counts[i]+Math.abs(i-at)*.03;if(s<score){score=s;best=i;}}return best;}
async function cells(path,rowCount=4){const{data,info:{width:w,height:h}}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true});const rows=Array(h).fill(0);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40)rows[y]++;const ys=[0,...Array.from({length:rowCount-1},(_,i)=>cut(rows,Math.floor(h*(i+1)/rowCount))),h],out=[];
 for(let r=0;r<rowCount;r++){const columns=Array(w).fill(0);for(let y=ys[r];y<ys[r+1];y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40)columns[x]++;const xs=[0,cut(columns,Math.floor(w/3)),cut(columns,Math.floor(w*2/3)),w];for(let c=0;c<3;c++){const left=xs[c],top=ys[r],width=xs[c+1]-left,height=ys[r+1]-top;let x0=width,y0=height,x1=-1,y1=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[((y+top)*w+x+left)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 if(x1<0)throw Error('EMPTY:'+path+':'+r+':'+c);const box={left:left+Math.max(0,x0-3),top:top+Math.max(0,y0-3),width:Math.min(width-1,x1+3)-Math.max(0,x0-3)+1,height:Math.min(height-1,y1+3)-Math.max(0,y0-3)+1};out.push({buffer:await sharp(path).extract(box).png().toBuffer(),w:box.width,h:box.height});}}
 return out;
}
async function save(id,p,scale=228/Math.max(p.w,p.h),bottom=false){const w=Math.max(1,Math.round(p.w*scale)),h=Math.max(1,Math.round(p.h*scale));const input=await sharp(p.buffer).resize(w,h).toBuffer();await sharp({create:{width:256,height:256,channels:4,background:'#00000000'}}).composite([{input,left:Math.floor((256-w)/2),top:bottom?242-h:Math.floor((256-h)/2)}]).webp({quality:93,alphaQuality:100}).toFile(root+'/runtime/'+id+'.webp');report.push(id);}
async function bodies(kind,parts){const scale=228/Math.max(...parts.map(p=>Math.max(p.w,p.h)));for(let i=0;i<3;i++)await save('waterworks-'+kind+'-'+i,parts[i],scale,true);}
const secondary={'paper-sluice':'paper-boat','seedling-train':'seedling-wagon','glass-dome':'dome-specimen','droplet-lens':'light-receiver','pearl-fountain':'pearl-bowl','sea-sponge':'water-puddle','ice-waterwheel':'ice-paddle','stained-window':'window-pane','chestnut-burr':'chestnut','ant-crossing':'ant-cargo'};
for(const entry of manifest.sprites){const a=await cells(entry.source);await bodies(entry.kind,a.slice(0,3));await bodies(secondary[entry.kind],entry.kind==='paper-sluice'?[a[6],a[6],a[6]]:a.slice(3,6));await save('waterworks-'+entry.kind+'-projectile',a[6]);for(let i=0;i<4;i++)await save('waterworks-'+entry.kind+'-debris-'+i,a[7+i]);await save('waterworks-'+entry.kind+'-dust',a[11]);
 if(entry.kind==='sea-sponge'){for(const [i,part]of [a[9],a[10],a[11],a[6]].entries())await save(`waterworks-water-puddle-debris-${i}`,part);await save('waterworks-water-puddle-dust',a[11]);}
 if(['glass-dome','ice-waterwheel','stained-window'].includes(entry.kind)){
  const columns=entry.kind==='stained-window'?2:3,rows=3,kind=entry.kind==='stained-window'?'window-pane':entry.kind;
  for(let stage=0;stage<3;stage++){const p=a[stage],w=columns*256,h=rows*256,scale=Math.min((w-28)/p.w,(h-28)/p.h),rw=Math.round(p.w*scale),rh=Math.round(p.h*scale);
   const full=await sharp({create:{width:w,height:h,channels:4,background:'#00000000'}}).composite([{input:await sharp(p.buffer).resize(rw,rh).toBuffer(),left:Math.floor((w-rw)/2),top:h-14-rh}]).png().toBuffer();
   for(let index=0;index<columns*rows;index++){const id=`waterworks-${kind}-${stage}-part-${index}`,part=await sharp(full).extract({left:index%columns*256,top:Math.floor(index/columns)*256,width:256,height:256}).webp({quality:93,alphaQuality:100}).toBuffer();await fs.writeFile(root+'/runtime/'+id+'.webp',part);report.push(id);if(entry.kind==='ice-waterwheel'){const paddle=id.replace('ice-waterwheel','ice-paddle');await fs.writeFile(root+'/runtime/'+paddle+'.webp',part);report.push(paddle);}}
  }
 }
}
const support=JSON.parse(await fs.readFile(root+'/support-generation.json','utf8'));for(const entry of support.sprites){const a=await cells(entry.source,2);for(let i=0;i<4;i++)await save(`waterworks-${entry.kind}-debris-${i}`,a[i]);await save(`waterworks-${entry.kind}-dust`,a[5]);}
// The fixed wooden hub/stand uses only its four real occupied cells.
const stand=[];for(const index of [4,6,7,8])stand.push({input:await sharp(root+`/runtime/waterworks-ice-waterwheel-2-part-${index}.webp`).png().toBuffer(),left:index%3*256,top:Math.floor(index/3)*256});
const base=await sharp({create:{width:768,height:768,channels:4,background:'#00000000'}}).composite(stand).png().toBuffer();await sharp(base).resize(256,256).webp({quality:93,alphaQuality:100}).toFile(root+'/runtime/waterworks-wheel-base.webp');report.push('waterworks-wheel-base');
// Later rules retain the complete wooden enclosure beneath every ice blade.
const solid=[];for(let index=0;index<9;index++)solid.push({input:await sharp(root+`/runtime/waterworks-ice-waterwheel-2-part-${index}.webp`).png().toBuffer(),left:index%3*256,top:Math.floor(index/3)*256});
const solidBase=await sharp({create:{width:768,height:768,channels:4,background:'#00000000'}}).composite(solid).png().toBuffer();await sharp(solidBase).resize(256,256).webp({quality:93,alphaQuality:100}).toFile(root+'/runtime/waterworks-wheel-solid-base.webp');report.push('waterworks-wheel-solid-base');
await fs.writeFile(root+'/runtime-report.json',JSON.stringify({count:report.length,sprites:report},null,2));console.log('Waterworks raster sprites:',report.length);

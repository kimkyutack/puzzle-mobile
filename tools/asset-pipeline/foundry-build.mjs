import fs from 'node:fs/promises';
import sharp from 'sharp';
const root='packages/assets/garden-foundry-v1',manifest=JSON.parse(await fs.readFile(root+'/generation.json','utf8'));
await fs.mkdir(root+'/runtime',{recursive:true});
const report=[];
function cut(counts,at){
 const lo=Math.floor(at-counts.length*.11),hi=Math.ceil(at+counts.length*.11);
 let best=at,score=Infinity;
 for(let i=Math.max(1,lo);i<Math.min(counts.length-1,hi);i++){
  const s=counts[i]+Math.abs(i-at)*.02;if(s<score){score=s;best=i;}
 }return best;
}
async function cells(path){
 const {data,info:{width:w,height:h}}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const rows=Array(h).fill(0);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40)rows[y]++;
 const ys=[0,cut(rows,Math.floor(h/3)),cut(rows,Math.floor(h*2/3)),h],out=[];
 for(let r=0;r<3;r++){
  const columns=Array(w).fill(0);for(let y=ys[r];y<ys[r+1];y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40)columns[x]++;
  const xs=[0,cut(columns,Math.floor(w/3)),cut(columns,Math.floor(w*2/3)),w];
  for(let c=0;c<3;c++){
   const left=xs[c],top=ys[r],width=xs[c+1]-left,height=ys[r+1]-top;
   let x0=width,y0=height,x1=0,y1=0;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[((y+top)*w+x+left)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
   if(x0>x1){out.push(null);continue;}
   const box={left:left+Math.max(0,x0-4),top:top+Math.max(0,y0-4),width:Math.min(width-1,x1+4)-Math.max(0,x0-4)+1,height:Math.min(height-1,y1+4)-Math.max(0,y0-4)+1};
   out.push({buffer:await sharp(path).extract(box).png().toBuffer(),w:box.width,h:box.height});
  }
 }return out;
}
async function save(id,part,scale=1,bottom=false){
 if(!part)throw Error('EMPTY_SPRITE:'+id);
 const size=256,w=Math.max(1,Math.round(part.w*scale)),h=Math.max(1,Math.round(part.h*scale));
 const b=await sharp(part.buffer).resize(w,h).toBuffer();
 await sharp({create:{width:size,height:size,channels:4,background:'#00000000'}}).composite([{input:b,left:Math.floor((size-w)/2),top:bottom?242-h:Math.floor((size-h)/2)}]).webp({quality:92,alphaQuality:100}).toFile(root+'/runtime/'+id+'.webp');
 report.push({id,width:w,height:h});
}
async function bodies(kind,parts){const scale=228/Math.max(...parts.map(p=>Math.max(p.w,p.h)));for(let i=0;i<3;i++)await save(`foundry-${kind}-${i}`,parts[i],scale,true);}
const primary=manifest.sprites.filter(s=>!['support-a','support-b','shared-fx'].includes(s.kind));
for(const entry of primary){
 const a=await cells(entry.source);await bodies(entry.kind,a.slice(0,3));
 await save(`foundry-${entry.kind}-projectile`,a[3],224/Math.max(a[3].w,a[3].h));
 for(let i=0;i<4;i++)await save(`foundry-${entry.kind}-debris-${i}`,a[4+i],224/Math.max(a[4+i].w,a[4+i].h));
 await save(`foundry-${entry.kind}-dust`,a[8],230/Math.max(a[8].w,a[8].h));
}
const a=await cells(root+'/source/support-a.png'),b=await cells(root+'/source/support-b.png'),fx=await cells(root+'/source/shared-fx.png');
for(const [kind,parts]of [['garden-stone',a.slice(0,3)],['sand-support',a.slice(3,6)],['garden-mailbox',a.slice(6,9)],['leaf-bale',b.slice(0,3)],['honey-trail',b.slice(3,6)]]){
 await bodies(kind,parts);
 const fragments=kind==='garden-mailbox'?[b[7],b[8],fx[8],b[7]]:kind==='leaf-bale'?[b[0],b[8],b[2],b[8]]:kind==='honey-trail'?[b[5],b[4],b[5],b[5]]:kind==='sand-support'?[fx[7],a[5],fx[7],a[5]]:[b[6],b[6],b[6],b[6]];
 for(let i=0;i<4;i++)await save(`foundry-${kind}-debris-${i}`,fragments[i],220/Math.max(fragments[i].w,fragments[i].h));
}
for(const [id,i]of [['contact',0],['power-impact',1],['seedball',3],['arrow',4],['honey-splash',5]])await save('foundry-'+id,fx[i],230/Math.max(fx[i].w,fx[i].h));
await fs.writeFile(root+'/runtime-report.json',JSON.stringify({count:report.length,sprites:report},null,2));
console.log('Foundry sprites:',report.length);

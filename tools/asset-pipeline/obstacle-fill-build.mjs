import fs from 'node:fs/promises';
import sharp from 'sharp';
const root='packages/assets/obstacle-fill-v5',manifest=JSON.parse(await fs.readFile(root+'/generation.json','utf8')),report=[];
function cut(counts,at,radius){let best=at,score=Infinity;for(let i=Math.max(1,Math.floor(at-radius));i<Math.min(counts.length-1,Math.ceil(at+radius));i++){const s=counts[i]+Math.abs(i-at)*.03;if(s<score){score=s;best=i;}}return best;}
function rowCuts(counts,parts){
 const gaps=[];for(let i=0;i<counts.length;){if(counts[i]>Math.max(2,Math.max(...counts)*.015)){i++;continue;}const start=i;while(i<counts.length&&counts[i]<=Math.max(2,Math.max(...counts)*.015))i++;if(start>0&&i<counts.length&&i-start>=2)gaps.push({center:Math.floor((start+i)/2),length:i-start});}
 const picked=gaps.sort((a,b)=>b.length-a.length).slice(0,parts-1).map(g=>g.center).sort((a,b)=>a-b);
 if(picked.length!==parts-1)return [0,...Array.from({length:parts-1},(_,i)=>cut(counts,counts.length*(i+1)/parts,counts.length/parts*.24)),counts.length];
 return [0,...picked,counts.length];
}
async function cells(path,rowCount=4,colCount=3){const{data,info:{width:w,height:h}}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true}),rows=Array(h).fill(0);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40)rows[y]++;
 const ys=rowCuts(rows,rowCount),out=[];
 for(let r=0;r<rowCount;r++){const columns=Array(w).fill(0);for(let y=ys[r];y<ys[r+1];y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40)columns[x]++;const xs=rowCuts(columns,colCount);
  for(let c=0;c<colCount;c++){const left=xs[c],top=ys[r],width=xs[c+1]-left,height=ys[r+1]-top;let x0=width,y0=height,x1=-1,y1=-1;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[((y+top)*w+x+left)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}if(x1<0)throw Error('EMPTY:'+path+':'+r+':'+c);const box={left:left+Math.max(0,x0-3),top:top+Math.max(0,y0-3),width:Math.min(width-1,x1+3)-Math.max(0,x0-3)+1,height:Math.min(height-1,y1+3)-Math.max(0,y0-3)+1};out.push({buffer:await sharp(path).extract(box).png().toBuffer(),w:box.width,h:box.height});}
 }return out;
}
async function save(id,p,scale=228/Math.max(p.w,p.h),bottom=false){const w=Math.max(1,Math.round(p.w*scale)),h=Math.max(1,Math.round(p.h*scale)),input=await sharp(p.buffer).resize(w,h).toBuffer();await sharp({create:{width:256,height:256,channels:4,background:'#00000000'}}).composite([{input,left:Math.floor((256-w)/2),top:bottom?242-h:Math.floor((256-h)/2)}]).webp({quality:93,alphaQuality:100}).toFile(root+'/.building.webp');await fs.rename(root+'/.building.webp',root+'/runtime/'+id+'.webp');report.push(id);}
async function bodies(kind,parts){const scale=228/Math.max(...parts.map(p=>Math.max(p.w,p.h)));for(let i=0;i<3;i++)await save(kind+'-'+i,parts[i],scale,true);}

await fs.mkdir(root+'/runtime',{recursive:true});
for(const entry of manifest.sprites){
 const a=await cells(root+'/source/'+entry.kind+'.png');
 await bodies(entry.prefix+'-'+entry.kind,a.slice(0,3));
 await bodies(entry.prefix+'-'+entry.secondary,a.slice(3,6));
 await save(`${entry.prefix}-${entry.kind}-projectile`,a[6]);
 for(const kind of [entry.kind,entry.secondary]){
  for(let i=0;i<4;i++)await save(`${entry.prefix}-${kind}-debris-${i}`,a[7+i]);
  await save(`${entry.prefix}-${kind}-dust`,a[11]);
 }
 if(entry.kind==='wind-tunnel')await save('craft-fan-blades',a[6]);
}
for(const sheet of manifest.support){
 const a=await cells(root+'/source/'+sheet.file+'.png',sheet.kinds.length,6);
 for(const [row,kind]of sheet.kinds.entries()){
  const prefix=sheet.prefixes[row];
  if(kind.startsWith('season-')){const id=`landmark-clock-quadrant-${kind}`;await fs.copyFile(`packages/assets/garden-landmarks-v4/runtime/landmark-${kind}-0.webp`,`${root}/runtime/${id}.webp`);report.push(id);}
  await bodies(prefix+'-'+kind,a.slice(row*6,row*6+3));
  for(let i=0;i<4;i++)await save(`${prefix}-${kind}-debris-${i}`,a[row*6+3+i%3]);
  // Retain this material family's existing authored dust puff.
 }
}
const fan=await sharp(root+'/source/fan-housing.png').trim({threshold:8}).png().toBuffer({resolveWithObject:true});
await save('craft-fan-housing',{buffer:fan.data,w:fan.info.width,h:fan.info.height});
await fs.writeFile(root+'/runtime-report.json',JSON.stringify({count:report.length,sprites:report},null,2));
console.log('Full footprint raster sprites:',report.length);

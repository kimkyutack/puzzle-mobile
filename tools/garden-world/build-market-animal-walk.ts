import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const root='packages/garden-world/art',family='market-animals-v130';
const records=JSON.parse(await readFile(`${root}/${family}.json`,'utf8')) as Array<{id:string;generatedPath:string;sourcePath:string;prompt:string}>;
const output=`output/verification/${family}`;
await mkdir(`${root}/source/${family}`,{recursive:true});await mkdir(`${root}/runtime/${family}`,{recursive:true});await mkdir(output,{recursive:true});
const report=[];
for(const record of records){
 await writeFile(record.sourcePath,await readFile(record.generatedPath));
 const source=sharp(record.sourcePath),meta=await source.metadata();if(!meta.width||!meta.height||!meta.hasAlpha)throw Error('Transparent sheet required: '+record.id);
 const frames=[];let largest=0;
 for(let index=0;index<8;index++){
  const left=Math.round(index%4*meta.width/4),top=Math.round(Math.floor(index/4)*meta.height/2),width=Math.round((index%4+1)*meta.width/4)-left,height=Math.round((Math.floor(index/4)+1)*meta.height/2)-top;
  const {data,info}=await sharp(record.sourcePath).extract({left,top,width,height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // Retain the main opaque silhouette and its original antialiasing; discard only detached/low-alpha generation haze.
  const total=width*height,seen=new Uint8Array(total),queue=new Int32Array(total);let main:Int32Array=new Int32Array();
  for(let start=0;start<total;start++){
   if(seen[start]||data[start*4+3]!<128)continue;
   let head=0,tail=1;queue[0]=start;seen[start]=1;
   while(head<tail){const at=queue[head++]!,x=at%width;for(const next of [x?at-1:-1,x<width-1?at+1:-1,at-width,at+width]){if(next<0||next>=total||seen[next]||data[next*4+3]!<128)continue;seen[next]=1;queue[tail++]=next;}}
   if(tail>main.length)main=queue.slice(0,tail);
  }
  if(main.length<500)throw Error('Missing sprite '+record.id+':'+index);
  const keep=new Uint8Array(total);
  for(const at of main){const x=at%width,y=Math.floor(at/width);for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const nx=x+dx,ny=y+dy;if(nx>=0&&nx<width&&ny>=0&&ny<height)keep[ny*width+nx]=1;}}
  let x0=width,y0=height,x1=0,y1=0;
  for(let at=0;at<total;at++){
   if(!keep[at])data[at*4+3]=0;
   if(data[at*4+3]!>24){const x=at%width,y=Math.floor(at/width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  }
  const box={left:Math.max(0,x0-2),top:Math.max(0,y0-2),width:Math.min(width,x1+3)-Math.max(0,x0-2),height:Math.min(height,y1+3)-Math.max(0,y0-2)};
  largest=Math.max(largest,box.width,box.height);frames.push({index,buffer:await sharp(data,{raw:info}).png().toBuffer(),box});
 }
 const scale=236/largest,normal=[];
 for(const frame of frames){
  const width=Math.round(frame.box.width*scale),height=Math.round(frame.box.height*scale),sprite=await sharp(frame.buffer).extract(frame.box).resize(width,height).png().toBuffer();
  const file=`${root}/runtime/${family}/${record.id}-${frame.index<4?'front':'rear'}-${frame.index%4}.webp`;
  const buffer=await sharp({create:{width:256,height:256,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:sprite,left:Math.round((256-width)/2),top:250-height}]).webp({quality:94,alphaQuality:100,effort:6}).toBuffer();
  await writeFile(file,buffer);normal.push(await sharp(buffer).png().toBuffer());report.push({id:record.id,view:frame.index<4?'front':'rear',frame:frame.index%4,file,width,height,footY:250,sha256:createHash('sha256').update(buffer).digest('hex')});
 }
 await sharp({create:{width:1024,height:512,channels:4,background:'#88ad66'}}).composite(normal.map((input,i)=>({input,left:i%4*256,top:Math.floor(i/4)*256}))).png().toFile(`${output}/${record.id}-frames.png`);
 for(const rear of [false,true]){
  const raw=await Promise.all(normal.slice(rear?4:0,rear?8:4).map(input=>sharp(input).ensureAlpha().raw().toBuffer()));
  await sharp(Buffer.concat(raw),{raw:{width:256,height:1024,channels:4,pageHeight:256}}).gif({loop:0,delay:[180,180,180,180]}).toFile(`${output}/${record.id}-${rear?'rear':'front'}.gif`);
 }
}
await writeFile(`${root}/${family}-report.json`,JSON.stringify({method:'Authored 4x2 transparent walk sheets; original sources retained; opaque silhouette plus 3px original alpha fringe; one scale per animal; foot line y250.',frames:report},null,2)+'\n');
console.log(JSON.stringify({animals:records.length,frames:report.length}));

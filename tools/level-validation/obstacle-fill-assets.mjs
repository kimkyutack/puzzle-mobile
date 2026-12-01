import fs from 'node:fs/promises';
import sharp from 'sharp';
const root='packages/assets/obstacle-fill-v5',out='output/verification/obstacle-fill-20261127';
const m=JSON.parse(await fs.readFile(root+'/generation.json','utf8'));
const ids=[...m.sprites.flatMap(e=>[e.prefix+'-'+e.kind,e.prefix+'-'+e.secondary]),...m.support.flatMap(s=>s.kinds.map((k,i)=>s.prefixes[i]+'-'+k))];
const sprites=[],composites=[];
for(const [index,id]of ids.entries())for(let stage=0;stage<3;stage++){
 const file=`${root}/runtime/${id}-${stage}.webp`;
 const {data,info:{width,height}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let l=width,t=height,r=-1,b=-1,pixels=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>100){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);pixels++;}
 const density=pixels/((r-l+1)*(b-t+1));
 if(density<.70)throw Error(`SPARSE_BODY:${id}-${stage}:${density}`);
 if(l<4||t<4||r>width-4||b>height-4)throw Error(`CLIPPED_ATLAS:${id}-${stage}`);
 sprites.push({id:id+'-'+stage,density,bounds:[l,t,r,b]});
 const i=index*3+stage;
 composites.push({input:await sharp(file).resize(110,110).toBuffer(),left:i%9*140+15,top:Math.floor(i/9)*140});
 composites.push({input:Buffer.from(`<svg width="140" height="22"><text y="14" fill="white" font-size="8">${id}-${stage}</text></svg>`),left:i%9*140,top:Math.floor(i/9)*140+113});
 for(let n=0;n<4;n++)await fs.access(`${root}/runtime/${id}-debris-${n}.webp`);
}
await fs.mkdir(out,{recursive:true});
await fs.writeFile(out+'/replacement-metrics.json',JSON.stringify({kinds:ids.length,states:sprites.length,minDensity:Math.min(...sprites.map(a=>a.density)),sprites},null,2));
await sharp({create:{width:1260,height:Math.ceil(ids.length*3/9)*140,channels:3,background:'#17394c'}}).composite(composites).png().toFile(out+'/replacement-contact.png');
console.log('Verified',ids.length,'obstacle kinds,',sprites.length,'body states and matching debris.');

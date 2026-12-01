import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const input='output/playwright/landmark-v4',output=process.env.LANDMARK_DELIVERY??'output/deliveries/landmark-20261126';fs.mkdirSync(output,{recursive:true});
const cases=JSON.parse(fs.readFileSync('output/verification/landmark-v4/cases.json','utf8'));
const requested=process.argv.slice(2);
const ff=(...args)=>execFileSync('/opt/homebrew/bin/ffmpeg',['-y','-v','error',...args],{stdio:'inherit'});
const probe=file=>JSON.parse(execFileSync('/opt/homebrew/bin/ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
function concat(keys,name){
 const list=`${output}/.${name}-${process.pid}.txt`,temporary=`${output}/.${name}-${process.pid}.mp4`;
 fs.writeFileSync(list,keys.map(k=>`file '${k}-short.mp4'`).join('\n'));ff('-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',temporary);fs.renameSync(temporary,`${output}/${name}.mp4`);fs.rmSync(list);
}
const mechanic={turtle:'water-connect',bells:'bell-drop',lift:'lift-descend',solar:'sun-flight',arch:'arch-collapse',drawer:'drawer-fold',waterfall:'waterfall-pour',bottle:'shelf-descend',airship:'cargo-lower',clock:'season-release'};
function excerpt(row,verified,duration){
 const wanted='foundry-landmark-'+mechanic[row.kind],trace=verified.trace;
 const choices=trace.map((t,i)=>({i,n:t.events.filter(e=>e.kind===wanted&&(row.kind!=='apple'||e.obstacleId?.startsWith('craft-apple-bough-'))).length})).filter(v=>v.n).sort((a,b)=>Math.abs(a.n-2)+Math.abs(a.i-trace.length/2)*.03-Math.abs(b.n-2)-Math.abs(b.i-trace.length/2)*.03);
 if(!choices.length)throw Error('NO_MECHANIC_CAPTURE:'+row.key);
 const transition=row.kind==='waterfall'?trace.findIndex(t=>t.events.some(e=>e.kind==='journey-transition')):-1;
 const chosen=transition>=0?{i:transition,n:1}:choices[0];let at;
 if(Number.isFinite(trace[chosen.i].at)&&Number.isFinite(trace[0].at))at=(trace[chosen.i].at-trace[0].at)/1000+1;
 else{const chunks=verified.chunks,j=chunks.findIndex(c=>c.steps>chosen.i),last=Date.parse(chunks.at(-1).recordedAt),end=duration-1.8-(last-Date.parse(chunks[j].recordedAt))/1000,begin=j?duration-1.8-(last-Date.parse(chunks[j-1].recordedAt))/1000:0,step=j?chunks[j-1].steps:0;at=begin+(end-begin)*(chosen.i-step)/(chunks[j].steps-step);}
 if(transition>=0&&trace[transition+1]?.at!==undefined)at=(trace[transition+1].at-trace[0].at)/1000+1-2.6;
 const start=Math.max(0,Math.min(duration-8,at-.4));return {spans:[[0,3],[start,8],[Math.max(0,duration-5),5]],mechanic:transition>=0?'journey-transition':wanted,input:chosen.i+1,approximateStart:start};
}
for(const row of cases){
 if(requested.length&&!requested.includes(row.key))continue;
 if(!fs.existsSync(`${input}/${row.key}-verified.json`))continue;
 if(!fs.existsSync(`${input}/${row.key}-record.txt`)||fs.statSync(`${input}/${row.key}-record.txt`).mtimeMs<fs.statSync(`${input}/${row.key}-verified.json`).mtimeMs)continue;
 const verified=JSON.parse(fs.readFileSync(`${input}/${row.key}-verified.json`));if(verified.hash!==row.expectedHash||verified.status!=='won'||verified.steps!==row.actions.length)throw Error('STALE_CAPTURE:'+row.key);
 const full=`${output}/${row.key}-full.mp4`,short=`${output}/${row.key}-short.mp4`;
 const prior=`${output}/${row.key}-play-log.json`;if(fs.existsSync(full)&&(!fs.existsSync(prior)||fs.statSync(full).mtimeMs<fs.statSync(`${input}/${row.key}-record.txt`).mtimeMs)||fs.existsSync(prior)&&JSON.parse(fs.readFileSync(prior)).hash!==row.expectedHash)for(const file of [full,short,prior])fs.rmSync(file,{force:true});
 if(!fs.existsSync(full)){const temporary=`${output}/.${row.key}-${process.pid}-full.mp4`;ff('-i',`${input}/${row.key}.webm`,'-c:v','libx264','-threads','2','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',temporary);fs.renameSync(temporary,full);}
 const meta=probe(full),video=meta.streams.find(s=>s.codec_type==='video');if(video.width!==430||video.height!==900)throw Error('WRONG_CAPTURE_SIZE:'+row.key);
 const duration=Number(meta.format.duration);
 if(!fs.existsSync(short)){
  const selection=excerpt(row,verified,duration),spans=selection.spans;fs.writeFileSync(`${output}/${row.key}-excerpt.json`,JSON.stringify(selection,null,2));
  const segments=[];for(let i=0;i<spans.length;i++){const [start,length]=spans[i],file=`${output}/.${row.key}-${i}.mp4`;ff('-ss',String(start),'-i',full,'-t',String(length),'-c:v','libx264','-threads','2','-preset','fast','-crf','22','-pix_fmt','yuv420p','-an',file);segments.push(file);}
  const list=`${output}/.${row.key}-segments.txt`;fs.writeFileSync(list,segments.map(f=>`file '${path.basename(f)}'`).join('\n'));ff('-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',short);for(const f of [...segments,list])fs.rmSync(f);
 }
 fs.copyFileSync(`${input}/${row.key}-verified.json`,`${output}/${row.key}-play-log.json`);
 console.log('EXPORTED',row.key,duration.toFixed(1));
}
const ordinary=[7803,8003,8203,8403,8603,8803,9003,9203,9403,9603].map(id=>`${id}-powered`);
if(ordinary.every(key=>fs.existsSync(`${output}/${key}-short.mp4`)))concat(ordinary,'ten-modes-powered-gameplay');
const withLate=[...ordinary,'19408-powered'];if(withLate.every(key=>fs.existsSync(`${output}/${key}-short.mp4`)))concat(withLate,'ten-modes-and-late-stage');

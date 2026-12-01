import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const input='output/playwright/waterworks-v2',output=process.env.WATERWORKS_DELIVERY??'output/deliveries/waterworks-20261126';fs.mkdirSync(output,{recursive:true});
const cases=JSON.parse(fs.readFileSync('output/verification/waterworks-v2/cases.json','utf8'));
const requested=process.argv.slice(2);
const ff=(...args)=>execFileSync('/opt/homebrew/bin/ffmpeg',['-y','-v','error',...args],{stdio:'inherit'});
const probe=file=>JSON.parse(execFileSync('/opt/homebrew/bin/ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
function concat(keys,name){
 const list=`${output}/.${name}-${process.pid}.txt`,temporary=`${output}/.${name}-${process.pid}.mp4`;
 fs.writeFileSync(list,keys.map(k=>`file '${k}-short.mp4'`).join('\n'));ff('-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',temporary);fs.renameSync(temporary,`${output}/${name}.mp4`);fs.rmSync(list);
}
for(const row of cases){
 if(requested.length&&!requested.includes(row.key))continue;
 if(!fs.existsSync(`${input}/${row.key}-verified.json`))continue;
 if(!fs.existsSync(`${input}/${row.key}-record.txt`)||fs.statSync(`${input}/${row.key}-record.txt`).mtimeMs<fs.statSync(`${input}/${row.key}-verified.json`).mtimeMs)continue;
 const verified=JSON.parse(fs.readFileSync(`${input}/${row.key}-verified.json`));if(verified.hash!==row.expectedHash||verified.status!=='won'||verified.steps!==row.actions.length)throw Error('STALE_CAPTURE:'+row.key);
 const full=`${output}/${row.key}-full.mp4`,short=`${output}/${row.key}-short.mp4`;
 const prior=`${output}/${row.key}-play-log.json`;if(fs.existsSync(full)&&!fs.existsSync(prior)||fs.existsSync(prior)&&JSON.parse(fs.readFileSync(prior)).hash!==row.expectedHash)for(const file of [full,short,prior])fs.rmSync(file,{force:true});
 if(!fs.existsSync(full))ff('-i',`${input}/${row.key}.webm`,'-c:v','libx264','-threads','2','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',full);
 const meta=probe(full),video=meta.streams.find(s=>s.codec_type==='video');if(video.width!==430||video.height!==900)throw Error('WRONG_CAPTURE_SIZE:'+row.key);
 const duration=Number(meta.format.duration);
 if(!fs.existsSync(short)){
  const spans=[[0,5],[Math.max(5,duration*.46),5],[Math.max(10,duration-6),6]];
  const segments=[];for(let i=0;i<spans.length;i++){const [start,length]=spans[i],file=`${output}/.${row.key}-${i}.mp4`;ff('-ss',String(start),'-i',full,'-t',String(length),'-c:v','libx264','-threads','2','-preset','fast','-crf','22','-pix_fmt','yuv420p','-an',file);segments.push(file);}
  const list=`${output}/.${row.key}-segments.txt`;fs.writeFileSync(list,segments.map(f=>`file '${path.basename(f)}'`).join('\n'));ff('-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',short);for(const f of [...segments,list])fs.rmSync(f);
 }
 fs.copyFileSync(`${input}/${row.key}-verified.json`,`${output}/${row.key}-play-log.json`);
 console.log('EXPORTED',row.key,duration.toFixed(1));
}
const ordinary=[3803,4003,4203,4403,4603,4803,5003,5203,5403,5603].map(id=>`${id}-powered`);
if(ordinary.every(key=>fs.existsSync(`${output}/${key}-short.mp4`)))concat(ordinary,'ten-modes-powered-gameplay');
const compare=[];if(compare.length&&compare.every(k=>fs.existsSync(`${output}/${k}-short.mp4`)))concat(compare,'introduction-vs-next-stage');
const late=['6617-powered','17477-powered'];if(late.every(k=>fs.existsSync(`${output}/${k}-short.mp4`)))concat(late,'later-level-comparison');

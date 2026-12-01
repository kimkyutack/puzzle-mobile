import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const base='output/verification/foundry-batch1',dir=base+'/videos',font='packages/garden-world/art/runtime/Jua-Regular.ttf';
const fontConfig=path.resolve(base+'/fontconfig.conf');fs.mkdirSync(base+'/font-cache',{recursive:true});
fs.writeFileSync(fontConfig,`<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${path.dirname(path.resolve(font))}</dir><cachedir>${path.resolve(base+'/font-cache')}</cachedir></fontconfig>`);
process.env.FONTCONFIG_FILE=fontConfig;process.env.FONTCONFIG_PATH=path.dirname(fontConfig);
const {default:sharp}=await import('sharp');
const rows=[['spinner','1901 · 도토리 팽이','팽이가 튕겨 나가 다른 장애물을 타격해요'],['marbles','2001 · 구슬 분배기','구슬 세 개가 모이면 한 줄을 타격해요'],['balloon','2201 · 풍선 바구니','매듭을 풀고 위로 올려 보내세요'],['domino','2401 · 도자기 도미노','쓰러진 조각이 다음 조각을 타격해요'],['sand','2601 · 모래성 받침','받침을 깨면 성이 무너져요'],['post','2801 · 우편 분류기','봉투가 날아가 우편함을 열어요'],['cart','3001 · 꿀 운반 수레','수레로 길을 열고 꿀까지 걷어내세요'],['bridge','3201 · 접이식 나무다리','다리를 펼쳐 새 공간을 열어요'],['cannon','3401 · 나침반 대포','표시된 방향의 첫 장애물에 발사해요'],['press','3601 · 낙엽 압축기','낙엽 묶음이 날아가 장애물을 타격해요']];
const clips=[];
for(const [kind,title,subtitle]of rows){
 fs.writeFileSync(`${dir}/${kind}-title.txt`,title);fs.writeFileSync(`${dir}/${kind}-subtitle.txt`,subtitle);
 const layers=[];
 for(const [label,y,size]of [[title,144,25],[subtitle,179,17]]){
  for(const [color,offset]of [['#24415b',2],['white',0]]){
   const text=await sharp({text:{text:`<span foreground="${color}">${label}</span>`,font:`Jua ${size}`,fontfile:path.resolve(font),rgba:true,dpi:72}}).png().toBuffer(),meta=await sharp(text).metadata();layers.push({input:text,left:Math.round((430-meta.width)/2)+offset,top:y+offset});
  }
 }
 await sharp({create:{width:430,height:900,channels:4,background:'#00000000'}}).composite(layers).png().toFile(`${dir}/${kind}-label.png`);
 execFileSync('ffmpeg',['-y','-v','error','-i',`${dir}/${kind}.webm`,'-i',`${dir}/${kind}-label.png`,'-filter_complex','[0:v][1:v]overlay=0:0','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',`${dir}/${kind}.mp4`],{stdio:'inherit'});
 const duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',`${dir}/${kind}.mp4`],{encoding:'utf8'}));
 const start=kind==='balloon'?Math.max(0,duration-11.5):0;
 execFileSync('ffmpeg',['-y','-v','error','-ss',String(start),'-i',`${dir}/${kind}.mp4`,'-t',String(Math.min(duration-start,11.5)),'-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-an',`${dir}/${kind}-short.mp4`],{stdio:'inherit'});
 clips.push(`file '${kind}-short.mp4'`);console.log('EXPORTED',kind,duration.toFixed(1));
}
fs.writeFileSync(dir+'/concat.txt',clips.join('\n'));
execFileSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',dir+'/concat.txt','-c','copy','-movflags','+faststart',base+'/first-10-gameplay.mp4'],{stdio:'inherit'});
fs.writeFileSync(base+'/videos.html',`<!doctype html><meta charset="utf-8"><title>첫 10종 실제 플레이</title><style>body{background:#12283d;color:white;font-family:system-ui;max-width:1200px;margin:30px auto}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:24px}video{width:100%;border-radius:12px}h2{font-size:18px}</style><h1>첫 10종 실제 플레이</h1><p>실제 게임 엔진과 CascadeBoard의 입력 녹화입니다. 팽이, 모래성, 대포, 압축기에는 망치 사용이 포함됩니다.</p><main>${rows.map(([k,t])=>`<section><h2>${t}</h2><video controls preload="metadata" src="videos/${k}.mp4"></video></section>`).join('')}</main>`);

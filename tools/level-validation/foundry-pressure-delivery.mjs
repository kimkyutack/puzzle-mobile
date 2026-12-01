import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root='output/verification/foundry-pressure-v2',out='output/deliveries/foundry-pressure-20261126';
const cases=JSON.parse(fs.readFileSync(root+'/cases.json')),verification=JSON.parse(fs.readFileSync(root+'/capture-verification.json')),audit=JSON.parse(fs.readFileSync(root+'/campaign-audit.json'));
const recorded=verification.rows.filter(r=>r.recorded),keys=new Set(recorded.map(r=>r.key)),rows=cases.filter(c=>keys.has(c.key));
if(rows.length<16||!keys.has('1902-random-powered'))throw Error('MISSING_FINAL_CAPTURES');
const files=['README.md','index.html','delivery-info.json','campaign-audit-summary.json','sample-play.json','random-play.json','capture-verification.json','ten-modes-powered-gameplay.mp4','introduction-vs-next-stage.mp4','later-level-comparison.mp4'];
const info=[];
for(const row of rows){
 if(!row.powered||row.gifts.length!==4||row.level.powerRainbow!==true)throw Error('MISSING_EARNED_STARTING_POWERS:'+row.key);
 const play=JSON.parse(fs.readFileSync(`${out}/${row.key}-play-log.json`));if(play.hash!==row.expectedHash||play.status!=='won'||play.steps!==row.actions.length)throw Error('STALE_DELIVERY:'+row.key);
 const full=`${row.key}-full.mp4`,short=`${row.key}-short.mp4`,meta=JSON.parse(execFileSync('/opt/homebrew/bin/ffprobe',['-v','error','-show_streams','-show_format','-of','json',`${out}/${full}`],{encoding:'utf8'})),video=meta.streams.find(s=>s.codec_type==='video');
 if(video.width!==430||video.height!==900||video.codec_name!=='h264')throw Error('INVALID_DELIVERY_VIDEO:'+row.key);
 info.push({key:row.key,id:row.level.id,name:row.name,engine:row.level.engineVersion,moves:row.level.moves,used:row.actions.length,startingPowers:row.gifts.map(g=>g.kind),poweredRainbow:true,occupied:new Set(row.level.obstacles.flatMap(o=>o.footprint)).size,initialLayers:row.level.obstacles.reduce((n,o)=>n+o.hp,0)+Object.values(row.level.frost??{}).reduce((n,h)=>n+h,0),width:video.width,height:video.height,fps:video.avg_frame_rate,duration:Number(meta.format.duration),hash:row.expectedHash,randomStart:!!row.randomStart});
 files.push(full,short,`${row.key}-play-log.json`);
}
fs.writeFileSync(out+'/delivery-info.json',JSON.stringify({engine:'1.37.0',tests:1352,profiles:598,certifiedPaths:1196,stageCount:audit.total,clips:info},null,2));
const {rows:population,...summary}=audit;fs.writeFileSync(out+'/campaign-audit-summary.json',JSON.stringify(summary,null,2));
for(const name of ['sample-play.json','random-play.json','capture-verification.json'])fs.copyFileSync(root+'/'+name,out+'/'+name);
const table=info.map(c=>`| ${c.id}${c.randomStart?' (임의 시작)':''} | ${c.name} | ${c.used} / ${c.moves} | [짧게](${c.key}-short.mp4) · [전체](${c.key}-full.mp4) |`).join('\n');
fs.writeFileSync(out+'/README.md',`# 신규 장애물 10종 난이도 수정 · 실제 플레이\n\n첫 소개판 10개만 완화하고 이후 판은 레벨·난이도에 따라 장애물 면적과 겹수를 높였습니다. 8가지 배치에서 높은 부담 단계의 면적이 줄지 않고 총 겹수가 증가하는지 검사했습니다. 2만 레벨 범위 중 이번 방식이 적용되는 ${audit.total}개 판을 확인했습니다.\n\n영상은 실제 게임 엔진과 CascadeBoard를 브라우저 포인터 입력으로 플레이한 녹화입니다. 연승 선물 3단계의 네 가지 시작 아이템과 강화 무지개등을 적용했습니다. 망치·가로/세로 쓸기 등 추가 소모 도구 사용은 없습니다. 기본 스테이지의 장애물과 이동 횟수는 보상 보유 전후 동일합니다.\n\n요약 영상은 시작·중간·완료 구간의 발췌입니다. full 파일은 첫 입력부터 목표 완료까지 실제 속도의 전체 녹화입니다. 모든 영상은 430 × 900이며, 입력별 상태 해시와 최종 상태를 공개 스테이지 정의로 다시 대조했습니다.\n\n- [10종 일반판 요약](ten-modes-powered-gameplay.mp4)\n- [소개판 → 다음 일반판](introduction-vs-next-stage.mp4)\n- [6,617 → 17,477 레벨 비교](later-level-comparison.mp4)\n\n| 레벨 | 방식 | 사용 / 제공 이동 | 영상 |\n| --- | --- | --- | --- |\n${table}\n\n검증: 598개 배치에서 기본 상태·연승 3단계와 강화 무지개등 상태의 1,196개 경로 재생, 전체 테스트 1,352개 통과, 타입 검사와 웹 빌드 통과. 임의 개시판 점검 결과는 random-play.json에 있습니다. 자동 경로의 수치는 사람의 승률이나 최적해를 뜻하지 않습니다.\n`);
fs.writeFileSync(out+'/index.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>신규 장애물 난이도 플레이</title><style>body{margin:24px auto;padding:0 20px;max-width:1200px;background:#12283d;color:#fff;font:16px system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:24px}video{width:100%;max-height:700px;background:#071722}h2{font-size:18px}a{color:#8bddff}</style><h1>신규 장애물 10종 · 최종 플레이</h1><p>연승 선물 3단계 · 강화 무지개등 · 추가 소모 도구 0</p><main>${info.map(c=>`<section><h2>${c.id} · ${c.name}</h2><p>${c.used} / ${c.moves}수 사용</p><video controls preload="metadata" src="${c.key}-short.mp4"></video><a href="${c.key}-full.mp4">전체 플레이</a></section>`).join('')}</main></html>`);
for(const file of files)if(!fs.existsSync(out+'/'+file))throw Error('MISSING_DELIVERY_FILE:'+file);
const zip=path.resolve(out+'.zip');fs.rmSync(zip,{force:true});execFileSync('/usr/bin/zip',['-q',zip,...files],{cwd:out,stdio:'inherit'});execFileSync('/usr/bin/unzip',['-tq',zip],{stdio:'inherit'});
console.log(JSON.stringify({zip,files:files.length,captures:rows.length,bytes:fs.statSync(zip).size}));

import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const base='output/verification/foundry-batch1',delivery='output/deliveries/garden-foundry-first-10-20261126';
fs.mkdirSync(delivery,{recursive:true});
const rows=[['spinner',1901,'도토리 팽이'],['marbles',2001,'구슬 분배기'],['balloon',2201,'풍선 바구니'],['domino',2401,'도자기 도미노'],['sand',2601,'모래성 받침'],['post',2801,'우편 분류기'],['cart',3001,'꿀 운반 수레'],['bridge',3201,'접이식 나무다리'],['cannon',3401,'나침반 대포'],['press',3601,'낙엽 압축기']];
const verified=JSON.parse(fs.readFileSync(base+'/video-verification.json','utf8'));if(verified.length!==10||verified.some(v=>!v.acceptedAndHashMatched))throw Error('UNVERIFIED_VIDEO');
const files=[];
for(const [i,[kind,level,name]]of rows.entries()){
 const source=`${base}/videos/${kind}.mp4`,raw=`${base}/videos/${kind}.webm`;
 if(fs.statSync(source).mtimeMs<fs.statSync(raw).mtimeMs)throw Error('STALE_VIDEO:'+kind);
 const metadata=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height,r_frame_rate','-show_entries','format=duration','-of','json',source],{encoding:'utf8'}));
 if(metadata.streams[0].width!==430||metadata.streams[0].height!==900)throw Error('VIDEO_SIZE');
 const filename=`${String(i+1).padStart(2,'0')}-${level}-${kind}.mp4`;fs.copyFileSync(source,delivery+'/'+filename);
 files.push({kind,level,name,filename,duration:Number(metadata.format.duration),sha256:createHash('sha256').update(fs.readFileSync(source)).digest('hex')});
}
fs.copyFileSync(base+'/first-10-gameplay.mp4',delivery+'/first-10-gameplay.mp4');
const report={date:'2026-11-26',engine:'1.36.0',implementedConcepts:10,remainingPlannedConcepts:31,runtimeImages:130,certifiedNoInventoryProfiles:170,
 verification:{allPublishedOpeningsAndMoveBudgets:20000,fullSuiteBeforeFinalRefinements:1324,finalFocusedChecks:54,typecheck:true,clientBuild:true,videosMatchCurrentEngineAndPublishedBoards:true},
 capture:{renderer:'Production CascadeBoard and PlayHud',input:'Real mouse drags, taps and hammer button',environment:'Local browser; no account API mutations',frameSize:'430x900',fps:60,javaScriptErrorsDuringRecording:0,hammerModes:['spinner','sand','cannon','press']},files,recordedGames:verified};
fs.writeFileSync(delivery+'/verification.json',JSON.stringify(report,null,2));
fs.writeFileSync(delivery+'/README.md',`# 새 정원 장애물 첫 10종\n\n2026-11-26 · 엔진 1.36.0\n\nfirst-10-gameplay.mp4는 약 2분 분량의 모음 영상입니다. 각 개별 영상은 7~21초 정도이며, 실제 게임 엔진과 인게임 CascadeBoard/PlayHud를 사용했습니다. 드래그·탭·망치 버튼을 직접 입력한 녹화입니다. 팽이·모래성·대포·압축기는 동작을 분명히 보여 주기 위해 망치도 사용했습니다.\n\n| 영상 | 도입 레벨 | 방식 |\n|---|---:|---|\n${files.map(f=>`| ${f.filename} | ${f.level} | ${f.name} |`).join('\n')}\n\n새 이미지 130개에 손상 단계, 재질별 파편, 비행체가 포함되어 있습니다. 일반 매치와 아이템 강타를 구분하고, 비행체가 도착한 후 대상이 손상됩니다.\n\n170개 배치의 무구매 승리 입력과 2만 스테이지의 시작 배치·이동 예산 검사를 확인했습니다. 최종 보완 검사 54개와 타입 검사·클라이언트 빌드가 통과했습니다. 41종 중 나머지 31종은 다음 묶음 작업 대상입니다.\n\n검증 상세와 파일 해시는 verification.json에 있습니다.\n`);
const names=['README.md','verification.json','first-10-gameplay.mp4',...files.map(f=>f.filename)];
const zip=path.resolve('output/deliveries/garden-foundry-first-10-videos.zip');fs.rmSync(zip,{force:true});
execFileSync('zip',['-q',zip,...names],{cwd:delivery});
console.log(JSON.stringify({directory:path.resolve(delivery),zip,megabytes:Math.round(fs.statSync(zip).size/1048576*10)/10,clips:files.length}));

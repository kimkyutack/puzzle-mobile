import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const cli='/Users/kimkyutack/.codex/skills/playwright/scripts/playwright_cli.sh';
const out='output/verification/obstacle-fill-20261127';
const run=(...args)=>execFileSync(cli,['-s=fill',...args],{encoding:'utf8',timeout:90000,maxBuffer:8*1024*1024});
const parse=s=>JSON.parse(s.match(/### Result\s*\n([\s\S]*?)(?:\n### |$)/)?.[1]??'null');
const cases=[['landmark-v4','8003-powered',99],['landmark-v4','8203-powered',99],['craft-v3','6603-powered',5],['craft-v3','7403-powered',5],['landmark-v4','7803-powered',0],['landmark-v4','9403-powered',0],['landmark-v4','9603-powered',5],['waterworks-v2','3803-powered',0],['foundry-pressure-v2','2202-powered',0]];
const reports=[];
for(const [set,key,budget]of cases){
 run('goto',`http://127.0.0.1:5178/@fs/Users/kimkyutack/Desktop/puzzle-mobile/tools/foundry-pressure-fixture.html?set=${set}&case=${key}`);
 run('run-code',`async(page)=>{await page.waitForFunction(()=>window.pressureQA?.info().ready&&document.querySelector('.board canvas'),null,{timeout:60000});await page.waitForTimeout(500);await page.screenshot({path:'${out}/${key}-initial.png'});return {ready:true};}`);
 if(key==='8003-powered')run('video-start',`${out}/bell-gameplay.webm`,'--size=430x900','--fps=60');
 let info;
 for(let n=0;n<budget;n+=3){
  info=parse(run('run-code',`async(page)=>{
   const errors=[];const handler=e=>errors.push(e.message);page.on('pageerror',handler);
   const point=async at=>{const g=await page.locator('.board').evaluate(el=>JSON.parse(el.dataset.boardGeometry)),b=await page.locator('.board').boundingBox();return {x:b.x+(g.face.x+(at%9+.5)*g.cell)*b.width/g.width,y:b.y+(g.face.y+(Math.floor(at/9)+.5)*g.cell)*b.height/g.height};};
   for(let i=0;i<${Math.min(3,budget-n)};i++){
    await page.waitForFunction(()=>window.pressureQA.info().ready,null,{timeout:45000});
    const q=await page.evaluate(()=>{const q=window.pressureQA.info();return {steps:q.steps,status:q.status,next:q.next};});
    if(q.status!=='playing'||!q.next)break;
    const a=q.next;if(a.type==='swap'){const f=await point(a.from),t=await point(a.to);await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(t.x,t.y,{steps:10});await page.mouse.up();}else if(a.type==='tap'){const p=await point(a.at);await page.mouse.click(p.x,p.y);}else throw Error('UNEXPECTED_BOOSTER');
    await page.waitForFunction(n=>window.pressureQA.info().steps>n,q.steps,{timeout:5000});await page.waitForFunction(()=>window.pressureQA.info().ready,null,{timeout:45000});
   }
   page.off('pageerror',handler);if(errors.length)throw Error(errors.join('|'));
   return await page.evaluate(()=>{const q=window.pressureQA.info();return {steps:q.steps,status:q.status,hash:q.hash,expectedHash:q.expectedHash};});
  }`));
  console.log(key,info);
  if(info.status!=='playing')break;
 }
 if(budget===99&&(info?.status!=='won'||info.hash!==info.expectedHash))throw Error('REPLAY_MISMATCH:'+key);
 run('run-code',`async(page)=>{await page.screenshot({path:'${out}/${key}-after-hits.png'});return {saved:true};}`);
 if(key==='8003-powered')fs.writeFileSync(`${out}/bell-recording.txt`,run('video-stop'));
 reports.push({set,key,scope:budget===99?'complete replay':budget===0?'initial render':'hit and state transition',...info});fs.writeFileSync(`${out}/browser-checks.json`,JSON.stringify(reports,null,2));
}

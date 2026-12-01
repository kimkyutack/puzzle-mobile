import {execFileSync} from 'node:child_process';import fs from 'node:fs';
const cli='/Users/kimkyutack/.codex/skills/playwright/scripts/playwright_cli.sh',out='output/playwright/rainbow-fallback';fs.mkdirSync(out,{recursive:true});
const run=(...args)=>execFileSync(cli,['-s=rainbow-fallback',...args],{encoding:'utf8',timeout:90000,maxBuffer:8*1024*1024});
run('resize','430','900');
for(const key of ['before','after']){
 run('goto',`http://127.0.0.1:5177/@fs/Users/kimkyutack/Desktop/puzzle-mobile/tools/foundry-pressure-fixture.html?set=rainbow-fallback&case=${key}`);
 run('run-code','async(page)=>{await page.waitForFunction(()=>window.pressureQA?.info().ready&&document.querySelector(".board canvas"));return true;}');
 run('video-start',`${out}/${key}.webm`,'--size=430x900','--fps=60');
 try{const result=run('run-code',`async(page)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.waitForTimeout(600);
  const a=await page.evaluate(()=>window.pressureQA.info().next),b=await page.locator('.board').boundingBox(),g=await page.locator('.board').evaluate(el=>JSON.parse(el.dataset.boardGeometry));
  const p=at=>({x:b.x+(g.face.x+(at%9+.5)*g.cell)*b.width/g.width,y:b.y+(g.face.y+(Math.floor(at/9)+.5)*g.cell)*b.height/g.height}),f=p(a.from),t=p(a.to);
  await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(t.x,t.y,{steps:10});await page.mouse.up();
  await page.waitForFunction(()=>window.pressureQA.info().steps===1);await page.waitForFunction(()=>window.pressureQA.info().ready,null,{timeout:45000});await page.waitForTimeout(1200);
  await page.screenshot({path:${JSON.stringify(out+'/'+key+'-end.png')}});const info=await page.evaluate(()=>window.pressureQA.info());if(info.hash!==info.expectedHash||errors.length)throw Error('BROWSER_REPLAY_MISMATCH:'+errors.join(','));return info;
 }`);fs.writeFileSync(`${out}/${key}-trace.txt`,result);}finally{run('video-stop');}
}

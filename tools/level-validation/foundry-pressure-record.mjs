import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const cli='/Users/kimkyutack/.codex/skills/playwright/scripts/playwright_cli.sh';
const out='output/playwright/foundry-pressure-v2';fs.mkdirSync(out,{recursive:true});
const run=(...args)=>execFileSync(cli,['-s=foundry',...args],{encoding:'utf8',timeout:90000,maxBuffer:32*1024*1024});
const result=text=>{const match=text.match(/### Result\s*\n([\s\S]*?)(?:\n### |$)/);if(!match)throw Error(text);return JSON.parse(match[1]);};
const cases=JSON.parse(fs.readFileSync('output/verification/foundry-pressure-v2/cases.json','utf8'));
const requested=process.argv.slice(2);
run('resize','430','900');
for(const row of cases){
 if(requested.length?!requested.includes(row.key):!row.powered||row.key==='1901-powered'||row.key==='3201-powered')continue;
 if(fs.existsSync(`${out}/${row.key}-verified.json`)&&JSON.parse(fs.readFileSync(`${out}/${row.key}-verified.json`)).hash===row.expectedHash)continue;
 run('goto',`http://127.0.0.1:5177/@fs/Users/kimkyutack/Desktop/puzzle-mobile/tools/foundry-pressure-fixture.html?case=${row.key}`);
 run('run-code','async(page)=>{await page.waitForFunction(()=>window.pressureQA?.info().ready&&document.querySelector(".board canvas"),null,{timeout:60000});await page.waitForTimeout(500);return {ready:true};}');
 run('video-start',`${out}/${row.key}.webm`,'--size=430x900','--fps=60');
 const chunks=[];let final;
 try{
  for(let offset=0;offset<row.actions.length;offset+=5){
   const code=`async(page)=>{
    const errors=[];const onError=e=>errors.push(e.message);page.on('pageerror',onError);
    const points=async at=>{const g=await page.locator('.board').evaluate(el=>JSON.parse(el.dataset.boardGeometry)),b=await page.locator('.board').boundingBox();return {x:b.x+(g.face.x+(at%9+.5)*g.cell)*b.width/g.width,y:b.y+(g.face.y+(Math.floor(at/9)+.5)*g.cell)*b.height/g.height};};
    for(let n=0;n<5;n++){
     await page.waitForFunction(()=>window.pressureQA.info().ready,null,{timeout:45000});
     const q=await page.evaluate(()=>{const q=window.pressureQA.info();return {steps:q.steps,status:q.status,next:q.next};});
     if(q.status!=='playing'||!q.next)break;
     const a=q.next;
     if(a.type==='swap'){const f=await points(a.from),t=await points(a.to);await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(t.x,t.y,{steps:10});await page.mouse.up();}
     else if(a.type==='tap'){const p=await points(a.at);await page.mouse.click(p.x,p.y);}else throw Error('UNAUTHORIZED_INVENTORY_INPUT');
     await page.waitForFunction(n=>window.pressureQA.info().steps>n,q.steps,{timeout:5000});
     await page.waitForFunction(()=>window.pressureQA.info().ready,null,{timeout:45000});await page.waitForTimeout(120);
    }
    page.off('pageerror',onError);if(errors.length)throw Error(errors.join(' | '));
    return await page.evaluate(()=>{const q=window.pressureQA.info();return {steps:q.steps,status:q.status,hash:q.hash,expectedHash:q.expectedHash,trace:q.trace};});
   }`;
   final=result(run('run-code',code));chunks.push({steps:final.steps,recordedAt:new Date().toISOString()});console.log(row.key,final.steps+'/'+row.actions.length,final.status);
  }
  run('run-code',`async(page)=>{await page.waitForTimeout(900);await page.screenshot({path:${JSON.stringify(out+'/'+row.key+'-end.png')}});return {saved:true};}`);
  if(final.status!=='won'||final.hash!==row.expectedHash||final.steps!==row.actions.length)throw Error('RECORDING_REPLAY_MISMATCH:'+row.key);
  fs.writeFileSync(`${out}/${row.key}-verified.json`,JSON.stringify({...final,chunks,engine:row.level.engineVersion,level:row.level.id,startingPowers:row.gifts,noPurchasedTools:true},null,2));
 }finally{fs.writeFileSync(`${out}/${row.key}-record.txt`,run('video-stop'));}
}

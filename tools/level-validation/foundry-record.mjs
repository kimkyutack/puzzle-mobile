import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const cli='/Users/kimkyutack/.codex/skills/playwright/scripts/playwright_cli.sh';
const out='output/verification/foundry-batch1/videos';fs.mkdirSync(out,{recursive:true});
const run=(...args)=>execFileSync(cli,['-s=foundry',...args],{encoding:'utf8',timeout:90000});
const only=process.argv[2],requested=only==='--all'?undefined:only==='--changed'?JSON.parse(fs.readFileSync('output/verification/foundry-batch1/changed-captures.json','utf8')):only?[only]:undefined;
const modes=['spinner','marbles','balloon','domino','sand','post','cart','bridge','cannon','press'];
run('resize','430','900');
for(const kind of modes){
 if(requested&&!requested.includes(kind))continue;
 if(!only&&fs.existsSync(`${out}/${kind}.webm`))continue;
 if(only)fs.rmSync(`${out}/${kind}.webm`,{force:true});
 run('goto',`http://127.0.0.1:5177/@fs/Users/kimkyutack/Desktop/puzzle-mobile/tools/foundry-batch1-fixture.html?kind=${kind}`);
 run('run-code','async(page)=>{await page.waitForFunction(()=>window.foundryQA?.info().ready&&document.querySelector(".board canvas"));await page.waitForTimeout(550);}');
 run('video-start',`${out}/${kind}.webm`,'--size=430x900','--fps=60');
 const code=`async(page)=>{
 const kind=${JSON.stringify(kind)},log=[],errors=[];const onError=e=>errors.push(e.message);page.on('pageerror',onError);
 async function ready(){await page.waitForFunction(()=>window.foundryQA.info().ready,null,{timeout:30000});}
 async function point(at){const g=await page.locator('.board').evaluate(el=>JSON.parse(el.dataset.boardGeometry)),b=await page.locator('.board').boundingBox();return {x:b.x+(g.face.x+(at%9+.5)*g.cell)*b.width/g.width,y:b.y+(g.face.y+(Math.floor(at/9)+.5)*g.cell)*b.height/g.height};}
 async function input(a){
  await ready();const prior=await page.evaluate(()=>window.foundryQA.info().steps);
  if(a.type==='booster'){await page.getByRole('button',{name:'망치',exact:true}).click();const p=await point(a.at);await page.mouse.click(p.x,p.y);}
  else if(a.type==='swap'){const f=await point(a.from),t=await point(a.to);await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(t.x,t.y,{steps:10});await page.mouse.up();}
  else {const p=await point(a.at);await page.mouse.click(p.x,p.y);}
  await page.waitForFunction(n=>window.foundryQA.info().steps>n,prior,{timeout:5000});await ready();await page.waitForTimeout(180);
  log.push(await page.evaluate(()=>{const q=window.foundryQA.info();return {steps:q.steps,status:q.state.status,trace:q.trace.at(-1)};}));
 }
 const custom=['spinner','sand','cannon','press'].includes(kind);
 if(custom){
  for(let i=0;i<(kind==='press'?3:1);i++){
   const at=await page.evaluate(k=>Object.values(window.foundryQA.info().state.obstacles).find(o=>o.kind===({spinner:'acorn-spinner',sand:'sand-support',cannon:'compass-cannon',press:'leaf-press'}[k]))?.anchor,kind);
   if(at===undefined)break;await input({type:'booster',item:'hammer',at});
  }
 }
 for(let i=0;i<(custom?2:kind==='balloon'?6:kind==='bridge'?3:kind==='spinner'?3:kind==='domino'?3:kind==='marbles'?3:kind==='post'?3:4);i++){
  const a=await page.evaluate(custom=>custom?window.foundryQA.best():window.foundryQA.info().next,custom);if(!a)break;
  const status=await page.evaluate(()=>window.foundryQA.info().state.status);if(status!=='playing')break;await input(a);
 }
 await page.waitForTimeout(600);await page.screenshot({path:${JSON.stringify(out+'/'+kind+'-end.png')}});page.off('pageerror',onError);if(errors.length)throw Error(errors.join(' | '));return log;
 }`;
 try{const result=run('run-code',code);fs.writeFileSync(`${out}/${kind}-trace.txt`,result);}
 finally{fs.writeFileSync(`${out}/${kind}-record.txt`,run('video-stop'));}
 console.log('RECORDED',kind);
}

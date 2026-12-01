import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const cli='/Users/kimkyutack/.codex/skills/playwright/scripts/playwright_cli.sh',out='output/verification/social-latency-v3';
const run=(...args)=>execFileSync(cli,['-s=social3',...args],{encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024});
const parse=s=>JSON.parse(s.match(/### Result\s*\n([\s\S]*?)(?:\n### |$)/)?.[1]??'null');
const reports=[];
for(const scenario of ['accept','heart']){
 const result=parse(run('run-code',`async(page)=>{
  await page.goto('http://127.0.0.1:5209/@fs/Users/kimkyutack/Desktop/puzzle-mobile/tools/friends-latency-fixture.html?case=${scenario}');
  await page.getByRole('button',{name:'수락',exact:true}).waitFor({timeout:60000});
  ${scenario==='heart'?"await page.getByRole('tab',{name:'하트',exact:true}).click();":''}
  await page.evaluate(()=>window.friendsLatencyQA.clear());
  await page.getByRole('button',{name:'${scenario==='accept'?'수락':'친구에게 하트 요청'}',exact:true}).click();
  ${scenario==='accept'?"await page.getByRole('heading',{name:'내 친구 2',exact:true}).waitFor();":"await page.getByRole('button',{name:/다음 요청/}).waitFor();if(!await page.getByRole('button',{name:/다음 요청/}).isDisabled())throw Error('COOLDOWN_NOT_APPLIED');"}
  const stats=await page.evaluate(()=>window.friendsLatencyQA.snapshot());
  if(stats.calls.filter(c=>c.path==='/friends').length!==1||stats.calls.some(c=>c.path==='/me')||stats.pending!==1)throw Error('DUPLICATE_OR_BLOCKING_REFRESH:'+JSON.stringify(stats));
  await page.screenshot({path:'${out}/friends-${scenario}-before-background.png'});
  return {scenario:'${scenario}',...stats,acknowledgedBeforeSlowSnapshot:true};
 }`));reports.push(result);console.log(result);
}
fs.writeFileSync(out+'/browser-checks.json',JSON.stringify({environment:'Actual FriendsMenu in Chrome with local mock API; 1.2s mutation and 2.5s background snapshot delay; no production requests',checks:reports},null,2));

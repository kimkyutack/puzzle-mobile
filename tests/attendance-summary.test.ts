import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeEach,describe,expect,it} from 'vitest';
import AttendancePanel from '../apps/client/src/AttendancePanel';
import {attendanceProgress} from '../apps/api/src/attendance';
import {setLocale} from '../apps/client/src/i18n';

function calendar(claims:string[],today:number,working=false){
 const attendance=attendanceProgress(claims,today);
 const html=renderToStaticMarkup(createElement(AttendancePanel,{
  daily:{available:!claims.includes(String(today)),coins:200,nextReset:0},
  attendance,working,onClaim:()=>{},
 }));
 return html;
}

describe('attendance calendar claim action',()=>{
 beforeEach(()=>setLocale('ko'));
 it('keeps rewards in the seven calendar slots without a duplicate summary',()=>{
  const html=calendar(['1','2','3','4','5','6'],7);
  expect(html.match(/aria-label="코인 200"/g)).toHaveLength(7);
  expect(html).toContain('망치');
  expect(html).not.toContain('오늘 받을 선물');
  expect(html.match(/<button/g)).toHaveLength(1);
 });
 it('highlights only the currently claimable date',()=>{
  const html=calendar(['1','2','3','4','5','6'],7);
  expect(html.match(/aria-current="date"/g)).toHaveLength(1);
  expect(html).toMatch(/data-day="7"[^>]+aria-current="date"/);
  expect(html).toContain('선물 받기');
 });
 it('replaces the highlight with a claimed check and disables the button',()=>{
  const html=calendar(['1','2','3','4','5','6','7'],7);
  expect(html).not.toContain('aria-current="date"');
  expect(html.match(/class="attendance-calendar-check"/g)).toHaveLength(7);
  expect(html).toContain('오늘 출석 완료');
  expect(html).toContain('disabled');
 });
 it('highlights day one on a new cycle and blocks repeated claims while pending',()=>{
  const claims=['1','2','3','4','5','6','7'];
  expect(calendar(claims,8)).toMatch(/data-day="1"[^>]+aria-current="date"/);
  expect(calendar(claims,8,true)).toContain('disabled');
 });
});

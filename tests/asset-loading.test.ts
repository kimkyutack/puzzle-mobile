import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {webcrypto} from 'node:crypto';
import {AssetLoadingSession,VerifiedImageLoader,loadInBatches} from '../apps/client/src/asset-loading';
const png=new TextEncoder().encode('verified image bytes');
const hash=async(bytes:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await webcrypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
let imageFailures=0;
class ImageStub {
 complete=false;naturalWidth=0;onload:(()=>void)|null=null;onerror:(()=>void)|null=null;
 decode=vi.fn(()=>new Promise<void>(()=>{}));
 set src(value:string){if(!value)return;queueMicrotask(()=>{if(imageFailures-->0){this.onerror?.();return;}this.complete=true;this.naturalWidth=128;this.onload?.();});}
}
beforeEach(()=>{imageFailures=0;vi.stubGlobal('Image',ImageStub);vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('fetch',vi.fn(async()=>new Response(png)));});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.restoreAllMocks();});
describe('bounded startup image loading',()=>{
 it('times out a pending operation, aborts it and reports the phase and file',async()=>{
  vi.useFakeTimers();const session=new AssetLoadingSession();let aborted=false;
  const job=session.retry('/assets/frame.png?private=removed',attempt=>session.step('image-fetch','/assets/frame.png?private=removed',signal=>{signal.addEventListener('abort',()=>aborted=true);return new Promise(()=>{});},20,attempt));
  const assertion=expect(job).rejects.toMatchObject({phase:'image-fetch',file:'frame.png',reason:'timeout'});
  await vi.runAllTimersAsync();await assertion;
  expect(aborted).toBe(true);expect(session.pending.size).toBe(0);expect(session.history.filter(e=>e.type==='retry').map(e=>e.attempt)).toEqual([2,3]);
 });
 it('does not reopen web CacheStorage on native and does not wait for decode()',async()=>{
  const open=vi.fn(()=>new Promise<Cache>(()=>{}));vi.stubGlobal('caches',{open});
  const loader=new VerifiedImageLoader(new AssetLoadingSession(),true,'cache');
  const result=await loader.verified('/frame.png',await hash(png));
  expect(result.image.naturalWidth).toBe(128);expect(open).not.toHaveBeenCalled();expect((result.image as unknown as ImageStub).decode).not.toHaveBeenCalled();URL.revokeObjectURL(result.url);
 });
 it('retries a failed image using a fresh load and preserves integrity checking',async()=>{
  imageFailures=1;const session=new AssetLoadingSession(),loader=new VerifiedImageLoader(session,true,'cache');
  const result=await loader.verified('/frame.png',await hash(png));
  expect(fetch).toHaveBeenCalledTimes(2);expect(session.history.some(e=>e.type==='retry'&&e.phase==='image-load')).toBe(true);URL.revokeObjectURL(result.url);
 });
 it('never accepts a corrupted image after exhausting retries',async()=>{
  const loader=new VerifiedImageLoader(new AssetLoadingSession(),true,'cache');
  await expect(loader.verified('/frame.png','wrong-hash')).rejects.toMatchObject({reason:'hash-mismatch'});expect(fetch).toHaveBeenCalledTimes(3);
 });
 it('disables a hung optional cache write and allows later startup work',async()=>{
  vi.useFakeTimers();const put=vi.fn(()=>new Promise<void>(()=>{}));vi.stubGlobal('caches',{open:vi.fn(async()=>({put}))});
  const session=new AssetLoadingSession(),loader=new VerifiedImageLoader(session,false,'cache');
  const first=loader.optionalCache('cache-write','frame.png',c=>c.put('/frame.png',new Response(png)));
  await vi.runAllTimersAsync();expect(await first).toBeNull();
  expect(await loader.optionalCache('cache-write','next.png',c=>c.put('/next.png',new Response(png)))).toBeNull();expect(put).toHaveBeenCalledTimes(1);
  expect(session.history.some(e=>e.type==='skipped'&&e.file==='frame.png')).toBe(true);
 });
 it('bounds response body reads as well as fetching headers',async()=>{
  vi.useFakeTimers();vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,arrayBuffer:()=>new Promise(()=>{}),headers:new Headers()})));
  const loader=new VerifiedImageLoader(new AssetLoadingSession(),true,'cache',20);
  const assertion=expect(loader.response('/asset-manifest.json')).rejects.toMatchObject({phase:'manifest',reason:'timeout'});
  await vi.runAllTimersAsync();await assertion;expect(fetch).toHaveBeenCalledTimes(3);
 });
 it('limits simultaneous image work and does not enqueue more after failure',async()=>{
  let active=0,maximum=0,started=0;await loadInBatches(Array(20).fill(0),async()=>{maximum=Math.max(maximum,++active);await Promise.resolve();active--;},3);expect(maximum).toBe(3);
  await expect(loadInBatches(Array(20).fill(0),async()=>{started++;throw Error('fail');},3)).rejects.toThrow('fail');expect(started).toBe(3);
 });
 it('cancels pending work without starting more retries',async()=>{
  const session=new AssetLoadingSession();const job=session.retry('a.png',attempt=>session.step('image-fetch','a.png',()=>new Promise(()=>{}),1000,attempt));
  const assertion=expect(job).rejects.toMatchObject({reason:'cancelled'});session.cancel();await assertion;expect(session.history.some(e=>e.type==='retry')).toBe(false);
 });
});

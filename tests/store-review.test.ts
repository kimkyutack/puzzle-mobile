import {describe,expect,it,vi} from 'vitest';
import {createStoreReviewRequester} from '../apps/client/src/platform/store-review';

function fixture(){
 let saved:string|null=null;
 const services={available:()=>true,read:vi.fn(async()=>saved),remember:vi.fn(async()=>{saved='requested';}),request:vi.fn(async()=>{})};
 return {services,request:createStoreReviewRequester(services)};
}

describe('one-time store review after completing level 10',()=>{
 it('waits until level 10 has been completed, not merely unlocked',async()=>{
  const f=fixture();
  for(const level of [1,9,10,NaN,11.5])await f.request(level);
  expect(f.services.read).not.toHaveBeenCalled();
  await f.request(11);
  expect(f.services.request).toHaveBeenCalledOnce();
 });
 it('persists before the request and never repeats across reloads or higher levels',async()=>{
  const f=fixture();
  f.services.request.mockImplementation(async()=>{expect(await f.services.read()).toBe('requested');});
  await Promise.all([f.request(11),f.request(11)]);
  await f.request(12);
  await createStoreReviewRequester(f.services)(100);
  expect(f.services.request).toHaveBeenCalledOnce();
 });
 it('consumes the single attempt even if the store suppresses or rejects it',async()=>{
  const f=fixture();f.services.request.mockRejectedValueOnce(Error('store unavailable'));
  await expect(f.request(11)).resolves.toBeUndefined();
  await createStoreReviewRequester(f.services)(12);
  expect(f.services.request).toHaveBeenCalledOnce();
 });
 it('does not consume the attempt on web or before the UI is ready',async()=>{
  const f=fixture();f.services.available=()=>false;await f.request(11);
  f.services.available=()=>true;await f.request(11,()=>false);
  expect(f.services.remember).not.toHaveBeenCalled();
  await f.request(11);expect(f.services.request).toHaveBeenCalledOnce();
 });
 it('cancels a delayed request if another screen opens while reading storage',async()=>{
  const f=fixture();let ready=true;
  f.services.read.mockImplementationOnce(async()=>{ready=false;return null;});
  await f.request(11,()=>ready);
  expect(f.services.remember).not.toHaveBeenCalled();
  await f.request(11);expect(f.services.request).toHaveBeenCalledOnce();
 });
 it('does not show a request when the once-only record cannot be saved',async()=>{
  const f=fixture();f.services.remember.mockRejectedValueOnce(Error('storage unavailable'));
  await expect(f.request(11)).resolves.toBeUndefined();
  expect(f.services.request).not.toHaveBeenCalled();
 });
});

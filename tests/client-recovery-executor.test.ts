import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {applyAction,createGame,legalActions,stateHash} from '@garden/core';
import {getLevel} from '@garden/content';
import type {Action,Run} from '@garden/contracts';
import {reconcileCachedRun,reconcileCachedRunCooperatively,type CachedRun} from '../apps/client/src/recovery';
import {createRecoveryExecutor,reconcileLiveRun} from '../apps/client/src/recovery-executor';

interface Job {id:number;latestRun:Run;saved:CachedRun|null;acknowledgedBatchRun?:Run}
class WorkerStub {
 static instance:WorkerStub;
 onmessage:((event:MessageEvent)=>void)|null=null;
 onerror:((event:{preventDefault:()=>void})=>void)|null=null;
 onmessageerror:(()=>void)|null=null;
 jobs:Job[]=[];terminate=vi.fn();
 constructor(){WorkerStub.instance=this;}
 postMessage(job:Job){this.jobs.push(structuredClone(job));}
 complete(index=0){const job=this.jobs[index]!;this.onmessage?.({data:{id:job.id,result:reconcileCachedRun(job.latestRun,job.saved,job.acknowledgedBatchRun)}} as MessageEvent);}
}
function fixture(){
 const level=getLevel(31),run:Run={id:'run',userId:'user',level,state:createGame(level),sequence:0,status:'active',startedAt:0,expiresAt:86400000,preBoosters:[],heartSpent:true,continues:0};
 const action=legalActions(run.state)[0]!,ack={...run,state:applyAction(run.state,action).state,sequence:1};
 const tail=legalActions(ack.state)[0]!,cache:CachedRun={runId:run.id,baseSequence:0,queue:[action,tail],batch:{id:'same-command',sequence:0,actions:[action]}};
 return {run,ack,cache,tail};
}
beforeEach(()=>{
 vi.useFakeTimers();vi.stubGlobal('Worker',WorkerStub);
 vi.stubGlobal('requestAnimationFrame',(work:FrameRequestCallback)=>setTimeout(()=>work(performance.now()),16));
 vi.stubGlobal('cancelAnimationFrame',(id:number)=>clearTimeout(id));
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

describe('background save reconciliation',()=>{
 it('returns the authoritative replay without mutating the live action queue',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache}=fixture(),snapshot=structuredClone(cache);
  const pending=executor.reconcile(run,cache,ack);let done=false;void pending.then(()=>{done=true;});
  expect(done).toBe(false);expect(cache).toEqual(snapshot);
  WorkerStub.instance.complete();expect(await pending).toEqual(reconcileCachedRun(run,snapshot,ack));expect(cache).toEqual(snapshot);executor.dispose();
 });
 it('correlates replies and ignores terminated worker messages',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache}=fixture();
  const first=executor.reconcile(run,cache,ack),second=executor.reconcile(ack,null);
  WorkerStub.instance.complete(1);expect((await second).cache.queue).toEqual([]);
  const rejected=expect(first).rejects.toThrow('RUN_RECOVERY_CANCELLED');executor.dispose();await rejected;WorkerStub.instance.complete(0);
 });
 it('retries a stale replay when a new move arrives, dropping only the acknowledged prefix',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache,tail}=fixture(),commit=vi.fn();
  const operation=reconcileLiveRun(executor,()=>({latestRun:run,cache}),commit,ack),worker=WorkerStub.instance;
  const afterTail=applyAction(ack.state,tail).state,next=legalActions(afterTail)[0]!;cache.queue.push(next);
  worker.complete();await Promise.resolve();expect(commit).not.toHaveBeenCalled();expect(worker.jobs).toHaveLength(2);
  worker.complete(1);expect(await operation).toBe(true);
  const decision=commit.mock.calls[0]![0];expect(decision.cache.queue).toEqual([tail,next]);
  expect(stateHash(decision.run.state)).toBe(stateHash(applyAction(afterTail,next).state));executor.dispose();
 });
 it('rechecks a newer confirmed run instead of overwriting another device progress',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache,tail}=fixture(),commit=vi.fn();let latestRun=run;
  const operation=reconcileLiveRun(executor,()=>({latestRun,cache}),commit,ack),worker=WorkerStub.instance;
  latestRun={...ack,sequence:2,state:applyAction(ack.state,tail).state};worker.complete();await Promise.resolve();
  expect(commit).not.toHaveBeenCalled();worker.complete(1);await operation;
  expect(commit.mock.calls[0]![0]).toMatchObject({kind:'conflict',archive:{reason:'OTHER_DEVICE_PROGRESS'}});executor.dispose();
 });
 it('preserves an exit requested while reconciliation runs',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache}=fixture(),commit=vi.fn();
  const operation=reconcileLiveRun(executor,()=>({latestRun:run,cache}),commit,ack),worker=WorkerStub.instance;
  cache.abandonPending=true;worker.complete();await Promise.resolve();expect(commit).not.toHaveBeenCalled();worker.complete(1);await operation;
  expect(commit.mock.calls[0]![0].cache.abandonPending).toBe(true);executor.dispose();
 });
 it('discards recovery after an account/run switch',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache}=fixture(),commit=vi.fn();let active=true;
  const operation=reconcileLiveRun(executor,()=>active?{latestRun:run,cache}:null,commit,ack);
  active=false;WorkerStub.instance.complete();expect(await operation).toBe(false);expect(commit).not.toHaveBeenCalled();executor.dispose();
 });
 it('falls back after a paint on worker failure and retains the exact batch key',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache}=fixture();
  const pending=executor.reconcile(run,cache,ack),preventDefault=vi.fn();WorkerStub.instance.onerror?.({preventDefault});
  let done=false;void pending.then(()=>{done=true;});await vi.advanceTimersByTimeAsync(15);expect(done).toBe(false);
  await vi.advanceTimersByTimeAsync(20);expect(await pending).toEqual(reconcileCachedRun(run,cache,ack));expect(cache.batch?.id).toBe('same-command');executor.dispose();
 });
 it('recovers from a hung worker and cancels scheduled fallback when disposed',async()=>{
  const executor=createRecoveryExecutor(),{run,ack,cache}=fixture(),pending=executor.reconcile(run,cache,ack);
  await vi.advanceTimersByTimeAsync(3050);expect(await pending).toEqual(reconcileCachedRun(run,cache,ack));executor.dispose();
  const second=createRecoveryExecutor(),cancelled=second.reconcile(run,cache,ack),rejected=expect(cancelled).rejects.toThrow('RUN_RECOVERY_CANCELLED');
  WorkerStub.instance.onmessageerror?.();second.dispose();await rejected;await vi.advanceTimersByTimeAsync(50);
 });
 it('keeps each cooperative fallback move on a separate task and matches synchronous validation',async()=>{
  const {run,cache}=fixture(),yieldControl=vi.fn(async()=>{});
  const result=await reconcileCachedRunCooperatively(run,cache,undefined,yieldControl);
  expect(yieldControl).toHaveBeenCalledTimes(cache.queue.length);expect(result).toEqual(reconcileCachedRun(run,cache));
  const invalid:CachedRun={runId:run.id,baseSequence:0,queue:[{type:'continue',moves:5} as Action]};
  expect(await reconcileCachedRunCooperatively(run,invalid,undefined,yieldControl)).toEqual(reconcileCachedRun(run,invalid));
 });
});

import type {Run} from '@garden/contracts';
import {reconcileCachedRunCooperatively,type CachedRun,type RecoveryDecision} from './recovery';
import {deferredWrite} from './after-paint';

interface Input {latestRun:Run;saved:CachedRun|null;acknowledgedBatchRun?:Run}
interface Pending {input:Input;resolve:(result:RecoveryDecision)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>;fallback?:ReturnType<typeof deferredWrite>}
const cancelled=()=>new Error('RUN_RECOVERY_CANCELLED');

/** A separate worker keeps save reconciliation from queuing ahead of the player's next move. */
export function createRecoveryExecutor(){
 let worker:Worker|undefined,sequence=0,disposed=false;
 const pending=new Map<number,Pending>();
 function complete(id:number,result?:RecoveryDecision,error?:Error){
  const job=pending.get(id);if(!job)return;
  pending.delete(id);clearTimeout(job.timer);job.fallback?.cancel();
  if(result)job.resolve(result);else job.reject(error??new Error('RUN_RECOVERY_FAILED'));
 }
 function failed(){
  worker?.terminate();worker=undefined;
  for(const [id,job]of pending){
   if(job.fallback)continue;clearTimeout(job.timer);
   job.fallback=deferredWrite(()=>{
    const yieldControl=async()=>{await new Promise<void>(resolve=>setTimeout(resolve,0));if(disposed||!pending.has(id))throw cancelled();};
    void reconcileCachedRunCooperatively(job.input.latestRun,job.input.saved,job.input.acknowledgedBatchRun,yieldControl)
     .then(result=>complete(id,result),error=>complete(id,undefined,error instanceof Error?error:new Error(String(error))));
   });
   job.fallback.schedule();
  }
 }
 function startWorker(){
  try{
   worker=new Worker(new URL('./recovery-worker.ts',import.meta.url),{type:'module'});
   worker.onmessage=(event:MessageEvent<{id:number;result?:RecoveryDecision;error?:string}>)=>{
    if(!worker||pending.get(event.data.id)?.fallback)return;
    complete(event.data.id,event.data.result,event.data.error?new Error(event.data.error):undefined);
   };
   worker.onerror=event=>{event.preventDefault();failed();};worker.onmessageerror=failed;
  }catch{worker=undefined;}
 }
 return {
  reconcile(latestRun:Run,saved:CachedRun|null,acknowledgedBatchRun?:Run):Promise<RecoveryDecision>{
   if(disposed)return Promise.reject(cancelled());
   // Own the queued actions: the live cache keeps accepting moves while this job runs.
   const input:Input={latestRun,saved:saved?{...saved,queue:saved.queue.slice(),...(saved.batch?{batch:{...saved.batch,actions:saved.batch.actions.slice()}}:{})}:null,acknowledgedBatchRun};
   if(!worker&&!sequence)startWorker();
   return new Promise((resolve,reject)=>{
    const id=++sequence,job:Pending={input,resolve,reject,timer:setTimeout(failed,3000)};pending.set(id,job);
    if(!worker){failed();return;}
    try{worker.postMessage({id,...input});}catch{failed();}
   });
  },
  dispose(){
   disposed=true;worker?.terminate();worker=undefined;
   for(const [id]of pending)complete(id,undefined,cancelled());
  },
 };
}

export interface LiveRecovery {latestRun:Run;cache:CachedRun}
/** Commit only a current snapshot, synchronously with its check; new moves must never be overwritten. */
export async function reconcileLiveRun(executor:Pick<ReturnType<typeof createRecoveryExecutor>,'reconcile'>,read:()=>LiveRecovery|null,commit:(decision:RecoveryDecision)=>void,acknowledgedBatchRun?:Run):Promise<boolean>{
 for(;;){
  const live=read();if(!live)return false;
  const {latestRun,cache}=live,queue=cache.queue,length=queue.length,batch=cache.batch,base=cache.baseSequence,abandon=cache.abandonPending,finish=cache.finishPending;
  const decision=await executor.reconcile(latestRun,cache,acknowledgedBatchRun);
  const current=read();if(!current)return false;
  if(current.latestRun!==latestRun||current.cache!==cache||cache.queue!==queue||queue.length!==length||cache.batch!==batch||cache.baseSequence!==base||cache.abandonPending!==abandon||cache.finishPending!==finish)continue;
  commit(decision);return true;
 }
}

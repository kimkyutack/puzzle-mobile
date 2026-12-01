import type {Run} from '@garden/contracts';
import {reconcileCachedRun,type CachedRun} from './recovery';

self.onmessage=(event:MessageEvent<{id:number;latestRun:Run;saved:CachedRun|null;acknowledgedBatchRun?:Run}>)=>{
 const {id,latestRun,saved,acknowledgedBatchRun}=event.data;
 try{self.postMessage({id,result:reconcileCachedRun(latestRun,saved,acknowledgedBatchRun)});}
 catch(error){self.postMessage({id,error:error instanceof Error?error.message:'RUN_RECOVERY_FAILED'});}
};

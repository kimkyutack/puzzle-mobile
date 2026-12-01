/** Bounded startup work. Diagnostics contain artwork paths only, never account data. */
export interface LoadingStep {phase:string;file:string;attempt:number}
interface LoadingEvent extends LoadingStep {type:'start'|'retry'|'failed'|'skipped'|'complete';reason?:string}
export class AssetLoadingError extends Error {
 constructor(public phase:string,public file:string,public reason:string){super(`리소스를 준비하지 못했어요. 다시 시도해 주세요. [${phase}: ${file}]`);}
}
const safeFile=(file:string)=>file.split('?')[0]!.split('/').at(-1)!.slice(0,140);
export class AssetLoadingSession {
 readonly pending=new Map<number,LoadingStep>();
 readonly history:LoadingEvent[]=[];
 private serial=0;
 private controller=new AbortController();
 constructor(){
  if(typeof window!=='undefined')(window as unknown as {gardenLoadingDiagnostics:unknown}).gardenLoadingDiagnostics=this;
 }
 get signal(){return this.controller.signal;}
 emit(type:LoadingEvent['type'],phase:string,file:string,attempt=1,reason?:string){
  const event:LoadingEvent={type,phase,file:safeFile(file),attempt,...(reason?{reason}:{} )};
  this.history.push(event);if(this.history.length>64)this.history.shift();
  if(type!=='start'&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('garden:startup-step',{detail:event}));
 }
 async step<T>(phase:string,file:string,work:(signal:AbortSignal)=>Promise<T>,timeout=8000,attempt=1):Promise<T>{
  const id=++this.serial,controller=new AbortController();this.pending.set(id,{phase,file:safeFile(file),attempt});this.emit('start',phase,file,attempt);
  return new Promise<T>((resolve,reject)=>{
   let settled=false;
   const finish=(error:unknown,value?:T)=>{
    if(settled)return;settled=true;clearTimeout(timer);this.signal.removeEventListener('abort',cancel);this.pending.delete(id);
    if(error){controller.abort();reject(error);}else resolve(value as T);
   };
   const cancel=()=>finish(new AssetLoadingError(phase,safeFile(file),'cancelled'));
   const timer=setTimeout(()=>finish(new AssetLoadingError(phase,safeFile(file),'timeout')),timeout);
   this.signal.addEventListener('abort',cancel,{once:true});
   if(this.signal.aborted){cancel();return;}
   Promise.resolve().then(()=>work(controller.signal)).then(value=>finish(null,value),error=>finish(error instanceof AssetLoadingError?error:new AssetLoadingError(phase,safeFile(file),'failed')));
  });
 }
 async retry<T>(file:string,work:(attempt:number)=>Promise<T>,attempts=3):Promise<T>{
  for(let attempt=1;;attempt++){
   try{return await work(attempt);}catch(error){
    const failure=error instanceof AssetLoadingError?error:new AssetLoadingError('image',safeFile(file),'failed');
    if(this.signal.aborted||attempt>=attempts){this.emit('failed',failure.phase,file,attempt,failure.reason);throw failure;}
    this.emit('retry',failure.phase,file,attempt+1,failure.reason);
   }
  }
 }
 cancel(){this.controller.abort();}
}

/** Preserve browser cache fallback; native artwork already lives in the signed app bundle. */
export class VerifiedImageLoader {
 private cache:Promise<Cache|null>|undefined;
 private cacheDisabled=false;
 constructor(readonly session:AssetLoadingSession,private native:boolean,private cacheName:string,private milliseconds=8000){}
 async optionalCache<T>(phase:string,file:string,work:(cache:Cache)=>Promise<T>):Promise<T|null>{
  if(this.native||this.cacheDisabled||typeof caches==='undefined')return null;
  this.cache??=this.session.step('cache-open',this.cacheName,()=>caches.open(this.cacheName),1500).catch(()=>{this.cacheDisabled=true;this.session.emit('skipped','cache-open',this.cacheName,1,'cache-unavailable');return null;});
  const cache=await this.cache;if(!cache||this.cacheDisabled)return null;
  try{return await this.session.step(phase,file,()=>work(cache),1500);}catch{
   this.cacheDisabled=true;this.session.emit('skipped',phase,file,1,'cache-unavailable');return null;
  }
 }
 async response(path:string):Promise<Response>{
  return this.session.retry(path,attempt=>this.session.step('manifest',path,async signal=>{
   try{const response=await fetch(path,{cache:'no-cache',signal});if(!response.ok)throw Error('http');return new Response(await response.arrayBuffer(),{headers:response.headers});}catch(error){
    if(signal.aborted)throw error;
    const cached=await this.optionalCache('cache-read','garden-verified-manifest',cache=>cache.match('garden-verified-manifest'));
    if(cached?.ok)return new Response(await cached.arrayBuffer(),{headers:cached.headers});throw error;
   }
  },this.milliseconds,attempt));
 }
 async image(url:string,file=url,attempt=1):Promise<HTMLImageElement>{
  return this.session.step('image-load',file,signal=>new Promise((resolve,reject)=>{
   const image=new Image();
   const clear=()=>{image.onload=null;image.onerror=null;signal.removeEventListener('abort',abort);};
   const abort=()=>{clear();image.src='';reject(Error('aborted'));};
   const loaded=()=>{if(image.naturalWidth>0){clear();resolve(image);}else{clear();reject(Error('empty image'));}};
   image.onload=loaded;image.onerror=()=>{clear();reject(Error('image failed'));};signal.addEventListener('abort',abort,{once:true});
   if(signal.aborted){abort();return;}image.src=url;
   if(image.complete)queueMicrotask(()=>{if(image.onload)loaded();});
  }),this.milliseconds,attempt);
 }
 async verified(path:string,expected:string){
  return this.session.retry(path,async attempt=>{
   let bytes=attempt===1?await this.optionalCache('cache-read',path,async cache=>{const response=await cache.match(path);return response?response.arrayBuffer():null;}):null;
   if(!bytes)bytes=await this.session.step('image-fetch',path,async signal=>{const response=await fetch(path,{signal,cache:attempt>1?'reload':'default'});if(!response.ok)throw Error('http');return response.arrayBuffer();},this.milliseconds,attempt);
   const hash=await this.session.step('image-check',path,async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes!)),x=>x.toString(16).padStart(2,'0')).join(''),this.milliseconds,attempt);
   if(hash!==expected){await this.optionalCache('cache-delete',path,cache=>cache.delete(path));throw new AssetLoadingError('image-check',safeFile(path),'hash-mismatch');}
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
   try{
    // onload means the image can be used. WebKit's decode() promise can remain pending even after load.
    const image=await this.image(url,path,attempt);
    // Store a complete response, not a tee'd native fetch stream. Cache writes never gate native startup.
    await this.optionalCache('cache-write',path,cache=>cache.put(path,new Response(bytes,{headers:{'Content-Type':'image/png'}})));
    return {url,image};
   }catch(error){URL.revokeObjectURL(url);throw error;}
  });
 }
}

export async function loadInBatches<T>(items:readonly T[],work:(item:T)=>Promise<void>,concurrency=6){
 let next=0,failed=false;
 await Promise.all(Array.from({length:Math.min(concurrency,items.length)},async()=>{
  while(next<items.length&&!failed){const item=items[next++]!;try{await work(item);}catch(error){failed=true;throw error;}}
 }));
}

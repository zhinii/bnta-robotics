const aborted=()=>Object.assign(new Error('Superseded planning request'),{name:'AbortError'});

// One active calculation plus one replaceable latest request. Slider events do
// not build a queue of obsolete full-path checks. The UI also guards responses
// against its current world/target, including intermediate pose previews.
export class PlannerClient {
 constructor(createWorker=()=>new Worker(new URL('./challenge-planner-worker.mjs?v=fr5-responsive-1',import.meta.url),{type:'module'})){this.createWorker=createWorker;this.serial=0;this.worker=null;this.active=null;this.waiting=null;this.closed=false;}
 request(request,onProgress=()=>{}){
  if(this.closed)return Promise.reject(new Error('plannerUnavailable'));
  return new Promise((resolve,reject)=>{if(this.waiting)this.waiting.reject(aborted());this.waiting={id:++this.serial,request,onProgress,resolve,reject};this.pump();});
 }
 pump(){
  if(this.active||!this.waiting)return;
  try{
   if(!this.worker){const worker=this.worker=this.createWorker();worker.onmessage=({data})=>{if(worker!==this.worker||data.id!==this.active?.id)return;const task=this.active;if(data.progress){task.onProgress(data.progress);return;}this.active=null;if(data.error)task.reject(new Error(data.error));else task.resolve(data.result);this.pump();};worker.onerror=()=>this.fail();worker.onmessageerror=()=>this.fail();}
   this.active=this.waiting;this.waiting=null;this.worker.postMessage({id:this.active.id,request:this.active.request});
  }catch{this.fail();}
 }
 fail(){const error=new Error('plannerUnavailable');this.worker?.terminate();this.worker=null;this.active?.reject(error);this.waiting?.reject(error);this.active=this.waiting=null;}
 cancel(){this.worker?.terminate();this.worker=null;this.active?.reject(aborted());this.waiting?.reject(aborted());this.active=this.waiting=null;}
 dispose(){this.closed=true;this.cancel();}
}

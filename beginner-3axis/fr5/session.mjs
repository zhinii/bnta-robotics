import {PROFILE,HOME,validJoints,checkPath,fk,finiteVector} from './profile.mjs';
export const MAX_STEPS=100;
export function parseProgram(value){
 if(!value||value.schema!=='bnta.fr5.program/1'||value.profile!==PROFILE||!validJoints(value.start?.q)||typeof value.start.closed!=='boolean'||!Array.isArray(value.steps)||value.steps.length>MAX_STEPS)throw Error('invalidProgram');
 let q=value.start.q;
 const steps=value.steps.map(s=>{
  if(s?.type==='move'&&validJoints(s.q)){if(checkPath(q,s.q).error)throw Error('blockedProgram');q=s.q;return {type:'move',q:[...s.q]};}
  if(s?.type==='gripper'&&typeof s.closed==='boolean')return {type:'gripper',closed:s.closed};
  throw Error('invalidProgram');
 });
 if(checkPath(value.start.q,value.start.q).error)throw Error('blockedProgram');
 return {schema:'bnta.fr5.program/1',profile:PROFILE,start:{q:[...value.start.q],closed:value.start.closed},steps};
}
export function validateTelemetry(s,now=Date.now()){
 if(!s||s.schema!=='bnta.fr5.telemetry/1'||s.model!=='FR5'||s.readOnly!==true||s.motionEnabled!==false||!['controller','mock'].includes(s.source)||!finiteVector(s.joints,6)||!finiteVector(s.tcp,6)||!Number.isFinite(s.sampledAt)||now-s.sampledAt>2000||s.sampledAt-now>500||!Array.isArray(s.faults)||s.faults.some(x=>!Number.isInteger(x)))throw Error('staleTelemetry');
 return structuredClone(s);
}
export class Session{
 constructor(){this.q=[...HOME];this.closed=false;this.recording=false;this.program={schema:'bnta.fr5.program/1',profile:PROFILE,start:{q:[...HOME],closed:false},steps:[]};this.motion=null;this.queue=null;this.paused=false;this.elapsed=0;this.completed=0;this.moves=0;this.result='ready';}
 get busy(){return !!this.motion||!!this.queue;}
 startRecording(){if(this.busy)throw Error('busy');if(this.program.steps.length)throw Error('clearFirst');this.recording=true;this.program.start={q:[...this.q],closed:this.closed};this.result='recording';}
 stopRecording(){this.recording=false;this.result='ready';}
 append(step){if(this.program.steps.length>=MAX_STEPS)throw Error('tooManySteps');this.program.steps.push(structuredClone(step));}
 move(q,speed=25){if(this.busy)throw Error('busy');const path=checkPath(this.q,q);if(path.error)throw Error(path.error);if(this.recording&&this.program.steps.length>=MAX_STEPS)throw Error('tooManySteps');this.begin({type:'move',q:[...q]},speed);}
 grip(closed){if(this.busy)throw Error('busy');if(this.recording&&this.program.steps.length>=MAX_STEPS)throw Error('tooManySteps');this.begin({type:'gripper',closed},25);}
 begin(step,speed){const duration=step.type==='move'?Math.max(.15,Math.max(...step.q.map((v,i)=>Math.abs(v-this.q[i])))/speed):.35;this.motion={step,from:[...this.q],time:0,duration};}
 run(speed=25){if(this.busy)throw Error('busy');const p=parseProgram(this.program);if(!p.steps.length)throw Error('emptyProgram');if(checkPath(this.q,p.start.q).error)throw Error('blockedProgram');this.stopRecording();this.elapsed=0;this.completed=0;this.moves=0;this.result='running';this.speed=speed;this.queue=[{type:'move',q:p.start.q,setup:true},{type:'gripper',closed:p.start.closed,setup:true},...p.steps];this.next();}
 next(){if(!this.queue)return;const s=this.queue.shift();if(!s){this.queue=null;this.result='complete';return;}const error=s.type==='move'?checkPath(this.q,s.q).error:null;if(error){this.stop();this.result=error;return;}this.begin(s,this.speed);}
 tick(dt){if(this.paused||!this.motion)return;dt=Math.max(0,Math.min(.1,dt));const m=this.motion,used=Math.min(dt,m.duration-m.time);if(this.queue)this.elapsed+=used;m.time+=used;const u=Math.min(1,m.time/m.duration);if(m.step.type==='move')this.q=m.from.map((v,i)=>v+(m.step.q[i]-v)*u);
  if(u<1)return;this.motion=null;if(m.step.type==='gripper')this.closed=m.step.closed;
  if(this.queue){if(!m.step.setup){this.completed++;if(m.step.type==='move')this.moves++;}this.next();}
  else if(this.recording)this.append(m.step.type==='move'?{type:'move',q:[...this.q]}:{type:'gripper',closed:this.closed});
  if(dt-used>1e-9&&this.motion)this.tick(dt-used);
 }
 pause(){if(this.queue)this.paused=!this.paused;}
 stop(){this.motion=null;this.queue=null;this.paused=false;this.recording=false;this.result='stopped';}
 clear(){if(this.busy)throw Error('busy');this.stopRecording();this.program={schema:'bnta.fr5.program/1',profile:PROFILE,start:{q:[...this.q],closed:this.closed},steps:[]};this.elapsed=0;this.completed=0;this.moves=0;this.result='ready';}
 remove(index){if(this.busy||this.recording)throw Error('busy');if(!Number.isInteger(index)||index<0||index>=this.program.steps.length)return;this.program.steps.splice(index,1);this.elapsed=0;this.completed=0;this.moves=0;this.result='ready';}
 load(value){if(this.busy)throw Error('busy');const p=parseProgram(value);this.clear();this.program=p;}
 telemetry(){return {joints:[...this.q],tcp:[...fk(this.q).tip,...fk(this.q).rpy]};}
}

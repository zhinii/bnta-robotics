import {PROFILE,HOME,validJoints,checkPath,fk,finiteVector} from './profile.mjs?v=environment-1';
import {bareTool,validateTool,validateOrigin} from './tooling.mjs';
export const MAX_STEPS=100;
export function parseProgram(value,{world=null,skipCollision=false}={}){
 if(!value||!['bnta.fr5.program/2','bnta.fr5.program/3'].includes(value.schema)||value.profile!==PROFILE||!validJoints(value.start?.q)||!Array.isArray(value.steps)||value.steps.length>MAX_STEPS)throw Error('invalidProgram');
 let tool,workspaceZero;try{tool=value.schema.endsWith('/2')?bareTool():validateTool(value.tool);workspaceZero=value.schema.endsWith('/2')?[0,0,0]:validateOrigin(value.workspaceZero);}catch{throw Error('invalidProgram');}
 let q=value.start.q;
 const steps=value.steps.map(s=>{if(s?.type!=='move'||!validJoints(s.q))throw Error('invalidProgram');if(!skipCollision&&checkPath(q,s.q,tool,world).error)throw Error('blockedProgram');q=s.q;return {type:'move',q:[...s.q]};});
 if(!skipCollision&&checkPath(value.start.q,value.start.q,tool,world).error)throw Error('blockedProgram');
 return {schema:'bnta.fr5.program/3',profile:PROFILE,tool,workspaceZero,start:{q:[...value.start.q]},steps};
}
export function validateTelemetry(s,now=Date.now()){
 if(!s||s.schema!=='bnta.fr5.telemetry/2'||s.model!=='FR5'||s.readOnly!==true||s.motionEnabled!==false||!['controller','mock'].includes(s.source)||!finiteVector(s.joints,6)||!finiteVector(s.flange,6)||!Number.isFinite(s.sampledAt)||now-s.sampledAt>2000||s.sampledAt-now>500||!Array.isArray(s.faults)||s.faults.some(x=>!Number.isInteger(x)))throw Error('staleTelemetry');
 return structuredClone(s);
}
export class Session{
 constructor(){this.q=[...HOME];this.recording=false;this.program={schema:'bnta.fr5.program/3',profile:PROFILE,tool:bareTool(),workspaceZero:[0,0,0],start:{q:[...HOME]},steps:[]};this.motion=null;this.queue=null;this.paused=false;this.elapsed=0;this.completed=0;this.moves=0;this.result='ready';}
 get tool(){return this.program.tool;}
 get workspaceZero(){return this.program.workspaceZero;}
 setTool(tool){if(this.busy||this.recording||this.program.steps.length)throw Error('toolLocked');this.program.tool=validateTool(tool);this.result='ready';}
 setZero(origin){if(this.busy)throw Error('busy');this.program.workspaceZero=validateOrigin(origin);}
 get busy(){return !!this.motion||!!this.queue;}
 startRecording(){if(this.busy)throw Error('busy');if(this.program.steps.length)throw Error('clearFirst');this.recording=true;this.program.start={q:[...this.q]};this.result='recording';}
 stopRecording(){this.recording=false;this.result='ready';}
 append(step){if(this.program.steps.length>=MAX_STEPS)throw Error('tooManySteps');this.program.steps.push(structuredClone(step));}
 move(q,speed=25){if(this.busy)throw Error('busy');const path=checkPath(this.q,q,this.tool,this.world);if(path.error)throw Error(path.error);if(this.recording&&this.program.steps.length>=MAX_STEPS)throw Error('tooManySteps');this.begin({type:'move',q:[...q]},speed);}
 begin(step,speed){if(step.type!=='move'||!Number.isFinite(speed)||speed<=0||speed>45)throw Error('invalidProgram');const duration=Math.max(.15,Math.max(...step.q.map((v,i)=>Math.abs(v-this.q[i])))/speed);this.motion={step,from:[...this.q],time:0,duration};}
 run(speed=25){if(this.busy)throw Error('busy');const p=parseProgram(this.program,{world:this.world});if(!p.steps.length)throw Error('emptyProgram');if(!Number.isFinite(speed)||speed<=0||speed>45)throw Error('invalidProgram');if(checkPath(this.q,p.start.q,this.tool,this.world).error)throw Error('blockedProgram');this.stopRecording();this.elapsed=0;this.completed=0;this.moves=0;this.result='running';this.speed=speed;this.queue=[{type:'move',q:p.start.q,setup:true},...p.steps];this.next();}
 next(){if(!this.queue)return;const s=this.queue.shift();if(!s){this.queue=null;this.result='complete';return;}const error=checkPath(this.q,s.q,this.tool,this.world).error;if(error){this.stop();this.result=error;return;}this.begin(s,this.speed);}
 tick(dt){if(this.paused||!this.motion)return;dt=Math.max(0,Math.min(.1,dt));const m=this.motion,used=Math.min(dt,m.duration-m.time);if(this.queue)this.elapsed+=used;m.time+=used;const u=Math.min(1,m.time/m.duration);this.q=m.from.map((v,i)=>v+(m.step.q[i]-v)*u);
  if(u<1)return;this.motion=null;
  if(this.queue){if(!m.step.setup){this.completed++;this.moves++;}this.next();}
  else if(this.recording)this.append({type:'move',q:[...this.q]});
  if(dt-used>1e-9&&this.motion)this.tick(dt-used);
 }
 pause(){if(this.queue)this.paused=!this.paused;}
 stop(){this.motion=null;this.queue=null;this.paused=false;this.recording=false;this.result='stopped';}
 clear(){if(this.busy)throw Error('busy');this.stopRecording();this.program={schema:'bnta.fr5.program/3',profile:PROFILE,tool:structuredClone(this.tool),workspaceZero:[...this.workspaceZero],start:{q:[...this.q]},steps:[]};this.elapsed=0;this.completed=0;this.moves=0;this.result='ready';}
 remove(index){if(this.busy||this.recording)throw Error('busy');if(!Number.isInteger(index)||index<0||index>=this.program.steps.length)return;this.program.steps.splice(index,1);this.elapsed=0;this.completed=0;this.moves=0;this.result='ready';}
 load(value){if(this.busy)throw Error('busy');const p=parseProgram(value);this.clear();this.program=p;}
 telemetry(){return {joints:[...this.q],flange:[...fk(this.q).tip,...fk(this.q).rpy]};}
}

import {initialWorld,armById,validJoints,solvePosition,planMove,applyAction,clone} from './challenge-model.mjs?v=fr5-responsive-1';

// Runs in the worker. Preview, execution and replay share the exact model and
// sampling tolerances; only their scheduling and transport representation differ.
export function createPlanner(){
 let cached=null;
 const compactOperation=op=>{const {trace,...rest}=op;return rest;};
 return function plan(request,progress=()=>{}){
  const {world}=request,worldKey=JSON.stringify(world);
  if(request.type==='preview'){
   const arm=armById(world,request.arm);let q=request.q;
   if(request.position){const solved=solvePosition(arm,request.position,request.reference,request.seed);if(solved.error){cached=null;return {q:null,plan:solved};}q=solved.q;}
   if(!q||!validJoints(arm,q)){cached=null;return {q:null,plan:{error:'limits'}};}
   progress({q});
   const step={arm:request.arm,type:'move',q,kind:request.kind},operation=planMove(world,step.arm,q,step.kind,{preview:true,compact:true});
   cached=operation.error?null:{worldKey,stepKey:JSON.stringify(step),operation:compactOperation(operation)};
   return {q,plan:{error:operation.error,collision:operation.collision,trace:operation.trace}};
  }
  if(request.type==='execute'){
   const stepKey=JSON.stringify(request.step),result=cached?.worldKey===worldKey&&cached.stepKey===stepKey?cached:{worldKey,stepKey,operation:compactOperation(applyAction(world,request.step,{compact:true}))};
   cached=null;return result;
  }
  if(request.type==='replay'){
   cached=null;const program=request.program,programKey=JSON.stringify(program),initial=initialWorld(world.mode,world.arms[0].axes),operations=[];
   if(!Array.isArray(program)||program.length>100)return {worldKey,programKey,error:'program'};
   if(!program.length)return {worldKey,programKey,error:'empty'};
   let current=initial;
   for(let index=0;index<program.length;index++){
    const op=compactOperation(applyAction(current,program[index],{compact:true}));
    if(op.error)return {worldKey,programKey,error:op.error,index};
    operations.push(op);current=op.end;if(op.failure)break;
   }
   return {worldKey,programKey,initial:clone(initial),operations};
  }
  throw Error('Unknown planner request');
 };
}

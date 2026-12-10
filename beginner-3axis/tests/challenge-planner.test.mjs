import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanner} from '../challenge-planner.mjs';
import {PlannerClient} from '../challenge-planner-client.mjs';
import {initialWorld,applyAction,planMove,solvePosition,pose,ChallengeController,clone,collision,standShapes} from '../challenge-model.mjs';
import {referenceProgram} from './challenge-fixtures.mjs';
const finish=c=>{for(let n=0;c.busy&&n<3000;n++)c.tick(100);};

for(const mode of ['easy','medium','hard'])test(mode+': background planning preserves complete replay, poses, timing and collisions',()=>{
 const plan=createPlanner(),c=new ChallengeController(mode);c.program=referenceProgram(mode);const prepared=plan({type:'replay',world:c.world,program:c.program});
 assert.equal(prepared.error,undefined);assert.equal(c.runPrepared(prepared).ok,true);assert.equal(c.complete,false);c.tick(100);c.pause();const frozen=clone(c.world),time=c.metrics.elapsed;c.tick(100);assert.deepEqual(c.world,frozen);assert.equal(c.metrics.elapsed,time);c.pause();finish(c);
 const direct=new ChallengeController(mode);direct.program=c.program;direct.run();finish(direct);assert.equal(c.complete,true);assert.deepEqual(c.world,direct.world);assert.deepEqual(c.metrics,direct.metrics);assert.equal(collision(c.world),null);
 assert.ok(prepared.operations.filter(o=>o.trajectory).every(o=>!o.samples&&o.trajectory.every(q=>q.length===6)));
});

test('worker previews and execution detect the same swept platform collision, without moving the world',()=>{
 const plan=createPlanner();let world=initialWorld('hard');for(const step of referenceProgram('hard').slice(0,-1))world=applyAction(world,step).end;
 const before=clone(world),q=solvePosition(world.arms[1],[944,320,170]).q,request={type:'preview',world,arm:'B',kind:'xyz',q},preview=plan(request);
 const direct=planMove(world,'B',q,'xyz',{preview:true});assert.equal(preview.plan.error,'platformCollision');assert.deepEqual(preview.plan.collision,direct.collision);
 const step={arm:'B',type:'move',q,kind:'xyz'},prepared=plan({type:'execute',world,step});assert.equal(prepared.operation.error,'platformCollision');assert.deepEqual(world,before);
});

test('a prepared move can be used only for its exact world and target; reset and program edits reject old results',()=>{
 const plan=createPlanner(),c=new ChallengeController('easy'),step=referenceProgram('easy')[0],prepared=plan({type:'execute',world:c.world,step});
 assert.equal(c.executePrepared({...step,q:step.q.map(v=>v+.1)},prepared).error,'stalePlan');c.world.arms[0].closed=true;assert.equal(c.executePrepared(step,prepared).error,'stalePlan');assert.equal(c.busy,false);c.reset();assert.equal(c.executePrepared(step,prepared).ok,true);finish(c);
 c.program=referenceProgram('easy');const replay=plan({type:'replay',world:c.world,program:c.program});c.program.pop();assert.equal(c.runPrepared(replay).error,'stalePlan');assert.equal(c.complete,false);
});

test('preflight rejects a blocked program atomically and preserves real failed handoffs during playback',()=>{
 const plan=createPlanner(),c=new ChallengeController('hard'),route=referenceProgram('hard');c.program=[...route.slice(0,7),route[9]];
 assert.equal(c.runPrepared(plan({type:'replay',world:c.world,program:c.program})).ok,true);finish(c);assert.equal(c.world.failure,'handoffDropped');assert.equal(c.complete,false);
 c.reset();const before=clone(c.world);c.program=[{type:'move',arm:'B',kind:'joints',q:[999,0,0,0,0,0]}];assert.equal(c.runPrepared(plan({type:'replay',world:c.world,program:c.program})).error,'limits');assert.deepEqual(c.world,before);assert.equal(c.metrics.status,'timerInvalid');
});

test('fixed geometry cache follows actual platform dimensions and never reuses an edited scene',()=>{
 const w=initialWorld('hard'),a=standShapes(w);assert.equal(standShapes(clone(w)),a);w.destination[0]+=50;const b=standShapes(w);assert.notEqual(b,a);assert.equal(b[2].shape.position[0]-a[2].shape.position[0],50);
});

test('client keeps only the latest waiting target and cancellation discards late worker responses',async()=>{
 const workers=[],create=()=>{const w={sent:[],postMessage(m){this.sent.push(m);},terminate(){this.terminated=true;}};workers.push(w);return w;},client=new PlannerClient(create);
 const first=client.request({target:1}),middle=client.request({target:2}).catch(e=>e.name),last=client.request({target:3});assert.equal(await middle,'AbortError');assert.equal(workers[0].sent.length,1);
 workers[0].onmessage({data:{id:1,result:'old'}});assert.equal(await first,'old');assert.deepEqual(workers[0].sent.map(m=>m.request.target),[1,3]);workers[0].onmessage({data:{id:3,result:'latest'}});assert.equal(await last,'latest');
 const cancelled=client.request({target:4}).catch(e=>e.name);client.cancel();assert.equal(await cancelled,'AbortError');assert.equal(workers[0].terminated,true);workers[0].onmessage({data:{id:4,result:'late'}});
 const next=client.request({target:5});workers[1].onmessage({data:{id:5,result:'new'}});assert.equal(await next,'new');client.dispose();await assert.rejects(client.request({target:6}),/plannerUnavailable/);
});

test('worker startup or runtime failure rejects validation; no success fallback is returned',async()=>{
 const broken=new PlannerClient(()=>{throw Error('blocked worker');});await assert.rejects(broken.request({}),/plannerUnavailable/);
 const worker={postMessage(){},terminate(){}},client=new PlannerClient(()=>worker),request=client.request({});worker.onerror();await assert.rejects(request,/plannerUnavailable/);client.dispose();
});

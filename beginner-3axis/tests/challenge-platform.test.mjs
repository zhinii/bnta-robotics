import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWorld,applyAction,pose,solvePosition,atPose,collision,planMove,platformFor,pedestalFor,standShapes,landingFor,ChallengeController,clone} from '../challenge-model.mjs';
import {referenceProgram} from './challenge-fixtures.mjs';
import {boxHull,intersects} from '../challenge-fr5-contact.mjs';
const route=referenceProgram('hard');let placed=initialWorld('hard');for(const s of route.slice(0,-1))placed=applyAction(placed,s).end;
const shifted=(world,delta)=>{const a=world.arms[1],q=solvePosition(a,pose(a).tip.map((v,i)=>v+delta[i])).q;assert.ok(q);return atPose(world,'B',q);};

test('the screenshot release lands on the platform at its actual off-centre position',()=>{
 const w=clone(placed);w.part.offset[2]=0;const q=solvePosition(w.arms[1],[926.75,341.66,221.68]).q;assert.ok(q);
 const above=atPose(w,'B',q);assert.equal(collision(above),null);const r=applyAction(above,{type:'open',arm:'B'});
 assert.ok(r.settling);assert.equal(r.failure,undefined);assert.equal(r.end.failure,null);assert.equal(r.end.evidence.delivered,true);
 assert.ok(r.start.part.position[2]-r.end.part.position[2]>20);assert.equal(r.end.part.position[0],above.part.position[0]);assert.equal(r.end.part.position[1],above.part.position[1]);assert.ok(Math.abs(r.end.part.position[2]-200)<.03);
});

test('releases well above the destination settle onto it; completion waits for landing and replay',()=>{
 for(const height of [22,80,200]){const w=shifted(placed,[0,0,height]),r=applyAction(w,{type:'open',arm:'B'});assert.ok(r.settling,r.error);assert.equal(r.start.evidence.delivered,false);assert.equal(r.end.complete,true);assert.ok(Math.abs(r.end.part.position[2]-200)<.03);}
 const w=shifted(placed,[0,0,80]),c=new ChallengeController('hard');c.program=[...route.slice(0,-1),{type:'move',arm:'B',q:w.arms[1].q,kind:'xyz'},route.at(-1)];assert.equal(c.run().ok,true);
 for(let i=0;c.running&&i<2000;i++){if(c.operation?.settling)assert.equal(c.complete,false);c.tick(100);}assert.equal(c.complete,true);
});

test('carried parts and solid fingers collide with the top and pedestal before execution',()=>{
 for(const delta of [[0,0,-20],[-84,0,-130]]){const q=shifted(placed,delta).arms[1].q,before=clone(placed),preview=planMove(placed,'B',q,'xyz',{preview:true}),actual=applyAction(placed,{type:'move',arm:'B',q,kind:'xyz'});
  assert.equal(preview.error,'platformCollision');assert.equal(preview.collision.platformIndex,1);assert.deepEqual(preview.collision,actual.collision);assert.deepEqual(placed,before);
 }
 const top=platformFor(placed,true),column=pedestalFor(placed,true).pillar,stand=standShapes(placed).filter(s=>s.platformIndex===1);
 for(const [point,member]of [[top.position,'top'],[column.position,'pillar']]){const box=boxHull({position:point,rotation:top.rotation,size:[8,8,8]});assert.ok(stand.some(s=>s.member===member&&intersects(box,s.shape)));}
});

test('clear endpoints cannot carry a part through a platform between checks',()=>{
 const start=shifted(placed,[120,0,80]),target=solvePosition(start.arms[1],pose(start.arms[1]).tip.map((v,i)=>v+(i===2?-180:0))).q;
 assert.equal(collision(start),null);assert.equal(collision(atPose(start,'B',target)),null);
 const r=planMove(start,'B',target,'xyz',{preview:true});assert.equal(r.error,'platformCollision');assert.ok(r.collision.fraction>0&&r.collision.fraction<1);
});

test('the tilted pedestal top meets the plate underside without protruding through it',()=>{
 const w=initialWorld('medium'),{platform,pillar}=pedestalFor(w,true),n=platform.normal,under=platform.position.map((v,i)=>v-n[i]*platform.size[2]/2);
 for(let i=0;i<pillar.segments;i++){const a=i*2*Math.PI/pillar.segments,x=pillar.topRadius*Math.sin(a),y=-pillar.topRadius*Math.cos(a),p=[pillar.position[0]+x,pillar.position[1]+y,pillar.height+pillar.topSlopes[0]*x+pillar.topSlopes[1]*y];assert.ok(Math.abs(p.reduce((sum,v,j)=>sum+(v-under[j])*n[j],0))<1e-8);}
});

test('an unsupported edge release fails but cannot pass through the stand',()=>{
 const w=shifted(placed,[0,36,60]),r=applyAction(w,{type:'open',arm:'B'});assert.equal(r.failure,'partDropped');assert.equal(r.end.complete,false);
 assert.ok(r.end.part.position[2]>190,'edge contact arrests the drop above the floor');assert.deepEqual(r.end.part.position,landingFor(r.start).position);
});

test('adaptive collision samples preserve the commanded joint timing',()=>{
 const w=initialWorld('easy'),step=referenceProgram('easy')[1],c=new ChallengeController('easy');c.execute(step);const start=[...w.arms[0].q],duration=c.operation.duration;c.tick(Math.min(100,duration/2));
 const fraction=c.operation.elapsed/duration;for(let i=0;i<6;i++)assert.ok(Math.abs(c.world.arms[0].q[i]-(start[i]+(step.q[i]-start[i])*fraction))<.51);
});

test('every reference placement ends clear of the open gripper and robot',()=>{
 for(const mode of ['easy','medium','hard']){let w=initialWorld(mode);for(const step of referenceProgram(mode)){const r=applyAction(w,step);assert.equal(r.error,undefined);w=r.end;}assert.equal(w.complete,true);assert.equal(collision(w),null,mode+' final placement must be physically clear');}
});

test('a tilted release cannot fall through an open finger to reach the cradle',()=>{
 let w=initialWorld('medium');for(const step of referenceProgram('medium').slice(0,-1))w=applyAction(w,step).end;
 w.part.offset[0]=0;const q=solvePosition(w.arms[0],[506,0,420]).q;assert.ok(q);w=atPose(w,'A',q);assert.equal(collision(w),null);
 const before=clone(w),r=applyAction(w,{type:'open',arm:'A'});assert.equal(r.error,'unsupported');assert.deepEqual(w,before);
});

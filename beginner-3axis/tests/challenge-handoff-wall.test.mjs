import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWorld,applyAction,solvePosition,planMove,collision,ChallengeController} from '../challenge-model.mjs';
import {boxPanel,segmentPanel} from '../challenge-wall.mjs';
import {toolReachFor,ARM} from '../challenge-kinematics.mjs';
import {referenceProgram} from './challenge-fixtures.mjs';

test('Hard starts with a solid central wall and keeps both pedestals and robot bases',()=>{
 const w=initialWorld('hard');assert.deepEqual(w.source,[-430,-160,100]);assert.deepEqual(w.destination,[430,160,100]);assert.deepEqual(w.arms.map(a=>a.base),[[-300,0,0],[300,0,0]]);
 assert.deepEqual(w.wall.centre,[0,0,160]);assert.equal(w.wall.width,132);assert.equal(w.wall.height,132);assert.equal(w.obstacles.length,4);assert.equal(collision(w),null);
 assert.ok(Math.max(...w.wall.outer.map(p=>p[1]))>ARM.base+toolReachFor(6));assert.ok(Math.max(...w.wall.outer.map(p=>p[0]))>toolReachFor(6)+w.part.size[0]);
 const hits=p=>w.obstacles.some(panel=>boxPanel(p,w.part.rotation,w.part.size,panel));assert.equal(hits([0,0,160]),false);
 for(const p of [[0,70,160],[0,-70,160],[0,0,90],[0,0,230],[0,300,160]]){assert.equal(hits(p),true,'solid wall at '+p);assert.ok(w.obstacles.some(panel=>segmentPanel([-100,p[1],p[2]],[100,p[1],p[2]],panel,2)));}
});

test('an off-opening move shows the same wall collision as execution without moving the part',()=>{
 let w=initialWorld('hard');const route=referenceProgram('hard');for(const step of route.slice(0,3))w=applyAction(w,step).end;
 const q=solvePosition(w.arms[0],[-42,70,160]).q;assert.ok(q);const before=structuredClone(w),preview=planMove(w,'A',q,'xyz',{preview:true}),move=applyAction(w,{type:'move',arm:'A',q,kind:'xyz'});
 assert.ok(['partCollision','obstacle'].includes(preview.error));assert.equal(move.error,preview.error);assert.ok(preview.collision.obstacleIndex>=0);assert.deepEqual(w,before);
});

test('handoff succeeds inside the opening and only passes after B clears the wall and places',()=>{
 let w=initialWorld('hard');const route=referenceProgram('hard');
 for(const step of route.slice(0,7))w=applyAction(w,step).end;assert.equal(w.part.owner,'A');assert.equal(w.part.receiver,'B');assert.equal(w.evidence.gate,false);assert.equal(w.complete,false);
 w=applyAction(w,route[7]).end;assert.equal(w.part.owner,'B');assert.equal(w.evidence.handoff,true);assert.equal(w.evidence.gate,false);
 for(const step of route.slice(8))w=applyAction(w,step).end;assert.equal(w.evidence.gate,true);assert.equal(w.complete,true);
 const c=new ChallengeController('hard');c.program=route;assert.equal(c.run().ok,true);for(let n=0;c.running&&n<10000;n++)c.tick(100);assert.equal(c.complete,true);assert.equal(c.metrics.actions,route.length);
});

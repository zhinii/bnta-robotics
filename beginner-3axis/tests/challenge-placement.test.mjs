import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWorld,platformFor,placementOnPlatform,applyAction,solvePosition,pose,distance,gripPoint,ChallengeController} from '../challenge-model.mjs';
import {transform,rotationFromEuler} from '../challenge-kinematics.mjs';
import {referenceProgram} from './challenge-fixtures.mjs';

test('Hard spreads the bases and workstations, with neither arm reaching the opposite station',()=>{
 const w=initialWorld('hard');assert.equal(distance(w.arms[0].base,w.arms[1].base),1200);assert.ok(distance(w.source,w.destination)>900);
 assert.equal(solvePosition(w.arms[0],gripPoint(w,'A',w.destination)).error,'reach');
 assert.equal(solvePosition(w.arms[1],gripPoint(w,'B',w.source)).error,'reach');
 // Both centre handoff grips remain within the actual robot joint limits.
 for(const [i,x]of [-84,84].entries())assert.ok(solvePosition(w.arms[i],[x,0,320]).q);
});

for(const mode of ['easy','medium','hard'])test(mode+' release uses the rendered platform footprint and top face',()=>{
 const w=initialWorld(mode),platform=platformFor(w,true),part={...w.part,position:[...w.destination],rotation:w.destinationRotation};
 const shifted=(x,y,gap=0)=>({...part,position:part.position.map((v,i)=>v+transform(platform.rotation,[x,y,gap])[i])});
 const offsets=mode==='easy'?[[5,5],[12,12]]:mode==='medium'?[[20,0],[0,12],[-25,-10]]:[[30,0],[0,14],[-40,-12]];
 for(const [x,y]of offsets){const placed=shifted(x,y,4),hit=placementOnPlatform(placed,platform);assert.ok(hit,`${mode}: supported offset ${x},${y}`);assert.equal(hit.position[0],placed.position[0]);assert.equal(hit.position[1],placed.position[1]);assert.ok(Math.abs(placementOnPlatform({...placed,position:hit.position},platform).gap)<1e-8);}
 for(const [x,y,gap]of [[platform.size[0]/2+1,0,0],[0,platform.size[1]/2+1,0],[0,0,11],[0,0,-3]])assert.equal(placementOnPlatform(shifted(x,y,gap),platform),null,`${mode}: unsupported ${x},${y},${gap}`);
});

for(const mode of ['medium','hard'])test(mode+' off-centre placement completes an actual replay, without snapping sideways',()=>{
 const route=referenceProgram(mode);let world=initialWorld(mode);for(const step of route.slice(0,-1)){const r=applyAction(world,step);assert.ok(r.end,r.error);world=r.end;}
 const arm=world.arms.find(a=>a.id===world.part.owner),delta=mode==='hard'?[30,10,4]:[12,0,4],target=pose(arm).tip.map((v,i)=>v+delta[i]),q=solvePosition(arm,target).q;assert.ok(q);
 const shifted=applyAction(world,{type:'move',arm:arm.id,q,kind:'xyz'});assert.ok(shifted.end,shifted.error);
 const released=applyAction(shifted.end,route.at(-1));assert.ok(released.end,released.error);assert.equal(released.end.complete,true);assert.equal(released.end.part.owner,null);
 for(const i of [0,1])assert.equal(released.end.part.position[i],shifted.end.part.position[i]);
 const c=new ChallengeController(mode);c.program=[...route.slice(0,-1),{type:'move',arm:arm.id,q,kind:'xyz'},route.at(-1)];assert.equal(c.run().ok,true);for(let n=0;c.running&&n<10000;n++)c.tick(100);
 assert.equal(c.complete,true);assert.equal(c.metrics.status,'timerComplete');
});

test('tilted placement requires the actual contact corner to be on the platform',()=>{
 const w=initialWorld('hard'),platform=platformFor(w,true),rotation=rotationFromEuler([0,20,0]),extent=Math.sin(20*Math.PI/180)*84+Math.cos(20*Math.PI/180)*14;
 const part={...w.part,rotation,position:[w.destination[0],w.destination[1],platform.surface[2]+extent]};
 assert.ok(placementOnPlatform(part,platform),'awkward angle supported on the platform');
 part.position[0]+=80;assert.equal(placementOnPlatform(part,platform),null,'centre over the platform but lowest contact corner outside it');
});

test('Hard release beside the platform falls and does not count as delivered',()=>{
 const route=referenceProgram('hard');let w=initialWorld('hard');for(const step of route.slice(0,-1))w=applyAction(w,step).end;
 const target=pose(w.arms[1]).tip.map((v,i)=>v+(i===1?40:0)),q=solvePosition(w.arms[1],target).q;assert.ok(q);
 const move=applyAction(w,{type:'move',arm:'B',q,kind:'xyz'});assert.ok(move.end,move.error);const r=applyAction(move.end,route.at(-1));assert.equal(r.failure,'partDropped');assert.equal(r.end.evidence.delivered,false);assert.equal(r.end.complete,false);
});

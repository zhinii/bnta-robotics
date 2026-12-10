import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fk as nativeFK,LIMITS} from '../../beginner-3axis/fr5/rig.mjs';
import {fk,toolPose,ikTool,fr5Solutions,valid,homeFor,ROBOT_SCALE,JOINTS,orientationError,distance} from '../kinematics.mjs';
import {initialState,planActions,clearPose,inHolder} from '../world.mjs';

test('desk model uses the control tool FR5 frames and limits with a uniform 40% scale',()=>{
 assert.equal(ROBOT_SCALE,.4);assert.deepEqual(JOINTS.map(j=>j.limits),LIMITS);
 for(const q of [homeFor(6),[0,0,0,0,0,0],[45,-135,70,-110,60,30],[-75,-70,-85,-80,70,-45]]){
  const actual=fk(q),native=nativeFK(q);assert.deepEqual(actual.frames,native.frames);
  assert.ok(distance(actual.tip,native.tip.map(x=>x*ROBOT_SCALE))<1e-9);
  actual.origins.forEach((p,i)=>assert.ok(distance(p,native.origins[i].map(x=>x*ROBOT_SCALE))<1e-9));
 }
});

test('FR5 inverse solutions reproduce precise tool positions and rotations across the desk',()=>{
 const current=initialState(0,'desk').q;
 for(const point of [[60,95,9],[170,-160,11],[245,-160,12],[195,160,90],[210,0,175]])for(const yaw of [-45,0,45]){
  const result=ikTool(point,current,'nearest',[0,0,yaw],null,false);assert.ok(result.q,JSON.stringify({point,yaw,result}));
  const pose=toolPose(result.q);assert.ok(distance(pose.tip,point)<.12);assert.ok(Math.abs(pose.rpy[0])<.23&&Math.abs(pose.rpy[1])<.23&&Math.abs(pose.rpy[2]-yaw)<.23);
 }
});

test('compact asset retains every source CAD triangle and solid at subpixel position error',()=>{
 const bytes=fs.readFileSync(new URL('../assets/fr5-compact.glb',import.meta.url)),p=JSON.parse(fs.readFileSync(new URL('../assets/fr5-provenance.json',import.meta.url)));
 const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 assert.equal(bytes.length,p.bytes);assert.ok(bytes.length<2_700_000);assert.ok(bytes.length<p.sourceBytes*.51);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256);
 assert.equal(doc.meshes.length,37);assert.equal(doc.nodes.filter(n=>Number.isInteger(n.extras?.linkIndex)).length,7);
 assert.equal(doc.meshes.reduce((n,m)=>n+doc.accessors[m.primitives[0].indices].count/3,0),167094);
 assert.ok(p.maxPositionErrorMM*ROBOT_SCALE<.003);assert.ok(p.maxNormalErrorDegrees<.4);
 assert.deepEqual(doc.extensionsRequired,['KHR_mesh_quantization']);
});

test('analytic FR5 branches recover non-singular poses including wrist flips',()=>{
 const current=homeFor(6);let count=0;
 for(const base of [-120,0,120])for(const shoulder of [-130,-80])for(const elbow of [-120,-70])for(const wrist of [-100,100]){
  const q=[base,shoulder,elbow,-70,wrist,40];if(!valid(q))continue;
  const f=fk(q),p=toolPose(q),solutions=fr5Solutions(p.tip,f.rotation,current);assert.ok(solutions?.length,JSON.stringify(q));
  for(const solution of solutions){assert.ok(distance(toolPose(solution).tip,p.tip)<1e-6);assert.ok(Math.hypot(...orientationError(f.rotation,fk(solution).rotation))<1e-6);}count++;
 }
 assert.ok(count>=12);
});

test('FR5 can fill, carry and restore the holder, with real reversible gripper attachment',()=>{
 const start=initialState(0,'desk'),plan=planActions(start,[{type:'transfer',object:'pen',target:'pen-holder'},{type:'transfer',object:'pencil',target:'pen-holder'},{type:'transfer',object:'pen-holder',target:'shelf-middle'}]);
 assert.ok(clearPose(plan.result.q,plan.result));
 for(const id of ['pen','pencil'])assert.ok(inHolder(plan.result,plan.result.objects.find(o=>o.id===id)));
 const restored=planActions(plan.result,[{type:'restore'}]).result;
 for(const object of start.objects){const end=restored.objects.find(o=>o.id===object.id);assert.ok(distance(end.position,object.position)<.15);assert.ok(distance(end.rpy,object.rpy)<.02);}
});

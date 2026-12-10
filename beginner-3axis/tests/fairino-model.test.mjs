import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {initialWorld,pose,gripperParts,clone} from '../challenge-model.mjs';
import {robotHulls,boxHull,intersects} from '../challenge-fr5-contact.mjs';
import {boxesIntersect} from '../challenge-contact.mjs';
import {rotationFromEuler} from '../challenge-kinematics.mjs';
import {fk,HOME,LIMITS} from '../challenge-fr5.mjs';
import {fk as referenceFK} from '../fr5/rig.mjs';
const hook=registerHooks({resolve(s,c,next){return s==='three'?{url:new URL('../vendor/three/build/three.module.js',import.meta.url).href,shortCircuit:true}:next(s,c);}});
const THREE=await import('three');
const {loadFR5,createFR5,updateFR5}=await import('../challenge-fr5-scene.mjs');hook.deregister();
const bytes=await readFile(new URL('../assets/challenge-fr5/fr5-light.glb',import.meta.url));
const originalFetch=globalThis.fetch;globalThis.ProgressEvent??=class{constructor(type,values){Object.assign(this,{type},values);}};
globalThis.fetch=async()=>new Response(bytes,{headers:{'Content-Length':String(bytes.length)}});await loadFR5();globalThis.fetch=originalFetch;

test('lightweight FR5 retains every CAD assembly and solid, with bounded simplification',async()=>{
 const proof=JSON.parse(await readFile(new URL('../assets/challenge-fr5/PROVENANCE.json',import.meta.url),'utf8'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),proof.sha256);assert.ok(bytes.length<1300000);assert.equal(proof.solids,37);assert.equal(proof.assemblies,7);assert.ok(proof.simplification.reportedErrorMM<=.45);
 const graph=createFR5(),links=[],meshes=[];graph.cad.traverse(o=>{if(Number.isInteger(o.userData.linkIndex))links.push(o);if(o.isMesh)meshes.push(o);});assert.equal(links.length,7);assert.equal(meshes.length,37);assert.ok(meshes.every(m=>Array.from(m.geometry.attributes.position.array).every(Number.isFinite)));
});
test('challenge flange motion agrees with the FR5 control workspace for every joint',()=>{
 for(let j=0;j<6;j++)for(const change of [-20,0,20]){const q=[...HOME];q[j]+=change;assert.deepEqual(fk(q),referenceFK(q));}
 assert.deepEqual(fk(HOME).tip.map(Math.round),[-497,-102,477]);assert.deepEqual(LIMITS,[[-175,175],[-265,85],[-162,162],[-265,85],[-175,175],[-175,175]]);
});
for(const mode of ['easy','medium','hard'])test(mode+' CAD links and gripper stay aligned with collision geometry',()=>{
 const world=initialWorld(mode),before=clone(world);
 for(const arm of world.arms){const graph=createFR5();updateFR5(graph,arm,pose(arm));const hulls=robotHulls(arm);let count=0;
  graph.cad.traverse(o=>{const i=o.userData.linkIndex;if(!Number.isInteger(i))return;count++;const b=new THREE.Box3().setFromObject(o,true);for(let axis=0;axis<3;axis++){assert.ok(b.min.getComponent(axis)>=hulls[i].min[axis]-.05);assert.ok(b.max.getComponent(axis)<=hulls[i].max[axis]+.05);}});assert.equal(count,7);
  const tcp=graph.tool.getWorldPosition(new THREE.Vector3());assert.ok(tcp.distanceTo(new THREE.Vector3(...pose(arm).tip))<1e-8);
  for(const closed of [false,true]){const target={...arm,closed};updateFR5(graph,target,pose(target));const parts=gripperParts(target);assert.equal(graph.tool.children.length,parts.length);graph.tool.children.forEach((mesh,i)=>assert.ok(mesh.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(...parts[i].position))<1e-8));}
 }
 assert.deepEqual(world,before);
});
test('convex surface intersection agrees with oriented-box SAT across varied poses',()=>{
 let seed=42;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let i=0;i<2000;i++){const box=()=>({position:[0,1,2].map(()=>rand()*200-100),rotation:rotationFromEuler([0,1,2].map(()=>rand()*360)),size:[0,1,2].map(()=>rand()*80+5)});const a=box(),b=box(),ha=boxHull(a),hb=boxHull(b);delete ha.box;delete hb.box;assert.equal(intersects(ha,hb),boxesIntersect(a,b));}
});

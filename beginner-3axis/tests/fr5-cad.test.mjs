import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Vector3,Box3} from 'three';
import {GLTFLoader} from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
import {fk,HOME,PROFILE,checkPose} from '../fr5/profile.mjs';
import {CAD_HULLS} from '../fr5/assets/collision-hulls.mjs';
import {parseProgram,Session} from '../fr5/session.mjs';
import {applyCadPose} from '../fr5/scene.mjs';
const bytes=await readFile(new URL('../fr5/assets/fr5-standard.glb',import.meta.url));
const provenance=JSON.parse(await readFile(new URL('../fr5/assets/PROVENANCE.json',import.meta.url),'utf8'));
const model=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
const links=[];model.traverse(n=>{if(Number.isInteger(n.userData.linkIndex))links[n.userData.linkIndex]=n;});
function pose(q){applyCadPose(model,q);}
function meshMinZ(link){let z=Infinity;link.traverse(n=>{if(!n.isMesh)return;const a=n.geometry.attributes.position;for(let i=0;i<a.count;i++)z=Math.min(z,new Vector3().fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).z);});return z;}
test('asset is sourced from the exact standard FR5 STEP, with no C/WML variant or end effector',()=>{assert.equal(provenance.archiveEntry,'FRCobots-V6.0 STEP Models/FR5-V6.0 Model.STEP');assert.equal(provenance.sourceSHA256,'d7a7e07f50a221dfba9ca807bc2a4241518fdfe162233b7c0d404341e78687be');assert.equal(provenance.endEffector,'none');assert.equal(provenance.variant,'standard');assert.equal(provenance.glbSHA256,createHash('sha256').update(bytes).digest('hex'));});
test('all seven CAD assemblies and all 37 solids are preserved in the compressed asset',()=>{assert.equal(links.length,7);let solids=0,triangles=0;model.traverse(n=>{if(n.isMesh){solids++;triangles+=n.geometry.index.count/3;}});assert.equal(solids,37);assert.equal(triangles,85146);assert.equal(triangles,provenance.triangles);assert.ok(bytes.length<1350000);assert.equal(provenance.compression.triangleCountUnchanged,true);for(let i=0;i<7;i++)assert.equal(links[i].userData.sourceAssembly,`RD37-FR5-V6.0-${i+1}`);});
test('zero pose reconstructs the source STEP envelope in millimetres',()=>{pose([0,0,0,0,0,0]);const box=new Box3().setFromObject(model,true);const actual=[...box.min.toArray(),...box.max.toArray()],expected=[-860.01004,-203.39293,0,74.49922,74.5,217.39396];actual.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<.35,`${i}: ${v}`));});
test('the position marker is on the actual bare flange face, with no external tool offset',()=>{assert.deepEqual(fk([0,0,0,0,0,0]).tip.map(v=>Math.round(v)),[-820,-202,50]);const flange=provenance.meshEvidence.find(m=>m.mesh===36);assert.ok(Math.abs(flange.localBounds.max[2]-100)<.001);assert.equal(flange.link,6);});
test('J6 turns only the CAD flange assembly; its centre stays fixed',()=>{pose(HOME);const before=links.map(n=>n.matrix.toArray()),q=[...HOME];q[5]=45;pose(q);for(let i=0;i<6;i++)assert.deepEqual(links[i].matrix.toArray(),before[i]);assert.notDeepEqual(links[6].matrix.toArray(),before[6]);assert.ok(Math.hypot(...fk(q).tip.map((v,i)=>v-fk(HOME).tip[i]))<1e-7);});
test('each joint moves exactly its downstream CAD assemblies',()=>{for(let j=0;j<6;j++){pose(HOME);const before=links.map(n=>n.matrix.toArray()),q=[...HOME];q[j]+=17;pose(q);for(let i=0;i<7;i++){if(i<=j)assert.deepEqual(links[i].matrix.toArray(),before[i],`J${j+1} moved upstream ${i}`);else assert.notDeepEqual(links[i].matrix.toArray(),before[i],`J${j+1} failed to move ${i}`);}}});
test('CAD convex hull floor extrema match the rendered surfaces at varied joint angles',()=>{for(const q of [HOME,[0,0,0,0,0,0],[30,-110,70,-80,-65,25],[0,60,0,0,0,0]]){pose(q);let lowest=Infinity;for(let i=1;i<7;i++){const actual=meshMinZ(links[i]);const hull=Math.min(...CAD_HULLS[i].map(p=>new Vector3(...p).applyMatrix4(links[i].matrixWorld).z));assert.ok(Math.abs(actual-hull)<.0002,`${i}: ${actual} / ${hull}`);lowest=Math.min(lowest,actual);}assert.equal(checkPose(q),lowest<-.2?'floorCollision':null);}});
test('old gripper recordings and gripper actions are rejected rather than silently replayed',()=>{const p=new Session().program;assert.equal(p.schema,'bnta.fr5.program/3');assert.equal(p.profile,PROFILE);assert.equal('closed' in p.start,false);assert.throws(()=>parseProgram({...p,schema:'bnta.fr5.program/1',profile:'fr5-v6-reference-1'}),/invalidProgram/);assert.throws(()=>parseProgram({...p,steps:[{type:'gripper',closed:true}]}),/invalidProgram/);assert.equal(typeof new Session().grip,'undefined');});

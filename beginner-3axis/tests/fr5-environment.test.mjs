import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
import {CollisionWorld,colliderFromModel,boxModel,prepareObject,repositionObject,validateObject} from '../fr5/environment.mjs';
import {HOME,fk,checkPath} from '../fr5/profile.mjs';
import {Session} from '../fr5/session.mjs';
import {createToolModel} from '../fr5/tool-models.mjs';
import {PRESETS} from '../fr5/tooling.mjs';
import {packWorkspace,unpackWorkspace,waypointCSV} from '../fr5/workspace-file.mjs';
import {assetHash} from '../fr5/tool-hash.mjs';
import {environmentStrings} from '../fr5/environment-i18n.mjs';
const bytes=await readFile(new URL('../fr5/assets/fr5-standard.glb',import.meta.url));
const cad=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
const world=()=>{const w=new CollisionWorld();w.setRobot(cad);return w;};
const data=(pose,size=[100,100,100])=>({id:'fixture',name:'Fixture',kind:'box',pose,units:'mm',scale:1,collision:true,locked:false,assetId:null,size});
const obstacle=(pose,size)=>{const d=data(pose,size);return prepareObject(d,boxModel(d.size));};
test('CAD mesh collisions, solid containment, transforms and disabled decoration',()=>{
 const w=world(),p=fk(HOME).tip,o=obstacle([p[0],p[1],p[2]-20,0,0,0],[40,40,40]);w.setObjects([o]);assert.equal(w.check(HOME).error,'environmentCollision');
 repositionObject(o,{...o.data,pose:[p[0]-100,p[1],p[2]-150,0,0,45],size:[40,40,40]});assert.equal(w.check(HOME),null);
 const container=obstacle([-400,0,10,0,0,0],[2000,2000,1500]);w.setObjects([container]);assert.equal(w.check(HOME).error,'environmentCollision');container.data.collision=false;assert.equal(w.check(HOME),null);
});
test('tool surfaces block objects that the bare flange clears',()=>{
 const w=world(),p=fk(HOME).tip,o=obstacle([p[0],p[1],p[2]-130,0,0,0],[20,20,20]);w.setObjects([o]);assert.equal(w.check(HOME),null);w.setTool(createToolModel(PRESETS[1]));assert.equal(w.check(HOME).link,7);
});
test('a thin wall between clear endpoints stops swept motion',()=>{
 // A tiny mesh on the end of a 1000 mm rotating lever crosses a 0.01 mm wall
 // between two clear poses only 0.5 degrees apart.
 const w=new CollisionWorld();w.ready=true;const root=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1));root.geometry.translate(1000,0,200);w.links=[{index:1,body:colliderFromModel(root)}];
 const d={...data([1000,0,190,0,0,0]),kind:'model',assetId:'a'.repeat(64)},o=prepareObject(d,boxModel([10,.01,20]));w.setObjects([o]);const a=[-.25,0,0,0,0,0],b=[.25,0,0,0,0,0];assert.equal(w.check(a),null);assert.equal(w.check(b),null);assert.equal(w.sweep(a,b).error,'environmentCollision');
});
test('real openings remain open instead of blocking the whole model bounding box',()=>{
 const w=new CollisionWorld();w.ready=true;w.links=[{index:1,body:colliderFromModel(new THREE.Mesh(new THREE.BoxGeometry(20,20,20)))}];const model=new THREE.Group();for(const x of [-100,100]){const part=boxModel([30,100,100]);part.position.set(x,0,-50);model.add(part);}const d={...data([0,0,0,0,0,0]),kind:'model',assetId:'a'.repeat(64)};w.setObjects([prepareObject(d,model)]);assert.equal(w.check([0,0,0,0,0,0]),null);
 const blocked=obstacle([0,0,-50,0,0,0],[30,100,100]);w.setObjects([blocked]);assert.equal(w.check([0,0,0,0,0,0]).error,'environmentCollision');
});
test('multiple disconnected solids in a single imported mesh each detect containment',()=>{
 const w=new CollisionWorld();w.ready=true;w.links=[{index:1,body:colliderFromModel(new THREE.Mesh(new THREE.BoxGeometry(20,20,20)))}];const outside=new THREE.BoxGeometry(2,2,2).toNonIndexed(),inside=new THREE.BoxGeometry(2,2,2).toNonIndexed();outside.translate(100,100,100);const a=outside.attributes.position.array,b=inside.attributes.position.array,all=new Float32Array(a.length+b.length);all.set(a);all.set(b,a.length);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(all,3));const model=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial()),d={...data([0,0,0,0,0,0]),kind:'model',assetId:'a'.repeat(64)};w.setObjects([prepareObject(d,model)]);assert.equal(w.check([0,0,0,0,0,0]).error,'environmentCollision');
});
test('session blocks manual movement and replay when its environment changes',()=>{
 const w=world(),s=new Session();s.world=w;const q=[5,...HOME.slice(1)];s.startRecording();s.move(q,45);while(s.busy)s.tick(.1);s.stopRecording();s.run(45);while(s.busy)s.tick(.1);assert.equal(s.result,'complete');const p=fk(q).tip;w.setObjects([obstacle([p[0],p[1],p[2]-20,0,0,0],[40,40,40])]);assert.throws(()=>s.move(HOME),/environmentCollision/);assert.throws(()=>s.run(),/blockedProgram/);assert.equal(s.busy,false);
});
test('workspace files are portable, authenticated, bounded and restore stopped editing states',async()=>{
 const s=new Session(),buf=new TextEncoder().encode('model bytes').buffer,id=await assetHash(buf),state={q:HOME,planned:HOME,control:'joints',program:s.program,objects:[],tools:[s.tool],speed:25,language:'zh',camera:{position:[-1000,-1000,1000],target:[0,0,200]}};
 const raw=await packWorkspace(state,[{id,format:'obj',filename:'fixture.obj',bytes:buf}]),parsed=await unpackWorkspace(raw);assert.deepEqual(parsed.q,HOME);assert.deepEqual(new Uint8Array(parsed.assets.get(id).bytes),new Uint8Array(buf));assert.equal(parsed.language,'zh');
 const corrupt=JSON.parse(raw);corrupt.assets[0].data=btoa('different');await assert.rejects(()=>unpackWorkspace(JSON.stringify(corrupt)),/invalidWorkspace/);
 const missing=JSON.parse(raw);missing.objects=[{...data([0,0,0,0,0,0]),kind:'model',assetId:'a'.repeat(64)}];await assert.rejects(()=>unpackWorkspace(JSON.stringify(missing)),/invalidWorkspace/);
 assert.throws(()=>validateObject({...data([0,0,0,0,0,0]),scale:NaN}),/invalidEnvironment/);assert.match(waypointCSV(s.program),/J1_deg.*J6_deg/);
});
test('all environment and export messages have English and Chinese pairs',()=>{for(const [key,pair]of Object.entries(environmentStrings))assert.ok(pair.length===2&&pair.every(s=>typeof s==='string'&&s.length),key);});

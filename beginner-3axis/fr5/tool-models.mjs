import * as THREE from 'three';
import {GLTFLoader} from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {STLLoader} from '../vendor/three/examples/jsm/loaders/STLLoader.js';
import {OBJLoader} from '../vendor/three/examples/jsm/loaders/OBJLoader.js';
import {UNITS} from './tooling.mjs';
export const MAX_FILE_BYTES=20*1024*1024,MAX_TRIANGLES=200000;
const material=()=>new THREE.MeshStandardMaterial({color:0x426b88,metalness:.45,roughness:.4});
export function inspectGLB(buffer){
 const v=new DataView(buffer);if(v.byteLength<20||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==v.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('invalidModel');
 const n=v.getUint32(12,true);if(n>buffer.byteLength-20)throw Error('invalidModel');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if((j.nodes?.length||0)>2000||(j.meshes?.length||0)>500||(j.accessors?.length||0)>5000)throw Error('modelTooLarge');
 for(const a of j.accessors||[])if(!Number.isInteger(a.count)||a.count<0||a.count>MAX_TRIANGLES*3)throw Error('modelTooLarge');
 // Validate the node forest before the loader recursively traverses it.
 const state=new Map();function visit(i,depth){if(depth>100||state.get(i)===1||!j.nodes?.[i])throw Error('invalidModel');if(state.get(i)===2)return;state.set(i,1);for(const c of j.nodes[i].children||[])visit(c,depth+1);state.set(i,2);}for(let i=0;i<(j.nodes?.length||0);i++)visit(i,0);
 if(j.skins?.length||j.animations?.length||j.extensionsRequired?.some(k=>!['KHR_materials_unlit','KHR_materials_pbrSpecularGlossiness'].includes(k))||j.buffers?.some(b=>b.uri)||j.images?.length||j.textures?.length)throw Error('geometryOnly');
 let count=0;for(const m of j.meshes||[])for(const p of m.primitives||[]){if(p.mode!==undefined&&p.mode!==4)throw Error('invalidModel');const a=j.accessors?.[p.indices??p.attributes?.POSITION];if(!a||!Number.isInteger(a.count)||a.count<0||a.count>MAX_TRIANGLES*3)throw Error('modelTooLarge');count+=a.count/3;}
 if(count>MAX_TRIANGLES||!count)throw Error('modelTooLarge');return j;
}
export async function parseToolModel(buffer,format){
 if(!(buffer instanceof ArrayBuffer)||!buffer.byteLength||buffer.byteLength>MAX_FILE_BYTES)throw Error('modelTooLarge');
 let source;
 try{
  if(format==='glb'){inspectGLB(buffer);const manager=new THREE.LoadingManager();manager.setURLModifier(()=>{throw Error('geometryOnly');});source=(await new GLTFLoader(manager).parseAsync(buffer,'')).scene;}
  else if(format==='stl'){
   if(buffer.byteLength<84)throw Error('invalidModel');const n=new DataView(buffer).getUint32(80,true),header=new TextDecoder().decode(buffer.slice(0,10)),binary=84+n*50===buffer.byteLength||!/^.{0,4}solid/s.test(header);
   if(binary){if(n>MAX_TRIANGLES)throw Error('modelTooLarge');if(84+n*50!==buffer.byteLength)throw Error('invalidModel');}
   else{const ascii=new TextDecoder().decode(buffer);if((ascii.match(/\bfacet\s+normal\b/g)||[]).length>MAX_TRIANGLES)throw Error('modelTooLarge');}
   source=new THREE.Mesh(new STLLoader().parse(buffer),material());
  }else if(format==='obj'){
   const raw=new TextDecoder().decode(buffer);let faces=0,vertices=0;for(const line of raw.split('\n')){if(/^\s*f\s/.test(line))faces+=Math.max(0,line.trim().split(/\s+/).length-3);if(/^\s*v\s/.test(line))vertices++;}if(faces>MAX_TRIANGLES||vertices>MAX_TRIANGLES*3)throw Error('modelTooLarge');
   source=new OBJLoader().parse(raw);
  }else throw Error('modelFormat');
  source.updateMatrixWorld(true);const group=new THREE.Group();let count=0;
  source.traverse(n=>{if(!n.isMesh)return;if(n.isSkinnedMesh||n.morphTargetInfluences?.length)throw Error('geometryOnly');const g=n.geometry.clone().applyMatrix4(n.matrixWorld),a=g.attributes.position;if(!a)throw Error('invalidModel');count+=(g.index?.count||a.count)/3;if(count>MAX_TRIANGLES)throw Error('modelTooLarge');for(let i=0;i<a.count;i++)if(!Number.isFinite(a.getX(i))||!Number.isFinite(a.getY(i))||!Number.isFinite(a.getZ(i)))throw Error('invalidModel');if(!g.attributes.normal)g.computeVertexNormals();g.deleteAttribute('color');const mesh=new THREE.Mesh(g,material());mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);});
  if(!count)throw Error('invalidModel');const box=new THREE.Box3().setFromObject(group,true);if(box.isEmpty()||box.getSize(new THREE.Vector3()).length()<=1e-8)throw Error('invalidModel');
  const c=box.getCenter(new THREE.Vector3()),shift=new THREE.Vector3(-c.x,-c.y,-box.min.z);group.children.forEach(m=>m.geometry.translate(...shift.toArray()));box.translate(shift);
  return {model:group,bounds:{min:box.min.toArray(),max:box.max.toArray()},triangles:count};
 }catch(e){throw Error(['modelTooLarge','modelFormat','geometryOnly','invalidModel'].includes(e.message)?e.message:'invalidModel');}
 finally{if(source)disposeModel(source);}
}
export function disposeModel(root){const geometries=new Set(),materials=new Set();root.traverse(n=>{if(n.geometry)geometries.add(n.geometry);for(const m of n.material?(Array.isArray(n.material)?n.material:[n.material]):[])materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
export function createToolModel(tool,custom=null){
 const root=new THREE.Group(),body=custom||new THREE.Group();
 const add=(g,z,color=0x426b88,x=0)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,metalness:.45,roughness:.4}));m.position.set(x,0,z);m.castShadow=true;m.receiveShadow=true;body.add(m);return m;};
 const cylinder=(top,bottom,h,z,color)=>{const g=new THREE.CylinderGeometry(top,bottom,h,32);g.rotateX(Math.PI/2);return add(g,z,color);};
 if(tool.kind==='probe'){cylinder(20,20,30,15);cylinder(5,5,110,85,0xc1cbd2);const g=new THREE.ConeGeometry(5,10,24);g.rotateX(Math.PI/2);add(g,145,0xe8973c);}
 if(tool.kind==='suction'){cylinder(20,20,25,12.5);cylinder(10,10,60,55,0xc1cbd2);cylinder(32,12,25,97.5,0x313e47);}
 if(tool.kind==='gripper'){add(new THREE.BoxGeometry(84,48,60),30);for(const x of [-30,30])add(new THREE.BoxGeometry(14,24,70),95,0xc1cbd2,x);}
 body.position.set(...tool.placement.slice(0,3));body.rotation.set(...tool.placement.slice(3).map(v=>v*Math.PI/180),'ZYX');body.scale.setScalar(tool.scale*UNITS[tool.units]);root.add(body);return root;
}

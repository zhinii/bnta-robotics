// Offline build: node tools/build-cad.mjs <official-FR5-STEP> <occt-import-js-module> <meshoptimizer-module-URL>
// Requires project Three.js, occt-import-js 0.0.23 and meshoptimizer 0.22.0.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {Matrix4,Vector3} from 'three';
import {ConvexHull} from 'three/examples/jsm/math/ConvexHull.js';
import {fk,PROFILE} from '../rig.mjs';
import {compressCAD} from './compress-cad.mjs';
const require=createRequire(import.meta.url),input=process.argv[2],modulePath=process.argv[3]||'occt-import-js';
if(!input)throw Error('Provide the standard FR5-V6.0 Model.STEP source file.');
const source=await fs.readFile(input),sourceHash=createHash('sha256').update(source).digest('hex');
if(sourceHash!=='d7a7e07f50a221dfba9ca807bc2a4241518fdfe162233b7c0d404341e78687be')throw Error('Unexpected STEP source: check standard FR5 provenance before rebuilding.');
const occt=await require(modulePath)();
const data=occt.ReadStepFile(source,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.35,angularDeflection:.4});
if(!data.success)throw Error('STEP import failed');
const assemblies=data.root.children[0]?.children;
if(assemblies?.length!==7||assemblies.some((n,i)=>n.name!==`RD37-FR5-V6.0-${i+1}`))throw Error('Unexpected CAD assembly tree');
const out=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets');await fs.mkdir(out,{recursive:true});
const zero=fk([0,0,0,0,0,0]),matrix=(r,p)=>new Matrix4().set(r[0],r[1],r[2],p[0],r[3],r[4],r[5],p[1],r[6],r[7],r[8],p[2],0,0,0,1);
const gltf={asset:{version:'2.0',generator:'BNTA: manufacturer STEP / OpenCascade 0.35 mm tessellation',copyright:'Source CAD: FAIRINO. See PROVENANCE.json.'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'FR5_STANDARD',children:[],extras:{model:'FR5',endEffector:'none',profile:PROFILE}}],meshes:[],materials:[{name:'Housing finish',pbrMetallicRoughness:{baseColorFactor:[.84,.86,.88,1],metallicFactor:.22,roughnessFactor:.36}},{name:'Joint cover finish',pbrMetallicRoughness:{baseColorFactor:[.94,.28,.035,1],metallicFactor:.12,roughnessFactor:.4}},{name:'Fasteners and mounting flange',pbrMetallicRoughness:{baseColorFactor:[.33,.37,.42,1],metallicFactor:.78,roughnessFactor:.31}}],buffers:[],bufferViews:[],accessors:[]};
const chunks=[],hulls=[],meshEvidence=[];let offset=0,triangles=0,vertices=0;
function accessor(array,type,componentType,target,min,max){const buffer=Buffer.from(array.buffer,array.byteOffset,array.byteLength);const index=gltf.bufferViews.length;gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:buffer.byteLength,target});chunks.push(buffer);offset+=buffer.byteLength;const padding=(4-offset%4)%4;if(padding){chunks.push(Buffer.alloc(padding));offset+=padding;}const a=gltf.accessors.length;gltf.accessors.push({bufferView:index,componentType,count:array.length/(type==='VEC3'?3:1),type,...(min?{min,max}:{})});return a;}
for(const [link,assembly]of assemblies.entries()){
 const pose=link?matrix(zero.frames[link-1],zero.origins[link-1]):new Matrix4(),inverse=pose.clone().invert(),basis=inverse.clone().setPosition(0,0,0),points=[];
 const nodeIndex=gltf.nodes.length;gltf.nodes.push({name:link?`FR5_J${link}`:'FR5_BASE',matrix:pose.toArray(),children:[],extras:{linkIndex:link,sourceAssembly:assembly.name}});gltf.nodes[0].children.push(nodeIndex);
 for(const meshIndex of assembly.meshes){const m=data.meshes[meshIndex],pos=[],norm=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<m.attributes.position.array.length;i+=3){const raw=m.attributes.position.array,v=new Vector3(raw[i],-raw[i+2],raw[i+1]).applyMatrix4(inverse);pos.push(v.x,v.y,v.z);points.push(v);v.toArray().forEach((x,j)=>{min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x);});const n=m.attributes.normal.array;const normal=new Vector3(n[i],-n[i+2],n[i+1]).transformDirection(basis);norm.push(normal.x,normal.y,normal.z);}
  const pa=accessor(new Float32Array(pos),'VEC3',5126,34962,min,max),na=accessor(new Float32Array(norm),'VEC3',5126,34962),small=pos.length/3<=65535,ia=accessor(small?new Uint16Array(m.index.array):new Uint32Array(m.index.array),'SCALAR',small?5123:5125,34963);
  // AP203 source carries no colours: finishes are presentation only. Geometry,
  // including the flange, caps, screws, connectors and bores, is unmodified CAD.
  const isFastener=m.brep_faces.length===18,cover=[2,23,24,31].includes(meshIndex),material=meshIndex===36||isFastener?2:cover?1:0;
  const mi=gltf.meshes.length;gltf.meshes.push({name:`${assembly.name}_solid_${meshIndex}`,primitives:[{attributes:{POSITION:pa,NORMAL:na},indices:ia,material}]});gltf.nodes[nodeIndex].children.push(gltf.nodes.length);gltf.nodes.push({name:`CAD_solid_${meshIndex}`,mesh:mi,extras:{sourceMesh:meshIndex}});
  triangles+=m.index.array.length/3;vertices+=pos.length/3;meshEvidence.push({mesh:meshIndex,link,triangles:m.index.array.length/3,vertices:pos.length/3,localBounds:{min,max}});
 }
 const unique=new Map();for(const face of new ConvexHull().setFromPoints(points).faces){let edge=face.edge;do{const p=edge.head().point;unique.set(p.toArray().map(v=>v.toFixed(5)).join(','),p.toArray().map(v=>+v.toFixed(5)));edge=edge.next;}while(edge!==face.edge);}
 hulls.push([...unique.values()]);
}
gltf.buffers=[{byteLength:offset}];const bin=Buffer.concat(chunks),json=Buffer.from(JSON.stringify(gltf)),jsonPad=Buffer.alloc((4-json.length%4)%4,32),jsonChunk=Buffer.concat([json,jsonPad]),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+jsonChunk.length+8+bin.length,8);header.writeUInt32LE(jsonChunk.length,12);header.writeUInt32LE(0x4e4f534a,16);const binHeader=Buffer.alloc(8);binHeader.writeUInt32LE(bin.length,0);binHeader.writeUInt32LE(0x004e4942,4);const rawGLB=Buffer.concat([header,jsonChunk,binHeader,bin]);
const {MeshoptEncoder,MeshoptDecoder}=await import(process.argv[4]||'meshoptimizer'),packed=await compressCAD(rawGLB,MeshoptEncoder,MeshoptDecoder),glb=packed.glb;
await fs.writeFile(path.join(out,'fr5-standard.glb'),glb);await fs.writeFile(path.join(out,'collision-hulls.mjs'),'// Generated from the same standard FR5 STEP surfaces as fr5-standard.glb.\nexport const CAD_HULLS='+JSON.stringify(hulls)+';\n');
const provenance={model:'FR5',variant:'standard',endEffector:'none',manufacturer:'FAIRINO',sourceURL:'https://fairino.support/download/FRCobots-V6.0%20STEP%20Models.zip',archiveSHA256:'1f6f28e7a62bfb70eab7066733c0f7bad0695a943597dcdda70261a0a4d0f392',archiveEntry:'FRCobots-V6.0 STEP Models/FR5-V6.0 Model.STEP',sourceSHA256:sourceHash,stepFileBytes:source.length,stepExportDate:'2024-11-14',conversion:{tool:'occt-import-js',version:'0.0.23',linearDeflectionMM:.35,angularDeflectionRadians:.4,units:'mm',cadToWorld:'[x,-z,y]',sourcePose:'six joints at zero',colours:'AP203 file has no colours; housing, cover and metal finishes assigned for presentation'},parts:7,solids:37,triangles,vertices,compression:packed.compression,glbBytes:glb.length,glbSHA256:createHash('sha256').update(glb).digest('hex'),collisionHullVertices:hulls.map(h=>h.length),meshEvidence};
await fs.writeFile(path.join(out,'PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');console.log(JSON.stringify({...provenance,meshEvidence:undefined},null,2));

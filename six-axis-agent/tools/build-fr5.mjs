// Offline derivative of the SAME manufacturer CAD used in the FR5 control tool.
// Keep every triangle/solid. Quantize positions to 16 bits, normals to 8 bits,
// weld identical attribute tuples and use 16-bit indices where possible.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Vector3} from 'three';
import {ConvexHull} from 'three/examples/jsm/math/ConvexHull.js';
const input=new URL('../../beginner-3axis/fr5/assets/fr5-standard.glb',import.meta.url);
const out=new URL('../assets/',import.meta.url);let raw=await fs.readFile(input);
const sha=b=>createHash('sha256').update(b).digest('hex');
const sourceHash='aee277fa843122d04d1c2f7d452ffdbbc253395c1a077f19b500525bbe146b38';
// Other workspaces may retessellate the shared CAD independently. Pin the
// verified 0.15 mm source so this derivative stays reproducible.
if(sha(raw)!==sourceHash)raw=execFileSync('git',['show','7dc90bb:beginner-3axis/fr5/assets/fr5-standard.glb'],{cwd:fileURLToPath(new URL('../../',import.meta.url)),maxBuffer:20_000_000});
if(sha(raw)!==sourceHash)throw Error('FR5 source changed; review provenance before rebuilding');
const jsonLength=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+jsonLength)),bin=raw.subarray(28+jsonLength);
function read(index){const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],size=a.type==='VEC3'?3:1;return new Type(bin.buffer.slice(bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0)+a.count*size*Type.BYTES_PER_ELEMENT));}
const result=structuredClone(doc);result.buffers=[];result.bufferViews=[];result.accessors=[];
result.extensionsUsed=['KHR_mesh_quantization'];result.extensionsRequired=['KHR_mesh_quantization'];
result.asset.generator='BNTA FR5 compact CAD: all source triangles, 16-bit position / 8-bit normal quantization';
const chunks=[];let offset=0,vertices=0,triangles=0,maxError=0,maxNormalError=0;
function accessor(array,type,componentType,target,extra={}){const b=Buffer.from(array.buffer),view=result.bufferViews.length;result.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target});chunks.push(b);offset+=b.length;const pad=(4-offset%4)%4;chunks.push(Buffer.alloc(pad));offset+=pad;result.accessors.push({bufferView:view,componentType,count:array.length/(type==='VEC3'?3:1),type,...extra});return result.accessors.length-1;}
for(let mi=0;mi<doc.meshes.length;mi++){
 const p=doc.meshes[mi].primitives[0],pos=read(p.attributes.POSITION),norm=read(p.attributes.NORMAL),idx=read(p.indices),a=doc.accessors[p.attributes.POSITION];
 const origin=a.min,span=Math.max(...a.max.map((x,i)=>x-origin[i])),qpos=[],qnorm=[],remap=[],unique=new Map();
 for(let i=0;i<pos.length;i+=3){const v=[0,1,2].map(k=>Math.round((pos[i+k]-origin[k])/span*65535)),n=[0,1,2].map(k=>Math.round(Math.max(-1,Math.min(1,norm[i+k]))*127)),key=[...v,...n].join(',');
  maxError=Math.max(maxError,Math.hypot(...v.map((x,k)=>origin[k]+x/65535*span-pos[i+k])));
  const len=Math.hypot(...n),dot=n.reduce((s,x,k)=>s+x/len*norm[i+k],0);maxNormalError=Math.max(maxNormalError,Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI);
  if(!unique.has(key)){unique.set(key,qpos.length/3);qpos.push(...v);qnorm.push(...n);}remap.push(unique.get(key));
 }
 const count=qpos.length/3,indices=Array.from(idx,x=>remap[x]);
 // WebGL vertex attributes have four-byte-aligned strides.
 const packedNormals=new Int8Array(count*4);for(let i=0;i<count;i++)packedNormals.set(qnorm.slice(i*3,i*3+3),i*4);
 const packedPositions=new Uint16Array(count*4);for(let i=0;i<count;i++)packedPositions.set(qpos.slice(i*3,i*3+3),i*4);
 const pv=result.bufferViews.length,pb=Buffer.from(packedPositions.buffer);result.bufferViews.push({buffer:0,byteOffset:offset,byteLength:pb.length,byteStride:8,target:34962});chunks.push(pb);offset+=pb.length;const pa=result.accessors.length;
 result.accessors.push({bufferView:pv,componentType:5123,count,type:'VEC3',normalized:true,min:[0,1,2].map(k=>Math.min(...qpos.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...qpos.filter((_,i)=>i%3===k)))});
 const normalView=result.bufferViews.length,b=Buffer.from(packedNormals.buffer);result.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,byteStride:4,target:34962});chunks.push(b);offset+=b.length;const na=result.accessors.length;result.accessors.push({bufferView:normalView,componentType:5120,count,type:'VEC3',normalized:true});
 const ia=accessor(count<=65535?new Uint16Array(indices):new Uint32Array(indices),'SCALAR',count<=65535?5123:5125,34963);
 result.meshes[mi].primitives=[{...p,attributes:{POSITION:pa,NORMAL:na},indices:ia}];
 const node=result.nodes.find(n=>n.mesh===mi);node.translation=origin;node.scale=[span,span,span];
 vertices+=count;triangles+=indices.length/3;
}
result.buffers=[{byteLength:offset}];const body=Buffer.concat(chunks),json=Buffer.from(JSON.stringify(result)),padding=Buffer.alloc((4-json.length%4)%4,32),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+padding.length+body.length,8);header.writeUInt32LE(json.length+padding.length,12);header.writeUInt32LE(0x4e4f534a,16);binHeader.writeUInt32LE(body.length,0);binHeader.writeUInt32LE(0x004e4942,4);
const glb=Buffer.concat([header,json,padding,binHeader,body]);await fs.mkdir(out,{recursive:true});await fs.writeFile(new URL('fr5-compact.glb',out),glb);
// Conservative 26-direction convex envelopes in each native joint frame.
// They enclose every CAD vertex, avoid a bounding box across an entire robot,
// and are much cheaper to check than the tessellated display surfaces.
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dirs=[];
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)dirs.push([x,y,z]);
const cages=[];
for(const assembly of doc.nodes.filter(n=>Number.isInteger(n.extras?.linkIndex))){
 const points=assembly.children.flatMap(index=>{const pos=read(doc.meshes[doc.nodes[index].mesh].primitives[0].attributes.POSITION);return Array.from({length:pos.length/3},(_,i)=>Array.from(pos.slice(i*3,i*3+3)));});
 const limits=dirs.map(d=>Math.max(...points.map(p=>dot(p,d)))+.015),corners=[];
 for(let a=0;a<dirs.length;a++)for(let b=a+1;b<dirs.length;b++)for(let c=b+1;c<dirs.length;c++){
  const bc=cross(dirs[b],dirs[c]),ca=cross(dirs[c],dirs[a]),ab=cross(dirs[a],dirs[b]),det=dot(dirs[a],bc);if(Math.abs(det)<1e-9)continue;
  const p=bc.map((v,i)=>(v*limits[a]+ca[i]*limits[b]+ab[i]*limits[c])/det);
  if(dirs.every((d,i)=>dot(p,d)<=limits[i]+1e-6)&&!corners.some(v=>Math.hypot(...v.map((x,i)=>x-p[i]))<1e-5))corners.push(p);
 }
 const hull=new ConvexHull().setFromPoints(corners.map(p=>new Vector3(...p))),faces=[],used=[],map=new Map();
 for(const f of hull.faces){let edge=f.edge,face=[];do{const p=edge.head().point.toArray(),key=p.join(',');if(!map.has(key)){map.set(key,used.length);used.push(p.map(x=>+x.toFixed(5)));}face.push(map.get(key));edge=edge.next;}while(edge!==f.edge);faces.push(face);}
 cages.push({kind:'convex',vertices:used,faces,part:assembly.extras.linkIndex?'FR5 link '+assembly.extras.linkIndex:'FR5 base'});
}
await fs.writeFile(new URL('fr5-colliders.mjs',out),'// Generated by tools/build-fr5.mjs. Native FR5 millimetres; conservative CAD envelopes.\nexport const FR5_COLLIDERS='+JSON.stringify(cages)+';\n');
const provenance={model:'FAIRINO FR5',sourceRevision:'7dc90bb',source:'../../beginner-3axis/fr5/assets/fr5-standard.glb',sourceSHA256:sourceHash,sourceBytes:raw.length,bytes:glb.length,sha256:sha(glb),solids:doc.meshes.length,rigidAssemblies:7,triangles,vertices,maxPositionErrorMM:maxError,maxNormalErrorDegrees:maxNormalError,optimization:'All triangles and 37 CAD solids retained. 16-bit positions, 8-bit normals, welded identical attributes, 16-bit indices.',sceneScale:.4,collision:'26-direction conservative envelopes derived from source CAD vertices'};
await fs.writeFile(new URL('fr5-provenance.json',out),JSON.stringify(provenance,null,2)+'\n');console.log(JSON.stringify(provenance,null,2));

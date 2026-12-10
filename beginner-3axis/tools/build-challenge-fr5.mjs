// Offline lightweight derivative of the control workspace's standard FR5 CAD.
// Usage: node tools/build-challenge-fr5.mjs <meshopt_simplifier.module.js URL>
import {writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const {MeshoptSimplifier:s}=await import(process.argv[2]||'meshoptimizer/meshopt_simplifier.module.js');await s.ready;s.useExperimentalFeatures=true;
const sourceRevision='7dc90bb',source=execFileSync('git',['show',sourceRevision+':beginner-3axis/fr5/assets/fr5-standard.glb'],{maxBuffer:20000000}),sourceHash=createHash('sha256').update(source).digest('hex');
if(sourceHash!=='aee277fa843122d04d1c2f7d452ffdbbc253395c1a077f19b500525bbe146b38')throw Error('Unexpected standard FR5 source asset');
const jsonLength=source.readUInt32LE(12),original=JSON.parse(source.subarray(20,20+jsonLength).toString()),bin=source.subarray(28+jsonLength);
const out=structuredClone(original);out.bufferViews=[];out.accessors=[];out.asset.generator='BNTA FR5 challenge mesh: bounded CAD simplification';
const chunks=[];let offset=0,triangles=0,vertices=0,maxError=0;
function input(index){const a=original.accessors[index],b=original.bufferViews[a.bufferView],n=a.count*(a.type==='VEC3'?3:1),Type=a.componentType===5126?Float32Array:a.componentType===5125?Uint32Array:Uint16Array;return new Type(bin.buffer,bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),n).slice();}
function append(array,type,componentType,target,min,max){const b=Buffer.from(array.buffer),view=out.bufferViews.length;out.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target});chunks.push(b);offset+=b.length;const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}const i=out.accessors.length;out.accessors.push({bufferView:view,componentType,count:array.length/(type==='VEC3'?3:1),type,...(min?{min,max}:{})});return i;}
for(const mesh of out.meshes)for(const primitive of mesh.primitives){
 const pos=input(primitive.attributes.POSITION),norm=input(primitive.attributes.NORMAL),indices=new Uint32Array(input(primitive.indices));
 const [reduced,error]=s.simplifyWithAttributes(indices,pos,3,norm,3,[.5,.5,.5],null,Math.max(12,Math.floor(indices.length*.22/3)*3),.45,['ErrorAbsolute']);
 const [remap,count]=s.compactMesh(reduced),p=new Float32Array(count*3),n=new Float32Array(count*3),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<remap.length;i++)if(remap[i]!==0xffffffff)for(let j=0;j<3;j++){const v=pos[i*3+j];p[remap[i]*3+j]=v;n[remap[i]*3+j]=norm[i*3+j];min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);}
 primitive.attributes={POSITION:append(p,'VEC3',5126,34962,min,max),NORMAL:append(n,'VEC3',5126,34962)};primitive.indices=append(count<65536?new Uint16Array(reduced):reduced,'SCALAR',count<65536?5123:5125,34963);
 triangles+=reduced.length/3;vertices+=count;maxError=Math.max(maxError,error);
}
out.buffers=[{byteLength:offset}];const raw=Buffer.from(JSON.stringify(out)),json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]),binary=Buffer.concat(chunks),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+binary.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);binHeader.writeUInt32LE(binary.length);binHeader.writeUInt32LE(0x004e4942,4);
const result=Buffer.concat([header,json,binHeader,binary]),dir=new URL('../assets/challenge-fr5/',import.meta.url);await mkdir(dir,{recursive:true});await writeFile(new URL('fr5-light.glb',dir),result);
// Pin kinematics and full-resolution envelopes to the same reviewed source revision.
for(const [input,output] of [['rig.mjs','rig.mjs'],['assets/collision-hulls.mjs','collision-hulls.mjs']]){let data=execFileSync('git',['show',sourceRevision+':beginner-3axis/fr5/'+input]).toString();if(input==='rig.mjs')data=data.replace("'../challenge-kinematics.mjs'","'../../challenge-kinematics.mjs'");await writeFile(new URL(output,dir),data);}
const provenance={model:'standard FAIRINO FR5',sourceRevision,source:'../../fr5/assets/fr5-standard.glb',sourceSHA256:sourceHash,sourceBytes:source.length,assemblies:7,solids:out.meshes.length,triangles,vertices,bytes:result.length,simplification:{library:'meshoptimizer 0.22.0',targetRatio:.22,maxErrorMM:.45,reportedErrorMM:maxError,normalWeights:[.5,.5,.5]},sha256:createHash('sha256').update(result).digest('hex')};await writeFile(new URL('PROVENANCE.json',dir),JSON.stringify(provenance,null,2)+'\n');console.log(JSON.stringify(provenance));

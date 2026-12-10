// Compare the actual browser-decoded meshes with their uncompressed source.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function load(path){const b=await readFile(path),root=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene,meshes=[],links=[];root.traverse(n=>{if(n.isMesh)meshes.push(n);if(Number.isInteger(n.userData.linkIndex))links.push(n);});return {meshes,links};}
const [source,compressed]=await Promise.all(process.argv.slice(2,4).map(load));assert.ok(source&&compressed,'Provide original and compressed GLB paths');assert.equal(compressed.meshes.length,source.meshes.length);assert.equal(compressed.links.length,source.links.length);
let maxCoordinateErrorMM=0,maxNormalError=0,triangles=0;
for(let i=0;i<source.links.length;i++){assert.deepEqual(compressed.links[i].matrix.toArray(),source.links[i].matrix.toArray());assert.deepEqual(compressed.links[i].userData,source.links[i].userData);}
for(let i=0;i<source.meshes.length;i++){
 const a=source.meshes[i],b=compressed.meshes[i];assert.equal(a.name,b.name);assert.deepEqual(a.geometry.index.array,b.geometry.index.array);assert.deepEqual(a.material.color.toArray(),b.material.color.toArray());assert.equal(a.material.roughness,b.material.roughness);assert.equal(a.material.metalness,b.material.metalness);triangles+=b.geometry.index.count/3;
 for(const key of ['position','normal']){const x=a.geometry.attributes[key].array,y=b.geometry.attributes[key].array;assert.equal(y.length,x.length);for(let j=0;j<x.length;j++){const e=Math.abs(y[j]-x[j]);if(key==='position')maxCoordinateErrorMM=Math.max(maxCoordinateErrorMM,e);else maxNormalError=Math.max(maxNormalError,e);}}
}
assert.ok(maxCoordinateErrorMM<=.0002);assert.ok(maxNormalError<=.00001);console.log(JSON.stringify({parts:compressed.meshes.length,assemblies:compressed.links.length,triangles,maxCoordinateErrorMM,maxNormalError,indicesAndJointTransforms:'identical'}));

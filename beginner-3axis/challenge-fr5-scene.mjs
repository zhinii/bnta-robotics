import * as THREE from 'three';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {fk} from './assets/challenge-fr5/rig.mjs';
let template;
export async function loadFR5(){
 if(template)return;
 const result=await new GLTFLoader().loadAsync(new URL('./assets/challenge-fr5/fr5-light.glb',import.meta.url).href);
 let links=0,solids=0;result.scene.traverse(o=>{if(Number.isInteger(o.userData.linkIndex))links++;if(o.isMesh)solids++;});
 if(links!==7||solids!==37)throw Error('Invalid FR5 geometry');template=result.scene;
}
export function createFR5(ghost=false){
 if(!template)throw Error('FR5 not loaded');
 const group=new THREE.Group(),cad=template.clone(true),tool=new THREE.Group(),jaws=[];group.name='standard-fairino-fr5';group.add(cad,tool);
 const ghostMaterial=new THREE.MeshBasicMaterial({color:'#1677dc',transparent:true,opacity:.22,depthWrite:false});
 cad.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=ghost?ghostMaterial:o.material.clone();o.castShadow=!ghost;o.receiveShadow=!ghost;}});
 const metal=ghost?ghostMaterial:new THREE.MeshStandardMaterial({color:'#647080',roughness:.35,metalness:.65}),rubber=ghost?ghostMaterial:new THREE.MeshStandardMaterial({color:'#202731',roughness:.95});
 const part=(geometry,material,p)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...p);mesh.castShadow=!ghost;tool.add(mesh);return mesh;};
 const mount=part(new THREE.CylinderGeometry(13,13,4,32),metal,[0,0,38]);mount.rotation.x=Math.PI/2;
 const neck=part(new THREE.CylinderGeometry(7,7,8,20),metal,[0,0,32]);neck.rotation.x=Math.PI/2;
 part(new THREE.BoxGeometry(22,54,12),metal,[0,0,23]);
 for(const sign of [-1,1])jaws.push(part(new THREE.BoxGeometry(12,6,32),rubber,[0,26*sign,3]));
 tool.scale.setScalar(2);return {group,cad,tool,jaws};
}
export function updateFR5(graph,arm,toolPose,q=arm.q){
 const p=fk(q);graph.cad.position.set(...arm.base);graph.cad.rotation.z=arm.yaw*Math.PI/180;
 graph.cad.traverse(node=>{const i=node.userData.linkIndex;if(!Number.isInteger(i))return;node.matrixAutoUpdate=false;if(i===0){node.matrix.identity();return;}const r=p.frames[i-1],v=p.origins[i-1];node.matrix.set(r[0],r[1],r[2],v[0],r[3],r[4],r[5],v[1],r[6],r[7],r[8],v[2],0,0,0,1);});
 graph.tool.position.set(...toolPose.tip);const r=toolPose.rotation;graph.tool.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(r[0],r[1],r[2],0,r[3],r[4],r[5],0,r[6],r[7],r[8],0,0,0,0,1));
 graph.jaws.forEach((j,i)=>j.position.y=arm.closed?(arm.jawY||[-10,10])[i]:[-26,26][i]);graph.group.updateMatrixWorld(true);
}

import * as THREE from 'three';
import {GLTFLoader} from '../beginner-3axis/vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {fk,ROBOT_SCALE} from './kinematics.mjs?v=rulers-20261210-1';

// The seven CAD assemblies stay in their manufacturer joint frames. Only a
// uniform desk scale is applied; neither individual links nor caps are stretched.
export function poseFR5(root,q){
 const p=fk(q);
 root.traverse(node=>{
  const i=node.userData.linkIndex;if(!Number.isInteger(i))return;
  node.matrixAutoUpdate=false;
  if(i===0){node.matrix.makeScale(ROBOT_SCALE,ROBOT_SCALE,ROBOT_SCALE);return;}
  const r=p.frames[i-1].map(x=>x*ROBOT_SCALE),v=p.origins[i-1];
  node.matrix.set(r[0],r[1],r[2],v[0],r[3],r[4],r[5],v[1],r[6],r[7],r[8],v[2],0,0,0,1);
 });
 root.updateMatrixWorld(true);
}
let asset;
export async function loadFR5(){
 asset??=new GLTFLoader().loadAsync(new URL('./assets/fr5-compact.glb',import.meta.url).href).catch(error=>{asset=null;throw error;});
 const result=await asset,root=result.scene.clone(true);let links=0,meshes=0;
 root.name='FAIRINO FR5';
 root.traverse(o=>{if(Number.isInteger(o.userData.linkIndex))links++;if(o.isMesh){meshes++;o.castShadow=true;o.receiveShadow=true;o.userData.fr5SharedGeometry=true;}});
 if(links!==7||meshes!==37)throw Error('Unexpected FR5 CAD asset');
 return root;
}
export function ghostFR5(robot,q,color){
 const ghost=robot.clone(true),material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.24,depthWrite:false,depthTest:false});
 ghost.traverse(o=>{if(o.isMesh){o.material=material;o.castShadow=false;o.receiveShadow=false;o.renderOrder=8;}});
 poseFR5(ghost,q);return ghost;
}

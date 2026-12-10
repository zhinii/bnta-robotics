import * as THREE from 'three';
import {MeshBVH} from '../vendor/three-mesh-bvh/mesh-bvh.js';
import {fk,ORIGINS,FLANGE_OFFSET} from './rig.mjs';
import {UNITS} from './tooling.mjs';
export const MAX_OBJECTS=12,MAX_ENV_TRIANGLES=400000,CLEARANCE=.25;
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
export function validateObject(o){
 if(!o||typeof o.id!=='string'||!o.id||o.id.length>100||typeof o.name!=='string'||!o.name.trim()||o.name.length>100||!['model','box'].includes(o.kind)||!vector(o.pose,6)||o.pose.some((v,i)=>Math.abs(v)>(i<3?10000:360))||!Object.hasOwn(UNITS,o.units)||!Number.isFinite(o.scale)||o.scale<=0||o.scale>1000||typeof o.collision!=='boolean'||typeof o.locked!=='boolean')throw Error('invalidEnvironment');
 if(o.kind==='model'&&!/^[a-f0-9]{64}$/.test(o.assetId||''))throw Error('invalidEnvironment');
 if(o.kind==='box'&&(!vector(o.size,3)||o.size.some(v=>v<1||v>5000)))throw Error('invalidEnvironment');
 return {id:o.id,name:o.name.trim(),kind:o.kind,pose:[...o.pose],units:o.units,scale:o.scale,collision:o.collision,locked:o.locked,assetId:o.kind==='model'?o.assetId:null,size:o.kind==='box'?[...o.size]:null};
}
export function objectMatrix(o){return new THREE.Matrix4().compose(new THREE.Vector3(...o.pose.slice(0,3)),new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.pose.slice(3).map(v=>v*Math.PI/180),'ZYX')),new THREE.Vector3().setScalar(o.scale*UNITS[o.units]));}
export function frameMatrix(r,p){return new THREE.Matrix4().set(r[0],r[1],r[2],p[0],r[3],r[4],r[5],p[1],r[6],r[7],r[8],p[2],0,0,0,1);}
export function boxModel(size){const g=new THREE.BoxGeometry(...size);g.translate(0,0,size[2]/2);return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x8298aa,roughness:.75}));}
function componentProbes(data){
 // STL can put many disconnected solids into one mesh. Probe every connected
 // component, including small solids entirely inside another collider.
 const vertices=new Map(),parents=[],points=[];
 const find=i=>{let r=i;while(parents[r]!==r)r=parents[r];while(parents[i]!==i){const next=parents[i];parents[i]=r;i=next;}return r;};
 for(let i=0;i<data.length;i+=9){const ids=[];for(let j=0;j<9;j+=3){const p=[data[i+j],data[i+j+1],data[i+j+2]],key=p.join(',');let id=vertices.get(key);if(id===undefined){id=parents.length;vertices.set(key,id);parents.push(id);points.push(p);}ids.push(id);}for(let j=1;j<3;j++){const a=find(ids[0]),b=find(ids[j]);if(a!==b)parents[b]=a;}}
 return points.filter((_,i)=>find(i)===i).map(p=>new THREE.Vector3(...p));
}
// Position-only BVHs use the actual triangles. The object box is only a broad phase;
// openings in a model therefore stay open.
export function colliderFromModel(root){
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),parts=[];let count=0;
 root.traverse(n=>{if(!n.isMesh)return;const g=n.geometry,at=g.attributes.position,m=new THREE.Matrix4().multiplyMatrices(inverse,n.matrixWorld),idx=g.index,total=idx?idx.count:at.count;if(total%3)throw Error('invalidModel');const part=new Float32Array(total*3);for(let i=0;i<total;i++){const p=new THREE.Vector3().fromBufferAttribute(at,idx?idx.getX(i):i).applyMatrix4(m);part.set(p.toArray(),i*3);}parts.push(part);count+=part.length;});
 if(!count)return null;const data=new Float32Array(count);let offset=0;for(const p of parts){data.set(p,offset);offset+=p.length;}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(data,3));geometry.computeBoundingBox();geometry.boundsTree=new MeshBVH(geometry,{maxLeafTris:8});
 const b=geometry.boundingBox,radius=Math.max(...Array.from({length:8},(_,i)=>new THREE.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).length()));
 return {geometry,box:b,probes:componentProbes(data),radius};
}
const directions=[new THREE.Vector3(1,.371,.173).normalize(),new THREE.Vector3(.219,1,.431).normalize()];
function inside(body,p){
 if(!body.box.containsPoint(p))return false;
 return directions.every(d=>{const hits=body.geometry.boundsTree.raycast(new THREE.Ray(p,d),THREE.DoubleSide,1e-5).sort((a,b)=>a.distance-b.distance);let count=0,last=-Infinity;for(const h of hits)if(h.distance-last>1e-4){count++;last=h.distance;}return count%2===1;});
}
function contains(a,b,bToA){return b.probes.some(p=>inside(a,p.clone().applyMatrix4(bToA)))||a.probes.some(p=>inside(b,p.clone().applyMatrix4(bToA.clone().invert())));}
function boxDistance(a,b){return Math.hypot(Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x),Math.max(0,a.min.y-b.max.y,b.min.y-a.max.y),Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z));}
export class CollisionWorld{
 constructor(){this.links=[];this.tool=null;this.objects=[];this.ready=false;this.revision=0;}
 setRobot(root){this.links.forEach(l=>l.body.geometry.dispose());this.links=[];root.traverse(n=>{const index=n.userData.linkIndex;if(Number.isInteger(index)&&index>0){const body=colliderFromModel(n);if(body)this.links.push({index,body});}});this.ready=this.links.length===6;this.revision++;}
 setTool(model){this.tool?.geometry.dispose();this.tool=colliderFromModel(model);this.revision++;}
 setObjects(objects){this.objects=objects;this.revision++;}
 bodies(q){const p=fk(q),list=this.links.map(l=>({...l,matrix:frameMatrix(p.frames[l.index-1],p.origins[l.index-1])}));if(this.tool)list.push({index:7,body:this.tool,matrix:frameMatrix(p.rotation,p.tip)});return list;}
 // Bound every vertex's travel over a joint-space interval by the sum of joint arcs.
 travel(body,index,delta){let radius=body.radius+(index===7?Math.hypot(...FLANGE_OFFSET):0),distance=0;for(let j=Math.min(index-1,5);j>=0;j--){distance+=Math.abs(delta[j])*Math.PI/180*radius;if(j>0)radius+=Math.hypot(...ORIGINS[j]);}return distance;}
 query(q,delta=null){
  if(!this.ready)return {error:'collisionLoading'};
  for(const moving of this.bodies(q)){
   const {body,matrix,index}=moving,worldBox=body.box.clone().applyMatrix4(matrix),travel=delta?this.travel(body,index,delta):0;
   for(const object of this.objects){if(!object.data.collision)continue;const gap=travel+CLEARANCE;if(boxDistance(worldBox,object.worldBox)>gap)continue;
    const transform=new THREE.Matrix4().multiplyMatrices(object.inverse,matrix),localGap=gap/object.factor,bvh=object.body.geometry.boundsTree;
    const near=bvh.closestPointToGeometry(body.geometry,transform,{},null,localGap,localGap);
    if(near||contains(object.body,body,transform))return {error:'environmentCollision',objectId:object.data.id,objectName:object.data.name,link:index,clearance:CLEARANCE};
   }
  }return null;
 }
 check(q){return this.query(q);}
 sweep(from,to,depth=0){
  const delta=to.map((v,i)=>v-from[i]),candidate=this.query(from,delta);if(!candidate)return null;
  const start=this.check(from);if(start)return {...start,q:from};
  const maxTravel=Math.max(...this.bodies(from).map(b=>this.travel(b.body,b.index,delta)));
  if(maxTravel<.1||depth>=20)return {...candidate,q:from}; // Conservative clearance stop; never skip an unresolved interval.
  const mid=from.map((v,i)=>(v+to[i])/2);return this.sweep(from,mid,depth+1)||this.sweep(mid,to,depth+1);
 }
}
export function prepareObject(data,model){
 data=validateObject(data);model.matrixAutoUpdate=false;model.matrix.identity();model.updateMatrixWorld(true);const body=colliderFromModel(model);if(!body)throw Error('invalidModel');const factor=data.scale*UNITS[data.units];
 if(body.box.getSize(new THREE.Vector3()).length()*factor>15000){body.geometry.dispose();throw Error('environmentTooLarge');}
 const matrix=objectMatrix(data),worldBox=body.box.clone().applyMatrix4(matrix);model.matrix.copy(matrix);model.updateMatrixWorld(true);model.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
 return {data,model,body,factor,worldBox,inverse:matrix.clone().invert()};
}
export function repositionObject(object,data){
 data=validateObject(data);const factor=data.scale*UNITS[data.units];if(object.body.box.getSize(new THREE.Vector3()).length()*factor>15000)throw Error('environmentTooLarge');const matrix=objectMatrix(data);object.data=data;object.factor=factor;object.inverse.copy(matrix).invert();object.worldBox.copy(object.body.box).applyMatrix4(matrix);object.model.matrix.copy(matrix);object.model.updateMatrixWorld(true);
}

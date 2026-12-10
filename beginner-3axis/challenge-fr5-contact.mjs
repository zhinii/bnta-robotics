// Convex CAD link envelopes, in the same local frames as the visible FR5.
// Broad-phase bounds reject distant pairs; GJK checks the actual convex surfaces.
import {CAD_HULLS} from './assets/challenge-fr5/collision-hulls.mjs';
import {fk} from './assets/challenge-fr5/rig.mjs';
import {transform,multiply,rotationFromEuler} from './challenge-kinematics.mjs';
import {boxesIntersect} from './challenge-contact.mjs';
import {boxPanel} from './challenge-wall.mjs';
const I=[1,0,0,0,1,0,0,0,1],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),neg=a=>a.map(v=>-v);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const transpose=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
export function hull(vertices,position=[0,0,0],rotation=I){
 const inverse=transpose(rotation),support=d=>{const local=transform(inverse,d);let best=vertices[0],value=-Infinity;for(const v of vertices){const n=dot(v,local);if(n>value){value=n;best=v;}}return add(position,transform(rotation,best));};
 const min=[],max=[];for(let i=0;i<3;i++){const d=[0,0,0];d[i]=1;max[i]=support(d)[i];min[i]=support(neg(d))[i];}
 return {position,rotation,support,min,max};
}
export function boxHull(box){const vertices=[];for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])vertices.push([x*box.size[0],y*box.size[1],z*box.size[2]]);return {...hull(vertices,box.position,box.rotation),box};}
export function panelHull(panel){return panel.polygon?{...hull(panel.polygon.flatMap(([y,z])=>[[panel.planeX+panel.min[1],y,z],[panel.planeX+panel.max[1],y,z]])),panel}:boxHull({position:panel.min.map((v,i)=>(v+panel.max[i])/2),size:panel.max.map((v,i)=>v-panel.min[i]),rotation:I});}
const poseCache=new Map();
export function robotHulls(arm){const key=JSON.stringify([arm.base,arm.yaw,arm.q]);if(poseCache.has(key))return poseCache.get(key);const p=fk(arm.q),base=rotationFromEuler([0,0,arm.yaw]),shapes=CAD_HULLS.map((vertices,i)=>hull(vertices,i?add(arm.base,transform(base,p.origins[i-1])):arm.base,i?multiply(base,p.frames[i-1]):base));if(poseCache.size>=32)poseCache.delete(poseCache.keys().next().value);poseCache.set(key,shapes);return shapes;}
export function intersects(a,b){
 if(a.box&&b.box)return boxesIntersect(a.box,b.box);
 if(a.box&&b.panel)return boxPanel(a.box.position,a.box.rotation,a.box.size,b.panel);
 if(b.box&&a.panel)return boxPanel(b.box.position,b.box.rotation,b.box.size,a.panel);
 if(a.min.some((v,i)=>v>=b.max[i]-.01||a.max[i]<=b.min[i]+.01))return false;
 const support=d=>sub(a.support(d),b.support(neg(d)));let d=sub(b.position,a.position);if(dot(d,d)<1e-10)d=[1,0,0];let simplex=[support(d)];d=neg(simplex[0]);
 const line=()=>{const A=simplex[0],B=simplex[1],AB=sub(B,A),AO=neg(A);if(dot(AB,AO)>0){d=cross(cross(AB,AO),AB);if(dot(d,d)<1e-16){const h=Math.abs(AB[0])<Math.abs(AB[1])?[1,0,0]:[0,1,0];d=cross(AB,h);}}else{simplex=[A];d=AO;}};
 const triangle=()=>{const [A,B,C]=simplex,AB=sub(B,A),AC=sub(C,A),AO=neg(A),N=cross(AB,AC);if(dot(cross(N,AC),AO)>0){if(dot(AC,AO)>0){simplex=[A,C];d=cross(cross(AC,AO),AC);}else{simplex=[A,B];line();}}else if(dot(cross(AB,N),AO)>0){simplex=[A,B];line();}else if(dot(N,AO)>0)d=N;else{simplex=[A,C,B];d=neg(N);}};
 for(let i=0;i<48;i++){
  const length=Math.hypot(...d);if(length<1e-10)return true;d=d.map(v=>v/length);const A=support(d);if(dot(A,d)<=.01)return false;simplex.unshift(A);
  if(simplex.length===2)line();else if(simplex.length===3)triangle();else{
   const [a,b,c,e]=simplex,AO=neg(a);let outside=false;
   for(const [B,C,D] of [[b,c,e],[c,e,b],[e,b,c]]){let n=cross(sub(B,a),sub(C,a));if(dot(n,sub(D,a))>0)n=neg(n);if(dot(n,AO)>0){simplex=[a,B,C];triangle();outside=true;break;}}
   if(!outside)return true;
  }
 }
 // Degenerate near-contact pairs are treated conservatively.
 return true;
}

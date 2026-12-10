// Nominal FR5 V6 joint origins/limits from FAIR-INNOVATION/frcobot_ros2,
// fairino_description/urdf/fairino5_v6.urdf (blob ed8e875da4aad04a43f5755a59febdc40fc568b2).
// Reference simulation only: controller joint conventions/tool calibration must be verified.
import {multiply, transform, rotationFromEuler, orientationError} from '../challenge-kinematics.mjs';
export const PROFILE='fr5-v6-reference-1';
export const HOME=[0,-90,90,-90,-90,0];
export const LIMITS=[[-175,175],[-265,85],[-162,162],[-265,85],[-175,175],[-175,175]];
const origins=[[0,0,0],[0,0,152],[-425,0,0],[-395.01,0,0],[0,0,102.1],[0,0,102]];
const twists=[0,90,0,0,90,-90],I=[1,0,0,0,1,0,0,0,1];
const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const finiteVector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x));
export const validJoints=q=>finiteVector(q,6)&&q.every((v,i)=>v>=LIMITS[i][0]&&v<=LIMITS[i][1]);
export function fk(q){
 let p=[0,0,0],r=[...I];const joints=[],axes=[];
 q.forEach((v,i)=>{p=add(p,transform(r,origins[i]));r=multiply(r,rotationFromEuler([twists[i],0,0]));joints.push([...p]);axes.push(transform(r,[0,0,1]));r=multiply(r,rotationFromEuler([0,0,v]));});
 // 100 mm illustrative tool from wrist frame, not a calibrated FR5 TCP.
 const tip=add(p,transform(r,[0,0,100]));
 const pitch=Math.asin(Math.max(-1,Math.min(1,-r[6])));
 const rpy=[Math.atan2(r[7],r[8]),pitch,Math.atan2(r[3],r[0])].map(x=>x*180/Math.PI);
 return {tip,rpy,rotation:r,origins:joints,axes,points:[[0,0,0],...joints,tip]};
}
function solve(a,b){a=a.map((row,i)=>[...row,b[i]]);for(let i=0;i<b.length;i++){let k=i;for(let j=i+1;j<b.length;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j;[a[i],a[k]]=[a[k],a[i]];if(Math.abs(a[i][i])<1e-12)return null;const d=a[i][i];for(let c=i;c<=b.length;c++)a[i][c]/=d;for(let j=0;j<b.length;j++)if(j!==i){const f=a[j][i];for(let c=i;c<=b.length;c++)a[j][c]-=f*a[i][c];}}return a.map(row=>row[b.length]);}
// Position solver preserves the current preview orientation, so XYZ edits do not
// silently roll the gripper. Joint mode remains available near singularities.
export function ik(target,seed,orientation=fk(seed).rotation){
 if(!finiteVector(target,3)||!validJoints(seed))return null;
 let q=[...seed];
 for(let k=0;k<160;k++){
  const p=fk(q),e=[...target.map((v,i)=>v-p.tip[i]),...orientationError(orientation,p.rotation).map(x=>x*100)];
  if(Math.hypot(...e.slice(0,3))<.4&&Math.hypot(...e.slice(3))<.4)return q;
  const cols=q.map((_,j)=>{const v=[...q];v[j]+=.01;const s=fk(v);return [...s.tip.map((x,i)=>(x-p.tip[i])/.01),...orientationError(s.rotation,p.rotation).map(x=>x*100/.01)];});
  const a=cols.map((c,i)=>cols.map((d,j)=>c.reduce((sum,v,k)=>sum+v*d[k],0)+(i===j?.12:0)));
  const delta=solve(a,cols.map(c=>c.reduce((sum,v,i)=>sum+v*e[i],0)));if(!delta)return null;
  const scale=Math.min(1,6/Math.max(...delta.map(Math.abs)));
  q=q.map((v,i)=>Math.max(LIMITS[i][0],Math.min(LIMITS[i][1],v+delta[i]*scale)));
 }
 return null;
}
export function checkPose(q){
 if(!validJoints(q))return 'jointLimit';
 const p=fk(q);
 // Conservative ground check for reference shells and the demo tool only.
 if(p.origins.slice(1).some(v=>v[2]<30)||p.tip[2]<40)return 'floorCollision';
 return null;
}
export function checkPath(from,to){
 if(!validJoints(from)||!validJoints(to))return {error:'jointLimit',q:to,path:[]};
 const count=Math.max(2,Math.ceil(Math.max(...to.map((v,i)=>Math.abs(v-from[i])))/.5)),path=[];
 for(let i=0;i<=count;i++){const q=from.map((v,j)=>v+(to[j]-v)*i/count);path.push(fk(q).tip);const error=checkPose(q);if(error)return {error,q,path};}
 return {error:null,q:to,path};
}

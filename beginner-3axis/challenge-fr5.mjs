import {orientationError} from './challenge-kinematics.mjs';
import {PROFILE,HOME,LIMITS,fk} from './assets/challenge-fr5/rig.mjs';

export {PROFILE,HOME,LIMITS,fk};
export const finiteVector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x));
export const validJoints=q=>finiteVector(q,6)&&q.every((v,i)=>v>=LIMITS[i][0]&&v<=LIMITS[i][1]);
function solve(a,b){a=a.map((row,i)=>[...row,b[i]]);for(let i=0;i<b.length;i++){let k=i;for(let j=i+1;j<b.length;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j;[a[i],a[k]]=[a[k],a[i]];if(Math.abs(a[i][i])<1e-12)return null;const d=a[i][i];for(let c=i;c<=b.length;c++)a[i][c]/=d;for(let j=0;j<b.length;j++)if(j!==i){const f=a[j][i];for(let c=i;c<=b.length;c++)a[j][c]-=f*a[i][c];}}return a.map(row=>row[b.length]);}
// Position solver preserves the current preview orientation, so XYZ edits do not
// silently rotate the flange. Joint mode remains available near singularities.
function flangeIK(target,seed,orientation=fk(seed).rotation){
 if(!finiteVector(target,3)||!validJoints(seed))return null;
 let q=[...seed];
 for(let k=0;k<160;k++){
  const p=fk(q),e=[...target.map((v,i)=>v-p.tip[i]),...orientationError(orientation,p.rotation).map(x=>x*100)];
  if(Math.hypot(...e.slice(0,3))<.004&&Math.hypot(...e.slice(3))<.004)return q;
  const cols=q.map((_,j)=>{const v=[...q];v[j]+=.01;const s=fk(v);return [...s.tip.map((x,i)=>(x-p.tip[i])/.01),...orientationError(s.rotation,p.rotation).map(x=>x*100/.01)];});
  const a=cols.map((c,i)=>cols.map((d,j)=>c.reduce((sum,v,k)=>sum+v*d[k],0)+(i===j?.12:0)));
  const delta=solve(a,cols.map(c=>c.reduce((sum,v,i)=>sum+v*e[i],0)));if(!delta)return null;
  const scale=Math.min(1,6/Math.max(...delta.map(Math.abs)));
  q=q.map((v,i)=>Math.max(LIMITS[i][0],Math.min(LIMITS[i][1],v+delta[i]*scale)));
 }
 return null;
}

import {transform,multiply,rotationFromEuler} from './challenge-kinematics.mjs';
export const CHALLENGE_PROFILE='fairino-fr5-challenges-1',TOOL_LENGTH=80,TOOL_SCALE=2;
const MOUNT=[1,0,0,0,-1,0,0,0,-1];
export function toolPose(q){const p=fk(q),rotation=multiply(p.rotation,MOUNT);return {...p,flange:p.tip,tip:p.tip.map((v,i)=>v+transform(p.rotation,[0,0,TOOL_LENGTH])[i]),rotation};}
export function ikTool(target,seed,orientation=toolPose(seed).rotation){
 if(!finiteVector(target,3)||!validJoints(seed))return {error:'numbers'};
 const flange=target.map((v,i)=>v+transform(orientation,[0,0,TOOL_LENGTH])[i]),desired=multiply(orientation,MOUNT);
 if(Math.hypot(...flange.map((v,i)=>v-(i===2?152:0)))>1100)return {error:'reach'};
 const first=flangeIK(flange,seed,desired);if(first)return {q:first};
 const angle=Math.atan2(target[1],target[0])*180/Math.PI,base=((angle+360)%360)-180;
 for(const q1 of [base,0,90,-90])for(const elbow of [90,-90]){const q=flangeIK(flange,[q1,-90,elbow,-90,-90,0],desired);if(q)return {q};}
 return {error:'reach'};
}

import {orientationError} from '../challenge-kinematics.mjs';
import {PROFILE,HOME,LIMITS,fk} from './rig.mjs?v=tcp-tools-1';
import {CAD_HULLS} from './assets/collision-hulls.mjs?v=tcp-tools-1';
import {tcpPose,toolFloorCollision} from './tooling.mjs';
export {PROFILE,HOME,LIMITS,fk};
export const finiteVector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x));
export const validJoints=q=>finiteVector(q,6)&&q.every((v,i)=>v>=LIMITS[i][0]&&v<=LIMITS[i][1]);
function solve(a,b){a=a.map((row,i)=>[...row,b[i]]);for(let i=0;i<b.length;i++){let k=i;for(let j=i+1;j<b.length;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j;[a[i],a[k]]=[a[k],a[i]];if(Math.abs(a[i][i])<1e-12)return null;const d=a[i][i];for(let c=i;c<=b.length;c++)a[i][c]/=d;for(let j=0;j<b.length;j++)if(j!==i){const f=a[j][i];for(let c=i;c<=b.length;c++)a[j][c]-=f*a[i][c];}}return a.map(row=>row[b.length]);}
// Position solver preserves the current preview orientation, so XYZ edits do not
// silently rotate the flange. Joint mode remains available near singularities.
export function ik(target,seed,orientation=null,tool){
 if(!finiteVector(target,3)||!validJoints(seed))return null;
 orientation=orientation||tcpPose(seed,tool).rotation;
 let q=[...seed];
 for(let k=0;k<160;k++){
  const p=tcpPose(q,tool),e=[...target.map((v,i)=>v-p.tip[i]),...orientationError(orientation,p.rotation).map(x=>x*100)];
  if(Math.hypot(...e.slice(0,3))<.4&&Math.hypot(...e.slice(3))<.4)return q;
  const cols=q.map((_,j)=>{const v=[...q];v[j]+=.01;const s=tcpPose(v,tool);return [...s.tip.map((x,i)=>(x-p.tip[i])/.01),...orientationError(s.rotation,p.rotation).map(x=>x*100/.01)];});
  const a=cols.map((c,i)=>cols.map((d,j)=>c.reduce((sum,v,k)=>sum+v*d[k],0)+(i===j?.12:0)));
  const delta=solve(a,cols.map(c=>c.reduce((sum,v,i)=>sum+v*e[i],0)));if(!delta)return null;
  const scale=Math.min(1,6/Math.max(...delta.map(Math.abs)));
  q=q.map((v,i)=>Math.max(LIMITS[i][0],Math.min(LIMITS[i][1],v+delta[i]*scale)));
 }
 return null;
}
export function checkPose(q,tool){
 if(!validJoints(q))return 'jointLimit';
 const p=fk(q);
 // A convex hull has the same minimum along a plane normal as the source mesh.
 // Thus the floor test follows the rendered CAD surfaces, not invented radii.
 for(let i=1;i<CAD_HULLS.length;i++){const r=p.frames[i-1],z=p.origins[i-1][2];for(const v of CAD_HULLS[i])if(z+r[6]*v[0]+r[7]*v[1]+r[8]*v[2]<-.2)return 'floorCollision';}
 if(toolFloorCollision(p,tool))return 'toolFloorCollision';
 return null;
}
export function checkPath(from,to,tool,world=null){
 if(!validJoints(from)||!validJoints(to))return {error:'jointLimit',q:to,path:[]};
 const count=Math.max(2,Math.ceil(Math.max(...to.map((v,i)=>Math.abs(v-from[i])))/.5)),path=[];
 let previous=from;
 for(let i=0;i<=count;i++){const q=from.map((v,j)=>v+(to[j]-v)*i/count);path.push(tcpPose(q,tool).tip);const error=checkPose(q,tool);if(error)return {error,q,path};const hit=world&&(i===0?world.check(q):world.sweep(previous,q));if(hit)return {...hit,q:hit.q||q,path};previous=q;}
 return {error:null,q:to,path};
}

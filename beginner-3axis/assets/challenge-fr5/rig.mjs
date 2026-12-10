// Standard FR5, aligned to the seven rigid assemblies in FAIRINO's
// FR5-V6.0 Model.STEP. CAD coordinates (X, Y-up, Z) become (X, -Z, Y).
// Dimensions are millimetres. The final 100 mm is the wrist-to-flange distance
// in the manufacturer's bare robot, NOT an added tool or gripper.
import {multiply,transform,rotationFromEuler} from '../../challenge-kinematics.mjs';
export const PROFILE='fr5-standard-cad-flange-2';
export const HOME=[0,-90,90,-90,-90,0];
export const LIMITS=[[-175,175],[-265,85],[-162,162],[-265,85],[-175,175],[-175,175]];
export const ORIGINS=[[0,0,0],[0,0,152],[-425,0,0],[-395,0,0],[0,0,102],[0,0,102]];
export const TWISTS=[0,90,0,0,90,-90];
export const FLANGE_OFFSET=[0,0,100];
const I=[1,0,0,0,1,0,0,0,1],add=(a,b)=>a.map((v,i)=>v+b[i]);
export function fk(q){
 let p=[0,0,0],r=[...I];const joints=[],axes=[],frames=[];
 q.forEach((v,i)=>{p=add(p,transform(r,ORIGINS[i]));r=multiply(r,rotationFromEuler([TWISTS[i],0,0]));joints.push([...p]);axes.push(transform(r,[0,0,1]));r=multiply(r,rotationFromEuler([0,0,v]));frames.push([...r]);});
 const tip=add(p,transform(r,FLANGE_OFFSET));
 const pitch=Math.asin(Math.max(-1,Math.min(1,-r[6]))),singular=Math.abs(Math.cos(pitch))<1e-8;
 const rpy=[singular?0:Math.atan2(r[7],r[8]),pitch,singular?Math.atan2(-r[1],r[4]):Math.atan2(r[3],r[0])].map(x=>x*180/Math.PI);
 return {tip,rpy,rotation:r,origins:joints,axes,frames,points:[[0,0,0],...joints,tip]};
}

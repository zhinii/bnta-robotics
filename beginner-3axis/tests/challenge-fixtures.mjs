import {initialWorld,applyAction,solvePosition,gripPoint} from '../challenge-model.mjs';
import {transform,rotationFromEuler} from '../challenge-kinematics.mjs';
import {ikTool} from '../challenge-fr5.mjs';
// Test-only reference routes, solved against the real model; never loaded by the app.
export function referenceProgram(mode,exploreAxes=6){
 let w=initialWorld(mode,exploreAxes);const steps=[];
 const act=s=>{const r=applyAction(w,s);if(r.error)throw Error(mode+': '+s.arm+' '+s.type+' step '+(steps.length+1)+': '+r.error);w=r.end;steps.push(s);};
 const move=(id,p,yaw=0)=>{const a=w.arms.find(a=>a.id===id);const orientation=rotationFromEuler(Array.isArray(yaw)?[yaw[0],yaw[1],yaw[2]-a.yaw]:[0,0,yaw-a.yaw]);const r=ikTool(transform(rotationFromEuler([0,0,-a.yaw]),p.map((v,i)=>v-a.base[i])),a.q,orientation);if(!r.q)throw Error(mode+': '+id+' at '+p.join(',')+': '+r.error);act({type:'move',arm:id,q:r.q,kind:a.axes===3?'xyz':'joints'});};
 if(mode==='explore'&&exploreAxes===3){
  move('A',[300,-140,160]);move('A',[300,-140,48]);act({type:'close',arm:'A'});move('A',[300,-140,160]);move('A',[400,-140,160]);act({type:'open',arm:'A'});
 }
 if(mode==='explore'&&exploreAxes===6){
  move('A',[300,-140,200]);move('A',[300,-140,32]);act({type:'close',arm:'A'});move('A',[300,-140,200]);move('A',[460,-140,200]);act({type:'open',arm:'A'});
  move('A',[420,0,200]);move('A',[420,0,32]);act({type:'close',arm:'A'});move('A',[420,0,200]);move('A',[300,0,200]);act({type:'open',arm:'A'});
  move('A',[460,-140,200]);move('A',[460,-140,32]);act({type:'close',arm:'A'});move('A',[460,-140,200]);act({type:'open',arm:'A'});
 }
 if(mode==='easy'){move('A',[294,-170,260]);move('A',gripPoint(w,'A',w.source));act({type:'close',arm:'A'});move('A',[294,-170,240]);move('A',[294,170,240]);move('A',gripPoint(w,'A',w.destination));act({type:'open',arm:'A'});}
 if(mode==='medium'){const y=52*Math.cos(Math.PI/6);move('A',gripPoint(w,'A',w.source));act({type:'close',arm:'A'});move('A',[220,-200,360]);move('A',[220,-160,360],[-90,0,90]);move('A',[340,0,400],[-90,0,90]);move('A',[340,y,400],[-90,-45,90]);move('A',[460,y,400],[-90,-45,90]);move('A',[460,y,420],[-90,-45,90]);move('A',[460,y,420],[-90,-30,90]);move('A',[480,0,400],[-90,-30,90]);move('A',gripPoint(w,'A',w.destination,w.destinationRotation),[-90,-30,90]);act({type:'open',arm:'A'});}
 if(mode==='hard'){const pickup=gripPoint(w,'A',w.source),place=gripPoint(w,'B',w.destination);move('A',pickup);act({type:'close',arm:'A'});move('A',[-240,0,320]);move('A',[-84,0,320]);move('B',[84,0,370],180);move('B',[84,0,320],180);act({type:'close',arm:'B'});act({type:'open',arm:'A'});move('A',[-84,0,370]);move('B',[240,0,320],180);move('B',place,180);act({type:'open',arm:'B'});}
 return steps;
}

export function solveAt(arm,p,angles=[0,0,0]){return ikTool(transform(rotationFromEuler([0,0,-arm.yaw]),p.map((v,i)=>v-arm.base[i])),arm.q,rotationFromEuler([angles[0],angles[1],angles[2]-arm.yaw]));}

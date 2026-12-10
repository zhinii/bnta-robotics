import {initialWorld,applyAction,solvePosition,gripPoint} from '../challenge-model.mjs';
import {ikTool,transform,rotationFromEuler} from '../challenge-kinematics.mjs';
// Test-only reference routes, solved against the real model; never loaded by the app.
export function referenceProgram(mode,exploreAxes=6){
 let w=initialWorld(mode,exploreAxes);const steps=[];
 const act=s=>{const r=applyAction(w,s);if(r.error)throw Error(mode+': '+s.arm+' '+s.type+' step '+(steps.length+1)+': '+r.error);w=r.end;steps.push(s);};
 const move=(id,p,yaw=0)=>{const a=w.arms.find(a=>a.id===id);const orientation=Array.isArray(yaw)?yaw:[0,0,yaw-a.yaw];const r=a.axes===3?solvePosition(a,p):ikTool(transform(rotationFromEuler([0,0,-a.yaw]),p.map((v,i)=>v-a.base[i])),a.q,'nearest',orientation);if(!r.q)throw Error(mode+': '+id+' at '+p.join(',')+': '+r.error);act({type:'move',arm:id,q:r.q,kind:a.axes===3?'xyz':'joints'});};
 if(mode==='explore'&&exploreAxes===3){
  move('A',[150,-70,80]);move('A',[150,-70,24]);act({type:'close',arm:'A'});move('A',[150,-70,80]);move('A',[200,-70,80]);act({type:'open',arm:'A'});
 }
 if(mode==='explore'&&exploreAxes===6){
  move('A',[150,-70,100]);move('A',[150,-70,16]);act({type:'close',arm:'A'});move('A',[150,-70,100]);move('A',[230,-70,100]);act({type:'open',arm:'A'});
  move('A',[210,0,100]);move('A',[210,0,16]);act({type:'close',arm:'A'});move('A',[210,0,100]);move('A',[150,0,100]);act({type:'open',arm:'A'});
  move('A',[230,-70,100]);move('A',[230,-70,16]);act({type:'close',arm:'A'});move('A',[230,-70,100]);act({type:'open',arm:'A'});
 }
 if(mode==='easy'){move('A',[147,-85,130]);move('A',w.source);act({type:'close',arm:'A'});move('A',[147,-85,120]);move('A',[147,85,120]);move('A',w.destination);act({type:'open',arm:'A'});}
 if(mode==='medium'){move('A',w.source);act({type:'close',arm:'A'});move('A',[110,-100,180]);move('A',[110,-80,180],[-90,0,90]);move('A',[170,0,180],[-90,0,90]);move('A',[240,0,180],[-90,0,90]);move('A',[310,0,180],[-90,0,90]);move('A',w.destination,[-90,-30,90]);act({type:'open',arm:'A'});}
 if(mode==='hard'){const pickup=gripPoint(w,'A',w.source),place=gripPoint(w,'B',w.destination);move('A',pickup);act({type:'close',arm:'A'});move('A',[-120,0,160]);move('A',[-42,0,160]);move('B',[42,0,185],180);move('B',[42,0,160],180);act({type:'close',arm:'B'});act({type:'open',arm:'A'});move('A',[-42,0,185]);move('B',[120,0,160],180);move('B',place,180);act({type:'open',arm:'B'});}
 return steps;
}

// Deterministic challenge world. Degrees and millimetres throughout.
import { CONFIG, fk as fk3, solveIk, validateJointPose } from './model.mjs';
import { JOINTS, homeFor, toolPose, ikTool, valid, transform, multiply, rotationFromEuler } from './challenge-kinematics.mjs';
import { slottedWall, handoffWall, segmentPanel, boxPanel } from './challenge-wall.mjs?v=handoff-wall-1';
import { boxesIntersect, jawContact } from './challenge-contact.mjs';
export const clone = value => structuredClone(value);
const rad = Math.PI / 180, I = [1,0,0,0,1,0,0,0,1];
const xyz = p => [p.x,p.y,p.z];
export const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
const add = (a,b) => a.map((v,i)=>v+b[i]);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const transpose = m => [m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
export const limits = arm => arm.axes === 3 ? CONFIG.limits.map(pair=>pair.map(v=>v/rad)) : JOINTS.map(j=>j.limits);
export function pose(arm, q = arm.q) {
  let points, tip, rotation, origins, axes;
  if (arm.axes === 3) {
    const f=fk3(q.map(v=>v*rad)); points=[f.O,f.S,f.E,f.F,f.C].map(xyz); tip=xyz(f.C); origins=[f.O,f.S,f.E].map(xyz);
    rotation=[f.n.x,f.u.x,-f.e.x,f.n.y,f.u.y,-f.e.y,f.n.z,f.u.z,-f.e.z];
    axes=[[0,0,1],[-Math.sin(q[0]*rad),Math.cos(q[0]*rad),0],[-Math.sin(q[0]*rad),Math.cos(q[0]*rad),0]];
  } else {
    const f=toolPose(q); points=[[0,0,0],...f.points,f.tip]; tip=f.tip; rotation=f.rotation; origins=f.origins; axes=f.axes;
  }
  const base=rotationFromEuler([0,0,arm.yaw]);
  const world = p => add(transform(base,p),arm.base);
  return { points:points.map(world), tip:world(tip), rotation:multiply(base,rotation), origins:origins.map(world), axes:axes.map(a=>transform(base,a)) };
}
export function solvePosition(arm, position, referenceQ=arm.q, seedQ=referenceQ) {
  if (!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)) return {error:'numbers'};
  if(!validJoints(arm,referenceQ)||!validJoints(arm,seedQ))return {error:'limits'};
  const local=transform(rotationFromEuler([0,0,-arm.yaw]),sub(position,arm.base));
  if(arm.axes===3) { const r=solveIk({x:local[0],y:local[1],z:local[2]},seedQ.map(v=>v*rad)); return r.ok?{q:r.value.map(v=>v/rad)}:{error:'reach'}; }
  // XYZ translates the selected preview pose. Keep its attitude fixed while
  // the previous solution seeds the next edit, without changing the real arm.
  return ikTool(local,seedQ,'nearest',toolPose(referenceQ).rpy);
}
export function validJoints(arm,q) {
  return Array.isArray(q)&&q.length===arm.axes&&q.every(Number.isFinite)&&
    (arm.axes===3?validateJointPose(q.map(v=>v*rad)).ok:valid(q));
}
const makeArm=(id,axes,base=[0,0,0],yaw=0)=>({id,axes,base,yaw,q:axes===3?CONFIG.home.map(v=>v/rad):homeFor(6),closed:false});
// Six-axis start poses are solved once from a downward-facing tool.
function down(arm,p) { const local=transform(rotationFromEuler([0,0,-arm.yaw]),sub(p,arm.base)); const r=ikTool(local,arm.q,'nearest',[0,0,-arm.yaw]); if(!r.q)throw Error('Start pose: '+r.error); arm.q=r.q; }
export function initialWorld(mode='easy',exploreAxes=6) {
  if(!['explore','easy','medium','hard'].includes(mode))throw Error('mode');
  if(mode==='explore'&&![3,6].includes(exploreAxes))throw Error('axes');
  const arms=[makeArm('A',mode==='explore'?exploreAxes:mode==='easy'?3:6,mode==='hard'?[-300,0,0]:[0,0,0])];
  if(mode==='hard')arms.push(makeArm('B',6,[300,0,0],180));
  let source=[147,-85,80],destination=[147,85,80],size=[14,14,14];
  const wall=mode==='medium'?slottedWall():mode==='hard'?handoffWall():null,obstacles=wall?.panels||[];
  if(mode==='medium') {
    source=[130,-100,110]; destination=[330,0,180]; size=[112,14,14];
    down(arms[0],[125,-120,170]);
  }
  if(mode==='hard') { source=[-430,-160,100]; destination=[430,160,100]; size=[84,14,14]; down(arms[0],[-380,-190,180]); down(arms[1],[380,190,180]); }
  const world={version:1,mode,arms,source,destination,destinationRotation:mode==='medium'?rotationFromEuler([-90,-30,90]):[...I],obstacles,wall,part:{position:[...source],rotation:[...I],size,owner:null,receiver:null,offset:null,relativeRotation:null},
    evidence:{picked:false,gate:false,slotEntry:false,handoff:false,delivered:false,jointMove:false},complete:false,failure:null};
  if(mode==='explore'){
    if(exploreAxes===6)down(arms[0],[170,-90,130]);
    world.parts=[[150,-70,16],[210,0,16],[150,70,16]].map((position,i)=>({...clone(world.part),id:i+1,position,size:[24,18,32],color:['#edab39','#549ed5','#a27bce'][i]}));
    world.part=world.parts[0];
  }
  return world;
}
export const armById=(world,id)=>world.arms.find(a=>a.id===id);
export function gripPoint(world,id,position=world.part.position,rotation=world.part.rotation) {
  const offset=world.mode==='hard'?[id==='A'?-42:42,0,0]:[0,0,0];
  return add(position,transform(rotation,offset));
}
// One platform definition drives both the visible mesh and release detection.
export function platformFor(world,destination=false){
  const target=destination?world.destination:world.source,tilted=destination&&world.mode==='medium',c=Math.cos(Math.PI/6),s=Math.sin(Math.PI/6);
  const rotation=tilted?[0,-1,0,c,0,-s,s,0,c]:[...I],normal=[rotation[2],rotation[5],rotation[8]],size=[world.part.size[0]+16,world.part.size[1]+16,6];
  const partRotation=destination?world.destinationRotation:I;
  const extent=world.part.size.reduce((sum,v,i)=>sum+Math.abs(normal.reduce((n,x,j)=>n+x*partRotation[j*3+i],0))*v/2,0);
  const surface=target.map((v,i)=>v-normal[i]*extent),position=surface.map((v,i)=>v-normal[i]*size[2]/2);
  return {position,rotation,size,surface,normal};
}
export function placementOnPlatform(part,platform){
  const local=transform(transpose(platform.rotation),sub(part.position,platform.surface));
  const normalExtent=part.size.reduce((sum,v,i)=>sum+Math.abs(platform.normal.reduce((n,x,j)=>n+x*part.rotation[j*3+i],0))*v/2,0);
  const gap=local[2]-normalExtent;
  // A small release-height allowance settles down onto the actual top face.
  // Deep penetration, floating releases, and unstable overhangs are not hits.
  if(gap < -2 || gap > 10)return null;
  const position=[...part.position];position[2]-=gap/platform.normal[2];
  const settled=transform(transpose(platform.rotation),sub(position,platform.surface));
  if(Math.abs(settled[0])>platform.size[0]/2 || Math.abs(settled[1])>platform.size[1]/2)return null;
  // Verify real box contact with a 0.2 mm top-face probe. A tilted part whose
  // lowest corner misses the platform must not pass on its centre alone.
  if(!boxesIntersect({...part,position},{position:platform.surface,rotation:platform.rotation,size:[...platform.size.slice(0,2),.2]}))return null;
  return {position,gap};
}
function carry(world) {
  const part=world.part;if(!part.owner)return;
  const p=pose(armById(world,part.owner)); part.position=add(p.tip,transform(p.rotation,part.offset));part.rotation=multiply(p.rotation,part.relativeRotation);
}
export function atPose(world,id,q) {const next=clone(world);armById(next,id).q=[...q];carry(next);return next;}
function segmentBox(a,b,box,pad=0) {
  if(box.polygon)return segmentPanel(a,b,box,pad);
  let lo=0,hi=1;
  for(let i=0;i<3;i++){const d=b[i]-a[i],mn=box.min[i]-pad,mx=box.max[i]+pad;if(Math.abs(d)<1e-9){if(a[i]<mn||a[i]>mx)return false;}else{let x=(mn-a[i])/d,y=(mx-a[i])/d;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return false;}}return true;
}
// Squared closest distance between two finite segments (including zero lengths).
function segmentDistance(a,b,c,d) {
  const u=sub(b,a),v=sub(d,c),w=sub(a,c),dot=(x,y)=>x.reduce((s,n,i)=>s+n*y[i],0),A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w);
  let s=0,t=0; const clamp=x=>Math.max(0,Math.min(1,x));
  if(A<1e-9)t=C?clamp(E/C):0;else if(C<1e-9)s=clamp(-D/A);else {s=Math.abs(A*C-B*B)>1e-9?clamp((B*E-C*D)/(A*C-B*B)):0;t=(B*s+E)/C;if(t<0){t=0;s=clamp(-D/A);}else if(t>1){t=1;s=clamp((B-D)/A);}}
  return distance(add(a,u.map(x=>x*s)),add(c,v.map(x=>x*t)));
}
export function bounds(position,rotation,size) {const half=[0,1,2].map(i=>size.reduce((s,n,j)=>s+Math.abs(rotation[i*3+j])*n/2,0));return {min:sub(position,half),max:add(position,half)};}
const hitsBox=(shape,box)=>box.polygon?boxPanel(shape.position,shape.rotation,shape.size,box):boxesIntersect(shape,boundsShape(box));
const boundsShape=b=>({position:b.min.map((v,i)=>(v+b.max[i])/2),rotation:I,size:b.max.map((v,i)=>v-b.min[i])});
// Contact bounds follow the existing main-lab FAIRINO gripper (local Y jaw travel).
export function gripperParts(arm,q=arm.q) {
  const p=pose(arm,q),jaws=arm.closed?(arm.jawY||[-10,10]):[-26,26];
  return [[[0,0,38],[26,26,4]],[[0,0,32],[14,14,8]],[[0,0,23],[22,54,12]],...jaws.map(y=>[[0,y,3],[12,6,32]])].map(([centre,size])=>({position:add(p.tip,transform(p.rotation,centre)),rotation:p.rotation,size}));
}
export function graspContact(arm,part){
  if(gripperParts(arm).slice(0,3).some(g=>boxesIntersect(g,part)))return null;
  return jawContact(pose(arm),part);
}
function segmentShape(a,b,shape,pad=0){const r=transpose(shape.rotation),local=p=>transform(r,sub(p,shape.position));return segmentBox(local(a),local(b),{min:shape.size.map(v=>-v/2),max:shape.size.map(v=>v/2)},pad);}
// The visible link ends at its joint, unlike a capsule that extends a full radius
// past that end and falsely blocks small parts near the three-axis tool.
function linkShape({a,b,radius}){
 const length=distance(a,b);if(length<1e-8)return null;
 const z=sub(b,a).map(v=>v/length),helper=Math.abs(z[2])<.9?[0,0,1]:[0,1,0];
 const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],raw=cross(helper,z),x=raw.map(v=>v/Math.hypot(...raw)),y=cross(z,x);
 return {position:a.map((v,i)=>(v+b[i])/2),rotation:[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]],size:[radius*2,radius*2,length]};
}
export function armSegments(arm){
 const p=pose(arm);
 return p.points.slice(1).map((b,i)=>({a:p.points[i],b,radius:i===0?33:i===p.points.length-2?13:Math.max(9,18-(i-1)*2)}));
}
export function jointBounds(arm){
 const p=pose(arm);
 return p.origins.slice(1).map((origin,i)=>{const axis=p.axes[i+1],radius=Math.max(13,23-i*2),half=(i<2?40:30)/2+2.1;
  const extent=axis.map(v=>radius*Math.sqrt(Math.max(0,1-v*v))+Math.abs(v)*half);
  return {min:sub(origin,extent),max:add(origin,extent)};
 });
}
const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])/2);
function closestOnSegment(a,b,p){const d=sub(b,a),length=d.reduce((s,v)=>s+v*v,0),t=length?Math.max(0,Math.min(1,d.reduce((s,v,i)=>s+v*(p[i]-a[i]),0)/length)):0;return a.map((v,i)=>v+d[i]*t);}
function contactMarker(a,b){const aa=bounds(a.position,a.rotation,a.size),bb=bounds(b.position,b.rotation,b.size);return aa.min.map((v,i)=>(Math.max(v,bb.min[i])+Math.min(aa.max[i],bb.max[i]))/2);}
export function collision(world,details=false) {
  const hit=(error,point=null,extra={})=>details?{error,point,...extra}:error,parts=world.parts||[world.part];
  for(const arm of world.arms) {
    if(!validJoints(arm,arm.q))return hit('limits');
    const p=pose(arm),segments=armSegments(arm),gripper=gripperParts(arm);
    for(let i=0;i<p.points.length-1;i++)for(let j=i+3;j<p.points.length-1;j++)if(segmentDistance(p.points[i],p.points[i+1],p.points[j],p.points[j+1])<segments[i].radius+segments[j].radius)return hit('selfCollision',closestOnSegment(p.points[i],p.points[i+1],p.points[j]));
    const low=p.points.slice(2).find(point=>point[2]<10)||gripper.find(g=>bounds(g.position,g.rotation,g.size).min[2]<0)?.position;
    if(low)return hit('table',[low[0],low[1],0]);
    for(const [obstacleIndex,box] of world.obstacles.entries()) {
      const obstaclePoint=point=>box.polygon?[box.planeX,point[1],point[2]]:point.map((v,i)=>Math.max(box.min[i],Math.min(box.max[i],v)));
      const segment=segments.find(s=>segmentBox(s.a,s.b,box,s.radius));
      if(segment)return hit('obstacle',obstaclePoint(closestOnSegment(segment.a,segment.b,box.polygon?[box.planeX,...midpoint(segment.a,segment.b).slice(1)]:midpoint(box.min,box.max))),{obstacleIndex});
      const joint=jointBounds(arm).find(j=>hitsBox(boundsShape(j),box));
      if(joint)return hit('obstacle',obstaclePoint(midpoint(joint.min,joint.max)),{obstacleIndex});
      const finger=gripper.find(g=>hitsBox(g,box));
      if(finger)return hit('obstacle',obstaclePoint(finger.position),{obstacleIndex});
    }
    // Surface contact is allowed; solid fingers, palm and links cannot penetrate
    // a block. This includes both robot types, held parts and the receiving arm.
    for(const [partIndex,part] of parts.entries()){
      if(part.owner!==arm.id)for(let i=1;i<segments.length-1;i++){const link=linkShape(segments[i]);if(link&&boxesIntersect(link,part))return hit('partCollision',contactMarker(link,part),{partIndices:[partIndex]});}
      const finger=gripper.find(g=>boxesIntersect(g,part));
      if(finger)return hit('partCollision',contactMarker(finger,part),{partIndices:[partIndex]});
    }
  }
  if(world.part.owner) {
    const b=bounds(world.part.position,world.part.rotation,world.part.size);
    if(b.min[2]<-.01)return hit('table',[world.part.position[0],world.part.position[1],0],{partIndices:[parts.indexOf(world.part)]});
    const obstacleIndex=world.obstacles.findIndex(o=>hitsBox(world.part,o));
    if(obstacleIndex>=0)return hit('partCollision',world.wall?[world.wall.planeX,world.part.position[1],world.part.position[2]]:world.part.position,{obstacleIndex,partIndices:[parts.indexOf(world.part)]});
    const partIndex=parts.findIndex(p=>p!==world.part&&boxesIntersect(p,world.part));
    if(partIndex>=0)return hit('partCollision',contactMarker(parts[partIndex],world.part),{partIndices:[partIndex,parts.indexOf(world.part)]});
  }
  if(world.arms.length===2) {
    const a=pose(world.arms[0]).points,b=pose(world.arms[1]).points,sa=armSegments(world.arms[0]),sb=armSegments(world.arms[1]);
    for(let i=0;i<a.length-1;i++)for(let j=0;j<b.length-1;j++)if(segmentDistance(a[i],a[i+1],b[j],b[j+1])<sa[i].radius+sb[j].radius+2)return hit('armCollision',closestOnSegment(a[i],a[i+1],b[j]));
    for(let side=0;side<2;side++){const other=pose(world.arms[1-side]).points;for(const g of gripperParts(world.arms[side]))for(let i=0;i<other.length-1;i++)if(segmentShape(other[i],other[i+1],g,(side?sa:sb)[i].radius))return hit('armCollision',closestOnSegment(other[i],other[i+1],g.position));}
    for(const ga of gripperParts(world.arms[0]))for(const gb of gripperParts(world.arms[1]))if(boxesIntersect(ga,gb))return hit('armCollision',contactMarker(ga,gb));
  }
  return null;
}
function gripperSweep(world,id,target){
 const trial=clone(world),arm=armById(trial,id),start=arm.closed?(arm.jawY||[-10,10]):[-26,26];arm.closed=true;
 const count=Math.max(1,Math.ceil(Math.max(...target.map((y,i)=>Math.abs(y-start[i])))/.5));
 for(let i=0;i<=count;i++){arm.jawY=target.map((y,j)=>start[j]+(y-start[j])*i/count);const hit=collision(trial);if(hit)return hit;}
 return null;
}
export function planMove(world,id,q,kind='joints',{preview=false}={}) {
  if(world.failure)return {error:'restartRequired'};
  const arm=armById(world,id);if(!arm||!validJoints(arm,q))return {error:'limits'};
  if(world.part.receiver&&distance(arm.q,q)>.01)return preview?{error:'handoffLocked'}:dropPart(world,'handoffDropped');
  const start=arm.q,n=Math.max(1,Math.ceil(Math.max(...q.map((v,i)=>Math.abs(v-start[i])))/.5)),samples=[],trace=[pose(arm).tip];
  let crossed=world.evidence.gate,entering=world.evidence.slotEntry,previous=world.part.position,end;
  for(let i=1;i<=n;i++) {
    const next=atPose(world,id,start.map((v,k)=>v+(q[k]-v)*i/n)),moving=armById(next,id),hit=collision(next,true);trace.push(pose(moving).tip);
    if(hit)return {error:hit.error,collision:{...hit,arm:id,q:[...moving.q],fraction:i/n},trace};
    const p=next.part.position;
    if(world.wall&&world.part.owner===id&&previous[0]<world.wall.planeX&&p[0]>=world.wall.planeX){
      const wall=world.wall,dx=p[1]-wall.centre[1],dz=p[2]-wall.centre[2];
      if(Math.abs(dx*wall.u[0]+dz*wall.u[1])<wall.width/2&&Math.abs(dx*wall.v[0]+dz*wall.v[1])<wall.height/2){
        // The square opening accepts any orientation that clears its real edges.
        entering=true;
      }
    }
    if(world.wall&&world.part.owner===id){const b=bounds(next.part.position,next.part.rotation,next.part.size);if(entering&&b.min[0]>world.wall.planeX+world.wall.depth/2)crossed=true;if(b.max[0]<world.wall.planeX-world.wall.depth/2)entering=false;}
    previous=p;end=next;if(!preview)samples.push(next);
  }
  end.evidence.gate=crossed;end.evidence.slotEntry=entering;
  if(kind==='joints'&&arm.axes===6&&distance(start,q)>.1)end.evidence.jointMove=true;
  return {samples,end,trace,duration:Math.max(250,Math.max(...q.map((v,i)=>Math.abs(v-start[i])))/55*1000)};
}
function success(world) {
  const e=world.evidence;world.complete=world.mode!=='explore'&&!world.failure&&e.delivered&&e.picked&&(world.mode!=='medium'||(e.gate&&e.jointMove))&&(world.mode!=='hard'||(e.handoff&&e.gate));return world;
}
function putDown(world,id){
  const start=clone(world),arm=armById(start,id);arm.closed=false;arm.jawY=null;
  start.part.owner=null;start.part.offset=null;start.part.relativeRotation=null;
  const end=clone(start),part=end.part,floorZ=part.position[2]-bounds(part.position,part.rotation,part.size).min[2];
  const other=end.parts.filter(p=>p!==part),hits=()=>other.some(p=>boxesIntersect(part,p));
  // Settle on the work surface or the first block beneath it. A release never
  // creates a failure or a completion in Explore, and the block stays graspable.
  let previous=part.position[2];
  for(let z=previous;z>floorZ;){
    z=Math.max(floorZ,z-2);part.position[2]=z;
    if(hits()){
      let lo=z,hi=previous;for(let i=0;i<18;i++){part.position[2]=(lo+hi)/2;if(hits())lo=part.position[2];else hi=part.position[2];}
      part.position[2]=hi;break;
    }
    previous=z;
  }
  return {start,end,settling:true,duration:Math.max(150,Math.sqrt(2*Math.max(0,start.part.position[2]-part.position[2])/9810)*1000)};
}
function dropPart(world,reason){
  const start=clone(world);start.failure=reason;start.complete=false;start.evidence.delivered=false;
  start.part.owner=null;start.part.receiver=null;start.part.offset=null;start.part.relativeRotation=null;
  for(const arm of start.arms){arm.closed=false;arm.jawY=null;}
  const end=clone(start),bottom=bounds(end.part.position,end.part.rotation,end.part.size).min[2];end.part.position[2]-=Math.max(0,bottom);
  return {start,end,failure:reason,duration:Math.max(180,Math.sqrt(2*Math.max(0,bottom)/9810)*1000)};
}
export function applyAction(world,step) {
  if(world.failure)return {error:'restartRequired'};
  const next=clone(world),arm=armById(next,step.arm);if(!arm)return {error:'arm'};
  if(step.type==='move')return planMove(world,step.arm,step.q,step.kind);
  if(step.type==='close') {
    if(arm.closed)return {error:'alreadyClosed'};
    if(next.mode==='explore'&&!next.part.owner){
      const candidate=next.parts.filter(p=>graspContact(arm,p)).sort((a,b)=>distance(pose(arm).tip,a.position)-distance(pose(arm).tip,b.position))[0];
      if(candidate)next.part=candidate;
    }
    const contact=graspContact(arm,next.part);
    if((next.mode==='hard'||next.mode==='explore')&&!contact){
      // A missed grip closes on empty space. Releasing the other arm afterwards
      // is a real failed handoff, not a program rejected before it can play.
      arm.closed=true;arm.jawY=null;
      if(gripperParts(arm).some(g=>boxesIntersect(g,next.part)))return {error:'gripPosition'};
    } else if(next.mode==='hard'&&arm.id==='B'&&next.part.owner==='A') {
      arm.closed=true;arm.jawY=contact.jawY;next.part.receiver='B';
    } else {
    if(next.part.owner)return {error:'occupied'};
    if(!contact)return {error:'gripPosition'};
    if(next.mode==='hard'&&arm.id!=='A')return {error:'firstArm'};
    arm.closed=true;arm.jawY=contact.jawY;const p=pose(arm);next.part.owner=arm.id;next.part.offset=transform(transpose(p.rotation),sub(next.part.position,p.tip));next.part.relativeRotation=multiply(transpose(p.rotation),next.part.rotation);next.evidence.picked=true;next.evidence.delivered=false;
    }
  } else if(step.type==='handoff') {
    return {error:'handoffSteps'};
  } else if(step.type==='open') {
    const hit=gripperSweep(world,arm.id,[-26,26]);if(hit)return {error:hit};
    if(next.mode==='explore'&&next.part.owner===arm.id)return putDown(next,arm.id);
    if(next.part.receiver===arm.id){
      // B can let go again without disturbing A's grip or completing a handoff.
      next.part.receiver=null;
    }else if(next.part.receiver&&next.part.owner===arm.id){
      const receiver=armById(next,next.part.receiver),p=pose(receiver);
      next.part.owner=receiver.id;next.part.receiver=null;
      next.part.offset=transform(transpose(p.rotation),sub(next.part.position,p.tip));next.part.relativeRotation=multiply(transpose(p.rotation),next.part.rotation);next.evidence.handoff=true;
    }else if(next.part.owner===arm.id) {
      const atSource=placementOnPlatform(next.part,platformFor(next)),atDestination=placementOnPlatform(next.part,platformFor(next,true));
      if(!atSource&&!atDestination)return next.mode==='hard'?dropPart(next,'partDropped'):{error:'unsupported'};
      if(atDestination&&next.mode==='medium'&&Math.abs([0,3,6].reduce((s,i)=>s+next.part.rotation[i]*next.destinationRotation[i],0))<.98)return {error:'socketOrientation'};
      if(atDestination&&next.mode==='hard'&&(arm.id!=='B'||!next.evidence.handoff))return {error:'handoffOrder'};
      next.part.owner=null;next.part.offset=null;next.part.relativeRotation=null;
      next.part.position=(atDestination||atSource).position;
      if(atDestination)next.evidence.delivered=true;
    }
    arm.closed=false;arm.jawY=null;
  } else return {error:'command'};
  if(step.type==='close'){
    // Test against the still-unmoved world before assigning ownership. Opening
    // uses the same sweep, including Explore's release-and-settle path.
    const hit=gripperSweep(world,arm.id,arm.jawY||[-10,10]);if(hit)return {error:hit};
  }
  const error=collision(next);return error?{error}:{end:success(next),duration:150};
}
export function validateSequence(mode,steps,exploreAxes=6) {
  let world=initialWorld(mode,exploreAxes);if(!Array.isArray(steps)||steps.length>100)return {error:'program'};
  for(let i=0;i<steps.length;i++){const r=applyAction(world,steps[i]);if(r.error)return {error:r.error,index:i};if(r.failure)return {failure:r.failure,index:i,end:r.end};world=r.end;}
  return {end:world};
}
// Preserve earlier saved programs by expanding the retired one-click handoff.
export function upgradeHandoffSteps(mode,steps){
  if(!Array.isArray(steps))return steps;
  return steps.flatMap(s=>mode==='hard'&&s?.type==='handoff'&&s.arm==='A'?[{type:'close',arm:'B'},{type:'open',arm:'A'}]:[clone(s)]);
}
export class ChallengeController {
  constructor(mode='easy',onChange=()=>{},exploreAxes=6) {this.world=initialWorld(mode,exploreAxes);this.onChange=onChange;this.program=[];this.operation=null;this.running=false;this.paused=false;this.index=-1;this.lastError=null;this.lastErrorIndex=null;this.clearMetrics();}
  clearMetrics(){this.verifiedProgram=null;this.lastError=this.world?.failure||null;this.lastErrorIndex=null;this.metrics={elapsed:0,moves:0,actions:0,steps:[],status:this.world?.failure?'timerFailed':'timerReady'};}
  get complete(){return !this.busy&&!this.lastError&&this.world.complete&&this.metrics.status==='timerComplete'&&this.verifiedProgram===JSON.stringify(this.program);}
  emit(){this.onChange(this);}
  get busy(){return !!this.operation||this.running;}
  reset(){this.stop();this.world=initialWorld(this.world.mode,this.world.arms[0].axes);this.lastError=null;this.lastErrorIndex=null;this.clearMetrics();this.emit();}
  selectMode(mode,exploreAxes=6){this.stop();this.world=initialWorld(mode,exploreAxes);this.program=[];this.lastError=null;this.lastErrorIndex=null;this.clearMetrics();this.emit();}
  execute(step){if(this.busy)return {error:'busy'};const r=applyAction(this.world,step);if(r.error){this.lastError=r.error;this.lastErrorIndex=null;this.emit();return r;}this.clearMetrics();this.operation={...r,elapsed:0};if(r.start)this.world=clone(r.start);this.emit();return {ok:true};}
  add(step){if(this.busy)return {error:'busy'};if(this.program.length>=100)return {error:'program'};this.program.push(clone(step));this.clearMetrics();this.emit();return {ok:true};}
  edit(index,action){if(this.busy)return false;if(action==='delete')this.program.splice(index,1);else{const target=index+(action==='up'?-1:1);if(!this.program[target])return false;[this.program[index],this.program[target]]=[this.program[target],this.program[index]];}this.clearMetrics();this.emit();return true;}
  run(){if(this.busy)return {error:'busy'};if(!this.program.length)return {error:'empty'};this.clearMetrics();const checked=validateSequence(this.world.mode,this.program,this.world.arms[0].axes);if(checked.error){this.lastError=checked.error;this.lastErrorIndex=checked.index;this.metrics.status='timerInvalid';this.emit();return checked;}this.world=initialWorld(this.world.mode,this.world.arms[0].axes);this.lastError=null;this.lastErrorIndex=null;this.running=true;this.paused=false;this.metrics.status='timerRunning';this.index=0;this.startStep();this.emit();return {ok:true};}
  startStep(){if(this.index>=this.program.length){this.running=false;this.operation=null;this.metrics.status=this.world.mode==='explore'?'timerFinished':this.world.complete?'timerComplete':'timerIncomplete';this.verifiedProgram=this.world.complete?JSON.stringify(this.program):null;return;}const r=applyAction(this.world,this.program[this.index]);if(r.error){this.lastError=r.error;this.lastErrorIndex=this.index;this.stop();this.metrics.status='timerInvalid';return;}this.operation={...r,elapsed:0};if(r.start)this.world=clone(r.start);}
  tick(dt){if(!this.operation||this.paused||!Number.isFinite(dt))return;const op=this.operation,used=Math.max(0,Math.min(dt,100,op.duration-op.elapsed));op.elapsed+=used;if(this.running)this.metrics.elapsed+=used;const ratio=Math.min(1,op.elapsed/op.duration);
    if(op.samples?.length)this.world=clone(op.samples[Math.min(op.samples.length-1,Math.floor(ratio*op.samples.length))]);
    if(op.failure||op.settling)this.world.part.position[2]=op.start.part.position[2]+(op.end.part.position[2]-op.start.part.position[2])*ratio*ratio;
    if(ratio===1){this.world=clone(op.end);this.operation=null;if(op.failure){this.lastError=op.failure;this.lastErrorIndex=this.running?this.index:null;this.running=false;this.paused=false;this.index=-1;this.metrics.status='timerFailed';this.verifiedProgram=null;}else if(this.running){const step=this.program[this.index];this.metrics.actions++;if(step.type==='move')this.metrics.moves++;this.metrics.steps.push({arm:step.arm,type:step.type,duration:op.duration});this.index++;this.startStep();}}this.emit();}
  pause(){if(this.running){this.paused=!this.paused;this.metrics.status=this.paused?'timerPaused':'timerRunning';this.emit();}}
  stop(){if(this.operation?.settling)this.world=clone(this.operation.end);if(this.operation?.failure){this.world=clone(this.operation.end);this.lastError=this.world.failure;this.lastErrorIndex=this.running?this.index:null;}if(this.world.failure)this.metrics.status='timerFailed';else if(this.running)this.metrics.status='timerStopped';this.operation=null;this.running=false;this.paused=false;this.index=-1;this.emit();}
}

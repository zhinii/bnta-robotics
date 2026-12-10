// Deterministic challenge world. Degrees and millimetres throughout.
import { HOME, LIMITS, toolPose, ikTool, validJoints as validFR5, CHALLENGE_PROFILE } from './challenge-fr5.mjs?v=fr5-responsive-1';
import {robotHulls,boxHull,panelHull,hull,intersects} from './challenge-fr5-contact.mjs?v=fr5-responsive-1';
import { transform, multiply, rotationFromEuler } from './challenge-kinematics.mjs';
import { slottedWall } from './challenge-wall.mjs?v=fr5-responsive-1';
import { boxesIntersect, jawContact } from './challenge-contact.mjs';
export const clone = value => structuredClone(value);
const I = [1,0,0,0,1,0,0,0,1];
const xyz = p => [p.x,p.y,p.z];
export const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
const add = (a,b) => a.map((v,i)=>v+b[i]);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const transpose = m => [m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
export const limits = () => LIMITS;
export function pose(arm,q=arm.q){
 const f=toolPose(q),base=rotationFromEuler([0,0,arm.yaw]),world=p=>add(transform(base,p),arm.base);
 return {...f,points:[...f.points,f.tip].map(world),tip:world(f.tip),rotation:multiply(base,f.rotation),origins:f.origins.map(world),axes:f.axes.map(a=>transform(base,a))};
}
export function solvePosition(arm,position,referenceQ=arm.q,seedQ=referenceQ){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return {error:'numbers'};
 if(!validFR5(referenceQ)||!validFR5(seedQ))return {error:'limits'};
 const local=transform(rotationFromEuler([0,0,-arm.yaw]),sub(position,arm.base));
 return ikTool(local,seedQ,toolPose(referenceQ).rotation);
}
export const validJoints=(arm,q)=>validFR5(q);
const makeArm=(id,axes,base=[0,0,0],yaw=180)=>({id,axes,base,yaw,q:[...HOME],closed:false});
function down(arm,p){const local=transform(rotationFromEuler([0,0,-arm.yaw]),sub(p,arm.base));const r=ikTool(local,arm.q,rotationFromEuler([0,0,-arm.yaw]));if(!r.q)throw Error('Start pose: '+r.error);arm.q=r.q;}
export function initialWorld(mode='easy',exploreAxes=6) {
  if(!['explore','easy','medium','hard'].includes(mode))throw Error('mode');
  if(mode==='explore'&&![3,6].includes(exploreAxes))throw Error('axes');
  const arms=[makeArm('A',mode==='explore'?exploreAxes:mode==='easy'?3:6,mode==='hard'?[-600,0,0]:[0,0,0])];
  if(mode==='hard')arms.push(makeArm('B',6,[600,0,0],0));
  let source=[294,-170,160],destination=[294,170,160],size=[28,28,28];
  const wall=mode==='medium'?slottedWall({centre:[0,360],width:264,height:264,left:-750,right:750,top:1500,planeX:430,depth:24}):mode==='hard'?slottedWall({planeX:0,centre:[0,320],width:264,height:264,left:-1200,right:1200,top:1500,depth:24}):null,obstacles=wall?.panels||[];
  if(mode==='medium') {
    source=[260,-200,220]; destination=[520,0,360]; size=[224,28,28];
    down(arms[0],[250,-240,340]);
  }
  if(mode==='hard') { source=[-860,-320,200]; destination=[860,320,200]; size=[168,28,28]; down(arms[0],[-760,-380,360]); down(arms[1],[760,380,360]); }
  if(mode==='easy')down(arms[0],[294,-170,300]);
  const world={version:2,profile:CHALLENGE_PROFILE,mode,arms,source,destination,destinationRotation:mode==='medium'?rotationFromEuler([-90,-30,90]):[...I],obstacles,wall,part:{position:[...source],rotation:[...I],size,owner:null,receiver:null,offset:null,relativeRotation:null},
    evidence:{picked:false,gate:false,slotEntry:false,handoff:false,delivered:false,jointMove:false},complete:false,failure:null};
  if(mode==='explore'){
    down(arms[0],[340,-180,260]);
    world.parts=[[300,-140,32],[420,0,32],[300,140,32]].map((position,i)=>({...clone(world.part),id:i+1,position,size:[48,36,64],color:['#edab39','#549ed5','#a27bce'][i]}));
    world.part=world.parts[0];
  }
  return world;
}
export const armById=(world,id)=>world.arms.find(a=>a.id===id);
export function gripPoint(world,id,position=world.part.position,rotation=world.part.rotation) {
  // Grip the upper part of the workpiece so the fingers clear a solid stand.
  const destination=distance(position,world.destination)<.01;
  const offset=[world.mode==='hard'?(id==='A'?-84:84):world.mode==='medium'?(destination?52:112):0,0,14];
  const point=add(position,transform(rotation,offset));
  // An end grip lets the tilted part fall clear of the lower finger. The
  // destination is a stable off-centre placement, with room to open above it.
  if(world.mode==='medium'&&destination)point[2]+=60;
  return point;
}
// One platform definition drives both the visible mesh and release detection.
export function platformFor(world,destination=false){
  const target=destination?world.destination:world.source,tilted=destination&&world.mode==='medium',c=Math.cos(Math.PI/6),s=Math.sin(Math.PI/6);
  const rotation=tilted?[0,-1,0,c,0,-s,s,0,c]:[...I],normal=[rotation[2],rotation[5],rotation[8]],size=[world.part.size[0]+32,world.part.size[1]+32,12];
  const partRotation=destination?world.destinationRotation:I;
  const extent=world.part.size.reduce((sum,v,i)=>sum+Math.abs(normal.reduce((n,x,j)=>n+x*partRotation[j*3+i],0))*v/2,0);
  const surface=target.map((v,i)=>v-normal[i]*extent),position=surface.map((v,i)=>v-normal[i]*size[2]/2);
  return {position,rotation,size,surface,normal};
}
// Shared rendering/contact dimensions, including the tapered pedestal column.
export function pedestalFor(world,destination=false){
  const platform=platformFor(world,destination),target=destination?world.destination:world.source;
  const underside=sub(platform.position,platform.normal.map(v=>v*platform.size[2]/2)),normal=platform.normal;
  const height=underside[2]-(normal[0]*(target[0]-underside[0])+normal[1]*(target[1]-underside[1]))/normal[2],position=[target[0],target[1],height/2];
  return {platform,pillar:{position,height,topSlopes:[-normal[0]/normal[2],-normal[1]/normal[2]],topRadius:24,bottomRadius:40,segments:24}};
}
const standCache=new Map(),obstacleCache=new Map();
function cachedGeometry(cache,key,build){if(cache.has(key))return cache.get(key);const value=build();if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(key,value);return value;}
export function standShapes(world){
  if(world.mode==='explore')return [];
  return cachedGeometry(standCache,JSON.stringify([world.mode,world.source,world.destination,world.destinationRotation,world.part.size]),()=>[false,true].flatMap((destination,platformIndex)=>{
    const {platform,pillar}=pedestalFor(world,destination),vertices=[];
    for(const [radius,z]of [[pillar.bottomRadius,-pillar.height/2],[pillar.topRadius,pillar.height/2]])for(let i=0;i<pillar.segments;i++){
      const a=i*2*Math.PI/pillar.segments,x=radius*Math.sin(a),y=-radius*Math.cos(a);
      vertices.push([x,y,z+(z>0?pillar.topSlopes[0]*x+pillar.topSlopes[1]*y:0)]);
    }
    return [{shape:boxHull(platform),platformIndex,member:'top'},{shape:hull(vertices,pillar.position),platformIndex,member:'pillar'}];
  }));
}
const obstacleShapes=world=>cachedGeometry(obstacleCache,JSON.stringify(world.obstacles),()=>world.obstacles.map(panelHull));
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
export function bounds(position,rotation,size) {const half=[0,1,2].map(i=>size.reduce((s,n,j)=>s+Math.abs(rotation[i*3+j])*n/2,0));return {min:sub(position,half),max:add(position,half)};}
// Contact bounds follow the existing main-lab FAIRINO gripper (local Y jaw travel).
export function gripperParts(arm,q=arm.q) {
  const p=pose(arm,q),jaws=arm.closed?(arm.jawY||[-10,10]):[-26,26];
  return [[[0,0,38],[26,26,4]],[[0,0,32],[14,14,8]],[[0,0,23],[22,54,12]],...jaws.map(y=>[[0,y,3],[12,6,32]])].map(([centre,size])=>({position:add(p.tip,transform(p.rotation,centre.map(v=>v*2))),rotation:p.rotation,size:size.map(v=>v*2)}));
}
export function graspContact(arm,part){
  if(gripperParts(arm).slice(0,3).some(g=>boxesIntersect(g,part)))return null;
  const p=pose(arm);return jawContact({...p,tip:[0,0,0]},{...part,position:sub(part.position,p.tip).map(v=>v/2),size:part.size.map(v=>v/2)});
}
export function collision(world,details=false){
 const hit=(error,point=null,extra={})=>details?{error,point,...extra}:error,parts=world.parts||[world.part],obstacles=obstacleShapes(world),partHulls=parts.map(boxHull),robots=[],stands=standShapes(world);
 const standHit=(shape,stand,extra={})=>hit('platformCollision',shape.min.map((v,i)=>(Math.max(v,stand.shape.min[i])+Math.min(shape.max[i],stand.shape.max[i]))/2),{platformIndex:stand.platformIndex,standMember:stand.member,...extra});
 for(const arm of world.arms){
  if(!validJoints(arm,arm.q))return hit('limits');
  const links=robotHulls(arm),grips=gripperParts(arm).map(boxHull);robots.push({links,grips});
  for(let i=0;i<links.length;i++)for(let j=i+2;j<links.length;j++)if(intersects(links[i],links[j]))return hit('selfCollision',links[j].position);
  for(const shape of [...links.slice(1),...grips])if(shape.min[2]<-.2)return hit('table',[shape.position[0],shape.position[1],0]);
  for(const [obstacleIndex,obstacle] of obstacles.entries())for(const shape of [...links,...grips])if(intersects(shape,obstacle))return hit('obstacle',[world.wall?.planeX??shape.position[0],shape.position[1],shape.position[2]],{obstacleIndex});
  for(const stand of stands)for(const shape of [...links,...grips])if(intersects(shape,stand.shape))return standHit(shape,stand);
  for(const [partIndex,part] of partHulls.entries())for(const shape of [...links,...grips])if(intersects(shape,part))return hit('partCollision',parts[partIndex].position,{partIndices:[partIndex]});
 }
 if(world.part.owner){const part=boxHull(world.part),partIndex=parts.indexOf(world.part);
  if(part.min[2]<-.01)return hit('table',world.part.position,{partIndices:[partIndex]});
  for(const [obstacleIndex,obstacle] of obstacles.entries())if(intersects(part,obstacle))return hit('partCollision',[world.wall?.planeX??world.part.position[0],world.part.position[1],world.part.position[2]],{obstacleIndex,partIndices:[partIndex]});
  for(const stand of stands)if(intersects(part,stand.shape))return standHit(part,stand,{partIndices:[partIndex]});
  for(let i=0;i<parts.length;i++)if(i!==partIndex&&intersects(part,partHulls[i]))return hit('partCollision',parts[i].position,{partIndices:[i,partIndex]});
 }
 if(robots.length===2)for(const a of [...robots[0].links,...robots[0].grips])for(const b of [...robots[1].links,...robots[1].grips])if(intersects(a,b))return hit('armCollision',a.position);
 return null;
}
function gripperSweep(world,id,target){
 const trial=clone(world),arm=armById(trial,id),start=arm.closed?(arm.jawY||[-10,10]):[-26,26];arm.closed=true;
 const count=Math.max(1,Math.ceil(Math.max(...target.map((y,i)=>Math.abs(y-start[i])))/.5));
 for(let i=0;i<=count;i++){arm.jawY=target.map((y,j)=>start[j]+(y-start[j])*i/count);const hit=collision(trial);if(hit)return hit;}
 return null;
}
export function planMove(world,id,q,kind='joints',{preview=false,compact=false}={}) {
  if(world.failure)return {error:'restartRequired'};
  const arm=armById(world,id);if(!arm||!validJoints(arm,q))return {error:'limits'};
  if(world.part.receiver&&distance(arm.q,q)>.01)return preview?{error:'handoffLocked'}:dropPart(world,'handoffDropped');
  const start=arm.q,n=Math.max(1,Math.ceil(Math.max(...q.map((v,i)=>Math.abs(v-start[i])))/.5)),samples=[],sampleFractions=[],trace=[pose(arm).tip];
  const stands=standShapes(world),radii=[1600,1600,1150,750,650,550];
  // Near thin platforms, limit surface travel to 2 mm per check. Bounds on
  // joint-to-surface radii include the FR5, gripper and carried workpiece.
  const travel=q.reduce((sum,v,i)=>sum+Math.abs(v-start[i])/n*Math.PI/180*radii[i],0);
  let crossed=world.evidence.gate,entering=world.evidence.slotEntry,previous=world.part.position,end=world;
  for(let i=1;i<=n;i++) {
    const currentArm=armById(end,id),shapes=stands.length?[...robotHulls(currentArm),...gripperParts(currentArm).map(boxHull),...(world.part.owner===id?[boxHull(end.part)]:[])]:[];
    const near=stands.some(s=>shapes.some(a=>a.min.every((v,j)=>v-travel<s.shape.max[j]&&a.max[j]+travel>s.shape.min[j]))),substeps=near?Math.max(1,Math.ceil(travel/2)):1;
    for(let substep=1;substep<=substeps;substep++){
    const fraction=(i-1+substep/substeps)/n,next=atPose(world,id,start.map((v,k)=>v+(q[k]-v)*fraction)),moving=armById(next,id),hit=collision(next,true);trace.push(pose(moving).tip);
    if(hit)return {error:hit.error,collision:{...hit,arm:id,q:[...moving.q],fraction},trace};
    const p=next.part.position;
    if(world.wall&&world.part.owner===id&&previous[0]<world.wall.planeX&&p[0]>=world.wall.planeX){
      const wall=world.wall,dx=p[1]-wall.centre[1],dz=p[2]-wall.centre[2];
      if(Math.abs(dx*wall.u[0]+dz*wall.u[1])<wall.width/2&&Math.abs(dx*wall.v[0]+dz*wall.v[1])<wall.height/2){
        // The square opening accepts any orientation that clears its real edges.
        entering=true;
      }
    }
    if(world.wall&&world.part.owner===id){const b=bounds(next.part.position,next.part.rotation,next.part.size);if(entering&&b.min[0]>world.wall.planeX+world.wall.depth/2)crossed=true;if(b.max[0]<world.wall.planeX-world.wall.depth/2)entering=false;}
    previous=p;end=next;if(!preview||compact){samples.push(compact?moving.q:next);sampleFractions.push(fraction);}
    }
  }
  end.evidence.gate=crossed;end.evidence.slotEntry=entering;
  if(kind==='joints'&&arm.axes===6&&distance(start,q)>.1)end.evidence.jointMove=true;
  return {...(compact?{trajectory:samples,baseWorld:world,arm:id}:{samples}),sampleFractions,end,trace,duration:Math.max(250,Math.max(...q.map((v,i)=>Math.abs(v-start[i])))/55*1000)};
}
function success(world) {
  const e=world.evidence;world.complete=world.mode!=='explore'&&!world.failure&&e.delivered&&e.picked&&(world.mode!=='medium'||(e.gate&&e.jointMove))&&(world.mode!=='hard'||(e.handoff&&e.gate));return world;
}
// Gravity follows a vertical sweep to the FIRST solid surface, not a target
// proximity radius. The same solid shapes stop the robot, carried part and drop.
export function landingFor(world){
  const part=clone(world.part),floorZ=part.position[2]-bounds(part.position,part.rotation,part.size).min[2];
  const solids=[...standShapes(world),...world.obstacles.map(o=>({shape:panelHull(o)})),
    ...world.arms.flatMap(a=>[...robotHulls(a),...gripperParts(a).map(boxHull)].map(shape=>({shape,robotId:a.id}))),
    ...(world.parts||[world.part]).filter(p=>p!==world.part).map(p=>({shape:boxHull(p)}))];
  const box=bounds(part.position,part.rotation,part.size);
  const candidates=solids.filter(({shape})=>[0,1].every(i=>box.max[i]>shape.min[i]&&box.min[i]<shape.max[i])&&shape.min[2]<box.max[2]);
  const hit=()=>{const p=boxHull(part);return candidates.find(s=>intersects(p,s.shape));};
  let previous=part.position[2];
  for(let z=previous;z>floorZ;){
    z=Math.max(floorZ,z-1);part.position[2]=z;const contact=hit();
    if(contact){let lo=z,hi=previous;for(let i=0;i<18;i++){part.position[2]=(lo+hi)/2;if(hit())lo=part.position[2];else hi=part.position[2];}part.position[2]=hi;return {position:part.position,platformIndex:contact.platformIndex,standMember:contact.member};}
    previous=z;
  }
  return {position:part.position};
}
function releaseOnStand(world,id){
  const start=clone(world),arm=armById(start,id);arm.closed=false;arm.jawY=null;
  start.part.owner=null;start.part.offset=null;start.part.relativeRotation=null;
  const landing=landingFor(start),end=clone(start);end.part.position=landing.position;
  const supported=landing.standMember==='top'&&placementOnPlatform(end.part,platformFor(end,landing.platformIndex===1));
  if(!supported)return world.mode==='hard'?dropPart(world,'partDropped'):{error:'unsupported'};
  end.part.position=supported.position;
  const destination=landing.platformIndex===1;
  if(destination&&world.mode==='medium'&&Math.abs([0,3,6].reduce((s,i)=>s+end.part.rotation[i]*end.destinationRotation[i],0))<.98)return {error:'socketOrientation'};
  if(destination&&world.mode==='hard'&&(id!=='B'||!world.evidence.handoff))return {error:'handoffOrder'};
  end.evidence.delivered=destination;success(end);
  return {start,end,settling:true,duration:Math.max(150,Math.sqrt(2*Math.max(0,start.part.position[2]-end.part.position[2])/9810)*1000)};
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
  const end=clone(start);end.part.position=landingFor(start).position;
  return {start,end,failure:reason,duration:Math.max(180,Math.sqrt(2*Math.max(0,start.part.position[2]-end.part.position[2])/9810)*1000)};
}
export function applyAction(world,step,options={}) {
  if(world.failure)return {error:'restartRequired'};
  const next=clone(world),arm=armById(next,step.arm);if(!arm)return {error:'arm'};
  if(step.type==='move')return planMove(world,step.arm,step.q,step.kind,options);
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
      return releaseOnStand(next,arm.id);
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
  execute(step){if(this.busy)return {error:'busy'};return this.beginOperation(applyAction(this.world,step));}
  beginOperation(r){if(r.error){this.lastError=r.error;this.lastErrorIndex=null;this.emit();return r;}this.clearMetrics();this.operation={...r,elapsed:0};if(r.start)this.world=clone(r.start);this.emit();return {ok:true};}
  executePrepared(step,prepared){if(this.busy)return {error:'busy'};if(prepared.worldKey!==JSON.stringify(this.world)||prepared.stepKey!==JSON.stringify(step))return {error:'stalePlan'};return this.beginOperation(prepared.operation);}
  add(step){if(this.busy)return {error:'busy'};if(this.program.length>=100)return {error:'program'};this.program.push(clone(step));this.clearMetrics();this.emit();return {ok:true};}
  edit(index,action){if(this.busy)return false;if(action==='delete')this.program.splice(index,1);else{const target=index+(action==='up'?-1:1);if(!this.program[target])return false;[this.program[index],this.program[target]]=[this.program[target],this.program[index]];}this.clearMetrics();this.emit();return true;}
  run(){if(this.busy)return {error:'busy'};if(!this.program.length)return {error:'empty'};this.preparedRun=null;this.clearMetrics();const checked=validateSequence(this.world.mode,this.program,this.world.arms[0].axes);if(checked.error){this.lastError=checked.error;this.lastErrorIndex=checked.index;this.metrics.status='timerInvalid';this.emit();return checked;}this.world=initialWorld(this.world.mode,this.world.arms[0].axes);this.lastError=null;this.lastErrorIndex=null;this.running=true;this.paused=false;this.metrics.status='timerRunning';this.index=0;this.startStep();this.emit();return {ok:true};}
  runPrepared(prepared){if(this.busy)return {error:'busy'};if(prepared.worldKey!==JSON.stringify(this.world)||prepared.programKey!==JSON.stringify(this.program))return {error:'stalePlan'};this.clearMetrics();if(prepared.error){this.lastError=prepared.error;this.lastErrorIndex=prepared.index;this.metrics.status='timerInvalid';this.emit();return prepared;}if(!this.program.length)return {error:'empty'};this.preparedRun=prepared;this.world=clone(prepared.initial);this.running=true;this.paused=false;this.metrics.status='timerRunning';this.index=0;this.startStep();this.emit();return {ok:true};}
  startStep(){if(this.index>=this.program.length){this.running=false;this.operation=null;this.preparedRun=null;this.metrics.status=this.world.mode==='explore'?'timerFinished':this.world.complete?'timerComplete':'timerIncomplete';this.verifiedProgram=this.world.complete?JSON.stringify(this.program):null;return;}const r=this.preparedRun?(this.preparedRun.programKey===JSON.stringify(this.program)?this.preparedRun.operations[this.index]||{error:'program'}:{error:'stalePlan'}):applyAction(this.world,this.program[this.index]);if(r.error){this.lastError=r.error;this.lastErrorIndex=this.index;this.stop();this.metrics.status='timerInvalid';return;}this.operation={...r,elapsed:0};if(r.start)this.world=clone(r.start);}
  tick(dt){if(!this.operation||this.paused||!Number.isFinite(dt))return;const op=this.operation,used=Math.max(0,Math.min(dt,100,op.duration-op.elapsed));op.elapsed+=used;if(this.running)this.metrics.elapsed+=used;const ratio=Math.min(1,op.elapsed/op.duration);
    const samples=op.trajectory||op.samples;if(samples?.length){let lo=0,hi=samples.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(op.sampleFractions[mid]<ratio)lo=mid+1;else hi=mid;}this.world=op.trajectory?atPose(op.baseWorld,op.arm,samples[lo]):clone(samples[lo]);}
    if(op.failure||op.settling)this.world.part.position[2]=op.start.part.position[2]+(op.end.part.position[2]-op.start.part.position[2])*ratio*ratio;
    if(ratio===1){this.world=clone(op.end);this.operation=null;if(op.failure){this.preparedRun=null;this.lastError=op.failure;this.lastErrorIndex=this.running?this.index:null;this.running=false;this.paused=false;this.index=-1;this.metrics.status='timerFailed';this.verifiedProgram=null;}else if(this.running){const step=this.program[this.index];this.metrics.actions++;if(step.type==='move')this.metrics.moves++;this.metrics.steps.push({arm:step.arm,type:step.type,duration:op.duration});this.index++;this.startStep();}}this.emit();}
  pause(){if(this.running){this.paused=!this.paused;this.metrics.status=this.paused?'timerPaused':'timerRunning';this.emit();}}
  stop(){if(this.operation?.settling)this.world=clone(this.operation.end);if(this.operation?.failure){this.world=clone(this.operation.end);this.lastError=this.world.failure;this.lastErrorIndex=this.running?this.index:null;}if(this.world.failure)this.metrics.status='timerFailed';else if(this.running)this.metrics.status='timerStopped';this.operation=null;this.preparedRun=null;this.running=false;this.paused=false;this.index=-1;this.emit();}
}

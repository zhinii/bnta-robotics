import * as THREE from 'three';
import { OrbitControls } from './vendor/three/examples/jsm/controls/OrbitControls.js';
import { pose, atPose, gripperParts, gripPoint, pedestalFor } from './challenge-model.mjs?v=fr5-responsive-1';
import { text } from './challenge-i18n.mjs?v=fr5-responsive-1';
import { createFR5, updateFR5 } from './challenge-fr5-scene.mjs?v=fr5-responsive-1';
const vec=p=>new THREE.Vector3(...p),Y=new THREE.Vector3(0,1,0);
function material(color,ghost=false){return new THREE.MeshStandardMaterial({color,roughness:.45,metalness:.15,transparent:ghost,opacity:ghost?.3:1,depthWrite:!ghost,wireframe:ghost});}
function orient(mesh,a,b){const d=vec(b).sub(vec(a));mesh.position.copy(vec(a).add(vec(b)).multiplyScalar(.5));mesh.scale.set(1,d.length(),1);mesh.quaternion.setFromUnitVectors(Y,d.normalize());}
function rotation(mesh,r){mesh.setRotationFromMatrix(new THREE.Matrix4().set(r[0],r[1],r[2],0,r[3],r[4],r[5],0,r[6],r[7],r[8],0,0,0,0,1));}
export const armGraph=(arm,ghost=false)=>createFR5(ghost);
export function updateArm(graph,arm,q=arm.q){updateFR5(graph,arm,pose(arm,q),q);}
function release(group){group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}}});group.clear();}
function label(message,color='#314b65',background='#ffffffed'){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const c=canvas.getContext('2d');c.fillStyle=background;c.beginPath();c.roundRect(0,0,512,96,20);c.fill();c.font='700 34px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(message,256,48,490);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,toneMapped:false}));sprite.scale.set(115,22,1);return sprite;}
function pin(message,color='#286cae'){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;const c=canvas.getContext('2d');c.fillStyle=color;c.strokeStyle='white';c.lineWidth=5;c.beginPath();c.arc(48,48,42,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='white';c.font='700 42px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(message),48,48);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,toneMapped:false}));sprite.scale.set(19,19,1);return sprite;
}
function line(group,a,b,color,radius=1.5){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,1,8),new THREE.MeshBasicMaterial({color}));orient(mesh,a,b);group.add(mesh);return mesh;}
export function createChallengeScene(host,language='en'){
  let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{host.textContent=text(language,'webgl');return {update(){},home(){},dispose(){},available:false};}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor('#e9eff3');renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label',text(language,'sceneLabel'));
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,1,6000);camera.up.set(0,0,1);
  scene.add(new THREE.HemisphereLight('#e9f3ff','#65758b',1.8));const sun=new THREE.DirectionalLight('#fff3df',3);sun.position.set(-400,-600,1500);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1300,right:1300,top:1300,bottom:-1300,near:1,far:3500});sun.shadow.normalBias=.5;sun.shadow.bias=-.0002;scene.add(sun);const fill=new THREE.DirectionalLight('#bcd8ff',1.3);fill.position.set(800,500,900);scene.add(fill);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(3200,2800),material('#e3eaf0'));ground.position.z=-1;ground.receiveShadow=true;scene.add(ground);
  const grid=new THREE.GridHelper(2200,22,'#acbecd','#d4dfe7');grid.rotation.x=Math.PI/2;grid.position.z=.1;scene.add(grid);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=150;controls.maxDistance=3600;controls.maxPolarAngle=Math.PI*.49;
  let worldGroup=new THREE.Group(),labels=new THREE.Group(),introLabels=new THREE.Group(),arms=[],ghosts=[],parts=[],partLabels=[],obstacleMeshes=[],standMeshes=[],wallMesh,collisionMarker,ghostPart,targetMarker,targetLine,targetLabel,lastPathKey='',mode='',armKey='',lang='',lastWorld=null;
  scene.add(worldGroup,labels,introLabels);
  let autoFrame=true;controls.addEventListener('start',()=>{autoFrame=false;});
  function home(){
    autoFrame=true;const hard=mode==='hard',medium=mode==='medium',exploring=mode==='explore';controls.target.set(hard?0:medium?180:115,0,hard?140:exploring?130:medium?140:105);camera.position.set(hard?1520:exploring?1120:medium?-840:900,hard?-1960:exploring?-1080:medium?-720:-800,hard?1280:exploring?760:medium?700:650);controls.target.multiplyScalar(2);controls.update();
    if(lastWorld){
      // Fit the wider cell to its actual viewport, including the outer stations.
      // Manual orbit/zoom stays untouched until Reset view is requested.
      const points=[];lastWorld.arms.forEach((arm,i)=>{updateArm(arms[i],arm);const box=new THREE.Box3().setFromObject(arms[i].group);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push(new THREE.Vector3(x,y,z));});
      for(const p of [lastWorld.source,lastWorld.destination])for(const x of [-60,60])for(const y of [-30,30])for(const z of [0,p[2]+50])points.push(new THREE.Vector3(p[0]+x,p[1]+y,z));
      if(host.clientWidth&&host.clientHeight)camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1),back=camera.position.clone().sub(controls.target).normalize(),tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanX=tanY*camera.aspect;
      let distance=150;for(const point of points){const p=point.clone().sub(controls.target);distance=Math.max(distance,p.dot(back)+Math.max(Math.abs(p.dot(right))/(tanX*.9),Math.abs(p.dot(up))/(tanY*.9)));}
      controls.maxDistance=Math.max(1800,distance*1.2);camera.far=Math.max(3000,distance+1500);camera.updateProjectionMatrix();camera.position.copy(controls.target).addScaledVector(back,distance);controls.update();
    }
  }
  function build(world,language){
    release(worldGroup);release(labels);release(introLabels);arms=[];ghosts=[];obstacleMeshes=[];standMeshes=[];wallMesh=null;lastPathKey='';mode=world.mode;armKey=world.arms.map(a=>a.axes).join(',');lang=language;
    for(const arm of world.arms){const graph=armGraph(arm),ghost=armGraph(arm,true);worldGroup.add(graph.group,ghost.group);arms.push(graph);ghosts.push(ghost);if(world.mode==='hard'){const tag=pin(arm.id,arm.id==='A'?'#99601d':'#215fad');tag.position.copy(vec(arm.base));tag.position.z=25;worldGroup.add(tag);}}
    for(const [i,p] of (world.mode==='explore'?[]:[world.source,world.destination]).entries()){
      const color=i?'#16885b':'#e78617',{platform,pillar:column}=pedestalFor(world,!!i);
      const columnGeometry=new THREE.CylinderGeometry(column.topRadius,column.bottomRadius,column.height,column.segments);columnGeometry.rotateX(Math.PI/2);const positions=columnGeometry.attributes.position;for(let n=0;n<positions.count;n++)if(positions.getZ(n)>0)positions.setZ(n,positions.getZ(n)+column.topSlopes[0]*positions.getX(n)+column.topSlopes[1]*positions.getY(n));columnGeometry.computeVertexNormals();
      const pillar=new THREE.Mesh(columnGeometry,material('#a5b8c6'));pillar.position.set(...column.position);pillar.castShadow=true;pillar.receiveShadow=true;worldGroup.add(pillar);
      const target=new THREE.Mesh(new THREE.BoxGeometry(...platform.size),material(color));
      target.position.copy(vec(platform.position));rotation(target,platform.rotation);target.castShadow=true;target.receiveShadow=true;worldGroup.add(target);standMeshes.push({pillar,target,color});
      const ring=new THREE.Mesh(new THREE.TorusGeometry(world.mode==='easy'?30:45,2.5,10,48),new THREE.MeshBasicMaterial({color}));ring.position.set(p[0],p[1],2);worldGroup.add(ring);
      const mark=gripPoint(world,i?'B':'A',p,i?world.destinationRotation:platform.rotation);
      const halo=new THREE.Mesh(new THREE.TorusGeometry(11,1.4,8,32),new THREE.MeshBasicMaterial({color,depthTest:false}));halo.position.copy(vec(mark));worldGroup.add(halo);
      for(const end of [[8,0,0],[0,8,0]])line(worldGroup,mark.map((v,j)=>v-end[j]),mark.map((v,j)=>v+end[j]),color,.6);
      const tag=pin(i+1,color);tag.position.set(p[0],p[1],p[2]+34);worldGroup.add(tag);
      if(i){const goal=new THREE.Mesh(new THREE.BoxGeometry(...world.part.size),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13,depthWrite:false}));goal.position.copy(vec(p));rotation(goal,world.destinationRotation);worldGroup.add(goal);const outline=new THREE.LineSegments(new THREE.EdgesGeometry(goal.geometry),new THREE.LineBasicMaterial({color,transparent:true,opacity:.8}));outline.position.copy(goal.position);outline.quaternion.copy(goal.quaternion);worldGroup.add(outline);}
    }
    for(const [i,box] of world.obstacles.entries()){
      if(!box.polygon){const mesh=new THREE.Mesh(new THREE.BoxGeometry(...box.max.map((v,i)=>v-box.min[i])),material('#7c94a8'));mesh.position.copy(vec(box.max.map((v,i)=>(v+box.min[i])/2)));worldGroup.add(mesh);obstacleMeshes[i]=mesh;}
    }
    if(world.wall){const wall=world.wall,shape=new THREE.Shape(wall.outer.map(p=>new THREE.Vector2(...p)));shape.holes.push(new THREE.Path([...wall.opening].reverse().map(p=>new THREE.Vector2(...p))));const mat=material('#68859d');mat.transparent=true;mat.opacity=.24;mat.depthWrite=false;const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:wall.depth,bevelEnabled:false}),mat);mesh.setRotationFromMatrix(new THREE.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1));mesh.position.x=wall.planeX-wall.depth/2;worldGroup.add(mesh);wallMesh=mesh;}
    if(world.wall){const wall=world.wall;for(const x of [wall.planeX-wall.depth/2,wall.planeX+wall.depth/2])for(let i=0;i<4;i++){const a=wall.opening[i],b=wall.opening[(i+1)%4];line(worldGroup,[x,a[0],a[1]],[x,b[0],b[1]],'#d79a26',2.2);}for(let i=0;i<wall.outer.length;i++){const a=wall.outer[i],b=wall.outer[(i+1)%wall.outer.length];line(worldGroup,[wall.planeX,...a],[wall.planeX,...b],'#68859d',2);}const tag=pin('□','#a67b17');tag.scale.set(25,25,1);tag.position.set(wall.planeX,wall.centre[1],wall.centre[2]+wall.height/2+22);worldGroup.add(tag);}
    if(world.mode==='hard')for(const [i,x]of [-84,84].entries()){const mark=new THREE.Mesh(new THREE.TorusGeometry(12,1.5,8,24),material(i?'#5b98db':'#dca442'));mark.position.set(x,0,320);worldGroup.add(mark);const tag=pin(i?'B':'A',i?'#215fad':'#99601d');tag.scale.set(14,14,1);tag.position.set(x,0,272);worldGroup.add(tag);}
    partLabels=[];parts=(world.parts||[world.part]).map(p=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(...p.size),material(p.color||'#edab39'));mesh.castShadow=true;mesh.receiveShadow=true;worldGroup.add(mesh);if(world.mode==='explore'){const tag=pin(p.id,p.color);worldGroup.add(tag);partLabels.push(tag);}return mesh;});
    ghostPart=new THREE.Mesh(new THREE.BoxGeometry(...world.part.size),material('#3c9ae2',true));worldGroup.add(ghostPart);
    // The requested XYZ point stays visible even when no reachable arm pose exists.
    targetMarker=new THREE.Group();targetMarker.name='coordinate-target';targetMarker.renderOrder=20;
    for(const axis of [[1,0,0],[0,1,0],[0,0,1]]){const cross=line(targetMarker,axis.map(v=>v*-10),axis.map(v=>v*10),'#1677dc',1.2);cross.material.depthTest=false;cross.material.depthWrite=false;cross.renderOrder=20;}
    const ring=new THREE.Mesh(new THREE.TorusGeometry(7,1.1,8,32),new THREE.MeshBasicMaterial({color:'#1677dc',depthTest:false,depthWrite:false}));ring.renderOrder=20;targetMarker.add(ring);
    const tag=label(text(language,'coordinateTarget'),'#165caa');tag.position.z=26;tag.scale.set(90,17,1);tag.renderOrder=21;targetLabel=tag;targetMarker.add(tag);worldGroup.add(targetMarker);
    targetLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineDashedMaterial({color:'#1677dc',dashSize:5,gapSize:3,depthTest:false,depthWrite:false,transparent:true,opacity:.7}));targetLine.renderOrder=19;worldGroup.add(targetLine);
    collisionMarker=new THREE.Group();collisionMarker.name='collision-marker';
    const spot=new THREE.Mesh(new THREE.SphereGeometry(4.5,16,10),new THREE.MeshBasicMaterial({color:'#df2444',depthTest:false,depthWrite:false}));spot.renderOrder=30;collisionMarker.add(spot);
    const warning=pin('!','#ce1738');warning.position.z=23;warning.scale.set(24,24,1);warning.renderOrder=31;collisionMarker.add(warning);
    line(collisionMarker,[0,0,5],[0,0,14],'#df2444',1);worldGroup.add(collisionMarker);
    for(const [axis,end,color]of [['X',[80,0,0],'#c86255'],['Y',[0,80,0],'#4b9d77'],['Z',[0,0,80],'#5382c4']]){const arrow=new THREE.ArrowHelper(vec(end).normalize(),vec([0,0,0]),80,color,8,4);worldGroup.add(arrow);const tag=label(axis,color);tag.scale.set(20,14,1);tag.position.copy(vec(end));labels.add(tag);}
    home();
  }
  function update(world,{language='en',selected='A',target=null,targetPosition=null,error=false,checking=false,motion=null,introVisible=true}={}){
    lastWorld=world;if(world.mode!==mode||world.arms.map(a=>a.axes).join(',')!==armKey||language!==lang)build(world,language);
    introLabels.visible=labels.visible=introVisible;targetLabel.visible=false;
    const hit=motion?.collision,shownTarget=hit?.q||target;
    renderer.domElement.dataset.collisionSurface=hit?.platformIndex===undefined?'':String(hit.platformIndex);
    standMeshes.forEach(({pillar,target,color},i)=>{const active=hit?.platformIndex===i;target.material.color.set(active?'#df2444':color);pillar.material.color.set(active?'#df2444':'#a5b8c6');});
    renderer.domElement.setAttribute('aria-label',text(language,'sceneLabel')+(hit?' · '+text(language,'collisionScene'):''));
    const changed=shownTarget&&world.arms.find(a=>a.id===selected).q.some((v,i)=>Math.abs(v-shownTarget[i])>.01);
    targetMarker.visible=targetLine.visible=Array.isArray(targetPosition)&&targetPosition.length===3&&targetPosition.every(Number.isFinite);
    if(targetMarker.visible){const color=error?'#df2444':checking?'#bf8015':'#1677dc';targetMarker.position.copy(vec(targetPosition));targetMarker.traverse(o=>{if(o.isMesh)o.material.color.set(color);});const path=motion?.trace||[pose(world.arms.find(a=>a.id===selected)).tip,targetPosition],key=JSON.stringify(path);if(key!==lastPathKey){lastPathKey=key;targetLine.geometry.dispose();targetLine.geometry=new THREE.BufferGeometry().setFromPoints(path.map(vec));targetLine.computeLineDistances();}targetLine.material.color.set(color);}
    collisionMarker.visible=!!hit?.point;if(collisionMarker.visible)collisionMarker.position.copy(vec(hit.point));
    obstacleMeshes.forEach((mesh,i)=>mesh.material.color.set(hit?.obstacleIndex===i?'#df2444':'#7c94a8'));
    if(wallMesh){wallMesh.material.color.set(hit?.obstacleIndex!==undefined?'#df2444':'#68859d');wallMesh.material.opacity=hit?.obstacleIndex!==undefined ? .38 : .24;}
    world.arms.forEach((a,i)=>{updateArm(arms[i],a);ghosts[i].group.visible=a.id===selected&&!!changed;if(a.id===selected&&shownTarget){updateArm(ghosts[i],a,shownTarget);ghosts[i].group.traverse(o=>{if(o.material){o.material.color.set(error?'#df2444':checking?'#bf8015':'#308dcb');o.material.opacity=error ? .5 : .32;}});}});
    (world.parts||[world.part]).forEach((p,i)=>{parts[i].position.copy(vec(p.position));rotation(parts[i],p.rotation);parts[i].material.color.set(world.failure||hit?.partIndices?.includes(i)?'#df2444':p.color||'#edab39');if(partLabels[i])partLabels[i].position.set(p.position[0],p.position[1],p.position[2]+35);});
    ghostPart.visible=!!changed&&world.part.owner===selected;
    if(ghostPart.visible){const next=atPose(world,selected,shownTarget);ghostPart.position.copy(vec(next.part.position));rotation(ghostPart,next.part.rotation);ghostPart.material.color.set(error?'#df2444':checking?'#bf8015':'#308dcb');}
  }
  function size(){const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(mode&&autoFrame)home();}}
  const observer=new ResizeObserver(size);observer.observe(host);let frame;
  function draw(){controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(draw);}size();draw();
  return {available:true,update,home,dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();release(worldGroup);release(labels);release(introLabels);ground.geometry.dispose();ground.material.dispose();grid.geometry.dispose();grid.material.dispose();renderer.dispose();renderer.domElement.remove();}};
}

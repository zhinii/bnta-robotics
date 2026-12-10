import * as THREE from 'three';
import {OrbitControls} from '../vendor/three/examples/jsm/controls/OrbitControls.js';
import {createFairinoArm,updateFairinoArm} from '../fairino-arm.mjs';
import {multiply,rotationFromEuler} from '../challenge-kinematics.mjs';
import {fk} from './profile.mjs';
export function createScene(host){
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{return null;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor('#f6f8fa');renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,1,6000);camera.up.set(0,0,1);
 scene.add(new THREE.HemisphereLight('#eaf5ff','#64758b',2));const sun=new THREE.DirectionalLight('#fff4e9',3);sun.position.set(-400,-600,1500);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1300,right:1300,top:1300,bottom:-1300,near:1,far:3500});sun.shadow.normalBias=1;scene.add(sun);const fill=new THREE.DirectionalLight('#b9d7fa',1.5);fill.position.set(700,400,800);scene.add(fill);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.MeshStandardMaterial({color:'#f1f5f7',roughness:.9}));ground.position.z=-2;ground.receiveShadow=true;scene.add(ground);const grid=new THREE.GridHelper(2200,22,'#bdcbd5','#dde6ec');grid.rotation.x=Math.PI/2;grid.position.z=-.5;scene.add(grid);
 for(const [i,c]of [0xd36758,0x4a9a79,0x5c8ebd].entries()){const a=[0,0,0];a[i]=1;scene.add(new THREE.ArrowHelper(new THREE.Vector3(...a),new THREE.Vector3(0,0,2),160,c,20,8));}
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=550;controls.maxDistance=2600;controls.maxPolarAngle=Math.PI*.49;
 function graph(ghost){const g=createFairinoArm(6);g.links.forEach(m=>{m.scale.x=1.7;m.scale.z=1.7;});g.joints.forEach(m=>m.scale.setScalar(1.65));g.caps.forEach(m=>m.scale.setScalar(1.65));g.tool.scale.setScalar(1.5);if(ghost)g.group.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshBasicMaterial({color:0x3092df,wireframe:true,transparent:true,opacity:.24,depthWrite:false});o.castShadow=false;o.receiveShadow=false;}});scene.add(g.group);return g;}
 const actual=graph(false),ghost=graph(true),point=new THREE.Mesh(new THREE.SphereGeometry(6,16,16),new THREE.MeshBasicMaterial({color:0x2389d5}));scene.add(point);
 let path=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x3092df,transparent:true,opacity:.65}));scene.add(path);let pathKey='';
 const place=(g,q,closed)=>{const p=fk(q);updateFairinoArm(g,{...p,rotation:multiply(p.rotation,rotationFromEuler([180,0,0]))},{base:[0,0,0],closed});};
 const home=()=>{controls.target.set(-250,0,290);camera.position.set(-1250,-1350,1000);controls.update();};home();
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};const observer=new ResizeObserver(resize);observer.observe(host);resize();
 let frame;function draw(){frame=requestAnimationFrame(draw);controls.update();renderer.render(scene,camera);}draw();
 return {home,canvas:renderer.domElement,update(q,planned,closed,check,visible=true){actual.group.visible=visible;ghost.group.visible=visible&&!!planned&&planned.some((v,i)=>Math.abs(v-q[i])>.05);point.visible=ghost.group.visible;path.visible=ghost.group.visible;if(!visible)return;place(actual,q,closed);if(!planned)return;place(ghost,check?.error&&check.q?check.q:planned,closed);point.position.set(...fk(planned).tip);const color=check?.error?0xc83d39:0x3092df;ghost.group.traverse(o=>{if(o.isMesh)o.material.color.setHex(color);});point.material.color.setHex(color);path.material.color.setHex(color);const key=JSON.stringify(check?.path||[]);if(key!==pathKey){pathKey=key;path.geometry.dispose();path.geometry=new THREE.BufferGeometry().setFromPoints((check?.path||[]).map(v=>new THREE.Vector3(...v)));}},dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();scene.traverse(o=>{o.geometry?.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])m.dispose();});renderer.dispose();}};
}

import * as THREE from 'three';
import {OrbitControls} from '../vendor/three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
import {fk} from './profile.mjs?v=environment-1';
import {createToolLayer} from './tool-scene.mjs?v=environment-1';
export function applyCadPose(root,q){const p=fk(q);root.traverse(node=>{const index=node.userData.linkIndex;if(!Number.isInteger(index))return;node.matrixAutoUpdate=false;if(index===0){node.matrix.identity();return;}const r=p.frames[index-1],v=p.origins[index-1];node.matrix.set(r[0],r[1],r[2],v[0],r[3],r[4],r[5],v[1],r[6],r[7],r[8],v[2],0,0,0,1);});root.updateMatrixWorld(true);}
export function createScene(host){
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{return null;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor('#f6f8fa');renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,1,6000);camera.up.set(0,0,1);
 scene.add(new THREE.HemisphereLight('#eaf5ff','#64758b',2));const sun=new THREE.DirectionalLight('#fff4e9',3);sun.position.set(-400,-600,1500);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1300,right:1300,top:1300,bottom:-1300,near:1,far:3500});sun.shadow.normalBias=1;scene.add(sun);const fill=new THREE.DirectionalLight('#b9d7fa',1.5);fill.position.set(700,400,800);scene.add(fill);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.MeshStandardMaterial({color:'#f1f5f7',roughness:.9}));ground.position.z=-2;ground.receiveShadow=true;scene.add(ground);const grid=new THREE.GridHelper(2200,22,'#bdcbd5','#dde6ec');grid.rotation.x=Math.PI/2;grid.position.z=-.5;scene.add(grid);
 for(const [i,c]of [0xd36758,0x4a9a79,0x5c8ebd].entries()){const a=[0,0,0];a[i]=1;scene.add(new THREE.ArrowHelper(new THREE.Vector3(...a),new THREE.Vector3(0,0,2),160,c,20,8));}
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=550;controls.maxDistance=2600;controls.maxPolarAngle=Math.PI*.49;
 const tools=createToolLayer(scene,camera,controls,renderer.domElement,host);
 let actual=null,ghost=null,ready=false,failed=false,disposed=false,environmentObjects=[];
 host.dataset.modelState='loading';
 const ghostMaterial=new THREE.MeshBasicMaterial({color:0x3092df,transparent:true,opacity:.20,depthWrite:false});
 new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./assets/fr5-standard.glb?v=compact-cad-1',import.meta.url).href).then(result=>{if(disposed)return;actual=result.scene;let links=0,meshes=0;actual.traverse(o=>{if(Number.isInteger(o.userData.linkIndex))links++;if(o.isMesh){meshes++;o.castShadow=true;o.receiveShadow=true;}});if(links!==7||meshes!==37)throw Error('Unexpected FR5 CAD asset');ghost=actual.clone(true);ghost.traverse(o=>{if(o.isMesh){o.material=ghostMaterial;o.castShadow=false;o.receiveShadow=false;}});actual.visible=false;ghost.visible=false;scene.add(actual,ghost);ready=true;host.dataset.modelState='ready';}).catch(()=>{failed=true;host.dataset.modelState='error';});
 let path=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x3092df,transparent:true,opacity:.65}));scene.add(path);let pathKey='';
 const home=()=>{controls.minDistance=550;controls.target.set(-250,0,290);camera.position.set(-1250,-1350,1000);controls.update();};home();
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};const observer=new ResizeObserver(resize);observer.observe(host);resize();
 let frame;function draw(){frame=requestAnimationFrame(draw);controls.update();tools.draw();renderer.render(scene,camera);}draw();
 return {home,tools,canvas:renderer.domElement,
 get cadModel(){return actual;},
 cameraState(){return {position:camera.position.toArray(),target:controls.target.toArray()};},
 restoreCamera(state){camera.position.set(...state.position);controls.target.set(...state.target);controls.minDistance=80;controls.maxDistance=18000;camera.far=30000;camera.updateProjectionMatrix();controls.update();},
 setEnvironment(objects){for(const o of environmentObjects)scene.remove(o.model);environmentObjects=objects;for(const o of objects)scene.add(o.model);},
 highlightEnvironment(selected,collision){for(const o of environmentObjects)o.model.traverse(n=>{if(n.isMesh&&n.material.emissive){n.material.emissive.setHex(o.data.id===collision?0xc32b20:o.data.id===selected?0x235889:0);n.material.emissiveIntensity=o.data.id===collision?.65:.18;}});},
 focusBounds(box){const size=box.getSize(new THREE.Vector3()).length(),center=box.getCenter(new THREE.Vector3());controls.minDistance=80;controls.maxDistance=18000;camera.far=30000;camera.updateProjectionMatrix();controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(-1,-1,.75).normalize().multiplyScalar(Math.max(500,size*1.7)));controls.update();},get ready(){return ready;},get failed(){return failed;},update(q,planned,check,visible=true){if(!ready)return;tools.update(q,planned,check,visible);actual.visible=visible;ghost.visible=visible&&!!planned&&planned.some((v,i)=>Math.abs(v-q[i])>.05);path.visible=ghost.visible;if(!visible)return;applyCadPose(actual,q);if(!planned)return;applyCadPose(ghost,check?.error&&check.q?check.q:planned);const color=check?.error?0xc83d39:0x3092df;ghostMaterial.color.setHex(color);path.material.color.setHex(color);const key=JSON.stringify(check?.path||[]);if(key!==pathKey){pathKey=key;path.geometry.dispose();path.geometry=new THREE.BufferGeometry().setFromPoints((check?.path||[]).map(v=>new THREE.Vector3(...v)));}},dispose(){disposed=true;tools.dispose();cancelAnimationFrame(frame);observer.disconnect();controls.dispose();scene.traverse(o=>{o.geometry?.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])m.dispose();});renderer.dispose();}};
}

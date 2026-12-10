import * as THREE from 'three';
import {fk} from './rig.mjs';
import {bareTool,tcpPose,localPoint} from './tooling.mjs';
import {createToolModel,disposeModel} from './tool-models.mjs';
const pose=(object,p)=>{const r=p.rotation,v=p.tip;object.matrixAutoUpdate=false;object.matrix.set(r[0],r[1],r[2],v[0],r[3],r[4],r[5],v[1],r[6],r[7],r[8],v[2],0,0,0,1);object.updateMatrixWorld(true);};
function marker(color){const g=new THREE.Group(),sphere=new THREE.Mesh(new THREE.SphereGeometry(6,12,8),new THREE.MeshBasicMaterial({color,depthTest:false})),axes=new THREE.AxesHelper(45);axes.material.depthTest=false;g.add(sphere,axes);g.traverse(n=>n.renderOrder=20);return g;}
export function createToolLayer(scene,camera,controls,canvas,host){
 let tool=bareTool(),actual=createToolModel(tool),ghost=actual.clone(true),q=null,planned=null,picking=false,callback=null;
 const current=marker(0x148a65),preview=marker(0x2a94dd),origin=new THREE.AxesHelper(70),label=document.createElement('span');label.id='tcp-label';label.className='tcp-label';label.textContent='TCP';label.hidden=true;host.append(label);origin.visible=false;
 current.visible=false;preview.visible=false;
 const ghostMaterial=new THREE.MeshBasicMaterial({color:0x3292df,transparent:true,opacity:.24,depthWrite:false});scene.add(actual,ghost,current,preview,origin);
 const setTool=(next,custom)=>{scene.remove(actual,ghost);disposeModel(actual);tool=structuredClone(next);actual=createToolModel(tool,custom);ghost=actual.clone(true);ghost.traverse(n=>{if(n.isMesh){n.material=ghostMaterial;n.castShadow=false;n.receiveShadow=false;}});scene.add(actual,ghost);setPick(false);};
 const setPick=enabled=>{picking=!!enabled&&tool.kind!=='bare';canvas.style.cursor=picking?'crosshair':'';host.dataset.picking=String(picking);};
 let down=null;const ray=new THREE.Raycaster();
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
 canvas.addEventListener('pointerup',e=>{if(!picking||!q||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);actual.updateMatrixWorld(true);const hit=ray.intersectObject(actual,true)[0];if(hit){const p=localPoint(fk(q),hit.point.toArray());setPick(false);callback?.(p);}});
 return {
  get model(){return actual;},setTool,setPick,get picking(){return picking;},onPick(fn){callback=fn;},
  setZero(v){origin.position.set(...v);origin.visible=v.some(x=>Math.abs(x)>.001);},
  focus(){if(!q)return;const v=new THREE.Vector3(...tcpPose(q,tool).tip);controls.minDistance=80;controls.target.copy(v);camera.position.copy(v).add(new THREE.Vector3(-260,-300,220));controls.update();},
  update(joints,target,check,visible){q=joints;planned=target;actual.visible=current.visible=visible;ghost.visible=preview.visible=visible&&!!target&&target.some((v,i)=>Math.abs(v-joints[i])>.05);label.hidden=!visible;if(!visible)return;pose(actual,fk(joints));pose(current,tcpPose(joints,tool));if(target){const previewQ=check?.error&&check.q?check.q:target;pose(ghost,fk(previewQ));pose(preview,tcpPose(previewQ,tool));const color=check?.error?0xc83d39:0x3292df;ghostMaterial.color.setHex(color);preview.children[0].material.color.setHex(color);}},
  draw(){if(!q||label.hidden)return;const p=new THREE.Vector3(...tcpPose(q,tool).tip).project(camera);label.style.left=((p.x+1)/2*host.clientWidth+12)+'px';label.style.top=((1-p.y)/2*host.clientHeight-12)+'px';label.style.display=Math.abs(p.x)>1||Math.abs(p.y)>1||p.z>1?'none':'';},
  dispose(){label.remove();ghostMaterial.dispose();}
 };
}

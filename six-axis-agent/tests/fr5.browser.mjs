import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const root=fileURLToPath(new URL('../../',import.meta.url)),out=process.env.BNTA_SCREENSHOTS||'../test-artifacts/fr5-desk';
const originalCad=execFileSync('git',['show','7dc90bb:beginner-3axis/fr5/assets/fr5-standard.glb'],{cwd:root,maxBuffer:20_000_000});
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),f=path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));if(!f.startsWith(root)||!types[path.extname(f)])throw Error();res.writeHead(200,{'Content-Type':types[path.extname(f)]});res.end(await readFile(f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
let browser;
try{
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.BNTA_LIVE_URL||`http://127.0.0.1:${server.address().port}/six-axis-agent/`;
 // Pin only the comparison fixture. The simulator's compact model is fetched
 // normally, including when checking the deployed GitHub release.
 await page.route('**/fr5-source-verification.glb',r=>r.fulfill({contentType:'model/gltf-binary',body:originalCad}));
 await page.route('**/api/chat',r=>{
  const question=JSON.parse(r.request().postDataJSON().messages.at(-1).content).question;
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify({reply:'Ready.',actions:question==='wave'?[{type:'wave'}]:[]})}}]}});
 });
 await page.goto(base);await page.waitForFunction(()=>document.querySelector('#scene')?.dataset.modelState==='ready');
 assert.equal(await page.locator('#render-error').isVisible(),false);
 await page.screenshot({path:path.join(out,'desktop.png'),fullPage:true});
 const geometry=await page.evaluate(async()=>{
  const {loadFR5,poseFR5,ghostFR5}=await import('./fr5-model.mjs');
  const {fk,toolPose,homeFor,ROBOT_SCALE}=await import('./kinematics.mjs');
  const {Vector3}=await import('three'),model=await loadFR5(),q=homeFor(6),pose=fk(q);poseFR5(model,q);
  let meshes=0,triangles=0,links=0,maxJointError=0;
  model.traverse(n=>{if(n.isMesh){meshes++;triangles+=n.geometry.index.count/3;}if(Number.isInteger(n.userData.linkIndex)){links++;const i=n.userData.linkIndex;if(i){const p=n.getWorldPosition(new Vector3());maxJointError=Math.max(maxJointError,p.distanceTo(new Vector3(...pose.origins[i-1])));}}});
  // Native flange +Z meets the top of the simulator gripper mount.
  let flange;model.traverse(n=>{if(n.userData.linkIndex===6)flange=n.localToWorld(new Vector3(0,0,100));});
  const tool=toolPose(q),mount=new Vector3(...tool.tip).add(new Vector3(tool.rotation[2],tool.rotation[5],tool.rotation[8]).multiplyScalar(40));
  const ghost=ghostFR5(model,q,'#ff0000');let ghostMeshes=0;ghost.traverse(n=>{if(n.isMesh)ghostMeshes++;});
  return {meshes,triangles,links,maxJointError,flangeError:flange.distanceTo(mount),scale:ROBOT_SCALE,ghostMeshes};
 });
 assert.equal(geometry.meshes,37);assert.equal(geometry.links,7);assert.equal(geometry.triangles,167094);assert.ok(geometry.maxJointError<1e-8);assert.ok(geometry.flangeError<1e-8);assert.equal(geometry.ghostMeshes,37);
 const fidelity=await page.evaluate(async()=>{
  const T=await import('three'),{GLTFLoader}=await import('../beginner-3axis/vendor/three/examples/jsm/loaders/GLTFLoader.js'),{loadFR5,poseFR5}=await import('./fr5-model.mjs'),{homeFor}=await import('./kinematics.mjs');
  const compact=await loadFR5(),source=(await new GLTFLoader().loadAsync('./fr5-source-verification.glb')).scene,q=homeFor(6);
  poseFR5(compact,q);poseFR5(source,q);
  const s=new T.Scene();s.background=new T.Color('#eeeeee');s.add(new T.HemisphereLight(0xffffff,0x777777,2));const sun=new T.DirectionalLight(0xffffff,3);sun.position.set(300,-400,500);s.add(sun);
  const camera=new T.PerspectiveCamera(36,1,1,2000);camera.up.set(0,0,1);const box=new T.Box3().setFromObject(source),center=box.getCenter(new T.Vector3());camera.position.copy(center).add(new T.Vector3(370,-440,280));camera.lookAt(center);
  const renderer=new T.WebGLRenderer(),target=new T.WebGLRenderTarget(256,256);renderer.setSize(256,256);renderer.setRenderTarget(target);
  const pixels=[];for(const model of [source,compact]){s.add(model);renderer.render(s,camera);const p=new Uint8Array(256*256*4);renderer.readRenderTargetPixels(target,0,0,256,256,p);pixels.push(p);s.remove(model);}
  let squared=0,changed=0;for(let i=0;i<pixels[0].length;i+=4){let error=0;for(let c=0;c<3;c++){const d=pixels[0][i+c]-pixels[1][i+c];squared+=d*d;error=Math.max(error,Math.abs(d));}if(error>5)changed++;}
  target.dispose();renderer.dispose();return {rgbRMSE:Math.sqrt(squared/(256*256*3)),pixelsChangedOver5:changed,pixelCount:256*256};
 });
 assert.ok(fidelity.rgbRMSE<2,JSON.stringify(fidelity));
 await page.waitForFunction(()=>window.robotLabSnapshot().connected);
 await page.locator('#prompt').fill('wave');await page.locator('#send').click();await page.locator('#preview-run').waitFor({state:'visible'});
 await page.screenshot({path:path.join(out,'preview.png'),fullPage:true});await page.locator('#preview-run').click();
 await page.waitForFunction(()=>!window.robotLabSnapshot().busy);assert.equal(await page.locator('#scene').getAttribute('data-model-state'),'ready');
 await page.setViewportSize({width:820,height:1180});await page.screenshot({path:path.join(out,'tablet.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'phone.png'),fullPage:true});
 assert.deepEqual(errors,[]);
 if(!process.env.BNTA_LIVE_URL){
  await page.route('**/fr5-compact.glb',r=>r.abort());await page.reload();
  await page.waitForFunction(()=>document.querySelector('#scene').dataset.modelState==='error'&&window.robotLabSnapshot().connected);
  assert.equal(await page.locator('#render-error').isVisible(),true);assert.equal(await page.locator('#send').isDisabled(),true);
 }
 await writeFile(path.join(out,'browser-report.json'),JSON.stringify({url:base,geometry,fidelity,errors},null,2));console.log(JSON.stringify({geometry,fidelity,errors,out}));
}finally{await browser?.close();server.close();}

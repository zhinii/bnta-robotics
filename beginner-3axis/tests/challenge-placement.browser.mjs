import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {initialWorld,applyAction,pose,solvePosition} from '../challenge-model.mjs';
import {referenceProgram} from './challenge-fixtures.mjs';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const out=process.env.BNTA_SCREENSHOTS||'../../test-artifacts/spacing-placement';await mkdir(out,{recursive:true});
function offsetRoute(mode,delta){
 const route=referenceProgram(mode);let w=initialWorld(mode);for(const step of route.slice(0,-1))w=applyAction(w,step).end;
 const arm=w.arms.find(a=>a.id===w.part.owner),target=pose(arm).tip.map((v,i)=>v+delta[i]),q=solvePosition(arm,target).q;assert.ok(q);
 return [...route.slice(0,-1),{type:'move',arm:arm.id,q,kind:'xyz'},route.at(-1)];
}
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.BNTA_PREVIEW_URL||'http://127.0.0.1:4232/beginner-3axis/');await page.locator('#joint-5').waitFor();
 await page.locator('[data-mode="hard"]').click();assert.match(await page.locator('#task-positions').textContent(),/X -472.0.*Y -160.0/);assert.match(await page.locator('#task-positions').textContent(),/X 472.0.*Y 160.0/);
 const snapshot=async name=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:out+'/'+name+'.png'});};
 await snapshot('hard-wide-landscape');await page.setViewportSize({width:768,height:1024});await snapshot('hard-wide-portrait');await page.setViewportSize({width:1024,height:768});
 const load=async(mode,steps)=>{await page.locator('#file').setInputFiles({name:mode+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,mode,steps}))});await page.waitForFunction(n=>document.querySelector('#step-count').textContent===String(n),steps.length);};
 for(const mode of ['medium','hard']){
  const steps=offsetRoute(mode,mode==='hard'?[30,10,4]:[12,0,4]);await load(mode,steps);assert.equal(await page.locator('#completion').isVisible(),false);
  await page.locator('#run').click();await page.locator('#completion').waitFor({state:'visible',timeout:60000});assert.equal(await page.locator('#timer-status').getAttribute('data-status'),'timerComplete');assert.equal(await page.locator('#replay-actions').textContent(),steps.length+' / '+steps.length);assert.match(await page.locator('#checks').textContent(),/✓ Place/);
  await page.screenshot({path:out+'/'+mode+'-offset-complete.png'});await page.locator('#language').selectOption('zh');assert.match(await page.locator('#completion').textContent(),/挑战完成/);await page.locator('#language').selectOption('en');
  console.log(mode+': off-centre platform placement verified through a complete replay.');
 }
 await load('hard',offsetRoute('hard',[0,20,0]));await page.locator('#run').click();await page.locator('#failure').waitFor({state:'visible',timeout:60000});await page.waitForFunction(()=>document.querySelector('#timer-status').dataset.status==='timerFailed');assert.equal(await page.locator('#completion').isVisible(),false);assert.doesNotMatch(await page.locator('#checks').textContent(),/✓ Place/);await page.screenshot({path:out+'/hard-missed-platform.png'});
 await page.locator('#restart').click();assert.equal(await page.locator('#failure').isVisible(),false);assert.equal(await page.locator('#completion').isVisible(),false);
 assert.deepEqual(errors,[]);console.log('Placement browser PASS: wider task coordinates; supported offsets pass EN/ZH; unsupported release fails and restarts; no page errors.');
}finally{await browser.close();}

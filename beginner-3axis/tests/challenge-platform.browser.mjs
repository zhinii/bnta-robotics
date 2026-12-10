import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {referenceProgram} from './challenge-fixtures.mjs';
import {initialWorld,applyAction,solvePosition,pose} from '../challenge-model.mjs';
import {operate,replay} from './challenge-browser-helpers.mjs';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true}),out=process.env.BNTA_SCREENSHOTS||'../../test-artifacts/platform-collisions';await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.BNTA_PREVIEW_URL||'http://127.0.0.1:4234/beginner-3axis/');await page.locator('#scene[data-model-state="ready"]').waitFor();
 const route=referenceProgram('hard'),load=async steps=>{await page.locator('#file').setInputFiles({name:'platform.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,profile:'fairino-fr5-challenges-1',mode:'hard',steps}))});};
 await load(route.slice(0,-1));await replay(page);await page.waitForFunction(()=>document.querySelector('#timer-status').dataset.status==='timerIncomplete');
 await operate(page,'controls');await operate(page,'arm B');const before=await page.locator('#tcp').textContent(),count=await page.locator('#step-count').textContent();
 await operate(page,'target 944 320 170');assert.match(await page.locator('#preview-state').textContent(),/first blocked position.*platform/);assert.equal(await page.locator('#move').isDisabled(),true);assert.equal(await page.locator('#add-move').isDisabled(),true);assert.equal(await page.locator('#scene canvas').getAttribute('data-collision-surface'),'1');assert.equal(await page.locator('#tcp').textContent(),before);assert.equal(await page.locator('#step-count').textContent(),count);await page.screenshot({path:out+'/blocked-platform-en.png'});
 await page.locator('#language').selectOption('zh');assert.match(await page.locator('#preview-state').textContent(),/平台或台座/);await page.setViewportSize({width:768,height:1024});await page.screenshot({path:out+'/blocked-platform-zh.png'});
 await page.setViewportSize({width:1024,height:768});await page.locator('#language').selectOption('en');await operate(page,'target 944 320 294');assert.equal(await page.locator('#move').isEnabled(),true);assert.equal(await page.locator('#scene canvas').getAttribute('data-collision-surface'),'');await operate(page,'move');await page.waitForFunction(()=>!document.querySelector('#record').disabled);await operate(page,'open');await page.waitForFunction(()=>!document.querySelector('#record').disabled);assert.equal(await page.locator('#failure').isVisible(),false);assert.equal(await page.locator('#completion').isVisible(),false);assert.equal(await page.locator('#replay-prompt').isVisible(),true);await page.screenshot({path:out+'/landed-on-platform.png'});
 let w=initialWorld('hard');for(const s of route.slice(0,-1))w=applyAction(w,s).end;const q=solvePosition(w.arms[1],pose(w.arms[1]).tip.map((v,i)=>v+(i===2?80:0))).q;
 await load([...route.slice(0,-1),{type:'move',arm:'B',q,kind:'xyz'},route.at(-1)]);await replay(page);await page.locator('#completion').waitFor({state:'visible',timeout:60000});assert.equal(await page.locator('#timer-status').getAttribute('data-status'),'timerComplete');assert.equal(await page.locator('#replay-actions').textContent(),'13 / 13');await page.screenshot({path:out+'/release-replay-verified.png'});assert.deepEqual(errors,[]);
 console.log('Platform browser PASS: red platform/ghost, blocked Move and Add, no movement or recording, EN/ZH tablet layouts, release from 80 mm lands on the stand, manual placement unverified, full replay verified.');
}finally{await browser.close();}

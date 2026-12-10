import {operate,replay,record} from './challenge-browser-helpers.mjs';
import {enterChallenge,exportProgram} from './challenge-browser-helpers.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {referenceProgram} from './challenge-fixtures.mjs';
import {initialWorld} from '../challenge-model.mjs';
import {ikTool} from '../challenge-kinematics.mjs';
const {chromium}=await import(process.argv[2]||process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const out=process.argv[3]||'../../test-artifacts/contact-failure';await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.BNTA_PREVIEW_URL||'http://127.0.0.1:4223/beginner-3axis/');await page.locator('#joint-5').waitFor({state:'attached'});
 await enterChallenge(page,'hard');
 const send=s=>operate(page,s);
 const idle=()=>page.waitForFunction(()=>!document.querySelector('#record').disabled);
 const act=async step=>{await page.locator(`[data-arm="${step.arm}"]`).tap();if(step.type==='move'){await send('joints '+step.q.join(' '));await send('move');}else await send(step.type);await idle();};
 const load=async steps=>{await page.locator('#file').setInputFiles({name:'handoff.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,mode:'hard',steps}))});await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Program restored'));};
 const route=referenceProgram('hard');
 // An awkward, offset pickup can be executed and recorded without snapping.
 await record(page);const start=initialWorld('hard'),q=ikTool(start.source.map((v,i)=>v-start.arms[0].base[i]+[-30,3,3][i]),start.arms[0].q,'nearest',[20,10,25]).q;
 await act({type:'move',arm:'A',q,kind:'joints'});await act({type:'close',arm:'A'});assert.match(await page.locator('#checks').textContent(),/Holding: Arm A/);assert.equal(await page.locator('#step-count').textContent(),'2');assert.equal(await page.locator('#task-card').isVisible(),false);
 await page.screenshot({path:out+'/angled-pickup.png'});
 // Manual failure is saved, including the action which caused it.
 await page.locator('#reset').tap();await record(page);for(const step of route.slice(0,7))await act(step);
 assert.match(await page.locator('#checks').textContent(),/Holding: A \+ B/);await act(route[9]);
 assert.equal(await page.locator('#failure').isVisible(),true);assert.match(await page.locator('#failure-reason').textContent(),/both arms were gripping/);assert.equal(await page.locator('#step-count').textContent(),'8');assert.equal(await page.locator('#record').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#move').isDisabled(),true);assert.equal(await page.locator('[data-action="close"]').isDisabled(),true);assert.equal(await page.locator('#completion').isVisible(),false);
 const stored=(await exportProgram(page)).steps;assert.deepEqual(stored,[...route.slice(0,7),route[9]]);
 await page.screenshot({path:out+'/manual-drop-en.png'});await page.locator('#language').selectOption('zh');assert.match(await page.locator('#failure-reason').textContent(),/零件掉落.*共同夹持/);await page.setViewportSize({width:768,height:1024});await page.screenshot({path:out+'/manual-drop-zh-portrait.png'});await page.locator('#language').selectOption('en');
 await page.locator('#restart').tap();assert.equal(await page.locator('#failure').isVisible(),false);assert.equal(await page.locator('#task-card').isVisible(),false);assert.equal(await page.locator('#step-count').textContent(),'8');
 // The same failed recording replays to the same action and freezes the timer.
 await replay(page);await page.waitForFunction(()=>document.querySelector('#timer-status').dataset.status==='timerFailed');assert.equal(await page.locator('#replay-actions').textContent(),'7 / 8');await send('program');assert.equal(await page.locator('#steps li.step-error').count(),1);assert.match(await page.locator('#feedback').textContent(),/Step 8: Part dropped/);
 const stopped=await page.locator('#replay-time').textContent();await page.waitForTimeout(200);assert.equal(await page.locator('#replay-time').textContent(),stopped);assert.equal(await page.locator('#next').isDisabled(),true);
 // No Close command, and a Close at the wrong location, both lead to a drop.
 for(const steps of [[...route.slice(0,6),route[7]],[...route.slice(0,4),{type:'close',arm:'B'},route[7]]]){
  await load(steps);await replay(page);await page.waitForFunction(()=>document.querySelector('#timer-status').dataset.status==='timerFailed');assert.match(await page.locator('#failure-reason').textContent(),/released without support/);assert.equal(await page.locator('#completion').isVisible(),false);
 }
 // A complete successful recording still requires replay to pass.
 await page.locator('#restart').tap();await send('controls');await record(page);for(const step of route)await act(step);assert.equal(await page.locator('#completion').isVisible(),false);await record(page);await replay(page);await page.locator('#completion').waitFor({state:'visible',timeout:25000});assert.equal(await page.locator('#replay-actions').textContent(),'12 / 12');assert.equal(await page.locator('#timer-status').getAttribute('data-status'),'timerComplete');await page.screenshot({path:out+'/successful-handoff.png'});
 await load([...route.slice(0,6),{type:'handoff',arm:'A'},...route.slice(8)]);assert.equal(await page.locator('#steps li').count(),12);assert.match(await page.locator('#steps li').nth(6).textContent(),/BClose/);assert.match(await page.locator('#steps li').nth(7).textContent(),/AOpen/);
 assert.deepEqual(errors,[]);console.log('Handoff browser PASS: angled pickup, recorded manual drop, bilingual restart, replay of missing/failed grip and missing release, frozen failure metrics, successful full recording/replay, legacy file migration.');
}finally{await browser.close();}

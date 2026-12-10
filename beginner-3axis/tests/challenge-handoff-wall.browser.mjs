import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {referenceProgram} from './challenge-fixtures.mjs';
import {operate,record,replay} from './challenge-browser-helpers.mjs';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const out=process.env.BNTA_SCREENSHOTS||'../../test-artifacts/handoff-wall';await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.BNTA_PREVIEW_URL||'http://127.0.0.1:4232/beginner-3axis/');await page.locator('#joint-5').waitFor();await page.locator('[data-mode="hard"]').click();
 assert.match(await page.locator('#task-description').textContent(),/wall.*132 × 132/);assert.match(await page.locator('#task-positions').textContent(),/X -472.0.*Y -160.0/);assert.match(await page.locator('#task-positions').textContent(),/X 472.0.*Y 160.0/);assert.match(await page.locator('#task-positions').textContent(),/Opening centre.*X 0.0.*Y 0.0.*Z 160.0/);
 const snapshot=async name=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:out+'/'+name+'.png'});};
 for(const [width,height]of [[1024,768],[768,1024]])for(const lang of ['en','zh']){await page.setViewportSize({width,height});await page.locator('#language').selectOption(lang);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await snapshot('start-'+width+'-'+lang);}
 await page.setViewportSize({width:1024,height:768});await page.locator('#language').selectOption('en');await record(page);
 const route=referenceProgram('hard'),idle=()=>page.waitForFunction(()=>!document.querySelector('#record').disabled);
 const act=async step=>{await page.locator('[data-arm="'+step.arm+'"]').click();if(step.type==='move'){await operate(page,'joints '+step.q.join(' '));await operate(page,'move');}else await operate(page,step.type);await idle();assert.equal(await page.locator('#completion').isVisible(),false);};
 for(const step of route.slice(0,3))await act(step);
 const actual=await page.locator('#tcp').textContent();await operate(page,'target -42 70 160');assert.match(await page.locator('#preview-state').textContent(),/first blocked position/);assert.match(await page.locator('#scene canvas').getAttribute('aria-label'),/first blockage/);await snapshot('blocked-wall-preview');
 await operate(page,'move');assert.match(await page.locator('#feedback').textContent(),/Collision/);assert.equal(await page.locator('#tcp').textContent(),actual);assert.equal(await page.locator('#step-count').textContent(),'3');
 for(const step of route.slice(3))await act(step);assert.equal(await page.locator('#step-count').textContent(),'12');assert.equal(await page.locator('#replay-prompt').isVisible(),true);
 await record(page);await replay(page);await page.locator('#completion').waitFor({state:'visible',timeout:60000});assert.equal(await page.locator('#timer-status').getAttribute('data-status'),'timerComplete');assert.equal(await page.locator('#replay-actions').textContent(),'12 / 12');assert.match(await page.locator('#checks').textContent(),/✓ Transfer to B.*✓ Pass opening.*✓ Place/);await snapshot('wall-handoff-verified');
 assert.deepEqual(errors,[]);console.log('Wall handoff browser PASS: wall task present from start; pedestals unchanged; EN/ZH and tablet orientations; red blocked move leaves robot and recording unchanged; 12 real recorded actions replay to a verified wall handoff.');
}finally{await browser.close();}

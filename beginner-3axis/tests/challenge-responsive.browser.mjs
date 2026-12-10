import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {referenceProgram} from './challenge-fixtures.mjs';
import {operate,replay,waitPreview} from './challenge-browser-helpers.mjs';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true}),out=process.env.BNTA_SCREENSHOTS||'../../test-artifacts/responsive';await mkdir(out,{recursive:true});
const base=process.env.BNTA_PREVIEW_URL||'http://127.0.0.1:4234/beginner-3axis/',route=referenceProgram('hard');
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await page.locator('#scene[data-model-state="ready"]').waitFor();await waitPreview(page);
 assert.equal(page.workers().length,1,'real background worker loaded');
 const load=async steps=>page.locator('#file').setInputFiles({name:'responsive.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,profile:'fairino-fr5-challenges-1',mode:'hard',steps}))});
 await load(route.slice(0,2));await replay(page);await page.waitForFunction(()=>document.querySelector('#timer-status').dataset.status==='timerIncomplete');await operate(page,'arm A');await operate(page,'controls');await waitPreview(page);
 const before=await page.locator('#tcp').textContent(),count=await page.locator('#step-count').textContent();
 const measurements=await page.evaluate(async target=>{
  const fields=Array.from({length:6},(_,i)=>document.getElementById('joint-'+i)),initial=fields.map(el=>Number(el.value)),times=[],gaps=[];let alive=true,last=performance.now();
  function beat(now){gaps.push(now-last);last=now;if(alive)requestAnimationFrame(beat);}requestAnimationFrame(beat);
  for(let n=1;n<=24;n++){
   fields.forEach((el,i)=>el.value=String(initial[i]+(target[i]-initial[i])*(.7+.3*n/24)));
   const started=performance.now();fields[5].dispatchEvent(new Event('input',{bubbles:true}));times.push(performance.now()-started);
   if(!document.getElementById('move').disabled||!document.getElementById('add-move').disabled)throw Error('Pending target was executable');
   await new Promise(r=>setTimeout(r,20));
  }
  while(document.querySelector('#preview-state').dataset.state==='pending')await new Promise(r=>setTimeout(r,20));alive=false;
  return {maxInputMs:Math.max(...times),meanInputMs:times.reduce((s,v)=>s+v,0)/times.length,maxFrameGapMs:Math.max(...gaps),frameCount:gaps.length,inputCount:times.length};
 },route[2].q);
 assert.ok(measurements.maxInputMs<100,'input handler must not do the long path calculation: '+JSON.stringify(measurements));assert.ok(measurements.frameCount>10,'scene continues drawing while planning');assert.equal(await page.locator('#move').isEnabled(),true);assert.equal(await page.locator('#tcp').textContent(),before);assert.equal(await page.locator('#step-count').textContent(),count);
 await page.screenshot({path:out+'/responsive-preview.png'});
 // Cancelling replay during preflight must never start a delayed movement.
 await load(route);await replay(page);await page.locator('#stop').click();const stopped=await page.locator('#tcp').textContent();await page.waitForTimeout(800);assert.equal(await page.locator('#tcp').textContent(),stopped);assert.equal(await page.locator('#timer-status').getAttribute('data-status'),'timerStopped');assert.equal(await page.locator('#completion').isVisible(),false);
 // An old clear result cannot enable a newer colliding target.
 await load(route.slice(0,-1));await replay(page);await page.waitForFunction(()=>document.querySelector('#timer-status').dataset.status==='timerIncomplete');await operate(page,'arm B');await operate(page,'controls');await page.locator('[data-control="xyz"]').click();await waitPreview(page);
 await page.evaluate(()=>{for(const z of [294,170]){document.getElementById('axis-z').value=String(z);document.getElementById('axis-z').dispatchEvent(new Event('input',{bubbles:true}));if(!document.getElementById('move').disabled)throw Error('Stale approval');}});
 await waitPreview(page);assert.equal(await page.locator('#move').isDisabled(),true);assert.match(await page.locator('#preview-state').textContent(),/platform/);assert.equal(await page.locator('#scene canvas').getAttribute('data-collision-surface'),'1');await page.screenshot({path:out+'/collision-retained.png'});
 await page.locator('#language').selectOption('zh');assert.match(await page.locator('#preview-state').textContent(),/平台/);await page.setViewportSize({width:768,height:1024});await page.screenshot({path:out+'/collision-retained-zh.png'});
 // Reset while preview work is pending must discard both pose and approval.
 await page.evaluate(()=>{document.getElementById('axis-z').value='294';document.getElementById('axis-z').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('reset').click();});await waitPreview(page);assert.equal(await page.locator('#step-count').textContent(),'11');assert.equal(await page.locator('#failure').isVisible(),false);assert.equal(await page.locator('#completion').isVisible(),false);
 const blocked=await browser.newPage();await blocked.route('**/challenge-planner-worker.mjs*',r=>r.abort());await blocked.goto(base);await blocked.locator('#scene[data-model-state="ready"]').waitFor();await blocked.waitForFunction(()=>document.getElementById('preview-state').textContent.includes('Collision checking unavailable'));
 assert.equal(await blocked.locator('#move').isDisabled(),true);assert.equal(await blocked.locator('[data-action="close"]').isDisabled(),true);await blocked.close();
 assert.deepEqual(errors,[]);await writeFile(out+'/measurements.json',JSON.stringify(measurements,null,2));console.log('Responsive browser PASS: '+JSON.stringify(measurements)+'; latest-target checks, red collision, Stop/Reset races, worker failure closed, EN/ZH tablet views.');
}finally{await browser.close();}

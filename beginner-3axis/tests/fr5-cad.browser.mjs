import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'../../../.fr5-test-tools/node_modules/playwright/index.mjs');
const url=process.env.BNTA_PREVIEW_URL||'http://127.0.0.1:4235/beginner-3axis/fr5/',out=process.env.BNTA_SCREENSHOTS||'../../../test-artifacts/fr5-cad';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:850},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForFunction(()=>document.querySelector('#scene').dataset.modelState==='ready');
 const fill=async(i,value)=>{await page.locator('#value-'+i).click();await page.locator('#pad-keyboard').click();await page.locator('#pad-value').fill(String(value));await page.locator('#pad-done').click();};
 for(const [i,value]of [0,60,0,0,0,0].entries())await fill(i,value);
 assert.equal(await page.locator('#move').isDisabled(),true);assert.match(await page.locator('#preview-status').textContent(),/floor/);await page.screenshot({path:out+'/cad-floor-blocked.png'});
 await page.locator('#sync').click();await fill(4,-30);await fill(5,45);assert.equal(await page.locator('#move').isEnabled(),true);await page.locator('#move').click();await page.waitForFunction(()=>!document.querySelector('#value-0').disabled);await page.screenshot({path:out+'/bare-flange-articulated.png'});assert.deepEqual(errors,[]);
 const failed=await browser.newPage();await failed.route('**/fr5-standard.glb*',r=>r.abort());await failed.goto(url);await failed.waitForFunction(()=>document.querySelector('#scene').dataset.modelState==='error');assert.equal(await failed.locator('#move').isDisabled(),true);assert.match(await failed.locator('#model-status').textContent(),/could not load/);assert.equal(await failed.locator('#grip-open,#grip-close').count(),0);
 console.log('CAD browser PASS: red floor-blocked preview; articulated bare flange; no gripper; failed CAD download disables motion without a placeholder fallback.');
}finally{await browser.close();}

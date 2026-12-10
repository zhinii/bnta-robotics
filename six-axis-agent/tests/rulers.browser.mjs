// Real renderer/planner and hosted connection. Optional local source rehearsal;
// omit BNTA_LOCAL_SOURCE to check the actual published GitHub assets.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.BNTA_PLAYWRIGHT_PATH||'playwright');
const url=process.env.BNTA_LIVE_URL||'https://zhinii.github.io/bnta-robotics/six-axis-agent/';
const output=process.env.BNTA_SCREENSHOTS,root=fileURLToPath(new URL('../',import.meta.url));
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']});
const report={url,localSource:process.env.BNTA_LOCAL_SOURCE==='1',checks:[],errors:[],requests:[]};
try{
  const page=await browser.newPage({viewport:{width:1260,height:960}});
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('/api/chat')&&r.method()==='POST')report.requests.push(JSON.parse(r.postDataJSON().messages.at(-1).content).question);});
  if(report.localSource)await page.route('https://zhinii.github.io/bnta-robotics/six-axis-agent/**',async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname.split('/six-axis-agent/')[1]||'index.html'),file=path.resolve(root,name);
    if(!file.startsWith(root))return route.abort();
    try{await route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'})[path.extname(file)]||'application/octet-stream'});}catch{await route.abort();}
  });
  const $=id=>page.locator('#'+id),snap=()=>page.evaluate(()=>window.robotLabSnapshot());
  const idle=()=>page.waitForFunction(()=>!window.robotLabSnapshot().busy&&!window.robotLabSnapshot().connecting,null,{timeout:90000});
  const shot=async name=>{if(output){await page.waitForTimeout(400);await page.screenshot({path:path.join(output,name+'.png'),fullPage:true});}};
  const send=async(q,mark)=>{
    const before=(await snap()).scene;
    await $('prompt').fill(q);await $('send').click();
    await page.waitForFunction(()=>!window.robotLabSnapshot().busy||!document.getElementById('preview-panel').hidden,null,{timeout:90000});
    assert.equal(await $('preview-run').isVisible(),true,await $('messages').innerText());
    assert.deepEqual((await snap()).scene,before,'preview cannot move the scene');
    await $('preview-run').click();await idle();
    const actual=(await snap()).scene,book=actual.objects.find(o=>o.id==='book');
    assert.equal(book.onShelf,true);if(mark!==undefined)assert.ok(Math.abs(book.ruler.centre-mark)<.5,JSON.stringify(book));
    const reply=await $('messages').locator('.latest-reply').innerText();
    report.checks.push({q,position:book.position,ruler:book.ruler,reply});console.log('PASS',q,JSON.stringify(book.ruler));
  };
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>!!window.robotLabSnapshot);await idle();
  assert.equal((await snap()).connected,true);report.version=await page.locator('body').getAttribute('data-version');
  assert.equal(report.version,'rulers-20261210-1');
  await send('Put the red book on the shelf.');
  await send('move it to 150',150);
  await send('move it to 200',200);
  await send('put it at the 150 mark on the shelf',150);
  await $('view-toggle').click();await shot('shelf-150');
  const before=(await snap()).scene;
  await $('prompt').fill('put it at the 150 mark on the shelf');await $('send').click();await idle();
  assert.deepEqual((await snap()).scene,before);assert.match(await $('messages').locator('.latest-reply').innerText(),/already at the 150 mm mark/);
  await send('Move the red book 10 mm to the left.',140);
  assert.ok(report.requests.includes('Move the red book 10 mm to the left.'),'relative movement still goes through the real AI');
  const measuredScene=(await snap()).scene;
  await $('prompt').fill('What ruler mark is the red book at?');await $('send').click();await idle();
  const reading=await $('messages').locator('.latest-reply').innerText();
  assert.match(reading,/140/);assert.deepEqual((await snap()).scene,measuredScene);
  report.checks.push({reading});console.log('PASS real AI ruler reading',reading);
  await $('language').click();await send('把红书放在整理架150毫米刻度处',150);
  assert.match(await $('messages').locator('.latest-reply').innerText(),/150 毫米/);await shot('chinese-150');
  await $('language').click();await $('timed-start').click();assert.equal((await snap()).connected,true);
  await send('Put the red book at the 150 mark on the shelf.',150);
  await $('timed-finish').click();const recorded=(await snap()).scene.objects,calls=report.requests.length;
  await $('timed-replay').click();await idle();assert.deepEqual((await snap()).scene.objects,recorded);assert.equal(report.requests.length,calls);
  report.checks.push({recordedRulerReplay:true});await shot('replayed-150');
  assert.deepEqual(report.errors,[]);report.passed=true;
}catch(error){report.passed=false;report.error=error.message;console.error(error);process.exitCode=1;}
finally{if(output)await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2));await browser.close();}

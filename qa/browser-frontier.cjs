'use strict';
// Optional real Chromium browser QA. Start python -m http.server 8765 --directory dist.
// Install Playwright separately and point CHROMIUM at a locally installed Chromium if needed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const targets=['prism','cipher','post','mine','coral','glide','crane','fish','photo','amber'];
(async()=>{
 let browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 const url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';
 const errors=[],badRequests=[];
 try{
  for(const viewport of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}]){
   let page=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600});
   page.on('pageerror',e=>errors.push(e.message));page.on('response',res=>{if(res.status()>=400)badRequests.push(res.status()+' '+res.url())});
   await page.goto(url);await page.locator('#cards .card').first().waitFor();
   assert.equal(await page.locator('#cards .card').count(),35);assert.equal(await page.title(),'微光游乐场 7.0');
   await page.locator('[data-filter="new"]').click();assert.equal(await page.locator('#cards .card').count(),10);
   const screenshots=process.env.SCREENSHOTS&&viewport.width===390;if(screenshots){fs.mkdirSync(process.env.SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOTS,'lobby.png')})}
   // Search, favorite, old-release filter, and zero matches.
   await page.locator('#game-search').fill('棱镜');assert.equal(await page.locator('#cards .card').count(),1);
   await page.locator('[data-fav="prism"]').click();await page.locator('#clear-search').click();
   await page.locator('[data-filter="favorite"]').click();assert.equal(await page.locator('#cards .card').count(),1);
   await page.locator('[data-filter="nova6"]').click();assert.equal(await page.locator('#cards .card').count(),10);
   await page.locator('[data-filter="new"]').click();
   const checkFit=async()=>{const d=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:innerHeight,iw:innerWidth,stage:document.querySelector('#stage').getBoundingClientRect().toJSON(),controls:document.querySelector('#controls').getBoundingClientRect().toJSON()}));assert.ok(d.w<=d.iw+1,'horizontal overflow');assert.ok(d.controls.bottom<=d.h+2,'control bar outside screen');assert.ok(d.stage.height>120,'canvas area too small')};
   for(let id of targets){
    await page.locator('[data-game="'+id+'"]').click();await page.locator('#overlayButtons button').first().click();await page.locator('[data-action="begin"]').waitFor();
    await page.locator('[data-action="next"]').click();await page.locator('[data-action="prev"]').click();
    await page.locator('[data-action="begin"]').click();await page.waitForTimeout(190);
    assert.ok(await page.locator('#hud .stat').count()>=3);await checkFit();
    if(screenshots)await page.screenshot({path:path.join(process.env.SCREENSHOTS,id+'.png')});
    // Real pointer/touch/cancel and pause/resume wiring, not direct instance calls.
    let box=await page.locator('#canvas').boundingBox();await page.mouse.move(box.x+box.width*.48,box.y+box.height*.44);await page.mouse.down();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.47);await page.mouse.up();
    await page.locator('#pause').click();assert.equal(await page.locator('#overlayTitle').textContent(),'已暂停');await page.locator('#overlayButtons button').first().click();
    await page.locator('#back').click();await page.locator('#overlayButtons button').last().click();await page.locator('#cards').waitFor({state:'visible'});
   }
   // Open a real campaign, confirm the chapter/goal, start immediately (no free chapter picker).
   await page.locator('#open-odyssey').click();await page.locator('[data-world="prism"]').click();assert.equal(await page.locator('[data-scenario]').count(),6);assert.equal(await page.locator('[data-scenario]:disabled').count(),5);
   await page.locator('[data-scenario="1"]').click();assert.ok((await page.locator('#scenario-bar').textContent()).includes('600'));await page.locator('#overlayButtons button').first().click();assert.equal(await page.locator('[data-action="begin"]').count(),0);await page.locator('#back').click();await page.locator('#overlayButtons button').last().click();
   await page.close();console.log('PASS browser source '+viewport.width+'×'+viewport.height+' (10 games, search/filter/favorite, campaign, pause, no overflow)');
  }
  const output=fs.readdirSync('build-output').find(n=>n.endsWith('网页版.html'));
  if(output){let page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith('file:')||route.request().url().startsWith('data:')?route.continue():route.abort());await page.goto(pathToFileURL(path.resolve('build-output',output)).href);assert.equal(await page.locator('#cards .card').count(),35);await page.locator('[data-game="photo"]').click();await page.locator('#overlayButtons button').first().click();await page.locator('[data-action="begin"]').click();await page.waitForTimeout(250);assert.equal(await page.locator('#hud .stat').count(),4);await page.close();console.log('PASS offline file:// bundle with network blocked')}
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

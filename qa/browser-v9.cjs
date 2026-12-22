'use strict';
// Optional real Chromium browser QA. Start python -m http.server 8765 --directory dist.
// Install Playwright separately and point CHROMIUM at a locally installed Chromium if needed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const frontier=['prism','cipher','post','mine','coral','glide','crane','fish','photo','amber'];
const constellation=['constella','lantern','cargo','weave','inn','aqueduct','museum','market','archery','shield','echo','curl'];
const targets=['bridges','sudoku','slide','maze','balance','gridpower','convoy','observatory','habitat','lander','sling','rain','beacon'];
(async()=>{
 let browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 const url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';
 const errors=[],badRequests=[];
 try{
  for(const viewport of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}]){
   let page=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600});
   page.on('pageerror',e=>errors.push(e.message));page.on('response',res=>{if(res.status()>=400)badRequests.push(res.status()+' '+res.url())});
   await page.goto(url);await page.locator('#cards .card').first().waitFor();
   assert.ok(await page.locator('#cards .cover').first().evaluate(el=>getComputedStyle(el).backgroundImage.includes('bridges.webp')),'new game cover not applied');
   assert.equal(await page.locator('#cards .card').count(),60);assert.equal(await page.title(),'微光游乐场 9.0');
   await page.locator('#filters [data-filter="new"]').click();assert.equal(await page.locator('#cards .card').count(),13);
   const screenshots=process.env.SCREENSHOTS&&viewport.width===390;if(screenshots){fs.mkdirSync(process.env.SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOTS,'lobby.png')})}
   // Search, favorite, old-release filter, and zero matches.
   await page.locator('#game-search').fill('岛灯');assert.equal(await page.locator('#cards .card').count(),1);
   await page.locator('[data-fav="bridges"]').click();await page.locator('#clear-search').click();
   await page.locator('[data-filter="favorite"]').click();assert.equal(await page.locator('#cards .card').count(),1);
   await page.locator('[data-filter="nova8"]').click();assert.equal(await page.locator('#cards .card').count(),12);
   await page.locator('[data-filter="nova6"]').click();assert.equal(await page.locator('#cards .card').count(),10);
   await page.locator('[data-filter="nova7"]').click();assert.equal(await page.locator('#cards .card').count(),10);
   await page.locator('#game-search').fill('不存在的游戏');assert.equal(await page.locator('#cards .card').count(),0);await page.locator('#clear-search').click();
   const checkFit=async()=>{const d=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:innerHeight,iw:innerWidth,stage:document.querySelector('#stage').getBoundingClientRect().toJSON(),controls:document.querySelector('#controls').getBoundingClientRect().toJSON()}));assert.ok(d.w<=d.iw+1,'horizontal overflow');assert.ok(d.controls.bottom<=d.h+2,'control bar outside screen');assert.ok(d.stage.height>120,'canvas area too small')};
   for(let id of [...targets,...constellation,...frontier]){
    await page.locator('#filters [data-filter="'+(targets.includes(id)?'new':constellation.includes(id)?'nova8':'nova7')+'"]').click();
    await page.locator('[data-game="'+id+'"]').click();await page.locator('#overlayButtons button').first().click();await page.locator('[data-action="begin"]').waitFor();
    await page.locator('[data-action="next"]').click();await page.locator('[data-action="prev"]').click();
    await page.locator('[data-action="begin"]').click();await page.waitForTimeout(190);
    assert.ok((await page.locator('#hud .stat').count())>=3);await checkFit();
    if(screenshots)await page.screenshot({path:path.join(process.env.SCREENSHOTS,id+'.png')});
    // Real pointer/touch/cancel and pause/resume wiring, not direct instance calls.
    let box=await page.locator('#canvas').boundingBox();await page.mouse.move(box.x+box.width*.48,box.y+box.height*.44);await page.mouse.down();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.47);await page.mouse.up();
    await page.locator('#pause').click();assert.equal(await page.locator('#overlayTitle').textContent(),'已暂停');await page.locator('#overlayButtons button').first().click();
    await page.locator('#back').click();await page.locator('#overlayButtons button').last().click();await page.locator('#cards').waitFor({state:'visible'});
   }
   // Open a real campaign, confirm the chapter/goal, start immediately (no free chapter picker).
   await page.locator('#open-trails').click();assert.equal(await page.locator('.trail-card').count(),6);assert.equal(await page.locator('.trail-stages li').count(),30);assert.equal(await page.locator('[data-trail-claim]:disabled').count(),6);
   await page.locator('[data-odyssey-tab="worlds"]').click();await page.locator('#map-filter').selectOption('new');assert.equal(await page.locator('[data-world]').count(),13);await page.locator('#map-filter').selectOption('nova8');assert.equal(await page.locator('[data-world]').count(),12);await page.locator('#map-filter').selectOption('new');assert.ok(await page.locator('[data-world="bridges"]').evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('bridges.webp')),'world art not applied');
   await page.locator('[data-odyssey-tab="relics"]').click();await page.locator('#relic-filter').selectOption('new');assert.equal(await page.locator('.relic-section').count(),13);assert.equal(await page.locator('.relic-card').count(),39);assert.ok(await page.locator('.relic-card .relic-art').first().evaluate(el=>getComputedStyle(el).backgroundImage.includes('.webp')),'relic art not applied');
   await page.locator('[data-odyssey-tab="worlds"]').click();await page.locator('[data-world="bridges"]').click();assert.equal(await page.locator('[data-scenario]').count(),6);assert.equal(await page.locator('[data-scenario]:disabled').count(),5);
   await page.locator('[data-odyssey-tab="trails"]').click();await page.locator('[data-trail-run="bridges:1"]').click();assert.ok((await page.locator('#scenario-bar').textContent()).includes('远征 1/6'));await page.locator('#overlayButtons button').first().click();assert.equal(await page.locator('[data-action="begin"]').count(),0);
   // Calculate deterministic campaign coordinates in an independent instance; use only real screen taps to play.
   const route=await page.evaluate(()=>{const g=new ArcadeNew.bridges({difficulty:'normal',scenario:ArcadeOdyssey.scenario('bridges',1),sfx(){},end(){}});return g.edges.flatMap(([a,b],j)=>Array.from({length:g.solution[j]},()=>({x:(g.pos(a).x+g.pos(b).x)/2,y:(g.pos(a).y+g.pos(b).y)/2})))});
   const bounds=await page.locator('#canvas').boundingBox();const scale=Math.min(bounds.width/480,bounds.height/680);
   for(const p of route){const x=bounds.x+(bounds.width-480*scale)/2+p.x*scale,y=bounds.y+(bounds.height-680*scale)/2+p.y*scale;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}
   await page.locator('.campaign-result').waitFor({timeout:5000}).catch(async e=>{console.error('Campaign state',await page.locator('#hud').textContent(),await page.locator('#overlayTitle').textContent());throw e});assert.equal(await page.locator('.campaign-result.fail').count(),0);assert.ok((await page.locator('.campaign-result').textContent()).includes('远征通关'));
   await page.locator('#back').click();await page.locator('[data-scenario="2"]:enabled').waitFor();await page.locator('#close-odyssey').click();
   await page.reload();await page.locator('#open-trails').click();assert.ok((await page.locator('[data-trail-run="bridges:1"]').locator('..').textContent()).includes('✓'));assert.equal(await page.locator('[data-trail-claim]:disabled').count(),6);await page.locator('[data-odyssey-tab="worlds"]').click();await page.locator('[data-world="bridges"]').click();assert.equal(await page.locator('[data-scenario="2"]:enabled').count(),1);await page.locator('#close-odyssey').click();
   await page.close();console.log('PASS browser source '+viewport.width+'×'+viewport.height+' (35 games, search/filter/favorite, cross-world trail progress + campaign clearance/unlock/save, pause, no overflow)');
  }
  const output=fs.readdirSync('build-output').find(n=>n.includes('9.0')&&n.endsWith('网页版.html'));
  if(output){let page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith('file:')||route.request().url().startsWith('data:')?route.continue():route.abort());await page.goto(pathToFileURL(path.resolve('build-output',output)).href);assert.equal(await page.locator('#cards .card').count(),60);assert.ok(await page.locator('#cards .cover').first().evaluate(el=>getComputedStyle(el).backgroundImage.includes('data:image/webp;base64,')),'offline cover not applied');await page.locator('[data-game="bridges"]').click();await page.locator('#overlayButtons button').first().click();await page.locator('[data-action="begin"]').click();await page.waitForTimeout(250);assert.ok(await page.locator('#hud .stat').count()>=3);await page.close();console.log('PASS offline file:// bundle with network blocked')}
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

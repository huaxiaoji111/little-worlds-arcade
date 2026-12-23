'use strict';
// Optional real Chromium browser QA. Start python -m http.server 8765 --directory dist.
// Install Playwright separately and point CHROMIUM at a locally installed Chromium if needed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const frontier=['prism','cipher','post','mine','coral','glide','crane','fish','photo','amber'];
const constellation=['constella','lantern','cargo','weave','inn','aqueduct','museum','market','archery','shield','echo','curl'];
const horizon=['bridges','sudoku','slide','maze','balance','gridpower','convoy','observatory','habitat','lander','sling','rain','beacon'];
const promenade=['luminaries','crystalpath','inksum','mirrorloom','parcels','tideforge','orchard','banquet','cometcourier','moonstone','leafglider','sparkfest'];
const advanced=['convoy','cargo','bridges','sudoku','domino','observatory','dockyard','rotation'];
const targets=['nonogram','domino','flood','crown','rotation','auction','clockwork','dockyard','thread','orbitfall','windrace','rescue'];
(async()=>{
 let browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 const url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';
 const errors=[],badRequests=[];
 try{
  for(const viewport of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}].filter(v=>!process.env.QA_WIDTH||v.width===Number(process.env.QA_WIDTH))){
   let page=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600});
   page.on('pageerror',e=>errors.push(e.message));page.on('response',res=>{if(res.status()>=400)badRequests.push(res.status()+' '+res.url())});
   await page.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'));await page.goto(url);await page.locator('#cards .card').first().waitFor();
   assert.ok(await page.locator('#cards .cover').first().evaluate(el=>getComputedStyle(el).backgroundImage.includes('luminaries.webp')),'new game cover not applied');
   assert.equal(await page.locator('#cards .card').count(),84);assert.equal(await page.title(),'微光游乐场 '+(process.env.ARCADE_VERSION||'15.0'));
   await page.locator('#filters [data-filter="new"]').click();assert.equal(await page.locator('#cards .card').count(),12);
   const screenshots=process.env.SCREENSHOTS&&viewport.width===390;if(screenshots){fs.mkdirSync(process.env.SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOTS,'lobby.png')})}
   // Search, favorite, old-release filter, and zero matches.
   await page.locator('#game-search').fill('萤灯回廊');assert.equal(await page.locator('#cards .card').count(),1);
   await page.locator('[data-fav="luminaries"]').click();await page.locator('#clear-search').click();
   await page.locator('[data-filter="favorite"]').click();assert.equal(await page.locator('#cards .card').count(),1);
   await page.locator('[data-filter="nova9"]').click();assert.equal(await page.locator('#cards .card').count(),13);
   await page.locator('[data-filter="nova8"]').click();assert.equal(await page.locator('#cards .card').count(),12);
   await page.locator('[data-filter="nova6"]').click();assert.equal(await page.locator('#cards .card').count(),10);
   await page.locator('[data-filter="nova7"]').click();assert.equal(await page.locator('#cards .card').count(),10);
   await page.locator('#game-search').fill('不存在的游戏');assert.equal(await page.locator('#cards .card').count(),0);await page.locator('#clear-search').click();
   const checkFit=async()=>{const d=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:innerHeight,iw:innerWidth,stage:document.querySelector('#stage').getBoundingClientRect().toJSON(),controls:document.querySelector('#controls').getBoundingClientRect().toJSON()}));assert.ok(d.w<=d.iw+1,'horizontal overflow');assert.ok(d.controls.bottom<=d.h+2,'control bar outside screen');assert.ok(d.stage.height>120,'canvas area too small')};
   for(let id of [...promenade,...targets,...horizon,...constellation,...frontier]){
    await page.locator('#filters [data-filter="'+(promenade.includes(id)?'new':targets.includes(id)?'nova10':horizon.includes(id)?'nova9':constellation.includes(id)?'nova8':'nova7')+'"]').click();
    await page.locator('[data-game="'+id+'"]').click();assert.equal(await page.locator('[data-difficulty]').count(),3);await page.locator('[data-difficulty="expert"]').click();await page.locator('#overlayButtons button').first().click();assert.equal(await page.locator('[data-action="begin"]').count(),0);await page.waitForTimeout(190);
    if(id==='fish'){assert.equal(await page.locator('[data-action^="bait"]').count(),3);await page.locator('[data-action="bait2"]').click()}
    if(id==='photo'){await page.locator('[data-action="lens"]').click();assert.match(await page.locator('[data-action="lens"]').textContent(),/微距/)}
    if(id==='coral'){await page.locator('[data-action="shield"]').click();assert.match(await page.locator('[data-action="shield"]').textContent(),/已布/)}
    assert.ok((await page.locator('#hud .stat').count())>=3);await checkFit();
    if(screenshots)await page.screenshot({path:path.join(process.env.SCREENSHOTS,id+'.png')});
    // Real pointer/touch/cancel and pause/resume wiring, not direct instance calls.
    let box=await page.locator('#canvas').boundingBox();await page.mouse.move(box.x+box.width*.48,box.y+box.height*.44);await page.mouse.down();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.47);await page.mouse.up();
    await page.locator('#pause').click();assert.equal(await page.locator('#overlayTitle').textContent(),'已暂停');await page.locator('#overlayButtons button').first().click();
    await page.locator('#back').click();await page.locator('#overlayButtons button').last().click();await page.locator('#cards').waitFor({state:'visible'});
   }
   // New 11.0 campaign via the recommended continuation button and real pointer coordinates.
   await page.locator('#continue-odyssey').click();assert.ok((await page.locator('#scenario-bar').textContent()).includes('远征 1/6'));
   // The smoke loop above selected expert for all 59 engines, and the application intentionally remembers it.
   // Explicitly select the difficulty used by the independent witness rather than assuming a default.
   assert.equal(await page.locator('[data-difficulty="expert"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-difficulty="normal"]').click();assert.equal(await page.locator('[data-difficulty="normal"]').getAttribute('aria-pressed'),'true');
   await page.locator('#overlayButtons button').first().click();
   const lights=await page.evaluate(()=>{let g=new ArcadeNew.luminaries({difficulty:'normal',scenario:ArcadeOdyssey.scenario('luminaries',1),sfx(){},end(){}});return g.solution.map(j=>Dream.pos(g.grid,j))});
   const lb=await page.locator('#canvas').boundingBox(),ls=Math.min(lb.width/480,lb.height/680);
   for(let p of lights){let x=lb.x+(lb.width-480*ls)/2+p.x*ls,y=lb.y+(lb.height-680*ls)/2+p.y*ls;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}
   await page.locator('.campaign-result').waitFor({timeout:8000}).catch(async e=>{console.error('Continuation state',await page.locator('#gameTitle').textContent(),await page.locator('#gameSub').textContent(),await page.locator('#hud').textContent());throw e});assert.equal(await page.locator('.campaign-result.fail').count(),0);
   await page.locator('#back').click();await page.locator('#close-odyssey').click();
   assert.ok((await page.locator('#continue-odyssey').textContent()).includes('2/6'));
   // Open a real campaign, confirm the chapter/goal, start immediately (no free chapter picker).
   await page.locator('#open-trails').click();assert.equal(await page.locator('.trail-card').count(),14);assert.equal(await page.locator('.trail-stages li').count(),70);assert.equal(await page.locator('[data-trail-claim]:disabled').count(),14);
   await page.locator('[data-odyssey-tab="worlds"]').click();await page.locator('#map-filter').selectOption('new');assert.equal(await page.locator('.world-card[data-world]').count(),12);await page.locator('#map-filter').selectOption('nova9');assert.equal(await page.locator('.world-card[data-world]').count(),13);await page.locator('#map-filter').selectOption('nova8');assert.equal(await page.locator('.world-card[data-world]').count(),12);await page.locator('#map-filter').selectOption('nova10');assert.ok(await page.locator('[data-world="nonogram"]').evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('nonogram.webp')),'world art not applied');
   await page.locator('[data-odyssey-tab="relics"]').click();await page.locator('#relic-filter').selectOption('new');assert.equal(await page.locator('.relic-section').count(),12);assert.equal(await page.locator('.relic-card').count(),36);assert.ok(await page.locator('.relic-card .relic-art').first().evaluate(el=>getComputedStyle(el).backgroundImage.includes('.webp')),'relic art not applied');
   await page.locator('[data-odyssey-tab="worlds"]').click();await page.locator('[data-world="nonogram"]').click();assert.equal(await page.locator('[data-scenario]').count(),6);assert.equal(await page.locator('[data-scenario]:disabled').count(),5);
   await page.locator('[data-odyssey-tab="trails"]').click();await page.locator('[data-trail-run="nonogram:1"]').click();assert.ok((await page.locator('#scenario-bar').textContent()).includes('远征 1/6'));await page.locator('[data-difficulty="normal"]').click();await page.locator('#overlayButtons button').first().click();assert.equal(await page.locator('[data-action="begin"]').count(),0);
   // Calculate deterministic campaign coordinates in an independent instance; use only real screen taps to play.
   const route=await page.evaluate(()=>{const g=new ArcadeNew.nonogram({difficulty:'normal',scenario:ArcadeOdyssey.scenario('nonogram',1),sfx(){},end(){}});return g.solution.flatMap((v,j)=>v&&!g.givens.has(j)?[Dream.pos(g.grid,j)]:[])});
   const bounds=await page.locator('#canvas').boundingBox();const scale=Math.min(bounds.width/480,bounds.height/680);
   for(const p of route){assert.ok(await page.locator('#overlay').isHidden(),'unexpected settlement before last actionable fill');const x=bounds.x+(bounds.width-480*scale)/2+p.x*scale,y=bounds.y+(bounds.height-680*scale)/2+p.y*scale;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}
   await page.locator('.campaign-result').waitFor({timeout:5000}).catch(async e=>{console.error('Campaign state',await page.locator('#hud').textContent(),await page.locator('#overlayTitle').textContent());throw e});assert.equal(await page.locator('.campaign-result.fail').count(),0);assert.ok((await page.locator('.campaign-result').textContent()).includes('远征通关'));
   await page.locator('#back').click();await page.locator('[data-scenario="2"]:enabled').waitFor();await page.locator('#close-odyssey').click();
   await page.reload();await page.locator('#open-trails').click();assert.ok((await page.locator('[data-trail-run="nonogram:1"]').locator('..').textContent()).includes('✓'));assert.equal(await page.locator('[data-trail-claim]:disabled').count(),14);await page.locator('[data-odyssey-tab="worlds"]').click();await page.locator('[data-world="nonogram"]').click();assert.equal(await page.locator('[data-scenario="2"]:enabled').count(),1);await page.locator('#close-odyssey').click();
   // Persisted accessibility preferences and seeded daily-league interaction.
   await page.locator('#growth').click();await page.locator('[data-growth="settings"]').click();
   await page.locator('[data-setting="reducedMotion"]').check();await page.locator('[data-setting="contrast"]').check();assert.equal(await page.locator('html').getAttribute('data-contrast'),'true');await page.locator('#close-growth').click();
   await page.reload();assert.equal(await page.locator('html').getAttribute('data-reduced-motion'),'true');assert.equal(await page.locator('html').getAttribute('data-contrast'),'true');
   const before=await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));return {free:r.nonogram,campaign:r.odyssey.maps.nonogram,coins:r.profile.coins,xp:r.profile.xp}});
   await page.locator('#open-league').click();assert.equal(await page.locator('.league-card').count(),7);
   let day=await page.locator('[data-league-run]').first().getAttribute('data-league-run');assert.equal(day,'2026-12-21');await page.locator('[data-league-run]').first().click();
   assert.ok((await page.locator('#scenario-bar').textContent()).includes('织梦竞技'));
   assert.ok(await page.locator('#difficulty-picker').isHidden());await page.locator('#overlayButtons button').first().click();assert.equal(await page.locator('[data-action="begin"]').count(),0);await checkFit();
   const leagueRoute=await page.evaluate(day=>{let c=ArcadeLeague.challenge(day);if(c.game!=='nonogram')throw Error('unexpected seeded date');let g=new ArcadeNew[c.game]({difficulty:'normal',league:c,sfx(){},end(){}});return g.solution.flatMap((v,j)=>v&&!g.givens.has(j)?[Dream.pos(g.grid,j)]:[])},day);
   const b=await page.locator('#canvas').boundingBox(),sc=Math.min(b.width/480,b.height/680);
   // Given cells are already filled. Never send a trailing tap onto the newly opened result overlay.
   for(const p of leagueRoute){assert.ok(await page.locator('#overlay').isHidden(),'league settled before last actionable fill');let x=b.x+(b.width-480*sc)/2+p.x*sc,y=b.y+(b.height-680*sc)/2+p.y*sc;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}
   await page.locator('#overlayTop').filter({hasText:'竞技通关'}).waitFor();
   const after=await page.evaluate(day=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));return {free:r.nonogram,campaign:r.odyssey.maps.nonogram,coins:r.profile.coins,xp:r.profile.xp,league:r.league[day]}},day);
   assert.deepEqual(after.campaign,before.campaign);assert.equal(after.free,before.free);assert.equal(after.coins,before.coins+55);assert.equal(after.xp,before.xp+85);assert.ok(after.league.won&&after.league.claimed);assert.equal(after.league.attempts,1,'one browser run must not accidentally start a second attempt');
   await page.locator('#back').click();assert.ok((await page.locator('.league-card').first().textContent()).includes('已领奖'));await page.locator('#close-odyssey').click();
   await page.reload();await page.locator('#open-league').click();assert.ok((await page.locator('.league-card').first().textContent()).includes('已通关'));await page.locator('#close-odyssey').click();
   // Master UI: real pointer input for every independent rule engine; solve one and persist the unlock.
   const previous=await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));return {odyssey:r.odyssey.maps.luminaries,free:r.luminaries,stats:r.stats.luminaries}});
   await page.locator('#open-master').click();assert.equal(await page.locator('.master-card').count(),20);assert.equal(await page.locator('[data-master-run]').count(),80);assert.equal(await page.locator('[data-master-run]:enabled').count(),20);
   if(screenshots)await page.screenshot({path:path.join(process.env.SCREENSHOTS,'master-hall.png')});
   const taps=async(points)=>{let b=await page.locator('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680);for(let p of points){let x=b.x+(b.width-480*s)/2+p.x*s,y=b.y+(b.height-680*s)/2+p.y*s;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}}
   for(let id of [...promenade,...advanced]){
    await page.locator('[data-master-run="'+id+':1"]').click();assert.ok((await page.locator('#scenario-bar').textContent()).includes('大师殿堂'));
    assert.ok(await page.locator('#difficulty-picker').isHidden());await page.locator('#overlayButtons button').first().click();await checkFit();assert.ok(await page.locator('#hud .stat').count()>=3);
    if(id==='luminaries'){let pts=await page.evaluate(()=>{let g=new ArcadeMasterGames.luminaries({master:ArcadeMaster.challenge('luminaries',1),sfx(){},end(){}});return g.solution.map(j=>Dream.pos(g.grid,j))});await taps(pts);await page.locator('#overlayTop').filter({hasText:'大师通关'}).waitFor();}
    else{await taps([{x:240,y:345}]);await page.locator('#pause').click();assert.equal(await page.locator('#overlayTitle').textContent(),'已暂停');await page.locator('#overlayButtons button').first().click();}
    if(screenshots)await page.screenshot({path:path.join(process.env.SCREENSHOTS,'master-'+id+'.png')});
    if(id==='luminaries')await page.locator('#back').click();else{await page.locator('#back').click();await page.locator('#overlayButtons button').last().click();}
    await page.locator('[data-master-run="luminaries:2"]:enabled').waitFor();
   }
   await page.locator('[data-odyssey-tab="tours"]').click();assert.equal(await page.locator('.route-card').count(),12);assert.equal(await page.locator('.master-legs li').count(),84);
   if(screenshots)await page.screenshot({path:path.join(process.env.SCREENSHOTS,'master-tours.png')});
   await page.locator('[data-tour-run="lamplight"]').click();await page.locator('#overlayButtons button').first().click();await checkFit();
   let pts=await page.evaluate(()=>{let g=new ArcadeNew.luminaries({difficulty:'normal',scenario:ArcadeOdyssey.scenario('luminaries',1),sfx(){},end(){}});return g.solution.map(j=>Dream.pos(g.grid,j))});await taps(pts);await page.locator('#overlayTop').filter({hasText:'顺利过站'}).waitFor();
   let saved=await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));return {odyssey:r.odyssey.maps.luminaries,free:r.luminaries,stats:r.stats.luminaries,master:r.master.luminaries,tour:r.tours.lamplight}});
   assert.deepEqual(saved.odyssey,previous.odyssey);assert.deepEqual(saved.stats,previous.stats);assert.equal(saved.free,previous.free);assert.equal(saved.master[0].stars,3);assert.equal(saved.tour.active.leg,1);assert.equal(saved.tour.active.tickets,3);
   await page.locator('#overlayButtons button').first().click();assert.ok((await page.locator('#scenario-bar').textContent()).includes('2/7'));await page.locator('#overlayButtons button').first().click();
   // A reload during the second leg must spend one retry, not restore gold eligibility.
   await page.reload();await page.locator('#open-tours').click();let resumed=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).tours.lamplight.active);assert.equal(resumed.leg,1);assert.equal(resumed.tickets,2);assert.equal(resumed.streak,0);
   await page.locator('[data-odyssey-tab="master"]').click();assert.ok(await page.locator('[data-master-run="luminaries:2"]').isEnabled());await page.locator('#close-odyssey').click();
   await page.close();console.log('PASS browser source '+viewport.width+'×'+viewport.height+' (59 original engines, 20 master engines, real campaign/master/tour clearance, unlock/save/reload, no overflow)');
  }
  const output=fs.readdirSync('build-output').find(n=>n.includes(process.env.ARCADE_VERSION||'15.0')&&n.endsWith('网页版.html'));
  if(output&&(!process.env.QA_WIDTH||process.env.QA_WIDTH==='390')){let page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith('file:')||route.request().url().startsWith('data:')?route.continue():route.abort());await page.goto(pathToFileURL(path.resolve('build-output',output)).href);assert.equal(await page.locator('#cards .card').count(),84);assert.ok(await page.locator('#cards .cover').first().evaluate(el=>getComputedStyle(el).backgroundImage.includes('data:image/webp;base64,')),'offline cover not applied');await page.locator('[data-game="nonogram"]').click();await page.locator('#overlayButtons button').first().click();assert.equal(await page.locator('[data-action="begin"]').count(),0);await page.waitForTimeout(250);assert.ok(await page.locator('#hud .stat').count()>=3);await page.close();console.log('PASS offline file:// bundle with network blocked')}
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

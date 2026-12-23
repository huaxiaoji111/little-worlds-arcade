'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir='build-output/mastery-browser';fs.mkdirSync(dir,{recursive:true});
async function run(browser,url,viewport,offline=false){
 const p=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),l=s=>p.locator(s),errors=[],failed=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const capture=async n=>{if(viewport.width===390&&!offline)await p.screenshot({path:dir+'/'+n+'.png'})},rec=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1'))),fit=async()=>A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
 try{
  if(offline)await p.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await p.goto(url);await l('#cards .card').first().waitFor();await fit();A.match(await l('.mastery-hall-progress').innerText(),/旅灯会馆/);
  // Controlled historical save only for the threshold UI. Both new medals below are earned via real clicks.
  await p.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));let n=59;for(let k of QualityContracts.keys.slice(0,25))for(let s of r.odyssey.maps[k])if(n>0){s.stars=2;s.contracts=n>=2?3:1;n-=Math.min(n,2)}r.odyssey.maps.moonstone[0].stars=2;r.odyssey.maps.moonstone[1].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});
  await p.reload();await l('#open-odyssey').click();await l('[data-world="luminaries"]').click();
  let card=l('[data-scenario="1"]').locator('..');A.equal(await card.locator('.chapter-masteries span').count(),2);A.equal(await card.locator('.chapter-masteries .achieved').count(),0);await capture('objectives');
  for(let j=0;j<2;j++){
   await l('[data-scenario="1"]').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();
   await l('#contract-hud').waitFor();A.equal(await l('#contract-hud span').count(),2);
   let route=await p.evaluate(()=>{let g=new ArcadeNew.luminaries({difficulty:'normal',scenario:ArcadeOdyssey.scenario('luminaries',1),sfx(){},end(){}});return g.solution.map(j=>Dream.pos(g.grid,j))});
   let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),pt=q=>({x:b.x+(b.width-480*s)/2+q.x*s,y:b.y+(b.height-680*s)/2+q.y*s});
   for(let q of route){let a=pt(q);if(viewport.width<600)await p.touchscreen.tap(a.x,a.y);else await p.mouse.click(a.x,a.y)}
   await l('.campaign-result:not(.fail)').waitFor();let r=await rec();A.equal(r.odyssey.maps.luminaries[0].contracts,3);let text=await l('#overlay').innerText();if(j===0){A.match(text,/专精徽章/);A.match(text,/会馆已升级/);await capture('earned')}else A.doesNotMatch(text,/专精徽章/);
   await l('#back').click();await card.locator('.chapter-masteries .achieved').first().waitFor();A.equal(await card.locator('.chapter-masteries .achieved').count(),2);
  }
  await l('#close-odyssey').click();await fit();A.match(await l('.mastery-hall-progress').innerText(),/银辉回廊/);A.match(await l('.mastery-hall-progress').innerText(),/61\/1008/);let art=await p.evaluate(()=>{let e=document.documentElement,declared=e.style.getPropertyValue('--odyssey-art'),resolved=getComputedStyle(e).getPropertyValue('--odyssey-art'),embedded=window.ARCADE_IMAGES?.['mastery-hall-silver'];return {declared,exact:embedded?resolved.includes(embedded):resolved.includes('mastery-hall-silver.webp')}});A.match(art.declared,/mastery-hall-silver/);A.ok(art.exact,'resolved art must be the exact silver hall asset');await l('#expedition-banner').scrollIntoViewIfNeeded();await capture('hall');
  await l('#open-odyssey').click();await l('[data-world="moonstone"]').click();await l('[data-scenario="3"]').click();await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();
  let shots=await p.evaluate(()=>{let g=new ArcadeNew.moonstone({difficulty:'normal',scenario:ArcadeOdyssey.scenario('moonstone',3),sfx(){},end(){}}),shots=[];while(!g.done){let q=g.solution,x=240+Math.cos(q.angle)*q.power,y=523+Math.sin(q.angle)*q.power;shots.push({x,y});g.pointer('down',240,523,1);g.pointer('move',x,y,1);g.pointer('up',x,y,1);for(let i=0;i<40&&!g.done;i++)g.update(.03)}return shots});
  let focus=l('[data-action="focus"]'),box=await l('#canvas').boundingBox(),s=Math.min(box.width/480,box.height/680),pt=q=>({x:box.x+(box.width-480*s)/2+q.x*s,y:box.y+(box.height-680*s)/2+q.y*s});
  A.ok(await focus.isDisabled());for(let [i,q] of shots.entries()){
   if(i===2){await p.waitForFunction(()=>document.querySelector('[data-action=focus]')?.disabled===false);await focus.click();await p.waitForFunction(()=>document.querySelector('[data-action=focus]')?.classList.contains('good'));await capture('survey')}
   let a=pt({x:240,y:523}),b=pt(q);await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:8});await p.mouse.up();
   if(i<shots.length-1){await p.waitForFunction(()=>document.querySelector('[data-action=fire]')?.disabled===true);await p.waitForFunction(()=>document.querySelector('[data-action=fire]')?.disabled===false)}
  }
  await l('.campaign-result:not(.fail)').waitFor();A.equal((await rec()).odyssey.maps.moonstone[2].contracts,3);await fit();await l('#back').click();await l('#close-odyssey').click();await p.reload();A.match(await l('.mastery-hall-progress').innerText(),/63\/1008/);
  A.deepEqual(errors,[]);A.deepEqual(failed,[]);console.log('PASS',viewport.width,offline?'offline':'source','earned two medals twice, once-only reward, hall threshold, live precision charge and trajectory survey, reload');
 }finally{await p.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let viewport of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,viewport);let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html')&&x.includes('16.0'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}finally{await b.close()}let c=createCanvas(1560,844),ctx=c.getContext('2d');for(let [i,n] of ['objectives','earned','hall','survey'].entries())ctx.drawImage(await loadImage(dir+'/'+n+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-mastery-levels.jpg',c.toBuffer('image/jpeg',88));})().catch(e=>{console.error(e);process.exitCode=1});

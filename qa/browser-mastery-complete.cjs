'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir='build-output/crown-browser';fs.mkdirSync(dir,{recursive:true});
async function run(browser,url,viewport,offline=false){
 const p=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),l=s=>p.locator(s),errors=[],failed=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const capture=async n=>{if(viewport.width===390&&!offline)await p.screenshot({path:dir+'/'+n+'.png'})},rec=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1'))),fit=async()=>A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
 try{
  if(offline)await p.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await p.goto(url);await l('#cards .card').first().waitFor();await fit();A.match(await l('.mastery-hall-progress').innerText(),/旅灯会馆/);
  // Controlled historical save only for the threshold UI. Both new medals below are earned via real clicks.
  await p.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));let n=719;for(let k of QualityContracts.keys.filter(k=>k!=='prism'&&k!=='curl'))for(let s of r.odyssey.maps[k])if(n>0){s.stars=2;s.contracts=n>=2?3:1;n-=Math.min(n,2)}r.odyssey.maps.curl[0].stars=2;r.odyssey.maps.curl[1].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});
  await p.reload();await l('#open-odyssey').click();await l('[data-world="prism"]').click();
  let card=l('[data-scenario="1"]').locator('..');A.equal(await card.locator('.chapter-masteries span').count(),2);A.equal(await card.locator('.chapter-masteries .achieved').count(),0);await capture('objectives');
  for(let j=0;j<2;j++){
   await l('[data-scenario="1"]').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();
   await l('#contract-hud').waitFor();A.equal(await l('#contract-hud span').count(),2);
   let route=await p.evaluate(()=>{let g=new ArcadeNew.prism({difficulty:'normal',scenario:ArcadeOdyssey.scenario('prism',1),sfx(){},end(){}});return [...g.mirrors].filter(([k,m])=>!m.decoy&&!m.locked&&m.orientation!==m.correct).map(([k])=>{let [x,y]=k.split(',').map(Number);return {x:65+x*50,y:180+y*50}})});
   let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),pt=q=>({x:b.x+(b.width-480*s)/2+q.x*s,y:b.y+(b.height-680*s)/2+q.y*s});
   for(let q of route){let a=pt(q);if(viewport.width<600)await p.touchscreen.tap(a.x,a.y);else await p.mouse.click(a.x,a.y)}
   await l('.campaign-result:not(.fail)').waitFor();let r=await rec();A.equal(r.odyssey.maps.prism[0].contracts,3);let text=await l('#overlay').innerText();if(j===0){A.match(text,/专精徽章/);A.match(text,/会馆已升级/);await capture('earned')}else A.doesNotMatch(text,/专精徽章/);
   await l('#back').click();await card.locator('.chapter-masteries .achieved').first().waitFor();A.equal(await card.locator('.chapter-masteries .achieved').count(),2);
  }
  await l('#close-odyssey').click();await fit();A.match(await l('.mastery-hall-progress').innerText(),/万界星冠殿/);A.match(await l('.mastery-hall-progress').innerText(),/721\/1008/);let art=await p.evaluate(()=>{let e=document.documentElement,declared=e.style.getPropertyValue('--odyssey-art'),resolved=getComputedStyle(e).getPropertyValue('--odyssey-art'),embedded=window.ARCADE_IMAGES?.['mastery-hall-crown'];return {declared,exact:embedded?resolved.includes(embedded):resolved.includes('mastery-hall-crown.webp')}});A.match(art.declared,/mastery-hall-crown/);A.ok(art.exact,'resolved art must be the exact crown hall asset');await l('#expedition-banner').scrollIntoViewIfNeeded();await capture('hall');
  await l('#open-odyssey').click();await l('[data-world="curl"]').click();await l('[data-scenario="3"]').click();await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();
  let shots=await p.evaluate(()=>{let g=new ArcadeNew.curl({difficulty:'normal',scenario:ArcadeOdyssey.scenario('curl',3),sfx(){},end(){}}),shots=[],used=false;while(!g.done){let swap=g.stoneType!==g.laneType;if(swap)g.action('stone');let t2=2*Math.hypot(g.target.x-ConstellationAction.CSTART.x,g.target.y-ConstellationAction.CSTART.y)/g.friction,x=g.target.x-g.wind*t2*.28,y=g.target.y;g.pointer('down',x,y,1);let brake=g.focus>0&&!used,more=brake?Math.round((g.power/.86-g.power)/10):0;for(let i=0;i<more;i++)g.action('more');g.action('launch');if(brake){g.action('focus');used=true}shots.push({x,y,swap,more,brake});for(let i=0;i<400&&g.stone;i++)g.update(.025)}return shots});
  let focus=l('[data-action="focus"]'),launch=l('[data-action="launch"]');A.ok(await focus.isDisabled());let used=false;
  for(let [i,q] of shots.entries()){
   if(q.swap)await l('[data-action="stone"]').click();await l('#canvas').scrollIntoViewIfNeeded();let box=await l('#canvas').boundingBox(),s=Math.min(box.width/480,box.height/680),pt={x:box.x+(box.width-480*s)/2+q.x*s,y:box.y+(box.height-680*s)/2+q.y*s};if(viewport.width<600)await p.touchscreen.tap(pt.x,pt.y);else await p.mouse.click(pt.x,pt.y);
   for(let j=0;j<q.more;j++)await l('[data-action="more"]').click();await launch.click();
   if(q.brake){await p.waitForFunction(()=>document.querySelector('[data-action=focus]')?.disabled===false);await focus.click();used=true;await capture('survey')}
   if(i<shots.length-1){await p.waitForFunction(()=>document.querySelector('[data-action=launch]')?.disabled===true);await p.waitForFunction(()=>document.querySelector('[data-action=launch]')?.disabled===false,{},{timeout:15000})}
  }A.ok(used);
  await l('.campaign-result:not(.fail)').waitFor();A.equal((await rec()).odyssey.maps.curl[2].contracts,3);await fit();await l('#back').click();await l('#close-odyssey').click();await p.reload();A.match(await l('.mastery-hall-progress').innerText(),/723\/1008/);
  A.deepEqual(errors,[]);A.deepEqual(failed,[]);console.log('PASS',viewport.width,offline?'offline':'source','earned two medals twice, once-only reward, hall threshold, live earned curling brake, reload');
 }finally{await p.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let viewport of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,viewport);let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html')&&x.includes('16.0'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}finally{await b.close()}let c=createCanvas(1560,844),ctx=c.getContext('2d');for(let [i,n] of ['objectives','earned','hall','survey'].entries())ctx.drawImage(await loadImage(dir+'/'+n+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-crown-levels.jpg',c.toBuffer('image/jpeg',88));})().catch(e=>{console.error(e);process.exitCode=1});

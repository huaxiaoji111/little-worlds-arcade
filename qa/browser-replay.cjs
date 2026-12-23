'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const fixtures=JSON.parse(fs.readFileSync('build-output/patron-browser-fixtures.json','utf8')),dir='build-output/replay-browser';fs.mkdirSync(dir,{recursive:true});
async function run(browser,url,viewport,offline=false){
 let p=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),errors=[],bad=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});const l=s=>p.locator(s),fa=(k,v)=>l('[data-fa="'+k+'"]'+(v===undefined?'':'[data-v="'+v+'"]')),capture=async name=>{if(viewport.width===390&&!offline)await p.screenshot({path:dir+'/'+name+'.png'})},record=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')));
 const fit=async()=>A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
 try{if(offline)await p.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());await p.goto(url);await l('#cards .card').first().waitFor();
 await l('#open-odyssey').click();await l('[data-world="luminaries"]').click();
 for(let mode of ['normal','expert']){
  await l('[data-scenario="1"]').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="'+mode+'"]').click();await l('#overlayButtons button').first().click();
  let route=await p.evaluate(mode=>{let g=new ArcadeNew.luminaries({difficulty:mode,scenario:ArcadeOdyssey.scenario('luminaries',1),sfx(){},end(){}});return g.solution.map(j=>Dream.pos(g.grid,j))},mode);
  let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680);
  for(let pt of route){if(!await l('#overlay').isHidden())break;let x=b.x+(b.width-480*s)/2+pt.x*s,y=b.y+(b.height-680*s)/2+pt.y*s;if(viewport.width<600)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)}
  await l('.campaign-result:not(.fail)').waitFor();A.match(await l('.campaign-mode-result').innerText(),/该档首次通关/);
  let r=await record(),q=r.odyssey.maps.luminaries[0];A.equal(q.modes[mode].tries,1);A.equal(q.modes[mode].clears,1);A.ok(q.modes[mode].bestClear>=await p.evaluate(()=>ArcadeOdyssey.scenario('luminaries',1).goal));
  if(mode==='expert')await capture('medal');
  await l('#back').click();await l('[data-scenario="2"]:enabled').waitFor();let card=l('[data-scenario="1"]').locator('..');A.ok(await card.locator('.stage-mode-chip.'+mode+'.achieved').count()===1);
 }
 let q=(await record()).odyssey.maps.luminaries[0];A.equal(q.stars,3);A.equal(q.modes.normal.clears,1);A.equal(q.modes.expert.clears,1);A.equal(q.modes.casual,undefined);await capture('map');await l('#close-odyssey').click();
 // Exact historical-save lineage and new mode records survive reload.
 await p.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));r.odyssey.maps.reef[0]={stars:3,best:9900,tries:99,clears:12};localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await p.reload();
 await l('#open-odyssey').click();await l('[data-world="reef"]').click();let old=l('[data-scenario="1"]').locator('..');A.equal(await old.locator('.stage-mode-chip.expert.achieved').count(),1);A.equal(await old.locator('.stage-mode-chip.casual.achieved,.stage-mode-chip.normal.achieved').count(),0);A.match(await old.locator('.stage-mode-chip.expert').getAttribute('title'),/详细成绩未知/);await l('#close-odyssey').click();
 for(let k of ['order','fusion']){
  let f=fixtures[k];A.ok(f.starforge.pact.active.items.length>=2);
  await p.evaluate(starforge=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));r.starforge=starforge;localStorage.setItem('little-worlds-v1',JSON.stringify(r))},f.starforge);await p.reload();await fa('open','pact').click();await l('.forge-patron').waitFor();await fit();let before=(await record()).starforge.pact.active;
  if(k==='order'){
   let expected=await p.evaluate(arg=>{let a=JSON.parse(localStorage.getItem('little-worlds-v1')).starforge.pact.active;return StarForge.pOrderQuote(a,a.items.find(v=>v.id===arg))},f.argument);A.ok(expected);
   await l('.forge-patron').scrollIntoViewIfNeeded();await capture('patron');await fa('porder',f.argument).click();let after=(await record()).starforge.pact.active;A.equal(after[expected.currency],before[expected.currency]+expected.amount);A.equal(after.patronOrders,before.patronOrders+1);A.equal(after.items.length,before.items.length-1);A.equal(after.moves,before.moves);A.ok(after.patronDone);A.equal(await fa('porder').count(),0);
  }else{
   let [id,donor]=f.argument.split(':').map(Number),expected=await p.evaluate(([id,donor])=>StarForge.pFuseQuote(JSON.parse(localStorage.getItem('little-worlds-v1')).starforge.pact.active,id,donor),[id,donor]);A.ok(expected);
   await fa('pfuse',f.argument).click();await fa('confirm-no').click();A.deepEqual((await record()).starforge.pact.active,before);
   await fa('pfuse',f.argument).click();await l('.forge-confirm').waitFor();A.ok(await l('.forge-fusion-preview').evaluate(e=>getComputedStyle(e).backgroundImage.includes('webp')),'fusion art must render in real confirmation');
   await fa('confirm-no').hover();await p.waitForFunction(()=>{let e=document.querySelector('[data-fa=confirm-no]'),s=getComputedStyle(e);return s.backgroundColor==='rgb(52, 76, 100)'&&s.color==='rgb(255, 255, 255)'});
   const colors=await fa('confirm-no').evaluate(e=>{let s=getComputedStyle(e);return [s.color,s.backgroundColor]});const luminance=c=>{let rgb=c.match(/\d+/g).slice(0,3).map(x=>{let n=+x/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};A.ok((luminance(colors[0])+.05)/(luminance(colors[1])+.05)>=4.5,'cancel hover contrast');
   let no=await fa('confirm-no').boundingBox(),yes=await fa('confirm-yes').boundingBox();A.ok(Math.abs(no.y-yes.y)<3&&no.height>=44&&yes.height>=44,'aligned tap targets');await capture('fusion');await fa('confirm-yes').click();let after=(await record()).starforge.pact.active,item=after.items.find(b=>b.id===id);A.equal(item.level,expected.level);A.equal(item.stress,expected.stress);A.equal(item.value,expected.value);A.equal(after.moves,before.moves-1);A.equal(after.coins,before.coins-6);A.equal(after.items.length,before.items.length-1);A.equal(after.fusions,before.fusions+1);A.ok(!after.items.some(b=>b.id===donor));
  }
  let saved=(await record()).starforge.pact.active;await l('#close-forge').click();await p.reload();A.deepEqual((await record()).starforge.pact.active,saved);
 }
 A.deepEqual(errors,[]);A.deepEqual(bad,[]);console.log('PASS',viewport.width,offline?'offline':'source','real two-mode clears, independent records, historical save migration, actual patron and fusion controls, persistence');
 }finally{await p.close()}
}
(async()=>{let browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(browser,url,v);let f=fs.readdirSync('build-output').find(x=>x.includes('16.0')&&x.endsWith('网页版.html'));A.ok(f);await run(browser,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}finally{await browser.close()}
 const c=createCanvas(4*390,844),ctx=c.getContext('2d');for(let [i,k] of ['map','medal','patron','fusion'].entries()){let image=await loadImage(dir+'/'+k+'.png');ctx.drawImage(image,i*390,0,390,844)}fs.writeFileSync('build-output/LittleWorlds-16.0-replay-levels.jpg',c.toBuffer('image/jpeg',88));console.log('PASS four actual replay screenshots composed');
})().catch(e=>{console.error(e);process.exitCode=1});

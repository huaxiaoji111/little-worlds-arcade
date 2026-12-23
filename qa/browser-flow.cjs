'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const ids='crystal rhythm tactics jump factory sail air cards tea rail mosaic orbit forge ruins gardenlife detective'.split(' ');
async function observe(page){await page.addInitScript(()=>{let coordinator;Object.defineProperty(window,'ArcadeQuickPlay',{configurable:true,get(){return coordinator},set(source){coordinator={...source,configure(api,plan,...rest){window.__flowObserved=plan;return source.configure(api,plan,...rest)}}}})})}
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});let errors=[];
 try{
 for(let viewport of [{width:360,height:640},{width:390,height:844},{width:1280,height:900}]){
  const p=await b.newPage({viewport});await observe(p);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.ARCADE_URL||'http://127.0.0.1:8765/');await p.locator('#cards .card').first().waitFor();
  for(let id of ids){
   await p.locator('[data-game="'+id+'"]').click();A.equal(await p.locator('#difficulty-picker [data-difficulty]').count(),3);
   const mode=viewport.width===360?'expert':viewport.width===390?'normal':'casual';
   await p.locator('[data-difficulty="'+mode+'"]').click();await p.locator('#overlayButtons button').first().click();
   A.equal(await p.locator('#controls [data-action="begin"]').count(),0,id+' extra begin');A.ok(await p.locator('#overlay').isHidden());
   A.ok(await p.locator('#hud .stat').count()>=3);
   A.equal(await p.evaluate(()=>window.__flowObserved.stage),mode==='casual'?1:mode==='normal'?3:5);
   A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),id+' viewport overflow');
   await p.locator('#pause').click();let seed=await p.evaluate(()=>window.__flowObserved.seed);
   await p.locator('#overlayButtons button').nth(1).click();A.equal(await p.evaluate(()=>window.__flowObserved.seed),seed);
   await p.locator('#back').click();await p.locator('#overlayButtons button').last().click();await p.locator('#cards .card').first().waitFor();
  }
  await p.close();
 }
 // Finish a real free puzzle using visible board controls, then check advancement + replay.
 const p=await b.newPage({viewport:{width:390,height:844}});await observe(p);
 p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.ARCADE_URL||'http://127.0.0.1:8765/');
 await p.locator('[data-game="nonogram"]').click();await p.locator('[data-difficulty="casual"]').click();await p.locator('#overlayButtons button').first().click();
 const pts=await p.evaluate(()=>{const q=window.__flowObserved,g=new ArcadeNew.nonogram({difficulty:q.mode,practice:{stage:q.stage,seed:q.seed},sfx(){},end(){}});return g.solution.flatMap((v,j)=>v&&!g.givens.has(j)?[Dream.pos(g.grid,j)]:[])});
 const canvas=p.locator('#canvas'),rect=await canvas.boundingBox();
 const scale=Math.min(rect.width/480,rect.height/680);for(const {x,y} of pts)await p.mouse.click(rect.x+(rect.width-480*scale)/2+x*scale,rect.y+(rect.height-680*scale)/2+y*scale);
 await p.locator('#overlayButtons button').filter({hasText:'再玩一次'}).waitFor();
 A.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).stats.nonogram.quickClears.casual),1);
 await p.locator('#overlayButtons button').filter({hasText:'再玩一次'}).click();
 A.equal(await p.evaluate(()=>window.__flowObserved.stage),2);await p.close();
 const offline=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(offline);
 const q=await b.newPage({viewport:{width:390,height:844}});q.on('pageerror',e=>errors.push(e.message));
 await q.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await q.goto(pathToFileURL(path.resolve('build-output',offline)).href);await q.locator('[data-game="cards"]').click();await q.locator('[data-difficulty="expert"]').click();await q.locator('#overlayButtons button').first().click();
 A.equal(await q.locator('[data-action="begin"]').count(),0);A.equal(await q.locator('[data-action="reserve"]').count(),1);await q.close();
 A.deepEqual(errors,[]);console.log('PASS 48 actual original-menu starts, 48 stable-seed restarts, qualified free progression and offline strategy controls');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

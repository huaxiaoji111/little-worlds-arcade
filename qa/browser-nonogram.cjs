'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas'),D=require('../test-dream.cjs');
const dir='build-output/nonogram-browser';fs.mkdirSync(dir,{recursive:true});for(let k of ['note','conflict','result'])fs.rmSync(dir+'/'+k+'.png',{force:true});
async function run(b,url,viewport,offline=false){
 const mobile=viewport.width<600,page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile}),l=s=>page.locator(s),errors=[],failed=[],shot=viewport.width===390&&!offline;
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const action=async a=>{let button=l('#controls [data-action="'+a+'"]:enabled');if(mobile)await button.tap({force:true,timeout:5000});else await button.click({force:true,timeout:5000})};
 const hud=label=>page.evaluate(label=>{let r=[...document.querySelectorAll('#hud .stat')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('strong').textContent:null},label);
 const result=label=>page.evaluate(label=>{let r=[...document.querySelectorAll('#overlayStats .results>div')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('b').textContent:null},label);
 async function screen(p){let r=await l('#canvas').boundingBox(),s=Math.min(r.width/480,r.height/680);return {x:r.x+(r.width-480*s)/2+p.x*s,y:r.y+(r.height-680*s)/2+p.y*s}}
 async function tap(p){let q=await screen(p);if(mobile)await page.touchscreen.tap(q.x,q.y);else await page.mouse.click(q.x,q.y)}
 async function advance(ms=180){await page.clock.runFor(ms)}
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});await page.goto(url);await l('#cards .card').first().waitFor();
  await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let i=0;i<5;i++)r.odyssey.maps.nonogram[i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await l('#open-odyssey').click();await l('[data-world="nonogram"]').click();await l('[data-scenario="6"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="expert"]').click();
  let now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+1000));await l('#overlayButtons button').first().click({force:true});await advance(350);
  const model=D.build('nonogram',6,'expert'),g=model.g,p=n=>Dream.pos(g.grid,n),layout=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('#controls button')].every(e=>{let r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}),overflow:[...document.querySelectorAll('#hud .stat')].filter(e=>{let b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e.querySelector('strong'));let x=r.getBoundingClientRect();return x.right>b.right+1||x.left<b.left-1}).length}));
  A.ok(layout.doc<=layout.w+1&&layout.controls&&layout.overflow===0,JSON.stringify(layout));A.equal(await hud('剩余操作'),String(g.limit));A.equal(await hud('本线排布'),'未选');
  const notePixels=()=>page.evaluate(({x,y})=>{let a=document.querySelector('#canvas').getContext('2d').getImageData(Math.round(x)-9,Math.round(y)-9,19,19).data,count=0;for(let i=0;i<a.length;i+=4)if(a[i]>150&&a[i+1]>210&&a[i+2]>165&&a[i+1]-a[i]>17)count++;return count},p(0));
  await action('note');await tap(p(0));await advance();A.ok(await notePixels()>8);A.equal(await hud('已填图格'),'0');A.equal(await hud('剩余操作'),String(g.limit));A.equal(await hud('提示'),'1');
  await action('erase');await tap(p(0));await advance();A.equal(await notePixels(),0);A.equal(await hud('剩余操作'),String(g.limit));await action('note');await tap(p(0));await advance();A.ok(await notePixels()>8);
  await tap({x:g.grid.x-10,y:p(0).y});await advance();A.equal(await hud('本线排布'),g.lineAnalysis(0,0).count+' 种');
  if(shot)await page.screenshot({path:dir+'/note.png',animations:'disabled'});
  // Mark a row inconsistent with its public clues using real taps/drag.
  let row=g.rows.findIndex(q=>q.length!==1||q[0]!==g.n);A.ok(row>=0);if(row!==0){await tap({x:g.grid.x-10,y:p(row*g.n).y});await advance()}
  await action('fill');
  if(mobile){for(let j=0;j<g.n;j++)await tap(p(row*g.n+j))}
  else{let a=await screen(p(row*g.n)),z=await screen(p(row*g.n+g.n-1));await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(z.x,z.y);await page.mouse.up()}
  await advance();A.equal(await hud('本线排布'),'冲突');A.equal(await hud('已填图格'),String(g.n));A.equal(await hud('剩余操作'),String(g.limit-g.n));
  if(shot)await page.screenshot({path:dir+'/conflict.png',animations:'disabled'});
  for(let j=0;j<g.n;j++)await action('undo');await advance();A.equal(await hud('已填图格'),'0');A.equal(await hud('剩余操作'),String(g.limit-g.n));A.equal(await hud('本线排布'),g.lineAnalysis(0,row).count+' 种');
  // Deterministic independent witness uses only the actual public controls.
  await action('fill');for(let j=0;j<g.board.length;j++)if(g.solution[j])await tap(p(j));
  await action('cross');for(let j=0;j<g.board.length;j++)if(!g.solution[j])await tap(p(j));await advance(350);
  await l('.campaign-result:not(.fail)').waitFor({timeout:5000});A.equal(await result('织成'),'8×8');A.equal(await result('操作'),String(g.n*g.n+g.n));let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.nonogram[5]);A.equal(saved.clears,1);A.equal(saved.stars,3);A.ok(saved.best>=g.goal);A.deepEqual(errors,[]);A.deepEqual(failed,[]);
  if(shot)await page.screenshot({path:dir+'/result.png',animations:'disabled'});
  await page.clock.resume();await page.reload();await l('#cards .card').first().waitFor();A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.nonogram[5].best),saved.best);
  console.log('PASS',viewport.width,offline?'network-blocked offline':'source','free note, visible row conflict, undo, full expert board and persistence',saved.best);
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{
 let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);
 if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}
}finally{await b.close()}
let c=createCanvas(390*3,844),ctx=c.getContext('2d');for(let [i,k] of ['note','conflict','result'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-nonogram-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

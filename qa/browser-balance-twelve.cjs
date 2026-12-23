'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{createCanvas,loadImage}=require('@napi-rs/canvas'),C=require('../test-constellation.cjs');
const dir='build-output/balance-browser';fs.mkdirSync(dir,{recursive:true});
function route(k,s){let x=C.run(k,s-1,'normal'),g=x.g,out=[];const ptr=g.pointer.bind(g),act=g.action.bind(g);
 g.pointer=(type,x,y,id)=>{if(type==='down')out.push(['tap',{x,y}]);ptr(type,x,y,id)};
 g.action=a=>{out.push(['act',a]);act(a)};
 C.solve[k](g);A.ok(x.result.ok);return out
}
function curlRoutes(s,one=false){let x=C.run('curl',s-1,'normal'),g=x.g,rows=[];while(!g.done){let swap=g.stoneType!==g.laneType;if(swap)g.action('stone');let p=C.curlPlan(g,false,['none']);C.curlLaunch(g,p);for(let i=0;i<500&&g.stone;i++)g.update(.025);let shot=g.finished.at(-1);A.equal(shot.points,5);if(one)A.ok(shot.gatePass);rows.push({...p,swap,points:g.scorePoints});if(one)break}if(!one)A.ok(x.result.ok);return rows}
const keys=['inn','aqueduct','museum','curl','archery','shield'];
async function run(browser,url,viewport,offline=false){
 let page=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),l=s=>page.locator(s),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const tap=async q=>{await l('#canvas').scrollIntoViewIfNeeded();let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),x=b.x+(b.width-480*s)/2+q.x*s,y=b.y+(b.height-680*s)/2+q.y*s;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)};
 const act=async a=>{await l('#controls [data-action="'+a+'"]:enabled').click({timeout:8000})};
 const capture=async n=>{if(viewport.width===390&&!offline)await page.screenshot({path:dir+'/'+n+'.png'})};
 const fit=async()=>A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 async function enter(k,s){await l('#open-odyssey').click();await l('[data-world="'+k+'"]').click();await l('[data-scenario="'+s+'"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();await l('#contract-hud').waitFor();await fit()}
 async function back(){await l('#back').click();await l('#close-odyssey').click()}
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await l('#cards .card').first().waitFor();await page.evaluate(keys=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let k of keys)for(let i=0;i<5;i++)r.odyssey.maps[k][i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))},keys);await page.reload();
  for(let k of ['inn','aqueduct','museum']){
   await enter(k,6);let i=0;for(let [type,v] of route(k,6)){if(await l('.campaign-result').count())break;if(type==='tap')await tap(v);else await act(v);if(++i===5)await capture(k)}
   await l('.campaign-result:not(.fail)').waitFor({timeout:8000});let r=await page.evaluate(k=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps[k][5],k);A.equal(r.contracts,3);A.ok(r.clears>=1);await back();console.log('PASS',viewport.width,offline?'offline':'source',k,i,'actual inputs');
  }
  await enter('curl',4);let shots=curlRoutes(4);
  for(let [i,q]of shots.entries()){if(q.swap)await act('stone');await tap(q);for(let j=0;j<Math.abs(q.power);j++)await act(q.power>0?'more':'less');await act('launch');if(i===0)await capture('curl');if(i<shots.length-1){await page.waitForFunction(()=>document.querySelector('[data-action=launch]')?.disabled===true);await page.waitForFunction(()=>document.querySelector('[data-action=launch]')?.disabled===false,{},{timeout:15000})}}
  await l('.campaign-result:not(.fail)').waitFor({timeout:15000});await back();
  // Stage6: a real completed gate delivery using ordinary pointer and power controls.
  await enter('curl',6);const q=curlRoutes(6,true)[0];await tap(q);for(let j=0;j<Math.abs(q.power);j++)await act(q.power>0?'more':'less');await act('launch');await capture('gate');await page.waitForFunction(()=>document.querySelector('[data-action=launch]')?.disabled===false&&document.querySelector('#hud')?.innerText.includes('5/22'),{},{timeout:15000});await page.reload();
  // Visual and exact controls at advanced ward and heavy-star chapters; detailed reactive routes are in engine audit.
  for(let k of ['archery','shield']){await enter(k,6);if(k==='shield')A.ok(await l('[data-action=repair]').isDisabled());else A.ok(await l('[data-action=focus]').isDisabled());await capture(k);await page.reload()}
  A.deepEqual(errors,[]);A.deepEqual(failed,[]);console.log('PASS',viewport.width,offline?'offline':'source','curl rough/slick full clear and live speed-gate score; advanced action controls');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}finally{await b.close()}
 let c=createCanvas(390*4,844*2),ctx=c.getContext('2d');for(let [i,k]of ['inn','aqueduct','museum','curl','gate','archery','shield'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i%4*390,Math.floor(i/4)*844,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-balance-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

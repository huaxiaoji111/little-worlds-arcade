'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const actions={jump:'glide',sail:'pivot',air:'queue',orbit:'sling',forge:'bank',reef:'cache',train:'brake',bakery:'proof'};
async function run(browser,url,viewport,offline=false){let p=await browser.newPage({viewport}),errors=[];p.on('pageerror',e=>errors.push(e.message));let l=s=>p.locator(s),act=k=>l('#controls [data-action="'+k+'"]'),enabled=async e=>{await e.waitFor();await p.waitForFunction(s=>{let x=document.querySelector(s);return x&&!x.disabled},await e.evaluate(x=>'#controls [data-action="'+x.dataset.action+'"]'))};
 const tap=async(x,y)=>{let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680);await p.mouse.click(b.x+(b.width-480*s)/2+x*s,b.y+(b.height-680*s)/2+y*s)};
 try{if(offline)await p.route('**/*',r=>/^file:|^data:/.test(r.request().url())?r.continue():r.abort());await p.goto(url);await l('#cards .card').first().waitFor();
 await p.evaluate(keys=>{let r=ArcadeOdyssey.init(ArcadeProgress.init({},ArcadeCatalog));for(let k of keys){r.stats[k].difficulty='normal';for(let j=0;j<5;j++)r.odyssey.maps[k][j]={stars:2,clears:1,best:2000,tries:1}}localStorage.setItem('little-worlds-v1',JSON.stringify(r))},Object.keys(actions));await p.reload();
 for(let [key,action] of Object.entries(actions)){
  await l('#open-odyssey').click();await l('[data-world="'+key+'"]').click();await l('[data-scenario="6"]').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();
  await act(action).waitFor();A.ok(await l('#overlay').isHidden());A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),key+' page overflow');
  if(key==='jump'){A.ok(await act(action).isDisabled());await act('leap').click();await enabled(act(action));await act(action).click();A.ok(await act(action).isDisabled())}
  if(key==='sail'){await enabled(act(action));await act(action).click();A.ok(await act(action).isDisabled());A.match(await act(action).innerText(),/压舵/)}
  if(key==='air'){await enabled(act('next'));await act('next').click();await enabled(act(action));await act(action).click();A.ok(await act(action).isDisabled())}
  if(key==='orbit'){A.ok(await act(action).isDisabled())}
  if(key==='forge'){await act(action).click();A.match(await act(action).innerText(),/左折射/);await act(action).click();A.match(await act(action).innerText(),/右折射/);await act(action).click();A.match(await act(action).innerText(),/直击/)}
  if(key==='reef'){A.ok(await act(action).isDisabled());await tap(240,300);await enabled(act(action));await act(action).click();A.match(await act(action).innerText(),/浮标补给/)}
  if(key==='train'){await enabled(act(action));await act(action).click();A.ok(await act(action).isDisabled());A.match(await act(action).innerText(),/减速/)}
  if(key==='bakery'){A.ok(await act(action).isDisabled());await tap(41,510);await tap(107,510);await enabled(act(action));await act(action).click();A.match(await act(action).innerText(),/预酵/)}
  await l('#back').click();await l('#overlayButtons button').last().click();await l('#close-odyssey').click();await l('#cards .card').first().waitFor();console.log('PASS',viewport.width,offline?'offline':'source',key,'new UI');
 }A.deepEqual(errors,[]);
 }finally{await p.close()}}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{for(let v of [{width:360,height:640},{width:390,height:844},{width:1280,height:900}])await run(b,process.env.ARCADE_URL||'http://127.0.0.1:8765/',v);if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(s=>s.includes('16.0')&&s.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const games=['starcore','alchemy','garden','defense','pinball','camp','crystal','rhythm'];
async function run(browser,url,viewport,offline=false){
 const p=await browser.newPage({viewport}),errors=[];p.on('pageerror',e=>errors.push(e.message));const l=s=>p.locator(s),act=k=>l('#controls [data-action="'+k+'"]');
 try{if(offline)await p.route('**/*',r=>/^file:|^data:/.test(r.request().url())?r.continue():r.abort());await p.goto(url);await l('#cards .card').first().waitFor();
 await p.evaluate(keys=>{let r=ArcadeOdyssey.init(ArcadeProgress.init({},ArcadeCatalog));for(let k of keys){r.stats[k].difficulty='normal';for(let j=0;j<5;j++)r.odyssey.maps[k][j]={stars:2,clears:1,best:2000,tries:1}}localStorage.setItem('little-worlds-v1',JSON.stringify(r))},games);
 for(let key of games){await p.reload();await l('#open-odyssey').click();await l('[data-world="'+key+'"]').click();await l('[data-scenario="6"]').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();
 if(key==='starcore'||key==='alchemy'){
  let frame=p.frameLocator('#legacyFrame');await frame.locator('#start').click();let e=frame.locator(key==='starcore'?'#disrupt':'#stabilize');await e.waitFor({state:'visible'});A.ok(await e.isDisabled());A.ok(await frame.locator('body').evaluate(x=>x.ownerDocument.documentElement.scrollWidth<=x.ownerDocument.defaultView.innerWidth+1));
 }else if(key==='garden'){
  const pair=l('.garden-board [data-valve="A"]');A.equal(await pair.count(),2);let angle=async()=>pair.locator('.pipe').evaluateAll(xs=>xs.map(x=>parseFloat(x.style.transform.match(/-?[0-9.]+/)[0])));let before=await angle();await pair.first().click();let after=await angle();A.deepEqual(after,[before[0]+90,before[1]-90]);await l('#hint').click();A.ok(await l('.garden-board .marked').count()>0);
 }else if(key==='defense'){
  let pt=await p.evaluate(()=>{let g=new ArcadeNew.defense({difficulty:'normal',scenario:{stage:6},sfx(){},toast(){},end(){}});return g.map.pads[0]});let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680);await p.mouse.click(b.x+(b.width-480*s)/2+pt.x*s,b.y+(b.height-680*s)/2+pt.y*s);await act('ward').waitFor();
 }else if(key==='pinball'){await act('focus').waitFor();A.ok(await act('focus').isDisabled());await act('launch').click();A.ok(await act('focus').isDisabled())}
 else if(key==='camp'){await act('ration').waitFor();A.match(await act('ration').innerText(),/0\/3/)}
 else if(key==='crystal'){await act('tech').click();await act('facet').waitFor();A.ok(await act('facet').isDisabled())}
 else if(key==='rhythm'){await act('begin').click();await act('lane0').waitFor();for(let i=0;i<4;i++)A.equal(await act('lane'+i).count(),1)}
 A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow');console.log('PASS',viewport.width,offline?'offline':'source',key,'late chapter UI');
 }A.deepEqual(errors,[]);
 }finally{await p.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{for(let v of [{width:360,height:640},{width:390,height:844},{width:1280,height:900}])await run(b,process.env.ARCADE_URL||'http://127.0.0.1:8765/',v);if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(s=>s.includes('16.0')&&s.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

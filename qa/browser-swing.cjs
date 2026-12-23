'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir='build-output/swing-browser';fs.mkdirSync(dir,{recursive:true});
async function run(b,url,viewport,offline=false){let page=await b.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),l=s=>page.locator(s),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const act=async a=>l('#controls [data-action="'+a+'"]:enabled').click({timeout:8000});
 const capture=async n=>{if(viewport.width===390&&!offline)await page.screenshot({path:dir+'/'+n+'.png'})};
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await l('#cards .card').first().waitFor();await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let i=0;i<5;i++)r.odyssey.maps.sling[i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await l('#open-odyssey').click();await l('[data-world="sling"]').click();await l('[data-scenario="6"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();await l('#contract-hud').waitFor();A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await act('route');A.match(await l('[data-action=route]').innerText(),/金环/);
  for(let j=0;j<9;j++){
   if(j===3){for(let attempt=0;attempt<3&&(await l('[data-action=route]').innerText()).includes('金环');attempt++){await page.waitForTimeout(550);await l('[data-action=route]:enabled').waitFor({timeout:5000});await act('route');await page.waitForTimeout(100)}A.match(await l('[data-action=route]').innerText(),/普通/)}
   await l('#canvas').scrollIntoViewIfNeeded();let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),x=b.x+(b.width-480*s)/2+240*s,y=b.y+(b.height-680*s)/2+415*s;
   // Observe the actual painted ready panel. No state injection, seed advances or hidden game fields.
   await page.waitForFunction(()=>{let cv=document.querySelector('#canvas');if(!cv)return false;let a=cv.getContext('2d').getImageData(45,480,1,1).data;return a[0]===61&&a[1]===114&&a[2]===95&&!document.querySelector('[data-action=release]')?.disabled},{},{timeout:15000});
   if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   await page.waitForFunction(n=>Array.from(document.querySelectorAll('#hud .stat')).some(e=>e.querySelector('small')?.textContent==='飞跃'&&parseInt(e.querySelector('strong')?.textContent)===n)||document.querySelector('.campaign-result:not(.fail)'),j+1,{timeout:5000});
   if(j===0)await capture('gold');if(j===4)await capture('silver');
   if(j<8){await page.waitForTimeout(550);await l('[data-action=release]:enabled').waitFor({timeout:5000})}
  }
  await l('.campaign-result:not(.fail)').waitFor({timeout:10000});let r=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.sling[5]);A.ok(r.clears>=1);A.deepEqual(errors,[]);A.deepEqual(failed,[]);console.log('PASS',viewport.width,offline?'offline':'source','actual nine-leap route, three gold ring choices and saved clear');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}finally{await b.close()}
let c=createCanvas(390*2,844),ctx=c.getContext('2d');for(let [i,k]of ['gold','silver'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-swing-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

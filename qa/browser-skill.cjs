'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas'),F=require('../test-frontier.cjs');
const dir='build-output/skill-browser';fs.mkdirSync(dir,{recursive:true});
async function run(b,url,viewport,offline=false){let page=await b.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),l=s=>page.locator(s),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const stat=async name=>l('#hud .stat').filter({hasText:name}).locator('strong').innerText();
 const tap=async(x,y)=>{let canvas=l('#canvas');await canvas.scrollIntoViewIfNeeded();let b=await canvas.boundingBox(),s=Math.min(b.width/480,b.height/680),a=b.x+(b.width-480*s)/2+x*s,d=b.y+(b.height-680*s)/2+y*s;if(viewport.width<600)await page.touchscreen.tap(a,d);else await page.mouse.click(a,d)};
 const act=async a=>l('#controls [data-action="'+a+'"]:enabled').click({timeout:8000});
 const capture=async n=>{if(viewport.width===390&&!offline)await page.screenshot({path:dir+'/'+n+'.png'})};
 async function enter(k,s){await l('#open-odyssey').click();await l('[data-world="'+k+'"]').click();await l('[data-scenario="'+s+'"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();let started=Date.now();await l('#contract-hud').waitFor();A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));return started}
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await l('#cards .card').first().waitFor();await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let k of ['crane','photo'])for(let i=0;i<5;i++)r.odyssey.maps[k][i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await enter('crane',6);A.match(await stat('定钩'),/3 次/);await act('brace');A.ok(await l('[data-action=brace]').isDisabled());A.match(await stat('定钩'),/s/);
  // Read the visible dashed forecast line, not private gameplay state.
  await page.waitForTimeout(80);let x=await page.evaluate(()=>{let c=document.querySelector('#canvas'),d=c.getContext('2d').getImageData(0,0,480,680).data,best={x:240,n:0};for(let x=55;x<=425;x++){let n=0;for(let y=205;y<546;y++){let i=4*(y*480+x),r=d[i],g=d[i+1],b=d[i+2];if((Math.abs(r-152)<24&&g>220&&Math.abs(b-198)<30)||(r>233&&Math.abs(g-147)<22&&Math.abs(b-141)<22))n++}if(n>best.n)best={x,n}}return best.x});
  await tap(Math.max(80,Math.min(400,480-x)),130);await capture('crane');await act('drop');await page.waitForFunction(()=>document.querySelector('[data-action=drop]')?.disabled===true);await page.waitForFunction(()=>document.querySelector('[data-action=drop]')?.disabled===false,{},{timeout:6000});let cargo=await stat('货箱'),miss=await stat('失误');A.ok(cargo.startsWith('1/')||miss.startsWith('1/'));console.log('PASS',viewport.width,offline?'offline':'source','brace and resolved physical drop',cargo,miss);
  await page.reload();
  let start=await enter('photo',6),film=Number(await stat('底片'));A.equal(await stat('精拍补给'),'0/3');await act('lens');A.match(await l('[data-action=lens]').innerText(),/微距/);await act('lens');A.match(await l('[data-action=lens]').innerText(),/广角/);await act('next');
  // Campaign seed and exposed motion equations drive the pointer; HUD confirms actual result.
  const model=F.run('photo',5,'normal').game,p=model.subjects[0];let sp=.48+model.level*.08+model.diff*.09,shots=0;
  for(let i=0;i<100&&shots<3;i++){let t=(Date.now()-start)/1000,x=Math.max(38,Math.min(442,p.bx+Math.sin(t*sp+p.a)*(28+model.level*4))),y=Math.max(125,Math.min(535,p.by+Math.cos(t*sp*.8+p.b)*(26+model.level*3)));await tap(x,y);let focus=parseInt(await stat('对焦'));if(focus>=97&&Math.sin((t+.12)*2.7+p.b)>.65){await act('shutter');shots++;await page.waitForTimeout(120);if((await stat('图鉴')).startsWith('1/'))break}await page.waitForTimeout(90)}
  if(!shots){await act('shutter');shots++}A.equal(Number(await stat('底片')),film-shots);let captured=parseInt(await stat('图鉴')),portfolio=await stat('精拍补给');A.ok(captured<=shots);A.ok(['0/3','1/3'].includes(portfolio));if(portfolio==='1/3')A.ok(captured>=1);await capture('photo');A.deepEqual(errors,[]);A.deepEqual(failed,[]);console.log('PASS',viewport.width,offline?'offline':'source','lens switch, real shutter/film conservation and portfolio display',captured,portfolio);
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}}finally{await b.close()}
let c=createCanvas(390*2,844),ctx=c.getContext('2d');for(let [i,k] of ['crane','photo'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-skill-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

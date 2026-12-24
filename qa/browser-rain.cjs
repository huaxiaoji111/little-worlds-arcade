'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas'),H=require('../test-horizon.cjs');
const dir='build-output/rain-browser';fs.mkdirSync(dir,{recursive:true});for(let k of ['pair','flower','result'])fs.rmSync(dir+'/'+k+'.png',{force:true});
async function run(b,url,viewport,offline=false){
 const mobile=viewport.width<600,page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile}),l=s=>page.locator(s),errors=[],failed=[],shot=viewport.width===390&&!offline;
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const action=async a=>{let button=l('#controls [data-action="'+a+'"]:enabled');if(mobile)await button.tap({force:true,timeout:5000});else await button.click({force:true,timeout:5000})};
 const number=label=>page.evaluate(label=>{const r=[...document.querySelectorAll('#hud .stat')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('strong').textContent:null},label);
 async function aim(x){
  const r=await l('#canvas').boundingBox(),scale=Math.min(r.width/480,r.height/680),px=r.x+(r.width-480*scale)/2+x*scale,py=r.y+(r.height-680*scale)/2+460*scale;
  if(mobile)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py);
 }
 async function layout(){
  return page.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('#hud .stat')].flatMap(e=>{const bounds=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e.querySelector('strong'));const r=range.getBoundingClientRect();return r.right>bounds.right+1||r.left<bounds.left-1?[e.querySelector('small').textContent]:[]}),controls:[...document.querySelectorAll('#controls button')].every(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})}));
 }
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  // Install before navigation so even the app's first animation request uses
  // the same clock; installing after boot can leave one native frame pending.
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.goto(url);await l('#cards .card').first().waitFor();await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let i=0;i<5;i++)r.odyssey.maps.rain[i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await l('#open-odyssey').click();await l('[data-world="rain"]').click();await l('[data-scenario="6"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="expert"]').click();
  // Use the Playwright virtual clock to control time deterministically. Every
  // gameplay action remains a real click/touch on the rendered browser UI,
  // never an in-page game-state write or direct call to the game model.
  const now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+1000));
  await l('#overlayButtons button').first().click({force:true});await page.clock.runFor(32);A.equal(await number('宝石'),'0/16');
  let lay=await layout();A.ok(lay.document<=lay.width+1&&lay.overflow.length===0&&lay.controls,JSON.stringify(lay));
  const model=H.run('rain',5,'expert').g,slots=model.events.filter(d=>d.branch===0);let clock=32,hit=0,flower=0,pairs=0;
  const advance=async ms=>{A.ok(ms>=clock,'clock never reverses');if(ms>clock)await page.clock.runFor(ms-clock);clock=ms};
  for(let p of slots){
   if(await l('.campaign-result').count())break;
   let d=model.events.find(d=>d.slot===p.slot&&d.branch===1)||p;
   if(d.color>=0)await action('c'+d.color);let target=d.color===-1?(d.x>240?75:405):d.x;await aim(target);
   if(p.slot===0){
    // Independent visible-canvas check: verify actual pointer motion and color
    // on desktop as well as touch, before the first drop settles.
    await advance(600);const aligned=await page.evaluate(({target,color})=>{let c=document.querySelector('#canvas').getContext('2d'),rgb=[[130,217,255],[245,188,245],[255,207,127]][color],data=c.getImageData(0,511,480,15).data,positions=[];for(let y=0;y<15;y++)for(let x=0;x<480;x++){let n=(y*480+x)*4;if(Math.abs(data[n]-rgb[0])<4&&Math.abs(data[n+1]-rgb[1])<4&&Math.abs(data[n+2]-rgb[2])<4)positions.push(x)}return {count:positions.length,center:positions.length?(Math.min(...positions)+Math.max(...positions))/2:null,target}}, {target,color:d.color});
    A.ok(aligned.count>80&&Math.abs(aligned.center-target)<20,'first visible basket position '+JSON.stringify(aligned));
   }
   const landing=Math.round((d.at+369/d.speed)*1000),before=landing-250;
   if(d.branch&&pairs===0&&shot&&before>clock){await advance(before);await page.screenshot({path:dir+'/pair.png',animations:'disabled'});}
   // Allow HUD's 120ms update after settlement; still over 800ms before
   // the next slot, so a full cross-field move is physically achievable.
   let next=landing+165;await advance(next);
   // HUD is refreshed independently of physics; wait briefly for its actual
   // settlement, without accepting a miss or changing the tested route.
   if(d.color>=0)for(let n=0;n<5&&!(await l('.campaign-result').count())&&await number('宝石')===hit+'/16'&&Number(await number('容错'))===model.allowed;n++)await advance(clock+24);
   if(d.color>=0){hit++;if(d.branch){flower++;pairs++}}
   if(await l('.campaign-result').count())break;
   A.equal(await number('宝石'),hit+'/16','slot '+p.slot+' at '+clock+'ms; tolerance '+await number('容错'));A.equal(await number('花露'),String(flower));A.equal(await number('连击'),String(hit));A.ok(Number(await number('容错'))===model.allowed);
   if(d.branch&&pairs===1&&shot)await page.screenshot({path:dir+'/flower.png',animations:'disabled'});
  }
  await l('.campaign-result:not(.fail)').waitFor({timeout:5000});A.ok(flower>=1);A.equal(hit,16);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.rain[5]);A.equal(saved.stars,3);A.equal(saved.clears,1);A.equal(saved.best,2200);A.equal(saved.contracts,3);A.deepEqual(errors,[]);A.deepEqual(failed,[]);
  if(shot){A.ok(fs.existsSync(dir+'/pair.png')&&fs.existsSync(dir+'/flower.png'));await page.screenshot({path:dir+'/result.png',animations:'disabled'})}
  await page.reload();await page.clock.resume();await l('#cards .card').first().waitFor();A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.rain[5].stars),saved.stars);
  console.log('PASS',viewport.width,offline?'network-blocked offline':'source','real rendered touch/click pair choices; saved',saved.stars,'stars',flower,'flower choices');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{
 let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);
 if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}
}finally{await b.close()}
let c=createCanvas(390*3,844),ctx=c.getContext('2d');for(let [i,k] of ['pair','flower','result'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-rain-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

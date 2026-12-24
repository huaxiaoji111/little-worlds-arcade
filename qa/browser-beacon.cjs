'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas'),H=require('../test-horizon.cjs');
const dir='build-output/beacon-browser';fs.mkdirSync(dir,{recursive:true});for(let k of ['map','stamp','result'])fs.rmSync(dir+'/'+k+'.png',{force:true});
async function run(b,url,viewport,offline=false){
 const mobile=viewport.width<600,page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile}),l=s=>page.locator(s),errors=[],failed=[],shot=viewport.width===390&&!offline;
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const action=async a=>{let button=l('#controls [data-action="'+a+'"]:enabled');if(mobile)await button.tap({force:true,timeout:5000});else await button.click({force:true,timeout:5000})};
 const hud=label=>page.evaluate(label=>{let r=[...document.querySelectorAll('#hud .stat')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('strong').textContent:null},label);
 const result=label=>page.evaluate(label=>{let r=[...document.querySelectorAll('#overlayStats .results>div')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('b').textContent:null},label);
 async function aim(p){
  const r=await l('#canvas').boundingBox(),scale=Math.min(r.width/480,r.height/680),px=r.x+(r.width-480*scale)/2+p.x*scale,py=r.y+(r.height-680*scale)/2+p.y*scale;
  if(mobile)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py);
 }
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});await page.goto(url);await l('#cards .card').first().waitFor();
  await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let i=0;i<5;i++)r.odyssey.maps.beacon[i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await l('#open-odyssey').click();await l('[data-world="beacon"]').click();await l('[data-scenario="6"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="expert"]').click();
  let now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+1000));await l('#overlayButtons button').first().click({force:true});
  let x=H.run('beacon',5,'expert'),g=x.g;
  async function advance(ms){await page.clock.runFor(ms);for(let remaining=ms/1000;remaining>1e-9;){let dt=Math.min(.025,remaining);g.update(dt);remaining-=dt}}
  await advance(300);A.equal(await hud('月珠'),'0/5');A.equal(await l('#controls [data-action=stamp]').count(),1);
  const layout=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('#controls button')].every(e=>{let r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}),overflow:[...document.querySelectorAll('#hud .stat')].filter(e=>{let b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e.querySelector('strong'));let x=r.getBoundingClientRect();return x.right>b.right+1||x.left<b.left-1}).length}));A.ok(layout.doc<=layout.w+1&&layout.controls&&layout.overflow===0,JSON.stringify(layout));
  if(shot)await page.screenshot({path:dir+'/map.png',animations:'disabled'});
  let moves=0,stamps=0;
  for(let i=0;i<700&&!g.done;i++){
   let target=g.stamps.size?[...g.stamps].sort((a,b)=>Horizon.waterRoutes(g.w,g.walls,g.posNow).get(a).length-Horizon.waterRoutes(g.w,g.walls,g.posNow).get(b).length)[0]:g.pearls.size?g.pearlOrder.find(n=>g.pearls.has(n)):g.exit;
   if(g.posNow===target){
    if(g.stamps.has(target)&&g.darkWindow(target)>.43&&await l('#controls [data-action=stamp]').isEnabled()){
     let before=g.stamped;await action('stamp');g.action('stamp');A.match(await l('#controls [data-action=stamp]').textContent(),/拓印中/);
     await advance(150);A.equal(g.stamped,before);A.match(await l('#controls [data-action=stamp]').textContent(),/拓印中/);A.ok(await l('#controls [data-action=stamp]').isDisabled());
     if(shot&&stamps===0)await page.screenshot({path:dir+'/stamp.png',animations:'disabled'});
     await advance(250);A.equal(g.stamped,before+1);A.doesNotMatch(await l('#controls [data-action=stamp]').textContent(),/拓印中/);stamps++;
    }else await advance(100);
   }else{
    let d=Horizon.waterRoutes(g.w,g.walls,g.posNow).get(target)[0],next=Horizon.adjacent(g.posNow,d,g.w);
    if(g.cooldown<=0&&(!g.lit(next,g.time+.24)||g.lit(g.posNow)||g.shadow.has(next))){
     // Exercise both real direction buttons and pointer taps on adjacent grid
     // cells. The independent model supplies a deterministic test route.
     if(moves%3===0)await action('d'+d);else await aim(g.pos(next));
     g.action('d'+d);moves++;await advance(300);
     if(!g.done){A.equal(await hud('月珠'),(g.need-g.pearls.size)+'/'+g.need,'move '+moves+' pearl count')};
    }else await advance(100);
   }
  }
  A.ok(x.result?.ok,'independent route did not settle');A.equal(stamps,3);await l('.campaign-result:not(.fail)').waitFor({timeout:5000});
  A.equal(await result('浮灯拓印'),'3');A.equal(await result('航行步数'),String(moves));A.equal(await result('月珠'),'5');const hp=Number(await result('剩余隐蔽'));
  let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.beacon[5]);A.equal(saved.stars,3);A.equal(saved.clears,1);A.equal(saved.best,g.goal+Math.min(1000,600+hp*58-moves*3+3*35));A.deepEqual(errors,[]);A.deepEqual(failed,[]);
  if(shot){A.ok(fs.existsSync(dir+'/stamp.png'));await page.screenshot({path:dir+'/result.png',animations:'disabled'})}
  await page.clock.resume();await page.reload();await l('#cards .card').first().waitFor();A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.beacon[5].best),saved.best);
  console.log('PASS',viewport.width,offline?'network-blocked offline':'source','real direction/pointer navigation,',stamps,'stamps and saved expert score',saved.best);
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{
 let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);
 if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}
}finally{await b.close()}
let c=createCanvas(390*3,844),ctx=c.getContext('2d');for(let [i,k] of ['map','stamp','result'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-beacon-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

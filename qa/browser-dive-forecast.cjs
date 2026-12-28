'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir='build-output/dive-forecast-browser';fs.mkdirSync(dir,{recursive:true});
async function run(browser,url,viewport,offline=false){
 const mobile=viewport.width<600,page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile}),loc=s=>page.locator(s),errors=[],bad=[],shot=viewport.width===390&&!offline;
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await loc('#cards .card').first().waitFor();
  await loc('#tide-banner [data-td="open"][data-val="dive"]').click();
  await loc('#tide-body input[data-td-seed=dive]').fill('1');
  await loc('#tide-body [data-td="start"]:enabled').click();
  const preview=loc('.td-round-preview');await preview.waitFor({timeout:8000});
  const text=await preview.innerText();A.match(text,/体力\s+\d+/);A.match(text,/气息\s+\d+/);A.match(text,/预告伤害\s+\d+/);A.ok(await loc('#tide-body [data-td="cell"]').count()>=36);
  const action=loc('#tide-body [data-td="act"]:enabled').first();A.ok(await action.count());
  await action.click();
  const active=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).tidecity.active.dive);A.ok(active&&active.log.length>=1);
  if(shot){await loc('#tide-body').evaluate(e=>e.scrollTop=0);await page.screenshot({path:dir+'/forecast.png',animations:'disabled'})}
  await page.evaluate(() => {
   const key = 'little-worlds-v1';
   const record = JSON.parse(localStorage.getItem(key));
   record.tidecity.active.dive.log.push(['move', 999], ['end']);
   localStorage.setItem(key, JSON.stringify(record));
  });
  await page.reload();
  await loc('#tide-banner [data-td="open"][data-val="dive"]').click();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('little-worlds-v1')).tidecity.active.dive);
  A.deepEqual(await saved(), {...active, recovered: 2});
  A.match(await loc('#tide-body .mn-notice').innerText(), /跳过 2 条存档记录/);
  await preview.waitFor();
  const next = loc('#tide-body [data-td="act"]:enabled').first();
  const selected = JSON.parse(await next.getAttribute('data-val'));
  await next.click();
  A.deepEqual(await saved(), {...active, log: [...active.log, selected]});
  await loc('#tide-body [data-td="tab"][data-val="race"]').click();
  await loc('#tide-body input[data-td-seed=race]').fill('2');
  await loc('#tide-body [data-td="start"]:enabled').click();
  const forecast=loc('.td-race-forecast-grid');await forecast.waitFor();
  A.ok(await loc('.td-race-forecast').count()===5);
  A.match(await forecast.innerText(),/推进/);A.match(await forecast.innerText(),/热/);
  await loc('#tide-body [data-td="lane"][data-val="0"]').click();
  A.match(await forecast.innerText(),/前进/);
  A.match(await loc('#td-race-recommendation').innerText(),/建议：/);A.match(await loc('#td-race-recommendation').innerText(),/理由：/);A.match(await loc('#td-race-recommendation').innerText(),/评分/);A.match(await loc('#td-race-recommendation').innerText(),/评分拆解/);
  await loc('#tide-body [data-td="tab"][data-val="clock"]').click();
  await loc('#tide-body input[data-td-seed=clock]').fill('3');
  await loc('#tide-body [data-td="free"]:enabled').click();
  const clockForecast=loc('.td-clock-forecast');await clockForecast.waitFor();
  A.match(await clockForecast.innerText(),/预计/);
  A.ok(await loc('.td-clock-trace li').count()>=1);
  const traceRange=loc('#td-clock-forecast-frame');A.ok(await traceRange.count());await traceRange.fill('1');A.match(await loc('#td-clock-forecast-state').innerText(),/预览步骤/);A.match(await loc('#td-clock-forecast-state').innerText(),/安全|碰撞|完成/);
  const addForward=loc('#tide-body [data-td="act"]').filter({hasText:'F · 前行'}).first();
  A.ok(await addForward.count());await addForward.click();A.match(await clockForecast.innerText(),/步/);
  A.deepEqual(errors,[]);A.deepEqual(bad,[]);
  console.log('PASS',viewport.width,offline?'offline':'source','forecast panel, damaged save recovery and continued play');
 }finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--mute-audio']});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(const v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(browser,url,v);if(!process.env.SOURCE_ONLY){const f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(browser,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}}finally{await browser.close()}
if(fs.existsSync(dir+'/forecast.png')){const c=createCanvas(390,844),ctx=c.getContext('2d');ctx.drawImage(await loadImage(dir+'/forecast.png'),0,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-dive-forecast-browser.jpg',c.toBuffer('image/jpeg',88))}
})().catch(e=>{console.error(e);process.exitCode=1});

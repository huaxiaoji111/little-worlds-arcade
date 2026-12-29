'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir='build-output/lander-browser';fs.mkdirSync(dir,{recursive:true});for(let k of ['approach','aligned','result'])fs.rmSync(dir+'/'+k+'.png',{force:true});
async function run(b,url,viewport,offline=false){
 let mobile=viewport.width<600,page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile}),l=s=>page.locator(s),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!(process.env.LOCAL_PARTIAL&&/\.webp$/.test(r.url())))failed.push(r.url())});
 const act=async a=>{for(let attempt=0;attempt<3;attempt++){let button=l('#controls [data-action="'+a+'"]:enabled');try{await button.scrollIntoViewIfNeeded();if(mobile)await button.tap({timeout:5000,force:true});else await button.click({timeout:5000,force:true});return}catch(error){if(attempt===2)throw error;await page.waitForTimeout(20)}}};
 const state=()=>page.evaluate(()=>{let rows=Array.from(document.querySelectorAll('#hud .stat')),get=name=>rows.find(e=>e.querySelector('small').textContent===name)?.querySelector('strong');let h=get('高度'),x=get('横速 / 偏移'),f=get('燃料');return h&&x&&f?{height:Number(h.firstChild.textContent),vx:Number(x.firstChild.textContent),dx:Number(x.querySelector('em').textContent),fuel:Number(f.firstChild.textContent)}:null});
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await l('#cards .card').first().waitFor();await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let i=0;i<5;i++)r.odyssey.maps.lander[i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await l('#open-odyssey').click();await l('[data-world="lander"]').click();await l('[data-scenario="6"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();await l('#contract-hud').waitFor();await act('assist');A.match(await l('[data-action=assist]').innerText(),/稳降 开/);
  // Steering is based entirely on the live, visible HUD (including the new
  // signed offset), via the same buttons available to touch players.
  let old='',moves=0,first=await state();A.ok(first&&Number.isFinite(first.dx)&&first.height>0);
  const layout=await page.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth,overflow:Array.from(document.querySelectorAll('#hud .stat')).flatMap(e=>{const bounds=e.getBoundingClientRect(),strong=e.querySelector('strong'),range=document.createRange();range.selectNodeContents(strong);const r=range.getBoundingClientRect();return r.right>bounds.right+1||r.left<bounds.left-1?[{label:e.querySelector('small').textContent,right:r.right,limit:bounds.right}]:[]})}));A.ok(layout.document<=layout.width+1&&layout.overflow.length===0,JSON.stringify(layout));
  if(viewport.width===390&&!offline)await page.screenshot({path:dir+'/approach.png'});
  for(let i=0;i<300&&!(await l('.campaign-result').count());i++){
   const s=await state();if(!s)break;
   const target=Math.max(-85,Math.min(85,s.dx*1.35)),err=target-s.vx,axis=Math.abs(s.dx)<5&&Math.abs(s.vx)<7?0:Math.abs(err)>7?Math.sign(err):0;
   let a=axis<0?'left':axis>0?'right':'brake';if(a!==old){await act(a);old=a;moves++}
   if(viewport.width===390&&!offline&&s.height<=200&&s.height>85&&!fs.existsSync(dir+'/aligned.png'))await page.screenshot({path:dir+'/aligned.png'});
   await page.waitForTimeout(100);
  }
  await l('.campaign-result:not(.fail)').waitFor({timeout:5000});A.ok(moves>0);const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.lander[5]);A.ok(saved.stars>=1);A.deepEqual(errors,[]);A.deepEqual(failed,[]);
  if(viewport.width===390&&!offline){await page.screenshot({path:dir+'/result.png'});A.ok(fs.existsSync(dir+'/aligned.png'),'mid-flight screenshot missing')}
  console.log('PASS',viewport.width,offline?'offline':'source','real touch/keyboard-independent steering and saved landing',saved.stars,moves);
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}}finally{await b.close()}
let c=createCanvas(390*3,844),ctx=c.getContext('2d');for(let [i,k] of ['approach','aligned','result'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-lander-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

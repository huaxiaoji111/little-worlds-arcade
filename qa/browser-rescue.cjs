'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir='build-output/rescue-browser';fs.mkdirSync(dir,{recursive:true});for(let k of ['aim','hold','result'])fs.rmSync(dir+'/'+k+'.png',{force:true});
async function run(b,url,viewport,offline=false){
 const mobile=viewport.width<600,page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile}),l=s=>page.locator(s),errors=[],failed=[],shot=viewport.width===390&&!offline;
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const btn=a=>l('#controls [data-action="'+a+'"]'),action=async a=>{let el=btn(a);A.ok(await el.isEnabled(),a+' must be enabled');if(mobile)await el.tap({force:true,timeout:5000});else await el.click({force:true,timeout:5000})};
 const hud=label=>page.evaluate(label=>{let r=[...document.querySelectorAll('#hud .stat')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('strong').textContent:null},label);
 const result=label=>page.evaluate(label=>{let r=[...document.querySelectorAll('#overlayStats .results>div')].find(e=>e.querySelector('small')?.textContent===label);return r?r.querySelector('b').textContent:null},label);
 async function advance(ms){await page.clock.runFor(ms)}
 async function aim(x){let r=await l('#canvas').boundingBox(),scale=Math.min(r.width/480,r.height/680),px=r.x+(r.width-480*scale)/2+Math.max(42,Math.min(438,x))*scale,py=r.y+(r.height-680*scale)/2+270*scale;if(mobile)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py)}
 // Read only pixels that a player can see, not internal game variables.
 // Find the 62px diameter light-blue or gold partner ring; score its
 // circumference to ignore incidental art pixels of similar colors.
 async function buddy(){
  let q=await page.evaluate(()=>{let c=document.querySelector('#canvas'),d=c.getContext('2d').getImageData(0,0,480,680).data,best=null;
   for(let heavy of [false,true]){let rgb=heavy?[255,206,131]:[209,230,255],hit=(x,y)=>{if(x<0||x>=480||y<0||y>=680)return false;let p=(y*480+x)*4;return Math.abs(d[p]-rgb[0])+Math.abs(d[p+1]-rgb[1])+Math.abs(d[p+2]-rgb[2])<14};
    for(let y=319;y<=550;y+=2)for(let x=20;x<=410;x++){if(!hit(x,y))continue;let right=-1;for(let j=60;j<=65;j++)if(hit(x+j,y)){right=x+j;break}if(right<0)continue;
     let cx=Math.round((x+right)/2);for(let cy=y-7;cy<=y+7;cy+=2){if(cy<340||cy>530)continue;let score=0;for(let k=0;k<24;k++){let t=k*Math.PI/12;for(let rad=30;rad<=33;rad++)if(hit(Math.round(cx+rad*Math.cos(t)),Math.round(cy+rad*Math.sin(t)))){score++;break}}
      if(!best||score>best.score)best={x:cx,y:cy,heavy,score};
     }
    }
   }return best;
  });A.ok(q&&q.score>=17,'visible partner ring not located: '+JSON.stringify(q));return q;
 }
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});await page.goto(url);await l('#cards .card').first().waitFor();
  await page.evaluate(()=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let i=0;i<5;i++)r.odyssey.maps.rescue[i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
  await l('#open-odyssey').click();await l('[data-world="rescue"]').click();await l('[data-scenario="6"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="expert"]').click();
  let now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+1000));await l('#overlayButtons button').first().click({force:true});await advance(350);
  A.equal(await hud('救回'),'0/8');A.equal(await hud('稳绳'),'1.2s');A.ok(await btn('hold').isDisabled());
  const layout=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('#controls button')].every(e=>{let r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}),overflow:[...document.querySelectorAll('#hud .stat')].filter(e=>{let b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e.querySelector('strong'));let x=r.getBoundingClientRect();return x.right>b.right+1||x.left<b.left-1}).length}));A.ok(layout.doc<=layout.w+1&&layout.controls&&layout.overflow===0,JSON.stringify(layout));
  if(shot)await page.screenshot({path:dir+'/aim.png',animations:'disabled'});
  let heavy=0,holdUsed=false;
  for(let n=0;n<8;n++){
   A.equal(await hud('救回'),n+'/8');A.equal(await hud('稳绳'),'1.2s');let p=await buddy();
   if(p.heavy)heavy++;if((await btn('power').textContent()=== '重绳')!==p.heavy)await action('power');
   if(n===0){
    await aim(p.x+(p.x>240?-115:115));await advance(1000);await action('rope');await advance(650);await action('hold');await advance(350);
    A.equal(await btn('hold').textContent(),'继续');A.ok(parseFloat(await hud('稳绳'))<1.2&&parseFloat(await hud('稳绳'))>0);holdUsed=true;
    if(shot)await page.screenshot({path:dir+'/hold.png',animations:'disabled'});
   }else{
    // A few deliberate aiming corrections before descent, so a light or
    // heavy rope is never granted an automatic horizontal alignment.
    for(let i=0;i<9;i++){p=await buddy();await aim(p.x);await advance(300)}
    await action('rope');await advance(300);
   }
   let carrying=false;
   for(let k=0;k<45;k++){
    if(await l('.campaign-result').count()){carrying=true;break}
    if(await hud('救回')!==(n+'/8')){carrying=true;break}
    if(await btn('rope').isDisabled()){carrying=true;break}
    p=await buddy();await aim(p.x);await advance(300);
   }
   A.ok(carrying,'partner never caught: '+n);
   for(let k=0;k<25&&!(await l('.campaign-result').count())&&await hud('救回')===n+'/8';k++)await advance(300);
   if(n<7){A.equal(await hud('救回'),(n+1)+'/8');A.equal(await hud('容错'),'4')}
  }
  A.ok(holdUsed);A.equal(heavy,3);await l('.campaign-result:not(.fail)').waitFor({timeout:5000});
  A.equal(await result('救援'),'8');let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.rescue[5]);A.equal(saved.clears,1);A.equal(saved.stars,3);A.ok(saved.best>=1200);
  A.deepEqual(errors,[]);A.deepEqual(failed,[]);
  if(shot)await page.screenshot({path:dir+'/result.png',animations:'disabled'});
  await page.clock.resume();await page.reload();await l('#cards .card').first().waitFor();A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.rescue[5].best),saved.best);
  console.log('PASS',viewport.width,offline?'network-blocked offline':'source','8 actual partner rescues,',heavy,'heavy partners, finite rope hold, expert',saved.best);
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{
 let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);
 if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}
}finally{await b.close()}
let c=createCanvas(390*3,844),ctx=c.getContext('2d');for(let [i,k] of ['aim','hold','result'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-rescue-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

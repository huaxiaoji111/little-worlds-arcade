'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas'),D=require('../test-dream.cjs'),C=require('../test-constellation.cjs');
const keys=['auction','clockwork','dockyard','flood','echo'],dir='build-output/synergy-browser';fs.mkdirSync(dir,{recursive:true});
function route(k,s){let x=D.build(k,s,'normal'),g=x.g,out=[],ptr=g.pointer.bind(g),action=g.action.bind(g);g.pointer=(t,x,y,id)=>{if(t==='down')out.push(['tap',{x,y}]);ptr(t,x,y,id)};g.action=a=>{out.push(['act',a]);action(a)};D.solve(x);return out}
function melody(s){let x=C.run('echo',s-1,'normal'),g=x.g,out=[];while(!g.done){for(let i=0;i<600&&g.phase==='preview';i++)g.update(.05);A.equal(g.phase,'respond');let notes=g.notes.slice();if(g.transform==='reverse'||g.transform==='both')notes.reverse();notes=notes.map(n=>n===4?'rest':'n'+(n+g.shift)%4);out.push(notes);for(let a of notes)g.action(a)}A.ok(x.result.ok);return out}
async function run(b,url,viewport,offline=false){let page=await b.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600}),l=s=>page.locator(s),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const tap=async q=>{await l('#canvas').scrollIntoViewIfNeeded();let box=await l('#canvas').boundingBox(),s=Math.min(box.width/480,box.height/680),x=box.x+(box.width-480*s)/2+q.x*s,y=box.y+(box.height-680*s)/2+q.y*s;if(viewport.width<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)};
 const act=async a=>l('#controls [data-action="'+a+'"]:enabled').click({timeout:10000});
 const capture=async n=>{if(viewport.width===390&&!offline)await page.screenshot({path:dir+'/'+n+'.png'})};
 async function enter(k,s){await l('#open-odyssey').click();await l('[data-world="'+k+'"]').click();await l('[data-scenario="'+s+'"]:enabled').click();A.equal(await l('#difficulty-picker [data-difficulty]').count(),3);await l('[data-difficulty="normal"]').click();await l('#overlayButtons button').first().click();await l('#contract-hud').waitFor();A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
 async function settle(k,s){await l('.campaign-result:not(.fail)').waitFor({timeout:12000});let r=await page.evaluate(([k,s])=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps[k][s-1],[k,s]);A.ok(r.clears>=1);await l('#back').click();await l('#close-odyssey').click()}
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await l('#cards .card').first().waitFor();await page.evaluate(keys=>{let r=JSON.parse(localStorage.getItem('little-worlds-v1'));for(let k of keys)for(let i=0;i<5;i++)r.odyssey.maps[k][i].stars=2;localStorage.setItem('little-worlds-v1',JSON.stringify(r))},keys);await page.reload();
  for(let k of keys.slice(0,4)){
   await enter(k,6);
   if(k==='auction'){await act('catalog');A.ok(await l('#controls [data-action=buy]').isDisabled());await capture('catalog');await act('catalog')}
   await capture(k);let n=0;for(let [type,v]of route(k,6)){if(await l('.campaign-result').count())break;if(type==='act')await act(v);else await tap(v);if(++n===5)await capture(k+'-active')}
   await settle(k,6);console.log('PASS',viewport.width,offline?'offline':'source',k,n,'public inputs');
  }
  await enter('echo',4);await capture('echo');
  for(let [j,notes]of melody(4).entries()){
   await l('#controls [data-action=rest]:enabled').waitFor({timeout:16000});
   for(let a of notes)await act(a);
   if(j===0)await capture('echo-active')
  }
  await settle('echo',4);A.deepEqual(errors,[]);A.deepEqual(failed,[]);console.log('PASS',viewport.width,offline?'offline':'source','echo transformed notes and actual rest-key clear');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}finally{await b.close()}
 let c=createCanvas(390*3,844*2),ctx=c.getContext('2d');for(let [i,k]of ['catalog','auction','clockwork-active','dockyard-active','flood-active','echo'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i%3*390,Math.floor(i/3)*844,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-synergy-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

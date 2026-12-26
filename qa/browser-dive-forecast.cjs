'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas');
require('../dist/tide-core');const T=TideCity,{diveStep}=require('./tide-policy.cjs');
const dir='build-output/dive-forecast-browser';fs.mkdirSync(dir,{recursive:true});for(let k of ['start','risk','result'])fs.rmSync(dir+'/'+k+'.png',{force:true});
async function run(b,url,viewport,offline=false){
 const mobile=viewport.width<600,page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile}),l=s=>page.locator(s),errors=[],failed=[],shot=viewport.width===390&&!offline;
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 const opEl=(op,val='')=>l('#tide-body [data-td="'+op+'"][data-val=\''+val+'\']');
 const click=async q=>{A.ok(await q.isEnabled());if(mobile)await q.tap({force:true,timeout:5000});else await q.click({force:true,timeout:5000})};
 const act=(op,val='')=>click(opEl(op,val));
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).tidecity);
 const label=f=>'若结束轮 · 体力 '+f.hpAfter+' · 气息 '+f.airAfter+(f.lost?' · 无法存活':'');
 try{
  if(offline)await page.route('**/*',r=>/^(file:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);await l('#cards .card').first().waitFor();await click(l('#tide-banner [data-td="open"][data-val="dive"]'));await l('#tide-body input[data-td-seed=dive]').fill('1');await act('start');
  let s=T.diveCreate({region:'library',mode:'normal',seed:1,who:'panda'}),rounds=0,risky=0,shield=0,steps=0,selected=0;
  A.equal((await saved()).active.dive.spec.seed,1);
  const layout=await page.evaluate(()=>{let e=document.querySelector('#tide-body'),r=document.querySelector('.td-round-preview').getBoundingClientRect(),b=e.getBoundingClientRect();return {fits:e.scrollWidth<=e.clientWidth+1&&r.left>=b.left&&r.right<=b.right+1,w:innerWidth}});A.ok(layout.fits,JSON.stringify(layout));
  if(shot){await l('.td-round-preview').scrollIntoViewIfNeeded();await page.screenshot({path:dir+'/start.png'})}
  for(let i=0;i<500&&!['won','lost'].includes(s.phase);i++){
   let a=diveStep(s);if(s.phase==='explore'){
    let f=T.diveForecast(s),preview=l('.td-round-preview');A.match(await preview.innerText(),new RegExp('体力 '+f.hpAfter+'（损失 '+f.damage+'） · 气息 '+f.airAfter));A.match(await preview.innerText(),new RegExp('预告伤害 '+f.incoming+' · 护盾吸收 '+f.absorbed));rounds++;if(f.damage){risky++;if(shot&&!fs.existsSync(dir+'/risk.png')){await preview.scrollIntoViewIfNeeded();await page.screenshot({path:dir+'/risk.png'})}}if(f.absorbed)shield++;
    if(a[0]==='move'||a[0]==='hit'){let n=a[0]==='move'?a[1]:T.alive(s).find(q=>q.uid===a[1]).cell;await act('cell',String(n));console.log('DIVE_ACTIONS',JSON.stringify(await page.evaluate(()=>({buttons:[...document.querySelectorAll('#tide-body [data-td="act"]')].map(e=>({v:e.dataset.val,disabled:e.disabled,text:e.textContent})),saved:JSON.parse(localStorage.getItem('little-worlds-v1')).tidecity.active.dive.spec})))));A.equal((await saved()).active.dive.log.length,steps,'selecting a tile must not act');selected++}
    if(a[0]==='end'){
     await act('end');if(s.board.ap){A.ok((await l('.mn-confirm').innerText()).includes(label(f)));A.equal((await saved()).active.dive.log.length,steps);await act('confirm')}
    }else{
     let btn=opEl('act',JSON.stringify(a)),q=T.diveForecast(s,a);if(q){console.log('DIVE_CHECK',JSON.stringify({a,q,text:await btn.textContent(),html:await btn.evaluate(e=>e.outerHTML)}));A.equal(await btn.locator('.td-action-preview').textContent(),label(q));}await click(btn);
    }
   }else await act('act',JSON.stringify(a));
   A.ok(T.diveApply(s,a));steps++;
   if(!['won','lost'].includes(s.phase)){let active=(await saved()).active.dive;A.equal(active.log.length,steps);A.deepEqual(active.log.at(-1),a)}
  }
  A.equal(s.phase,'won');A.ok(risky>0&&shield>0&&selected>100);let r=(await saved()).dive.library.normal;A.equal(r.wins,1);A.equal(r.stars,T.diveStars(s));A.equal(r.best,s.score);A.deepEqual(errors,[]);A.deepEqual(failed,[]);
  if(shot){A.ok(fs.existsSync(dir+'/risk.png'));await page.screenshot({path:dir+'/result.png'})}
  await page.reload();await l('#cards .card').first().waitFor();A.equal((await saved()).dive.library.normal.best,r.best);
  console.log('PASS',viewport.width,offline?'network-blocked offline':'source',steps,'actual actions;',rounds,'round previews;',risky,'damage cases;',shield,'shield absorption;',r.stars,'stars');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});try{
 let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,url,v);
 if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(x=>x.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}
}finally{await b.close()}
let c=createCanvas(390*3,844),ctx=c.getContext('2d');for(let [i,k] of ['start','risk','result'].entries())ctx.drawImage(await loadImage(dir+'/'+k+'.png'),i*390,0,390,844);fs.writeFileSync('build-output/LittleWorlds-16.0-dive-forecast-browser.jpg',c.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});

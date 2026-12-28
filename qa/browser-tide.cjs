'use strict';
const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
global.window=global;require('../dist/tide-core');const T=TideCity,{diveStep,raceStep}=require('./tide-policy.cjs');
const shots=process.env.TIDE_SHOTS||'build-output/v16-previews';fs.mkdirSync(shots,{recursive:true});
async function run(page,url,v,offline=false,full=false){
 let errors=[],bad=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
 if(offline)await page.route('**/*',r=>{let u=r.request().url();if(u.startsWith('file:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort()});
 await page.goto(url);const loc=s=>page.locator(s);await loc('#cards .card').first().waitFor();A.equal(await page.title(),'微光游乐场 16.0');A.equal(await loc('#cards .card').count(),84);A.equal(await loc('#world-quick button').count(),6);
 const b=(op,val)=>loc('#tide-body [data-td="'+op+'"]'+(val===undefined?'':'[data-val='+JSON.stringify(String(val))+']')+':enabled').first(),
 tap=async(op,val)=>{let q=b(op,val);A.ok(await q.count(),op+' '+val+' missing/enabled');await q.click()}, act=a=>tap('act',JSON.stringify(a)),
 open=async k=>{await loc('#tide-banner [data-td="open"][data-val="'+k+'"]').click();await loc('#tide-dialog').waitFor()},
 saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).tidecity),seed=async(k,n)=>loc('[data-td-seed="'+k+'"]').fill(String(n)),
 shot=async n=>{if(full){await loc('#tide-body').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(shots,n+'.png'),animations:'disabled'})}},
 overflow=async()=>{let d=await loc('#tide-body').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth}));A.ok(d.sw<=d.w+2,'dialog overflow '+JSON.stringify(d))};
 await open('dive');A.equal(await loc('#tide-body .mn-region').count(),6);A.equal(await loc('#tide-body .mn-region:disabled').count(),5);await overflow();await shot('01-select');
 A.ok(await loc('#tide-body .mn-hero').evaluate((e,off)=>getComputedStyle(e).backgroundImage.includes(off?'data:image/webp;base64,':'tide-hero.webp'),offline));
 await seed('dive',1);await tap('start');let r=await saved(),s=T.replay('dive',r.active.dive);A.equal(s.spec.seed,1);A.equal(await loc('.td-cell').count(),36);await overflow();await shot('02-dive');
 async function diveClick(s){let a=diveStep(s);if(a[0]==='end'){await tap('end');if(s.board.ap)await tap('confirm')}else{if(a[0]==='move')await tap('cell',a[1]);if(a[0]==='hit')await tap('cell',T.alive(s).find(q=>q.uid===a[1]).cell);await act(a)}}
 await diveClick(s);r=await saved();let active=JSON.stringify(r.active.dive);await loc('#close-tide').click();await page.reload();await open('dive');let refreshed=(await saved()).active.dive;A.deepEqual({spec:refreshed.spec,log:refreshed.log},{spec:JSON.parse(active).spec,log:JSON.parse(active).log});
 if(full){let captured=false;for(let i=0;i<500;i++){r=await saved();if(!r.active.dive)break;s=T.replay('dive',r.active.dive);if(s.floor===1&&s.phase==='reward'&&!captured){await shot('03-reward');captured=true}await diveClick(s)}r=await saved();A.equal(r.active.dive,null);A.ok(r.dive.library.normal.wins);A.ok(captured);await shot('04-dive-clear');await tap('dismiss')}
 else{await tap('abandon');await tap('cancel');A.ok((await saved()).active.dive);await tap('abandon');await tap('confirm');A.equal((await saved()).active.dive,null)}
 await tap('tab','race');await seed('race',1);await tap('start');r=await saved();s=T.replay('race',r.active.race);A.equal(await loc('.td-sector').count(),6);await overflow();await shot('05-race');
 while((r=await saved()).active.race){s=T.replay('race',r.active.race);let a=raceStep(s);await tap('lane',a[1]);await act(a)}
 A.ok(r.race.library.normal.wins);await tap('dismiss');
 await tap('tab','clock');await tap('chapter',1);s=T.replay('clock',(await saved()).active.clock);A.equal(await loc('.td-clock-cell').count(),16);await overflow();
 const riskJump=loc('[data-td="clock-risk"]'), riskFrame=loc('#td-clock-forecast-frame'), riskState=loc('#td-clock-forecast-state');
 A.equal(await riskJump.count(),0);
 await act(['add','W']);await act(['add','P']);
 let beforeJump=(await saved()).active.clock;
 await tap('clock-risk');
 A.equal(await riskFrame.inputValue(),'2');
 A.match(await riskState.textContent(),/预览步骤 2.*P.*碰撞/);
 A.deepEqual((await saved()).active.clock,beforeJump);
 await act(['remove',1]);await act(['remove',0]);
 A.equal(await riskJump.count(),0);
 for(let remaining=s.budget+1;remaining>0;){
  await act(['add','W']);const i=(await loc('.td-instruction').count())-1,count=Math.min(remaining,4);
  if(count>1)await act(['count',i,count]);
  remaining-=count;
 }
 beforeJump=(await saved()).active.clock;
 await tap('clock-risk');
 A.equal(await riskFrame.inputValue(),String(s.budget+1));
 A.match(await riskState.textContent(),/W.*超出步数/);
 A.deepEqual((await saved()).active.clock,beforeJump);
 await tap('reset');await tap('confirm');
 A.equal(await riskJump.count(),0);
 A.equal(T.replay('clock',(await saved()).active.clock).attempts,0);
 await overflow();
 for(let [i,q] of s.witness.entries()){await act(['add',q.cmd]);for(let c=2;c<=q.count;c++)await act(['count',i,c])}
 await shot('06-clock');await tap('run');r=await saved();A.equal(r.active.clock,null);A.equal(r.chapters[0].stars,3);A.equal(await loc('#td-trace-board').count(),1);await tap('next');A.match(await loc('#td-trace-status').textContent(),/步骤 1/);await loc('#td-trace').evaluate(e=>{e.value=e.max;e.dispatchEvent(new Event('input',{bubbles:true}))});await tap('dismiss');
 A.equal(await loc('[data-td="mode"]').count(),3);A.equal(await loc('[data-td="size"]').count(),0);await tap('mode','expert');await seed('clock',123);await tap('free');A.equal(await loc('.td-clock-cell').count(),49);await overflow();await act(['add','F']);await act(['hint']);await tap('reset');await tap('cancel');A.equal(T.replay('clock',(await saved()).active.clock).hints,1);await tap('abandon');await tap('confirm');A.equal((await saved()).active.clock,null);
 await tap('tab','base');A.ok((await saved()).points>=5);await overflow();await shot('07-base');await tap('upgrade','suit');A.equal((await saved()).up.suit,1);await loc('#close-tide').click();A.deepEqual(errors,[]);A.deepEqual(bad,[]);A.deepEqual(external,[]);
 console.log('PASS actual '+(offline?'offline ':'')+'16.0 browser '+v.width+'×'+v.height+', '+(full?'complete six-floor dive':'dive reload and abandon')+', complete race, clock collision and budget navigation + replay, free board, upgrades, no missing art or overflow');
}
(async()=>{let browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let [i,v] of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}].entries()){let p=await browser.newPage({viewport:v,hasTouch:v.width<600,isMobile:v.width<600});await run(p,url,v,false,i===0);await p.close()}let file=fs.readdirSync('build-output').find(x=>x.includes('16.0')&&x.endsWith('网页版.html'));A.ok(file);let v={width:390,height:844},p=await browser.newPage({viewport:v});await run(p,pathToFileURL(path.resolve('build-output',file)).href,v,true,false);await p.close()}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

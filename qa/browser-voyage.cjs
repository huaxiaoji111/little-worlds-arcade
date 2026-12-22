'use strict';
// Real browser tests: navigate the actual buttons and use only saved state to plan valid inputs.
const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
global.window=global;require('../dist/voyage-core');require('../dist/harbor-core');require('../dist/atlas-lab');
const V=SkyVoyage,H=StarHarbor,L=AtlasLab,{nextVoyage,harborStep}=require('./voyage-policy.cjs');
let shotDir=process.env.VOYAGE_SHOTS||'build-output/v14-previews';
fs.mkdirSync(shotDir,{recursive:true});
async function run(page,url,viewport,offline=false,full=false){
 let errors=[],bad=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
 if(offline)await page.route('**/*',r=>{let u=r.request().url();if(u.startsWith('file:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort()});
 await page.goto(url);await page.locator('#cards .card').first().waitFor();A.equal(await page.title(),'微光游乐场 '+(process.env.ARCADE_VERSION||'15.0'));A.equal(await page.locator('#cards .card').count(),84);
 const loc=s=>page.locator(s),b=(op,val)=>loc('#voyage-body [data-vq="'+op+'"]'+(val===undefined?'':'[data-val="'+String(val)+'"]')+(op==='lset'?':enabled':'')).first(),open=async t=>{await loc('#voyage-banner [data-vq="open"][data-val="'+t+'"]').click();await loc('#voyage-dialog').waitFor()},saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1'))),tap=async(op,val)=>{let q=b(op,val);A.ok(await q.isEnabled(),op+' '+val+' unavailable');await q.click()},shot=async name=>{if(full)await page.screenshot({path:path.join(shotDir,name+'.png'),animations:'disabled'})};
 const overflow=async()=>{let d=await loc('#voyage-body').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth}));A.ok(d.sw<=d.w+2,'dialog overflow '+JSON.stringify(d))};
 await open('voyage');A.equal(await loc('.vq-region').count(),6);A.equal(await loc('.vq-region:disabled').count(),5);A.equal(await loc('.vq-crew .vq-pick').count(),6);await overflow();await shot('01-atlas');
 A.ok(await loc('.vq-hero').evaluate((e,off)=>getComputedStyle(e).backgroundImage.includes(off?'data:image/webp;base64,':'voyage-hero.webp'),offline));
 await tap('start');let r=await saved();A.equal(r.skyvoyage.active.log.length,0);let spec=r.skyvoyage.active.spec;A.equal(spec.route,'dawn');await overflow();await shot('02-route');
 // A first real battle, including target/cost checks, then reload mid-run.
 let s=V.replay(r.skyvoyage.active),fight=s.map[0].find(x=>x.kind==='fight');await tap('node',fight.id);await loc('.vq-hand .vq-card').first().waitFor();await overflow();await shot('03-battle');
 async function vClick(a,s){if(a[0]==='node')await tap('node',a[1]);else if(a[0]==='card'){let c=V.CARD[s.fight.hand[a[1]].id];if(s.fight.enemies.some(e=>e.id===a[2]&&e.hp>0))await tap('target',a[2]);if(['move','moveblock','movehit'].includes(c.type))await tap('lane',a[3]);await tap('card',a[1]);await tap('playcard')}else if(a[0]==='end')await tap('endturn');else if(a[0]==='reward')await tap('reward',a[1]);else if(a[0]==='event')await tap(['dig','rotate','steer','trim'].includes(a[1])?a[1]:'event',['dig','rotate','steer','trim'].includes(a[1])?a[2]:a[1]);else throw Error('unsupported '+a)}
 s=V.replay((await saved()).skyvoyage.active);let a=nextVoyage(s);await vClick(a,s);r=await saved();let active=JSON.stringify(r.skyvoyage.active);await loc('#close-voyage').click();await page.reload();await open('voyage');A.equal(JSON.stringify((await saved()).skyvoyage.active),active);
 if(full){
  // Complete a real eight-stop route using legal controls, not direct state changes.
  for(let i=0;i<400;i++){r=await saved();if(!r.skyvoyage.active)break;s=V.replay(r.skyvoyage.active);a=nextVoyage(s);await vClick(a,s)}
  r=await saved();A.equal(r.skyvoyage.active,null);A.ok(r.skyvoyage.routes.dawn.normal.wins>0,'actual route win');A.ok(r.skyvoyage.collection.length>=1);await shot('04-result');
 }else{
  await tap('abandon','voyage');await tap('cancel');A.ok((await saved()).skyvoyage.active);await tap('abandon','voyage');await tap('confirm');A.equal((await saved()).skyvoyage.active,null);
 }
 await tap('tab','harbor');A.equal(await loc('.vq-region').count(),6);await tap('hstart');let hs=H.replay((await saved()).starharbor.active);A.equal(hs.day,1);await overflow();await shot('05-harbor');
 async function hClick(a){if(a[0]==='end'){await tap('hend');if(await b('confirm').count())await tap('confirm')}else await tap('ha',a.join(':'))}
 if(full){for(let i=0;i<100;i++){r=await saved();if(!r.starharbor.active)break;hs=H.replay(r.starharbor.active);await hClick(harborStep(hs))}
 r=await saved();A.equal(r.starharbor.active,null);A.ok(r.starharbor.records.dawn.normal.wins>0,'actual harbor win')}
 else {await hClick(['gather',0]);A.equal((await saved()).starharbor.active.log.length,1);await tap('hend');await tap('cancel');A.equal(H.replay((await saved()).starharbor.active).day,1);await tap('abandon','harbor');await tap('confirm')}
 await tap('tab','lab');const games=full?L.GAMES.map(x=>x.id):offline?['stained']:['beacons','schedule'];
 for(let game of games){await tap('lab',game);await tap('lstart',1);let st=L.replay((await saved()).atlaslab.active),p=st.p;
  await overflow();await shot('06-'+game);
  await tap('la','submit');A.ok((await saved()).atlaslab.active,'empty board cannot qualify');
  const acts=L.witnessActions(p);
  for(let a of acts){let [op,i,j,k]=a;if(game==='beacons')await tap('lset',i);if(game==='balance'){await tap('item',i);await tap('assign',j)}if(game==='stained'){await tap('palette',j);await tap('paint',i)}if(game==='schedule'){await tap('item',i);await tap('place',j+':'+k)}}
  await tap('la','submit');let z=await saved();A.equal(z.atlaslab.active,null);A.ok(z.atlaslab.chapters[game][0].stars>=2,'actual lab completion '+game);await tap('dismiss')
 }
 await tap('tab','dock');A.equal(await loc('.vq-dock .vq-item').count(),4);await shot('07-dock');
 await tap('tab','museum');A.equal(await loc('.vq-collection .vq-relic').count(),18);await overflow();await shot('08-museum');await loc('#close-voyage').click();
 A.deepEqual(errors,[]);A.deepEqual(bad,[]);A.deepEqual(external,[]);
 console.log('PASS actual '+(offline?'offline ':'')+'14.0 browser '+viewport.width+'×'+viewport.height+(full?' complete 8-stop voyage, 8-day harbor, four lab controls':' navigation, combat, state reload, cancellation, two lab controls')+', art and no overflow');
}
(async()=>{let browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});try{
 let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/';for(let [i,viewport] of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}].entries()){
  let page=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600});await run(page,url,viewport,false,i===0);await page.close()
 }
 let file=fs.readdirSync('build-output').find(x=>x.includes(process.env.ARCADE_VERSION||'15.0')&&x.endsWith('网页版.html'));A.ok(file,'missing offline file');let viewport={width:390,height:844},page=await browser.newPage({viewport});await run(page,pathToFileURL(path.resolve('build-output',file)).href,viewport,true,false);await page.close()
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

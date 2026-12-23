'use strict';
const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
async function run(browser,url,viewport,offline){
 const mobile=viewport.width<600,page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));const l=s=>page.locator(s),click=async(s)=>l(s).click();
 if(offline)await page.route('**/*',r=>/^file:|^data:/.test(r.request().url())?r.continue():r.abort());
 try{
 await page.goto(url);await l('#cards .card').first().waitFor();A.equal(await l('#cards .card').count(),84);
 await page.evaluate(()=>{let r=ArcadeOdyssey.init(ArcadeProgress.init({},ArcadeCatalog));for(let j=0;j<5;j++)r.odyssey.maps.nonogram[j]={stars:2,clears:1,best:1000,tries:1};r.stats.garden.difficulty='normal';r.stats.nonogram.difficulty='normal';localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
 async function start(k,i){await click('#open-odyssey');await click('[data-world="'+k+'"]');await click('[data-scenario="'+i+'"]');await click('[data-difficulty="normal"]');await click('#overlayButtons button:first-child')}
 await start('garden',1);A.ok(await l('#contract-hud').isVisible());A.match(await l('#contract-hud').textContent(),/独立修渠/);
 const board=await page.evaluate(()=>{let g=ArcadeCore.gardenLevel(1,undefined,'normal',ArcadeOdyssey.scenario('garden',1));return g.base.map((_,j)=>ArcadeCore.correctTurns(g,j))});
 for(let j=0;j<board.length;j++)for(let n=0;n<board[j];n++){if(await l('.campaign-result').count())break;await l('.garden-board .tile').nth(j).click()}
 await l('.campaign-result').waitFor();A.equal(await l('.campaign-result.fail').count(),0);A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.garden[0].contracts),3);
 A.match(await l('#overlayStats').textContent(),/专精徽章/);await click('#back');A.match(await l('.stage-card').first().textContent(),/专精 2\/2/);await click('#close-odyssey');
 await page.reload();await click('#open-odyssey');await click('[data-world="garden"]');A.match(await l('.stage-card').first().textContent(),/专精 2\/2/);await click('#close-odyssey');
 await start('nonogram',6);
 const geometry=await page.evaluate(()=>{let g=new ArcadeNew.nonogram({difficulty:'normal',scenario:ArcadeOdyssey.scenario('nonogram',6),sfx(){},end(){}});return {fill:g.solution.flatMap((v,j)=>v?[Dream.pos(g.grid,j)]:[]),blank:g.solution.flatMap((v,j)=>v?[]:[Dream.pos(g.grid,j)]),markAll:g.markAll}});
 A.ok(geometry.markAll);
 async function tap(p){let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),x=b.x+(b.width-480*s)/2+p.x*s,y=b.y+(b.height-680*s)/2+p.y*s;if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}
 for(let p of geometry.fill)await tap(p);A.equal(await l('.campaign-result').count(),0,'fill alone may not qualify');
 await click('[data-action="cross"]');for(let p of geometry.blank)await tap(p);
 await l('.campaign-result').waitFor();A.equal(await l('.campaign-result.fail').count(),0);
 A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.nonogram[5].stars),2);
 A.deepEqual(errors,[]);
 console.log('PASS',viewport.width+'x'+viewport.height,offline?'offline':'source','garden mastery via actual tile inputs, persisted map badges, nonogram final explicit cross phase');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});try{for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,process.env.ARCADE_URL||'http://localhost:8765/',v,false);if(!process.env.SOURCE_ONLY){let file=fs.readdirSync('build-output').find(x=>x.includes('16.0')&&x.endsWith('网页版.html'));A.ok(file);await run(b,pathToFileURL(path.resolve('build-output',file)).href,{width:390,height:844},true)}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

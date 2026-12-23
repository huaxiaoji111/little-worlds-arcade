'use strict';
const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{solvePublic}=require('./detective-witness-audit.cjs'),{unique}=require('./mosaic-hybrid-audit.cjs'),{Rail}=require('../dist/nova-logic-builder.js'),{plan:railPlan}=require('./rail-duty-audit.cjs');
async function run(browser,url,viewport,offline){
 let mobile=viewport.width<600,page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));let l=s=>page.locator(s),click=async s=>l(s).click();
 if(offline)await page.route('**/*',r=>/^file:|^data:/.test(r.request().url())?r.continue():r.abort());
 try{
 await page.goto(url);await l('#cards .card').first().waitFor();
 await page.evaluate(()=>{let r=ArcadeOdyssey.init(ArcadeProgress.init({},ArcadeCatalog));for(let key of ['detective','mosaic','rail']){r.stats[key].difficulty='normal';for(let j=0;j<5;j++)r.odyssey.maps[key][j]={stars:2,clears:1,best:2000,tries:1}}localStorage.setItem('little-worlds-v1',JSON.stringify(r))});await page.reload();
 async function start(k){await click('#open-odyssey');await click('[data-world="'+k+'"]');await click('[data-scenario="6"]');await click('[data-difficulty="normal"]');await click('#overlayButtons button:first-child')}
 async function tap(x,y){A.ok(await l('#overlay').isHidden(),'only running canvas receives game taps');let b=await l('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),sx=b.x+(b.width-480*s)/2+x*s,sy=b.y+(b.height-680*s)/2+y*s;if(mobile)await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy)}
 function screenshotName(name){return 'build-output/depth-browser/'+name+'-'+viewport.width+(offline?'-offline':'')+'.png'}
 await start('detective');
 // Independent same-seed clone exposes only the public clue texts and visible
 // geometry; no application instance state or outcome is altered.
 let cases=await page.evaluate(()=>{let g=new ArcadeNew.detective({difficulty:'normal',scenario:ArcadeOdyssey.scenario('detective',6),sfx(){},toast(){},end(){}}),out=[];for(let i=0;i<g.nCases;i++){out.push({n:g.n,names:g.names.slice(),rooms:g.rooms.slice(),problem:{groups:g.problem.groups.slice(),clues:g.problem.clues.map(q=>({text:q.text,group:q.group}))},geometry:g.geom()});if(i+1<g.nCases)g.startCase()}return out});
 for(let [i,c] of cases.entries()){let a=solvePublic(c),p=c.geometry;A.equal(a.falseIds.length,2);
  for(let [r,j] of a.s.entries())await tap(p.x+(j+.5)*p.step,p.y+(r+.5)*p.step);
  await l('#controls [data-action="submit"]:disabled').waitFor();
  // Correct positions, but no accusations yet. The submit button must stay disabled.
  let at=0;for(let f of a.falseIds){let goal=Math.floor(f/3);while(at<goal){await tap(428,106);at++}while(at>goal){await tap(52,106);at--}await tap(435,149+(f%3)*36)}
  if(i===0){fs.mkdirSync('build-output/depth-browser',{recursive:true});await page.screenshot({path:screenshotName('detective-witness')})}
  await click('#controls [data-action="submit"]');if(i+1<cases.length)await click('#controls [data-action="next"]');
 }
 await l('.campaign-result').waitFor();A.equal(await l('.campaign-result.fail').count(),0);A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.detective[5].contracts),3);
 await click('#back');await click('#close-odyssey');
 await start('mosaic');
 let cfg=await page.evaluate(()=>{let g=new ArcadeNew.mosaic({difficulty:'normal',scenario:ArcadeOdyssey.scenario('mosaic',6),sfx(){},toast(){},end(){}});return {n:g.n,hints:g.puzzle.hints,geometry:g.geom(),splitCount:g.puzzle.splitCount}});
 A.equal(cfg.splitCount,5);let a=unique(cfg.n,cfg.hints);A.equal(a.count,1);let p=cfg.geometry;
 // Solve from actual visible split counts and runs, using canvas inputs only.
 for(let y=0;y<cfg.n;y++)for(let x=0;x<cfg.n;x++)if(a.grid[y][x])await tap(p.x+(x+.5)*p.step,p.y+(y+.5)*p.step);
 await page.screenshot({path:screenshotName('mosaic-hybrid')});await click('#controls [data-action="submit"]');
 await l('.campaign-result').waitFor();A.equal(await l('.campaign-result.fail').count(),0);A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.mosaic[5].contracts),3);
 await click('#back');await click('#close-odyssey');await start('rail');
 // Construct an independent same-layout rail witness. The live game is controlled
 // solely via real canvas turnout/signal taps and the actual dispatch/tick buttons.
 let rail=new Rail({scenario:{stage:6},difficulty:'normal',sfx(){},toast(){},end(){}}),{paths,due,arrival}=railPlan(rail),captured=false;
 async function mode(w){if(rail.tool===w)return;await click('#controls [data-action="mode"]');rail.action('mode')}
 async function signal(a,value){if(rail.signals[a.col][a.lane]===value)return;await mode('signal');await tap(...rail.node(a.col,a.lane));A.ok(rail.signal(a.col,a.lane,value))}
 async function route(a){await signal(a,true);await mode('switch');let dst=paths[a.id][a.col+1],guard=0;while(rail.edges[a.col][a.lane][rail.sw[a.col][a.lane]]!==dst){A.ok(guard++<3);await tap(...rail.node(a.col,a.lane));A.ok(rail.setSwitch(a.col,a.lane))}}
 for(let i=1;i<=arrival;i++){if(due[rail.queued]===i){await click('#controls [data-action="dispatch"]');A.ok(rail.dispatch())}
  for(let a of rail.active){if(a.pending){if(!captured){await page.screenshot({path:screenshotName('rail-inspection')});captured=true}await signal(a,false)}else await route(a)}
  await click('#controls [data-action="tick"]');A.ok(rail.tick());
 }
 A.equal(rail.delivered,7);await l('.campaign-result').waitFor();A.equal(await l('.campaign-result.fail').count(),0);A.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps.rail[5].contracts),3);A.deepEqual(errors,[]);
 console.log('PASS',viewport.width+'x'+viewport.height,offline?'offline':'source','late detective accusations, hybrid mosaic, rail inspections through real screen input; 6 mastery medals');
 }finally{await page.close()}
}
(async()=>{let b=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});try{for(let v of [{width:390,height:844},{width:360,height:640},{width:1280,height:900}])await run(b,process.env.ARCADE_URL||'http://127.0.0.1:8765/',v,false);if(!process.env.SOURCE_ONLY){let f=fs.readdirSync('build-output').find(s=>s.includes('16.0')&&s.endsWith('网页版.html'));A.ok(f);await run(b,pathToFileURL(path.resolve('build-output',f)).href,{width:390,height:844},true)}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

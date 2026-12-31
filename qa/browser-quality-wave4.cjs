'use strict';
// Real Chromium, real pointer/touch/buttons, complete all rewritten final chapters.
const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const keys=['constella','lantern','cargo','weave','bridges','sudoku','slide','maze','gridpower','convoy','observatory','habitat'];
async function run(page,url,viewport,offline=false,mode='normal'){
 let errors=[],bad=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
 if(offline)await page.route('**/*',r=>{let u=r.request().url();if(u.startsWith('file:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort()});
 const loc=s=>page.locator(s);await page.goto(url);await loc('#cards .card').first().waitFor();A.equal(await loc('#cards .card').count(),84);
 // Test-only save fixture unlocks final chapters; no source or production player save is changed.
 await page.evaluate(keys=>{let r=ArcadeOdyssey.init(ArcadeProgress.init(JSON.parse(localStorage.getItem('little-worlds-v1')||'{}'),ArcadeCatalog));for(let k of keys){for(let i=0;i<5;i++)r.odyssey.maps[k][i]={stars:2,best:1200,tries:1,clears:1};r.stats[k].mastery=100}localStorage.setItem('little-worlds-v1',JSON.stringify(r))},keys);await page.reload();
 const act=async a=>{let b=loc('#controls [data-action="'+a+'"]:enabled');/* Canvas actions update controls on the next throttled render. */ await b.waitFor({state:'visible',timeout:3000}).catch(async e=>{console.error('Missing enabled action',a,'controls:',await loc('#controls').textContent());throw e});A.equal(await b.count(),1,'missing action '+a);await b.click({timeout:3000})};
 const tap=async p=>{let b=await loc('#canvas').boundingBox(),s=Math.min(b.width/480,b.height/680),x=b.x+(b.width-480*s)/2+p.x*s,y=b.y+(b.height-680*s)/2+p.y*s;if(viewport.width<600&&!offline)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)};
 const fit=async()=>{let d=await page.evaluate(()=>({iw:innerWidth,ih:innerHeight,w:document.documentElement.scrollWidth,c:document.querySelector('#controls').getBoundingClientRect().toJSON(),stage:document.querySelector('#stage').getBoundingClientRect().toJSON()}));A.ok(d.w<=d.iw+1&&d.c.bottom<=d.ih+2&&d.stage.height>120,'layout '+JSON.stringify(d))};
 for(let id of keys){
  await loc('#open-odyssey').click();await loc('#map-filter').selectOption('all');await loc('.world-card[data-world="'+id+'"]').click();await loc('[data-scenario="6"]:enabled').click();await loc('[data-difficulty="'+mode+'"]:enabled').click();await loc('#overlayButtons button').first().click();await fit();
  const plan=await page.evaluate(({id,mode})=>{let g=new ArcadeNew[id]({difficulty:mode,scenario:ArcadeOdyssey.scenario(id,6),sfx(){},end(){}}),out=[];
   const P=p=>out.push(['tap',p]),B=a=>out.push(['act',a]),mid=j=>{let [a,b]=g.edges[j],p=g.pos(a),q=g.pos(b);return {x:(p.x+q.x)/2,y:(p.y+q.y)/2}};
   if(id==='constella')g.path.forEach(n=>P(g.points[n]));
   if(id==='lantern')ConstellationPuzzle.lightsSolve(g.board,g.w,g.diagonal,g.locked).forEach(n=>P(g.pos(n)));
   if(id==='cargo')g.solution.forEach(d=>B('m'+d));
   if(id==='weave')for(let [t,j,d] of g.scramble.slice().reverse()){let s=320/g.w;P({x:t==='r'?(d===1?52:428):80+(j+.5)*s,y:t==='r'?258+(j+.5)*s:(d===1?240:594)})}
   if(id==='bridges')for(let j=0;j<g.edges.length;j++)for(let n=g.links[j];n<g.solution[j];n++)P(mid(j));
   if(id==='sudoku'){let j=g.given.indexOf(0);P(g.pos(j));B('notes');P({x:25+430/g.w*.5,y:576});B('undo');B('notes');for(let j=0;j<g.board.length;j++)if(!g.given[j]){P(g.pos(j));P({x:25+430/g.w*(g.solution[j]-.5),y:576})}}
   if(id==='slide'||id==='maze')for(let d of g.solution)B('d'+d);
   if(id==='gridpower'){for(let j of g.solution)P(mid(j));B('submit')}
   if(id==='convoy'){B('forecast');for(let a of g.best.path)B('p'+a)}
   if(id==='observatory'){let sel=0;for(let j of g.best.path){if(j<0)B('wait');else{while(sel!==j){B('next');sel=(sel+1)%g.events.length}B('observe')}}}
   if(id==='habitat'){for(let j=0;j<g.solution.length;j++)if(g.solution[j]>=0){B('a'+g.solution[j]);P(g.pos(j))}B('submit')}
   return out
  },{id,mode});
  A.ok(plan.length>0);let interventions=0;
  for(let [type,v] of plan){if(await loc('.campaign-result').count())break;if(type==='tap')await tap(v);else await act(v);interventions++}
  await loc('.campaign-result').waitFor({timeout:6000}).catch(async e=>{console.error(id,'HUD:',await loc('#hud').textContent(),'overlay:',await loc('#overlayTitle').textContent());throw e});A.equal(await loc('.campaign-result.fail').count(),0,id+' final chapter failure');A.ok(interventions);
  let saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('little-worlds-v1')).odyssey.maps[id][5].stars,id);A.ok(saved>=(mode==='expert'?3:2),id+' stars');
  await loc('#back').click();await loc('#close-odyssey').click();console.log('PASS',viewport.width+'x'+viewport.height,offline?'offline':mode,id,interventions+' actual inputs')
 }
 A.deepEqual(errors,[]);A.deepEqual(bad,[]);A.deepEqual(external,[]);
}
(async()=>{let browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});try{let url=process.env.ARCADE_URL||'http://127.0.0.1:8765/',views=[{width:390,height:844},{width:360,height:640},{width:1280,height:900}];if(process.env.WAVE4_FAST)views=views.slice(0,1);for(let v of views){let p=await browser.newPage({viewport:v,hasTouch:v.width<600,isMobile:v.width<600});await run(p,url,v,false,v.width===390?'expert':'normal');await p.close()}if(!process.env.WAVE4_FAST){let file=fs.readdirSync('build-output').find(x=>x.includes('16.0')&&x.endsWith('网页版.html'));A.ok(file);let v=views[0],p=await browser.newPage({viewport:v});await run(p,pathToFileURL(path.resolve('build-output',file)).href,v,true,'normal');await p.close()}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

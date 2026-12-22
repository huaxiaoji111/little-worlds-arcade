'use strict';
global.window=global;const A=require('node:assert/strict'),fs=require('node:fs');
global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};for(const src of [...fs.readFileSync('dist/index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]).filter(x=>x!=='app.js'))require('./dist/'+src);
const V=SkyVoyage,H=StarHarbor,L=AtlasLab,{simulateVoyage,simulateHarbor,stormPlan}=require('./qa/voyage-policy.cjs');
const range=n=>Array.from({length:n},(_,i)=>i),modes=Object.keys(V.MODES),stress=process.argv.includes('--stress'),N=stress?120:20,labCount=stress?600:60,clone=x=>JSON.parse(JSON.stringify(x));
function fresh(){let r=ArcadeOdyssey.init(ArcadeProgress.init({forge:987,reef:550,garden:4},ArcadeCatalog));return L.init(H.init(V.init(StarForge.init(r))))}
function invariant(s){A.ok(s.hull>=0&&s.hull<=s.maxHull&&s.supply>=0&&s.supply<=30&&s.coins>=0&&s.coins<=999&&s.deck.length<=V.LIMIT_DECK);A.ok(s.step>=0&&s.step<=V.STOPS);if(s.fight){let f=s.fight;A.ok(f.energy>=0&&f.energy<=5&&f.hand.length<=8&&f.block>=0&&f.block<=35&&f.zero<=2);A.ok(f.enemies.every(e=>e.hp>=0&&e.hp<=e.maxHp&&e.intent.lanes.every(j=>j>=0&&j<=2)));let all=[...f.hand,...f.draw,...f.discard,...f.exhaust];A.equal(new Set(all.map(c=>c.uid)).size,s.deck.length);A.equal(all.length,s.deck.length)}}
let vStats={},caseCount=0,events=new Map(),cards=new Set();
for(let q of V.ROUTES)for(let mode of modes){
 let stats={runs:0,won:0,steps:0,upgradedWon:0};for(let i=0;i<N;i++){let spec={route:q.id,mode,crew:V.CREW[i%6].id,seed:V.hash('voyage-test:'+i),mods:{},forge:0,daily:''};let {state:s,log}=simulateVoyage(spec,'smart');A.ok(['won','lost'].includes(s.phase),q.id+' unfinished');A.ok(log.length<=V.MAX_LOG);let r=V.initialize(spec);for(let a of log){if(a[0]==='card')cards.add(r.fight.hand[a[1]].id);if(a[0]==='node'){let k=r.map[r.step].find(x=>x.id===a[1]).kind;events.set(k,(events.get(k)||0)+1)}A.ok(V.apply(r,a));invariant(r)}A.deepEqual(r,s);A.deepEqual(V.replay({spec,log}),s);stats.runs++;stats.won+=s.won;stats.steps+=s.step;caseCount++;
 if(mode==='expert'){let t=simulateVoyage({...spec,mods:{hull:3,cargo:3,chart:3,lens:2},forge:2},'smart').state;stats.upgradedWon+=t.won;caseCount++}}
 A.ok(stats.won>0||mode==='expert'&&stats.upgradedWon>0,q.id+' '+mode);if(mode==='normal')A.ok(stats.won/N>=.80,q.id+' normal under .8');vStats[q.id+':'+mode]=stats;
}
console.log('PASS '+caseCount+' full voyage simulations on 6 regions/3 difficulties/6 crew incl. upgraded expert; deterministic card and resource state');
console.log('Voyage balance '+JSON.stringify(vStats));
A.ok(cards.size>=14);for(let k of ['fight','boss','survey','storm','salvage','port'])A.ok(events.has(k),k);
for(let seed=0;seed<(stress?1800:150);seed++){
 let s=V.initialize({route:V.ROUTES[seed%6].id,mode:'normal',crew:'fox',seed,mods:{}});for(let i=0;i<8;i++){s.step=i;s.phase='map';s.hull=s.maxHull;s.supply=30;s.visited=[];for(let node of s.map[i].filter(n=>n.kind==='survey'||n.kind==='storm'||n.kind==='salvage')){
  let t=clone(s);A.ok(V.apply(t,['node',node.id]));let e=t.event;if(e.kind==='survey'){let path=V.surveySolve(e.board,e.goal);A.ok(path&&path.length<=e.limit);for(let x of path)A.ok(V.apply(t,['event','rotate',x]));A.equal(t.step,i+1)}if(e.kind==='storm'){let path=stormPlan(e);A.ok(path&&path.length===3);for(let x of path)A.ok(V.apply(t,['event','steer',x]));A.equal(t.step,i+1);A.equal(t.hull,t.maxHull)}if(e.kind==='salvage'){let j=e.cells.indexOf('trap');A.ok(V.apply(t,['event','dig',j]));A.equal(t.hull,t.maxHull-5);A.ok(!V.apply(t,['event','dig',j]));}
 }}
}
console.log('PASS '+(stress?1800:150)+' map seeds with survey solutions, safe storm routes, salvage trap and repeated-action checks');
let harborStats={},harborRuns=0;for(let q of H.SCENARIOS)for(let mode of modes){let n=0,won=0,main=0,extra=0;for(let i=0;i<N;i++){
 let spec={scenario:q.id,mode,seed:V.hash('harbor-test:'+i)},a=simulateHarbor(spec);A.ok(a.state.phase==='won'||a.state.phase==='lost');let s=H.initialize(spec);for(let op of a.log){A.ok(H.apply(s,op));A.ok(s.fuel>=0&&s.cash>=0&&s.moves>=0&&H.capacity(s)<=H.MAX_STOCK&&s.stock.every(x=>x>=0));A.equal(new Set(s.delivered).size,s.delivered.length)}A.deepEqual(s,a.state);A.deepEqual(H.replay({spec,log:a.log}),s);n++;won+=s.won;main+=H.result(s).main;extra+=s.optional;harborRuns++}
 A.ok(won>0,q.id+':'+mode);if(mode!=='expert')A.ok(won/N>=.96);harborStats[q.id+':'+mode]={runs:n,won,main,extra};
}
console.log('PASS '+harborRuns+' eight-day harbor campaigns and contract timing, warehouse, fuel, loss, bonus score determinism');
console.log('Harbor balance '+JSON.stringify(harborStats));
let labs=0;for(let q of L.GAMES){
 for(let i=0;i<labCount+6;i++){
  let spec=i<6?L.chapter(q.id,i+1):{game:q.id,stage:0,seed:V.hash('lab:'+i)};let s=L.initialise(spec),a=L.witnessActions(s.p);if(q.id==='stained')A.equal(L.solveStained(s.p.size,s.p.rows,s.p.cols,s.p.fixed).length,1);
  for(let x of a)A.ok(L.act(s,x),q.id+' rejected '+JSON.stringify(x));A.ok(L.isSolved(s));A.ok(L.act(s,['submit']));A.equal(s.phase,'won');A.deepEqual(L.replay({spec,log:[...a,['submit']]}),s);labs++;
 }
}
console.log('PASS '+labs+' independent atlas puzzles (24 official chapters), witnessed solutions and unique two-color stained glass puzzles');
let r=fresh();A.equal(r.forge,987);A.ok(!V.begin(r,'eclipse','normal','fox'));A.ok(V.begin(r,'dawn','normal','fox','',1));A.ok(!V.begin(r,'dawn','normal','fox'));let run=r.skyvoyage.active,s=V.replay(run);let action=simulateVoyage(run.spec).log;A.ok(!V.action(r,['node',999]));A.equal(run.log.length,0);
for(let a of action){A.ok(V.action(r,a));if(r.skyvoyage.active&&r.skyvoyage.active.log.length===10)A.deepEqual(V.normalize(r.skyvoyage),r.skyvoyage)}A.equal(r.skyvoyage.active,null);A.ok(r.skyvoyage.routes.dawn.normal.wins);A.ok(V.unlock(r.skyvoyage,'storm'));A.ok(r.skyvoyage.collection.length>=1);let before=r.skyvoyage.points;A.equal(V.action(r,['reward','repair']),null);A.equal(r.skyvoyage.points,before);
let daily='2026-12-21';A.ok(V.begin(r,'dawn','normal','fox',daily));A.deepEqual(r.skyvoyage.active.spec,V.dailySpec(daily));A.equal(r.skyvoyage.active.spec.forge,0);let dailyLog=simulateVoyage(r.skyvoyage.active.spec).log;
for(let a of dailyLog)A.ok(V.action(r,a));let dailyPoints=r.skyvoyage.points;A.ok(V.begin(r,'dawn','normal','fox',daily));for(let a of dailyLog)A.ok(V.action(r,a));A.equal(r.skyvoyage.points,dailyPoints);
r.starharbor.points=20;r.atlaslab.points=20;A.ok(V.upgradeRecord(r,'cargo'));A.ok(V.upgradeRecord(r,'lens'));A.equal(r.starharbor.points,11);A.equal(r.atlaslab.points,5);A.ok(V.begin(r,'storm','normal','fox','',42));A.ok(!V.upgradeRecord(r,'cargo'));A.equal(r.skyvoyage.active.spec.mods.cargo,1);
A.ok(H.begin(r,'dawn','casual',1));let hs=r.starharbor.active.spec,hl=simulateHarbor(hs).log;for(let a of hl)A.ok(H.action(r,a));A.ok(H.unlock(r.starharbor,'storm'));A.ok(r.starharbor.records.dawn.casual.wins);A.equal(H.action(r,['end']),null);
A.ok(L.begin(r,'stained',1));let ls=L.replay(r.atlaslab.active),la=L.witnessActions(ls.p);for(let a of la)A.ok(L.action(r,a));let res=L.action(r,['submit']);A.equal(res.result.stars,3);A.equal(r.atlaslab.chapters.stained[0].stars,3);let lp=r.atlaslab.points;A.ok(L.begin(r,'stained',1));for(let a of la)A.ok(L.action(r,a));A.ok(L.action(r,['submit']));A.equal(r.atlaslab.points,lp);
A.ok(H.begin(r,'storm','normal',123));A.ok(H.action(r,['gather',0]));A.ok(L.begin(r,'schedule',1));let labstate=L.replay(r.atlaslab.active),lact=L.witnessActions(labstate.p)[0];A.ok(L.action(r,lact));let vfirst=V.replay(r.skyvoyage.active).map[0][0];A.ok(V.action(r,['node',vfirst.id]));
let store={getItem(){return null}},actual=ArcadeBackup.decode(ArcadeBackup.encode(r,store),ArcadeCatalog,ArcadeProgress,ArcadeOdyssey).record;
A.equal(actual.forge,987);A.equal(actual.reef,550);for(let k of ['skyvoyage','starharbor','atlaslab','starforge'])A.deepEqual(actual[k],r[k],k+' active and historical save');
for(let [key,normalize] of [['skyvoyage',V.normalize],['starharbor',H.normalize],['atlaslab',L.normalize]]){let bad=clone(r[key]);bad.active.log.push(['cheat',999999]);A.equal(normalize(bad).active,null);bad=clone(r[key]);bad.active.log=new Array(1000).fill(['end']);A.equal(normalize(bad).active,null)}
A.ok(V.abandon(r));A.ok(H.abandon(r));A.ok(L.abandon(r));A.equal(r.skyvoyage.active,null);A.equal(r.starharbor.active,null);A.equal(r.atlaslab.active,null);
console.log('PASS old forge and reef scores, all 3 independent active saves, backup round-trip, invalid log rejection, migration, daily and first-clear reward idempotence, cross-mode upgrades');
let results={voyageFullSimulations:caseCount,voyageBalance:vStats,mapSeedChecks:stress?1800:150,harborFullSimulations:harborRuns,harborBalance:harborStats,atlasPuzzleWitnesses:labs,atlasOfficialChapters:24,backup:'passed'};
if(process.env.VOYAGE_REPORT)fs.writeFileSync(process.env.VOYAGE_REPORT,JSON.stringify(results,null,2));

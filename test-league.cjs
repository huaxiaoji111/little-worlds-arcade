'use strict';
const A=require('node:assert/strict');const {build,solve}=require('./test-dream.cjs');
const L=ArcadeLeague,P=ArcadeProgress,O=ArcadeOdyssey,M=ArcadeCatalog,B=ArcadeBackup;
let r=L.init(O.init(P.init({},M))),today='2026-12-21';let seq=L.week(today);
A.equal(seq.length,7);A.equal(new Set(seq.map(x=>x.seed)).size,7);A.ok(seq.every(c=>c.mode==='normal'&&c.stage>=1&&c.stage<=6));
A.equal(L.challenge('2026-02-30'),null);A.equal(L.challenge('__proto__'),null);A.ok(!L.allowed('2026-12-14',today));A.ok(!L.allowed('2026-12-22',today));A.ok(!L.begin(r,{...seq[0],seed:999},today));
let old=JSON.stringify(r.stats),star=O.stats(r),xp=r.profile.xp,coin=r.profile.coins;
for(let c of seq){let a=build(c.game,c.stage,'normal',undefined,c),b=build(c.game,c.stage,'normal',undefined,c);A.equal(a.g.selecting,false);A.equal(a.g.level,c.stage-1);A.equal(a.g.random(),b.g.random(),'seed must be reproducible'); // do not consume the games under test
 a=build(c.game,c.stage,'normal',undefined,c);b=build(c.game,c.stage,'normal',undefined,c);
 A.ok(L.begin(r,c,today));let s=solve(a);A.equal(s,solve(b),'same seeded actions yield same points');
 let bonus=L.complete(r,c,s,true,today);A.ok(bonus.league.passed);A.equal(bonus.xp,85);A.equal(bonus.coins,55);
 A.ok(L.begin(r,c,today));A.equal(L.complete(r,c,s,true,today).coins,0);
 A.equal(L.row(r,c.date).attempts,2);A.ok(L.row(r,c.date).claimed);
}
A.deepEqual(O.stats(r),star);A.equal(JSON.stringify(r.stats),old);A.equal(r.profile.xp,xp+7*85);A.equal(r.profile.coins,coin+7*55);
A.deepEqual(L.summary(r,today),{won:7,streak:7,best:Math.max(...seq.map(c=>L.row(r,c.date).best))});
let text=B.encode(r,{getItem(){return null}}),restore=B.decode(text,M,P,O).record;A.deepEqual(restore.league,r.league);
A.equal(L.complete(restore,seq[0],seq[0].goal+100,true,today).coins,0);A.ok(ArcadeMilestones.find(x=>x.id==='league7').test(restore));
let migration=JSON.parse(text);migration.edition=9;delete migration.record.league;restore=B.decode(JSON.stringify(migration),M,P,O).record;A.deepEqual(restore.league,{});
A.ok(L.begin(restore,seq[0],today));A.equal(L.complete(restore,seq[0],seq[0].goal+500,false,today).coins,0);A.ok(!L.row(restore,seq[0].date).won);
// Regression: the fixed December 21 daily's last filled index is already a given.
 // All outstanding real fill inputs settle exactly on the final actionable cell.
{
 let a=build('nonogram',seq[0].stage,'normal',undefined,seq[0]),g=a.g,full=g.solution.flatMap((v,j)=>v?[j]:[]),route=full.filter(j=>!g.givens.has(j));
 A.ok(g.givens.has(full.at(-1)),'fixture exercises a trailing locked cell');
 A.ok(route.length>0);
 route.forEach((j,i)=>{A.ok(!g.done,'must not tap after settlement');let p=Dream.pos(g.grid,j);g.pointer('down',p.x,p.y,1);g.pointer('up',p.x,p.y,1);A.equal(g.done,i===route.length-1)});
 A.equal(a.result.length,1);A.equal(a.result[0][4].campaignQualified,true);A.ok(a.result[0][0]>=seq[0].goal);
}
let seen=new Set();for(let j=0;j<72;j++){let d=new Date(Date.UTC(2026,11,21+j)).toISOString().slice(0,10),c=L.challenge(d);seen.add(c.game+':'+c.stage);solve(build(c.game,c.stage,'normal',undefined,c))}A.equal(seen.size,72);
console.log('PASS 72 deterministic daily game/stage pairs; seven-day archive, isolated records, one-time rewards, migration and backup');

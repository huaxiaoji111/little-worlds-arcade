'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};global.document={getElementById(){return null}};
for(let [,p] of fs.readFileSync('dist/index.html','utf8').matchAll(/<script src="([^"]+)"/g))if(p!=='app.js')require('./dist/'+p);
const Q=QualityContracts,O=ArcadeOdyssey,P=ArcadeProgress,
 D=require('./test-dream.cjs'),T=require('./test-promenade.cjs'),C=require('./test-constellation.cjs'),H=require('./test-horizon.cjs');
const {route}=require('./test-mastery-complete.cjs');
const modes=['casual','normal','expert'];let checked=0,negatives=[];
function prove(k,fn){fn();negatives.push(k)}
const dream=(k,s=6)=>D.build(k,s,'expert').g, con=(k,s=6)=>C.run(k,s-1,'expert').g, hor=(k,s=6)=>H.run(k,s-1,'expert').g;
prove('nonogram',()=>{let g=dream('nonogram');A.ok(g.markAll);for(let i=0;i<g.solution.length;i++)if(g.solution[i])g.set(i,1);A.equal(g.done,false);A.ok(g.correct<g.board.length);for(let i of g.seals)g.set(i,2);A.equal(g.done,true);A.ok(g.seals.size>0)});
prove('domino',()=>{let g=dream('domino'),[a,b]=[...g.closed][0].split(':').map(Number);g.click(a);g.click(b);A.equal(g.paired,0);g.command('reset');[a,b]=g.solution[0];g.click(a);g.click(b);A.equal(g.paired,2)});
prove('flood',()=>{let g=dream('flood'),k=g.solution[0],old=g.ink[k],b=g.board.slice();g.choose(k);A.equal(g.ink[k],old-1);g.command('undo');A.deepEqual(g.board,b);A.equal(g.ink[k],old);g.ink[k]=0;g.choose(k);A.deepEqual(g.board,b)});
prove('crown',()=>{let g=dream('crown');let x=-1,y=-1;for(let a=0;a<g.n*g.n;a++)for(let b=a+1;b<g.n*g.n;b++){if(g.district[a]===g.district[b]&&a%g.n!==b%g.n&&Math.floor(a/g.n)!==Math.floor(b/g.n)&&Math.abs(a%g.n-b%g.n)!==Math.abs(Math.floor(a/g.n)-Math.floor(b/g.n))&&!g.blocked.has(a)&&!g.blocked.has(b)){x=a;y=b;break}}A.ok(x>=0);g.choose(x);g.choose(y);A.ok(g.bad.has(x)&&g.bad.has(y));});
prove('rotation',()=>{let g=dream('rotation'),j=g.dry.findIndex(Boolean);g.slots=g.plan[0].slice();A.equal(g.valid,true);g.slots[j]=3;A.equal(g.valid,false);g.slots=g.plan[0].slice();g.command('harvest');A.equal(g.season,1)});
prove('auction',()=>{let g=dream('auction');A.ok(g.reserve>0&&g.rareNeed>0&&g.catNeed.some(n=>n>1));g.money=g.current.price-1;let i=g.index;g.choose(true);A.equal(g.index,i);g.money=g.fund;D.solvers.auction(g);A.ok(g.done&&g.money>=g.reserve)});
prove('clockwork',()=>{let g=dream('clockwork');A.ok(g.maintenance.length&&g.links.length);let p=g.maintenance[0];g.place(Math.floor(p/g.h),p%g.h);A.equal(g.count,0);D.solvers.clockwork(g);A.equal(g.count,g.n)});
prove('dockyard',()=>{let g=dream('dockyard'),i=g.cargo.findIndex(c=>c.seal);g.pick=i;let q=g.cargo[i];g.place((q.ship+1)%g.m);A.equal(g.loads[i],-1);g.place(q.ship);A.equal(g.loads[i],q.ship)});
prove('archery',()=>{let g=con('archery');if(g.arrowType===g.target.seal)g.action('arrow');let p=g.targetAt(g.time+1);g.pointer('down',p.x,p.y,1);g.action('fire');for(let i=0;i<75&&g.shot;i++)g.update(.02);A.equal(g.hits,0);A.equal(g.missed,1);A.equal(g.bull,0)});
prove('shield',()=>{let g=con('shield'),r=ConstellationAction.RS;g.shieldAngle=0;g.polarity=0;g.meteors=[{r:r+.5,a:0,v:100,kind:1,processed:false}];g.next=99;g.step(.02);A.equal(g.blocked,0);A.equal(g.missed,1)});
prove('curl',()=>{let g=con('curl');g.stoneType=1-g.laneType;g.stone={x:g.target.x,y:g.target.y};g.finishShot();A.equal(g.scorePoints,0);});
prove('aqueduct',()=>{let r=C.run('aqueduct',5,'expert'),g=r.g;A.ok(g.quota.every(n=>n===2));g.day=g.limit-1;g.yield=g.goalYield;g.water=g.cap;g.selected=[false,false,false];g.crop=[0,0,0];g.advance();A.equal(g.done,true);A.equal(r.result.ok,false);});
prove('lander',()=>{let r=H.run('lander',5,'expert'),g=r.g;g.x=g.padX;g.y=g.floor-24-.01;g.vx=0;g.vy=2;g.cleared=false;g.tick(.02);A.equal(r.result.ok,false);});
prove('sling',()=>{let g=hor('sling');g.hit=1;let p=Math.asin(g.target/g.amp);g.phase=g.direction===1?Math.PI-p:p;A.equal(g.ready,false);g.release();A.equal(g.hit,1);A.equal(g.misses,1);});
prove('rain',()=>{let r=H.run('rain',5,'expert'),g=r.g;g.hit=g.need;g.colorsGot=[0,0,0];g.update(.01);A.equal(g.done,false);A.ok(g.quota.some(n=>n>0));});
prove('beacon',()=>{let g=hor('beacon'),q=g.pearlOrder[1];for(let [n,d] of [[q+g.w,0],[q-1,3],[q-g.w,2],[q+1,1]]){if(n>=0&&n<g.w*g.w&&!g.walls.has(n)&&Horizon.adjacent(n,d,g.w)===q){g.posNow=n;g.move(d);A.equal(g.posNow,q);A.ok(g.pearls.has(q));return}}throw Error('no reachable neighbor')});
prove('thread',()=>{let g=dream('thread');if(g.pulse===g.requiredPulse)g.command('pulse');g.setAim(g.solutionAngle);g.round=g.launchAt;g.fire();g.tick(1.2);A.equal(g.hits,0);A.equal(g.misses,1)});
prove('orbitfall',()=>{let g=dream('orbitfall');g.go(0);A.equal(g.lane,0);g.go(2);A.equal(g.lane,0);g.shiftCD=0;g.go(2);A.equal(g.lane,0);g.go(1);A.equal(g.lane,1)});
prove('windrace',()=>{let g=dream('windrace'),q=g.goalPoint;g.x=q.x;g.y=q.y;g.trim=1-q.trim;let old=g.index;g.tick(.001);A.equal(g.index,old);g.trim=q.trim;g.tick(.001);A.equal(g.index,old+1)});
prove('rescue',()=>{let g=dream('rescue');g.saved=1;g.spawn();A.ok(g.buddy.heavy);g.buddy.x=g.x;g.buddy.v=0;g.buddy.y=400;g.rope=243;g.lower=true;g.powerRope=0;g.tick(.001);A.equal(g.carrying,false);g.powerRope=1;g.tick(.001);A.equal(g.carrying,true)});
A.equal(negatives.length,20);
// Each contract must distinguish observed performance from missing telemetry, and persist only on valid wins.
// These deliberately extreme fixtures exercise the reward predicate; they are NOT gameplay win witnesses.
const good={
 contracts:100,hp:100,maxHp:100,maxHP:100,maxhp:100,recipes:100,commissions:100,pearls:100,player:{hp:100},hintsUsed:0,overPar:0,maxCombo:100,reacts:100,chains:100,preciseTotal:100,gold:100,served:100,waste:0,health:100,food:100,water:100,bestChain:100,runeHits:100,accuracy:()=>1,strays:0,totalHints:0,totalWrong:0,alive:a=>a,heroes:Array.from({length:3},()=>({hp:100,maxHP:100})),crystals:100,level:{n:100},falls:0,cash:1000,limit:100,turn:0,hits:0,gained:100,strikes:100,clock:100,totalBlock:100,fail:0,skips:0,precise:100,incidents:0,undos:0,wrong:0,collisions:0,fuel:100,rGoals:0,cfg:{hp:100},turnLimit:100,turns:0,day:0
};
for(let k of Q.keys)for(let s=1;s<=6;s++){
 let sample={...good,...(k==='air'?{strikes:0}:{})};if(Q.keys.indexOf(k)>=49){sample=route(k,s,'normal').g}else if(Q.keys.indexOf(k)>=25){let suite=DreamSpec[k]?D:T,x=suite.build(k,s,'normal');suite.solve(x);sample=x.g}let rows=Q.inspect(k,s,sample);A.equal(rows.length,2,k);A.ok(rows.every(x=>x.met),k+': '+JSON.stringify(rows));A.ok(Q.inspect(k,s,null).every(x=>!x.met));
 let row={stars:2};A.deepEqual(Q.award(row,k,s,sample,false,'normal'),[]);A.deepEqual(Q.award(row,k,s,sample,true,'casual'),[]);A.deepEqual(Q.award(row,k,s,{},true,'normal'),[]);A.equal(Q.award(row,k,s,sample,true,'normal').length,2);A.equal(row.contracts,3);A.equal(Q.award(row,k,s,sample,true,'expert').length,0);checked+=2;
 // Modern runtime is queried directly in each difficulty, plus sentinel fixtures for separate legacy frames.
 for(let difficulty of modes){
  let Klass=k==='reef'?ArcadeGames.Reef:k==='train'?ArcadeGames.Train:ArcadeNew[k];if(!Klass||ArcadeCatalog[k].legacy||k==='garden')continue;
  let engine=new Klass({difficulty,scenario:O.scenario(k,s),sfx(){},toast(){},tone(){},end(){}});let actual=Q.inspect(k,s,engine);A.equal(actual.length,2);for(let q of actual)A.ok(q.actual===null||Number.isFinite(q.actual),k);
 }
}
A.equal(Q.keys.length,84);A.equal(checked,1008);
// Real Odyssey persistence and migration — no medals on failure or casual; no repeat or impossible malformed mask.
let record=O.init(P.init({},ArcadeCatalog)),sc=O.scenario('detective',1),score=sc.goal,base=()=>({finished:[],xp:0,coins:0,qual:true});
let result=O.complete(record,'detective',sc,score,'normal','2026-12-22',base(),{campaignQualified:true,contractState:{totalHints:0,totalWrong:0}});
A.equal(record.odyssey.maps.detective[0].contracts,3);A.ok(result.finished.some(x=>x.includes('专精徽章')));
let round=O.init(P.init(JSON.parse(JSON.stringify(record)),ArcadeCatalog));A.equal(round.odyssey.maps.detective[0].contracts,3);round.odyssey.maps.detective[1].contracts=9;round=O.init(round);A.equal(round.odyssey.maps.detective[1].contracts,undefined);
const report={scope:{games:84,chapters:504,priorCoreReworks:39,newCoreReworks:20,originalWorldsWithOptionalMastery:84,masteryChapters:504,masteryObjectives:checked},negativeMechanicsTests:negatives,limitation:'Contract boundary fixtures demonstrate reward logic, not all objective combinations are proven attainable. Scripted wins and render checks do not replace human playtests.'};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/quality-full-v16.json',JSON.stringify(report,null,2)+'\n');
console.log('PASS 20 distinct rule-negative checks; 84 worlds / 504 chapters / 1008 mastery reward predicates, idempotence, migration and runtime telemetry checks.');

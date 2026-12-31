'use strict';
// Inventory ALL 84 games. Structural differences are screening evidence, not proof of human fun.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};global.document={getElementById(){return null}};
const scripts=[...fs.readFileSync('dist/index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(q=>q[1]);for(let p of scripts.filter(q=>q!=='app.js'))require('./dist/'+p);
const O=ArcadeOdyssey,M=ArcadeCatalog,rows=[],mode=['casual','normal','expert'],ignored=new Set(['api','def','meta','scenario','challenge','goal','mode','diff','level','art','scene','sprites','fx','visualR','random','freeSeed','practice','league','selecting','id','accent','time','message','messageTime','keys','help','options','difficulty','done','score']);
function stable(x){let seen=new Set;return JSON.stringify(x,(k,v)=>{if(typeof v==='function'||v instanceof Image)return undefined;if(v instanceof Set)return [...v];if(v instanceof Map)return [...v];if(v&&typeof v==='object'){if(seen.has(v))return '[shared]';seen.add(v)}return v})}
function state(g){return Object.fromEntries(Object.keys(g).filter(k=>!ignored.has(k)).sort().map(k=>[k,stable(g[k])]).filter(q=>q[1]!==undefined))}
function diff(a,b){return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k])}
function instantiate(key,stage,difficulty,practice){let old=Math.random;Math.random=ArcadeCore.rng(1739);try{let C=key==='reef'?ArcadeGames.Reef:key==='train'?ArcadeGames.Train:ArcadeNew[key];if(key==='garden')return ArcadeCore.gardenLevel(stage,1739,difficulty,{stage});return new C({difficulty,scenario:practice?null:O.scenario(key,stage),practice,sfx(){},tone(){},toast(){},end(){}})}finally{Math.random=old}}
let seedPractice=0,inspected=0,configs=0;
for(let k of O.KEYS){let meta=M[k],entries=Array.from({length:6},(_,i)=>O.scenario(k,i+1)),row={game:k,title:meta.title,edition:meta.edition||'legacy/base',category:meta.category,chapters:entries.map(q=>({stage:q.stage,name:q.name,goal:q.goal,desc:q.desc})),mechanicsReworked:Object.hasOwn(PromenadeSpec,k)||Object.hasOwn(FrontierSpec,k)||['inn','museum','market','echo','balance','constella','lantern','cargo','weave','bridges','sudoku','slide','maze','gridpower','convoy','observatory','habitat'].includes(k),inspection:meta.legacy?'legacy-isolated: existing legacy-specific tests':'runtime',transitions:[],difficulty:[]};A.equal(entries.length,6);A.ok(entries.every(q=>q.goal>0&&q.desc&&q.name));
 if(!meta.legacy){inspected++;let last;for(let stage=1;stage<=6;stage++){let states=mode.map(m=>state(instantiate(k,stage,m)));configs+=3;if(last)row.transitions.push({from:stage-1,to:stage,changedFields:diff(last,states[1])});last=states[1];row.difficulty.push({stage,casualToNormal:diff(states[0],states[1]),normalToExpert:diff(states[1],states[2])})}
  if(ArcadeNew[k]?.prototype instanceof Frontier.Game){let seed=345229,k1=instantiate(k,4,'normal',{stage:4,seed}),k2=instantiate(k,4,'normal',{stage:4,seed});A.equal(k1.level,3);A.equal(k1.selecting,false);A.equal(k1.freeSeed,seed);A.deepEqual(state(k1),state(k2),k+' deterministic practice retry');let free=new ArcadeNew[k]({difficulty:'normal',sfx(){},end(){}}),before=free.freeSeed;A.ok(free.selecting);free.action('newseed');A.notEqual(free.freeSeed,before);seedPractice++}
 }
 rows.push(row)
}
A.equal(rows.length,84);A.equal(seedPractice,59);A.equal(configs,82*18);
const report={scope:'84 games, 504 chapter descriptors, 1476 runtime configurations for 82 non-legacy games; 2 legacy engines use dedicated tests. Field differences do not imply different mechanics or human difficulty.',deepRework:rows.filter(r=>r.mechanicsReworked).map(r=>r.game),practiceReplay:seedPractice,inspected,configs,reviewQueue:rows.filter(r=>!r.mechanicsReworked).map(r=>({game:r.game,title:r.title,reason:r.inspection==='runtime'?'Requires manual mechanics and non-oracle difficulty review':'Review isolated legacy engine'})),games:rows};
if(process.env.QUALITY_REPORT)fs.writeFileSync(process.env.QUALITY_REPORT,JSON.stringify(report,null,2)+'\n');
console.log('PASS full 84-game / 504-chapter scope audit; '+configs+' runtime configs, '+seedPractice+' seeded practice retry engines; 39 mechanics reworks, 45 still require manual level-design review.');
// Negative mechanics tests — demonstrate real changed decisions, not just stage names.
const {build,solvers,tick}=require('./test-promenade.cjs');
let g=build('luminaries',4,'normal').g,j=[...g.blocked][0],before=g.board.slice();g.choose(j);A.deepEqual(g.board,before);j=[...g.diagonal][0];g.choose(j);A.notDeepEqual(g.board,before);g.command('undo');A.deepEqual(g.board,before);
g=build('crystalpath',5,'normal').g;j=g.solution.findIndex(v=>g.arrows.has(v)&&Dream.neighbors(v,g.w,g.h).some(q=>g.open.has(q)&&q!==g.arrows.get(v)&&!g.solution.slice(0,g.solution.indexOf(v)+1).includes(q)));if(j>=0){for(let q of g.solution.slice(1,j+1))g.choose(q);let v=g.path.at(-1),wrong=Dream.neighbors(v,g.w,g.h).find(q=>g.open.has(q)&&q!==g.arrows.get(v)&&!g.path.includes(q));before=g.path.slice();g.choose(wrong);A.deepEqual(g.path,before);g.choose(g.arrows.get(v));A.equal(g.path.length,before.length+1)}
g=build('inksum',6,'normal').g;j=[...g.fixed][0];before=g.board.slice();g.choose(j);A.deepEqual(g.board,before);A.equal(g.totalClues,2*g.n+2);solvers.inksum(g);A.equal(g.matches,g.totalClues);
g=build('mirrorloom',6,'normal').g;j=[...g.oneWay.keys()][0];g.cursor=j;before=g.board.slice();g.turn(-g.oneWay.get(j));A.deepEqual(g.board,before);g.turn(g.oneWay.get(j));A.notDeepEqual(g.board,before);g.command('undo');A.deepEqual(g.board,before);
g=build('parcels',6,'normal').g;A.equal(g.allowed(0,3,1),false);A.equal(g.allowed(0,1,1),true);A.ok(new Set(g.caps).size>1);
g=build('tideforge',6,'expert').g;A.ok(g.plan.includes(3)&&g.plan.includes(4));A.ok(Math.floor(g.initial[0]/2)<g.target[3]+g.target[4],'base wash-only route cannot meet alloy+crystal targets');
g=build('orchard',6,'normal').g;A.ok(g.marks.size>0&&g.pieces.some(p=>p.mirrored));solvers.orchard(g);A.equal(g.covered,g.open.size);
g=build('banquet',6,'normal').g;A.ok(g.guests.some(q=>q.avoid!==null));solvers.banquet(g);A.equal(g.count,g.n);
g=build('cometcourier',6,'normal').g;A.equal(new Set(g.gates.map(q=>q.kind)).size,4);A.ok(g.gates.some(q=>q.amp>0));A.ok(g.gates.some(q=>q.kind==='wind'));
g=build('moonstone',6,'normal').g;A.equal(g.reefs.length,2);solvers.moonstone(g);A.equal(g.got,g.goalCount);
g=build('leafglider',6,'normal').g;let first=g.targetAngle;g.clock=.5;A.notEqual(g.targetAngle,first);
g=build('sparkfest',6,'expert').g;A.ok(g.protected);A.ok(new Set(g.orbs.map(q=>q.power)).size>1);
console.log('PASS 12 targeted mechanics assertions: forbidden actions cannot advance state, legal witness still works, stage-specific rules active.');

'use strict';
const A=require('node:assert/strict');global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};
for(let f of ['catalog','progress','odyssey','frontier-core','dream-core','dream-puzzles','dream-strategy','dream-action','league','backup'])require('./dist/'+f);
const O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog,D=Dream,keys=Object.keys(DreamSpec),modes=['casual','normal','expert'];
function build(k,stage,mode,seed,league=null){let result=[],api={difficulty:mode,scenario:seed===undefined&&!league?O.scenario(k,stage):null,league,sfx(){},end(...a){result.push(a)}};let g=new ArcadeNew[k](api);if(seed!==undefined){g.freeSeed=seed;g.prepare(stage-1);g.action('begin')}return {g,result,k,stage,mode,seed}}
const tap=(g,x,y)=>g.pointer('down',x,y,1),cell=(g,n)=>{let p=D.pos(g.grid,n);tap(g,p.x,p.y)};
function tick(g,sec,step=.035){for(let t=0;t<sec&&!g.done;){let d=Math.min(step,sec-t);g.update(d);t+=d}}
const solvers={
 nonogram(g){A.equal(DreamPuzzle.solutions(g.n,g.rows,g.cols),1);g.action('fill');for(let n=0;n<g.solution.length;n++)if(g.solution[n]&&!g.board[n]){cell(g,n);g.pointer('up',0,0,1)}if(!g.done&&g.seals){g.action('cross');for(let n of g.seals){cell(g,n);g.pointer('up',0,0,1)}}},
 domino(g){for(let [a,b] of g.solution){cell(g,a);cell(g,b)}},
 flood(g){for(let k of g.solution)g.action('c'+k)},
 crown(g){for(let n of g.solution)if(!g.fixed.includes(n))cell(g,n)},
 rotation(g){for(let s=0;s<g.plan.length;s++){for(let j=0;j<g.n;j++){g.action('crop'+g.plan[s][j]);tap(g,28+(j+.5)*424/g.n,365)}A.ok(g.valid);g.action('harvest')}},
 auction(g){while(!g.done)g.action(g.solution.includes(g.index)?'buy':'pass')},
 clockwork(g){for(let j=0;j<g.jobs.length;j++){tap(g,28+(j%5+.5)*85,455+Math.floor(j/5)*66+30);let q=g.jobs[j];tap(g,72+(q.start+.5)*380/g.h,220+q.m*64+25)}},
 dockyard(g){for(let j=0;j<g.cargo.length;j++){tap(g,28+(j%4+.5)*106,373+Math.floor(j/4)*57+24);tap(g,30+(g.cargo[j].ship+.5)*420/g.m,240)}},
 thread(g){while(!g.done){A.ok(g.round<=g.launchAt,'launch window missed');if(g.pulse!==g.requiredPulse)g.action('pulse');tick(g,g.launchAt-g.round);tap(g,g.cx+190*Math.cos(g.solutionAngle),g.cy+190*Math.sin(g.solutionAngle));g.action('fire');tick(g,g.gates[g.gates.length-1].r/g.speed+.01);if(!g.done)A.ok(g.round<.1,'round must reset')}},
 orbitfall(g){let tries=0;while(!g.done&&tries++<g.target+2){let got=g.got;for(let j=0;j<600&&g.got===got&&!g.done;j++){if(g.lane!==g.gem.lane&&g.shiftCD<=0)g.action('lane'+(g.lane+Math.sign(g.gem.lane-g.lane)));g.update(.035)}}},
 windrace(g){for(let j=0;j<Math.ceil(g.maxTime/.03)&&!g.done;j++){let q=g.goalPoint;if(g.trim!==q.trim)g.action('trim');tap(g,q.x,q.y);g.update(.03)}},
 rescue(g){for(let j=0;j<Math.ceil(g.maxTime/.035)&&!g.done;j++){let b=g.buddy;if(!g.lower&&!g.carrying&&!!g.powerRope!==!!b.heavy)g.action('power');tap(g,D.clamp(b.x+b.v*.30,42,438),270);if(!g.carrying&&!g.lower&&g.rope<1&&Math.abs(g.x-b.x)<12)g.action('rope');g.update(.035)}}
};
function solve(x){try{solvers[x.k](x.g);A.equal(x.result.length,1,'exactly one settlement');A.equal(x.result[0][4].campaignQualified,true,JSON.stringify({k:x.k,stage:x.stage,mode:x.mode,seed:x.seed,score:x.result[0][0],reason:x.result[0][4].reason,stats:x.result[0][3]}));A.ok(x.result[0][0]>=x.g.goal);let score=x.result[0][0];tick(x.g,1);x.g.action('begin');A.equal(x.result.length,1);return score}catch(e){console.error('Failed',x.k,x.stage,x.mode,x.seed, x.g.hud());throw e}}
if(require.main===module){
 let camp=0,free=0;
 for(let k of keys){for(let stage=1;stage<=6;stage++)for(let mode of modes){solve(build(k,stage,mode));camp++}console.log(k,'18 campaigns passed')}
 let seeds=process.argv.includes('--stress')?60:6;
 for(let k of keys){for(let stage=1;stage<=6;stage++)for(let s=0;s<seeds;s++){solve(build(k,stage,modes[s%3],10923+92821*s+317*stage));free++}console.log(k,seeds*6,'free seeds passed')}
 // Regression: rare sparse 4x4 puzzle formerly used all filled cells as locked givens.
 let sparse=build('nonogram',1,'casual',2691735300);A.ok(sparse.g.correct<sparse.g.board.length,'initial puzzle must require a legal action');solve(sparse);
 // Edge/failure and input cancellation.
 let a=build('nonogram',1,'normal');let p=D.pos(a.g.grid,0);a.g.pointer('down',p.x,p.y,9);a.g.pointer('cancel',p.x,p.y,9);let moves=a.g.moves,p2=D.pos(a.g.grid,1);a.g.pointer('move',p2.x,p2.y,9);A.equal(a.g.moves,moves);
 a=build('domino',1,'normal');cell(a.g,0);cell(a.g,a.g.n-1);A.equal(a.g.paired,0);
 a=build('rotation',1,'normal');a.g.action('harvest');A.equal(a.g.season,0);A.equal(a.result.length,0);
 a=build('clockwork',1,'normal');a.g.place(-1,0);A.equal(a.g.count,0);
 a=build('dockyard',1,'normal');let before=a.g.count;a.g.place(-1);A.equal(a.g.count,before);
 a=build('thread',1,'expert');for(let j=0;j<a.g.maxMiss&&!a.g.done;j++){a.g.setAim(a.g.solutionAngle+Math.PI);tick(a.g,a.g.launchAt);a.g.action('fire');tick(a.g,1)}A.equal(a.result[0][4].campaignQualified,false);
 for(let k of ['orbitfall','windrace','rescue']){a=build(k,6,'expert');tick(a.g,a.g.maxTime+1,.1);A.equal(a.result.length,1);A.equal(a.result[0][4].campaignQualified,false)}
 console.log('PASS '+camp+' 10.0 campaign and '+free+' seeded free modes; failure, boundaries and cancellation');
}
module.exports={build,solve,solvers,tick};

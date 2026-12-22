'use strict';
const A=require('node:assert/strict');global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};
for(let f of ['catalog','progress','odyssey','frontier-core','dream-core','promenade-puzzles','promenade-strategy','promenade-action','league','backup'])require('./dist/'+f);
const O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog,D=Dream,S=PromenadeStrategy,keys=Object.keys(PromenadeSpec),modes=['casual','normal','expert'];
function build(k,stage,mode,seed){let result=[],api={difficulty:mode,scenario:seed===undefined?O.scenario(k,stage):null,sfx(){},end(...a){result.push(a)}};let g=new ArcadeNew[k](api);if(seed!==undefined){g.freeSeed=seed;g.prepare(stage-1);g.action('begin')}return {g,result,k,stage,mode,seed}}
const tap=(g,x,y)=>{g.pointer('down',x,y,1);g.pointer('up',x,y,1)},cell=(g,n)=>{let p=D.pos(g.grid,n);tap(g,p.x,p.y)};
function tick(g,sec,step=.033){for(let t=0;t<sec&&!g.done;){let d=Math.min(step,sec-t);g.update(d);t+=d}}
const solvers={
 luminaries(g){for(let j of g.solution)cell(g,j)},
 crystalpath(g){A.ok(g.solution.every((v,j)=>j===0||D.neighbors(g.solution[j-1],g.w,g.h).includes(v)));for(let j of g.solution.slice(1))cell(g,j)},
 inksum(g){for(let j=0;j<g.solution.length;j++)if(g.solution[j]&&!g.fixed.has(j))cell(g,j)},
 mirrorloom(g){for(let [j,d] of g.solution){cell(g,j);g.action(d===1?'cw':'ccw')}},
 parcels(g){let choose=j=>tap(g,28+(j+.5)*424/g.n,300);for(let [a,b] of g.scramble){choose(a);choose(b)}while(!g.done){let a=g.stacks.findIndex(q=>q.at(-1)===g.next);A.ok(a>=0);choose(a);g.action('send')}},
 tideforge(g){for(let j of g.plan)tap(g,210,280+j*56+24)},
 orchard(g){A.equal(g.pieces.reduce((n,p)=>n+p.base.length,0),g.open.size);for(let [j,p] of g.pieces.entries()){tap(g,29+(j%5+.5)*84,439+Math.floor(j/5)*75+35);for(let k=0;k<4&&S.shapeKey(p.shape)!==S.shapeKey(p.sol);k++)g.action('rotate');if(S.shapeKey(p.shape)!==S.shapeKey(p.sol)){g.action('flip');for(let k=0;k<4&&S.shapeKey(p.shape)!==S.shapeKey(p.sol);k++)g.action('rotate')}A.equal(S.shapeKey(p.shape),S.shapeKey(p.sol));cell(g,p.anchor)}},
 banquet(g){for(let [j,q] of g.guests.entries()){let i=q.solution;tap(g,28+(i%4+.5)*106,444+Math.floor(i/4)*75+30);tap(g,28+(j%3+.5)*424/3,153+Math.floor(j/3)*94+42)}},
 cometcourier(g){for(let j=0;j<15000&&!g.done;j++){let q=g.nextGate;A.ok(q);if(q.polarity&&q.polarity!==g.polarity)g.action('polarity');let target=q.base+q.amp*Math.sin((g.time+Math.max(0,q.x-g.x)/g.speed)*1.05+q.phase),up=g.y+g.v*.26>target;g.key(' ',up);g.update(.025)}},
 moonstone(g){while(!g.done){let q=g.solution,x=240+Math.cos(q.angle)*q.power,y=523+Math.sin(q.angle)*q.power;g.pointer('down',240,523,1);g.pointer('move',x,y,1);g.pointer('up',x,y,1);tick(g,1.16)}},
 leafglider(g){for(let j=0;j<12000&&!g.done;j++){let x=240+Math.max(-1.18,Math.min(1.18,g.targetAngle+(g.targetAngle-g.angle)*.65-g.v*.12))*170;tap(g,x,565);g.update(.03)}},
 sparkfest(g){while(!g.done){let r=g.round;for(let j=0;j<600&&g.round===r&&!g.done&&!g.lit;j++){let candidates=g.orbs.map(q=>({q,spread:Math.max(...g.orbs.map(p=>Math.hypot(p.x-q.x,p.y-q.y)))/(g.blast*q.power)})).sort((a,b)=>a.spread-b.spread);let chosen=candidates[0];let safe=!g.protected||Math.min(...g.orbs.map(p=>Math.hypot(p.x-g.protected.x,p.y-g.protected.y)))>g.blast*1.25+15;if(chosen.spread<=.86&&safe)tap(g,chosen.q.x,chosen.q.y);else g.update(.033)}for(let j=0;j<100&&g.round===r&&!g.done;j++)g.update(.033);A.ok(g.round>r||g.done,'round did not reset')}}
};
function solve(x){try{solvers[x.k](x.g);A.equal(x.result.length,1,'exactly one settlement');A.equal(x.result[0][4].campaignQualified,true,JSON.stringify({k:x.k,stage:x.stage,mode:x.mode,seed:x.seed,stats:x.result[0][3],reason:x.result[0][4].reason}));A.ok(x.result[0][0]>=x.g.goal);let score=x.result[0][0];tick(x.g,1);x.g.action('begin');A.equal(x.result.length,1);return score}catch(e){console.error('Failed',x.k,x.stage,x.mode,x.seed,x.g.hud());throw e}}
if(require.main===module){
 let camp=0,free=0;
 for(let k of keys){for(let stage=1;stage<=6;stage++)for(let mode of modes){solve(build(k,stage,mode));camp++}console.log(k,'18 campaigns passed')}
 let seeds=process.argv.includes('--stress')?60:6;
 for(let k of keys){for(let stage=1;stage<=6;stage++)for(let s=0;s<seeds;s++){solve(build(k,stage,modes[s%3],876131+11293*s+733*stage));free++}console.log(k,seeds*6,'free seeds passed')}
 let a=build('luminaries',1,'normal'),base=a.g.board.slice();cell(a.g,0);a.g.action('undo');A.deepEqual(a.g.board,base);A.equal(a.g.moves,0);
 a=build('crystalpath',1,'normal');cell(a.g,a.g.exit);A.deepEqual(a.g.path,[a.g.start]);cell(a.g,a.g.solution[1]);a.g.action('undo');A.deepEqual(a.g.path,[a.g.start]);
 a=build('mirrorloom',3,'normal');base=a.g.board.slice();a.g.action('cw');a.g.action('undo');A.deepEqual(a.g.board,base);
 a=build('parcels',2,'normal');let stock=JSON.stringify(a.g.stacks),k=a.g.stacks.findIndex(s=>s.length&&s.at(-1)!==1);a.g.pick(k);a.g.action('send');A.equal(JSON.stringify(a.g.stacks),stock);
 a=build('tideforge',4,'expert');let b=a.g.stock.slice();a.g.use(2);A.deepEqual(a.g.stock,b);A.equal(a.g.moves,0);
 a=build('orchard',6,'expert');cell(a.g,0);A.ok(a.g.covered<=4);A.ok(a.g.board.every((v,j)=>v<0||a.g.open.has(j)));
 a=build('banquet',4,'normal');let q=a.g.guests[0],d=a.g.dishes.findIndex(d=>!a.g.fits(q,d));a.g.sel=d;a.g.serve(0);A.equal(a.g.count,0);
 a=build('cometcourier',6,'expert');a.g.pointer('down',200,330,5);a.g.pointer('cancel',200,330,5);A.equal(a.g.up,false);tick(a.g,90);A.equal(a.result[0][4].campaignQualified,false);
 a=build('moonstone',6,'expert');a.g.pointer('down',240,523,7);a.g.pointer('cancel',230,445,7);A.equal(a.g.launched,false);while(!a.g.done){a.g.pointer('down',240,523,1);a.g.pointer('up',379,522,1);tick(a.g,1.16)}A.equal(a.result[0][4].campaignQualified,false);
 a=build('sparkfest',6,'expert');tick(a.g,40);A.equal(a.result[0][4].campaignQualified,false);
 // 10.0 migration keeps historical achievements, old daily challenges and old progress.
 let r=O.init(P.init({},M));A.deepEqual(O.nextExpedition(r),{game:'luminaries',stage:1});r.odyssey.maps.luminaries[0].stars=2;A.deepEqual(O.nextExpedition(r),{game:'luminaries',stage:2});
 for(let k of Object.keys(M).slice(0,72)){r.stats[k].completed=1;r.stats[k].mastery=90;r.odyssey.maps[k].forEach(s=>s.stars=3)}let old=JSON.parse(ArcadeBackup.encode(r,{getItem(){return null}}));old.edition=10;
 for(let k of keys){delete old.record.stats[k];delete old.record.odyssey.maps[k];delete old.record[k]}r=ArcadeBackup.decode(JSON.stringify(old),M,P,O).record;
 for(let id of ['all72','od432','all1296','relic216'])A.ok(ArcadeMilestones.find(x=>x.id===id).test(r),id);A.ok(!ArcadeMilestones.find(x=>x.id==='all84').test(r));A.equal(r.odyssey.maps.luminaries[0].stars,0);A.equal(ArcadeLeague.challenge('2026-12-21').game,'nonogram');
 console.log('PASS '+camp+' 11.0 campaign and '+free+' seeded free modes; failure, cancellation, migration and historical milestones');
}
module.exports={build,solve,solvers,tick};

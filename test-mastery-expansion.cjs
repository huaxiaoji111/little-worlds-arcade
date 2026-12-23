'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
require('./dist/quality-contracts.js');const D=require('./test-dream.cjs'),T=require('./test-promenade.cjs'),Q=QualityContracts,O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog;
let routes=[],skills=[],rewardChecks=0;
const modes=['casual','normal','expert'],base=()=>({xp:0,coins:0,qual:true,finished:[]}),date='2026-12-23',newKeys=Q.keys.slice(25,49);
const fresh=()=>O.init(P.init({},M));
function settle(r,x,m=x.mode,pass=true){let sc=O.scenario(x.k,x.stage);O.start(r,x.k,sc,m);return O.complete(r,x.k,sc,x.result[0][0],m,date,base(),{campaignQualified:pass,contractState:x.g})}
for(let k of newKeys)for(let stage=1;stage<=6;stage++){
 let t=DreamSpec[k]?D:T,qualified=[];
 for(let mode of ['normal','expert']){
  let x=t.build(k,stage,mode);t.solve(x);let rows=Q.inspect(k,stage,x.g);
  qualified.push({mode,score:x.result[0][0],rows:rows.map(({actual,target,met,text})=>({actual,target,met,text}))});
  if(mode==='normal'){A.ok(rows.every(q=>q.met));let r=fresh();for(let i=0;i<stage-1;i++)r.odyssey.maps[k][i].stars=2;
   let s=r.odyssey.maps[k][stage-1];s.stars=2;s.modes={normal:{tries:1,finishes:1,clears:1,best:100,bestClear:100}};let b=settle(r,x,'normal',false);A.equal(s.contracts,undefined);b=settle(r,x,'casual');A.equal(s.contracts,undefined);
   b=settle(r,x);A.equal(s.contracts,3);A.equal(b.finished.filter(a=>a.includes('专精徽章')).length,2);
   let before=O.masteryHall(r);A.equal(before.earned,2);
   // Weekly rewards can vary, so verify exact delta versus the same record with badges pre-awarded.
   let c=fresh();for(let i=0;i<stage-1;i++)c.odyssey.maps[k][i].stars=2;let cs=c.odyssey.maps[k][stage-1];cs.stars=2;cs.modes={normal:{tries:1,finishes:1,clears:1,best:100,bestClear:100}};settle(c,x,'normal',false);settle(c,x,'casual');cs.contracts=3;let comparison=settle(c,x);
   A.equal(b.xp-comparison.xp,24);A.equal(b.coins-comparison.coins,12);A.equal(settle(r,x).finished.filter(a=>a.includes('专精徽章')).length,0);A.equal(O.masteryHall(r).earned,2);
   let restored=ArcadeBackup.decode(ArcadeBackup.encode(r,{getItem(){return null}}),M,P,O).record;A.equal(restored.odyssey.maps[k][stage-1].contracts,3);rewardChecks++;
  }
 }
 routes.push({game:k,stage,qualified});
}
function withPower(k,stage,mode){
 let t=k==='thread'?D:T,x=t.build(k,stage,mode),g=x.g,used=0;const raw=g.update.bind(g);
 // Hook only the public action on the first available charge. No score, focus or physics state injection.
 const allow=()=>k==='thread'?!g.flight&&g.hold<=0:k==='moonstone'?!g.launched&&!g.surveyed:k==='leafglider'?g.steady<=0:!g.lit&&g.slow<=0;
 A.equal(g.focus,0);g.action('focus');A.equal(g.focusUses,0);
 if(k==='thread'){
  while(!g.done){if(g.focus>0&&used===0){let phase=g.round;g.key('f',true);A.equal(g.focusUses,1);g.update(.1);A.equal(g.round,phase);D.tick(g,.85);used++}if(g.pulse!==g.requiredPulse)g.action('pulse');D.tick(g,Math.max(0,g.launchAt-g.round));g.pointer('down',g.cx+190*Math.cos(g.solutionAngle),g.cy+190*Math.sin(g.solutionAngle),1);g.action('fire');D.tick(g,g.gates.at(-1).r/g.speed+.01)}
 }else if(k==='moonstone'){
  while(!g.done){if(g.focus>0&&used===0){g.key('f',true);A.ok(g.surveyed);A.equal(g.focusUses,1);g.action('focus');A.equal(g.focusUses,1);used++}let q=g.solution,x=240+Math.cos(q.angle)*q.power,y=523+Math.sin(q.angle)*q.power;g.pointer('down',240,523,1);g.pointer('move',x,y,1);g.pointer('up',x,y,1);T.tick(g,1.16)}
 }else{
  g.update=function(dt){if(g.focus>0&&used===0&&allow()){let phase=g.clock;g.key('f',true);A.equal(g.focusUses,1);g.action('focus');A.equal(g.focusUses,1);used++;raw(dt);if(k==='sparkfest'&&!g.lit)A.ok(g.clock-phase<=dt*.51+1e-7);else if(k==='leafglider')A.ok(g.steady>0);return}raw(dt)};
  t.solvers[k](g);
 }
 A.equal(x.result.length,1);A.ok(x.result[0][4].campaignQualified);A.equal(used,1,k+':'+stage+':'+mode);A.ok(g.precisionHits>=2);A.ok(g.focus<=2);A.equal(g.focusUses,1);
 return {game:k,stage,mode,precision:g.precisionHits,uses:g.focusUses,score:x.result[0][0]};
}
for(let k of ['thread','moonstone','leafglider','sparkfest'])for(let s=3;s<=6;s++)for(let mode of modes)skills.push(withPower(k,s,mode));
let r=fresh();for(let n of [0,60,180,360,720]){let remaining=n;for(let k of Q.keys)for(let s of r.odyssey.maps[k]){s.stars=remaining>0?2:0;s.contracts=remaining>=2?3:remaining===1?1:undefined;remaining=Math.max(0,remaining-2)}let h=O.masteryHall(r);A.equal(h.earned,n);A.equal(h.art,O.MASTERY_HALLS[h.tier].art);A.equal(h.total,1008)}
// A legal chapter completion crosses the first hall threshold.
r=fresh();let remaining=59;for(let k of Q.keys.slice(0,25))for(let s of r.odyssey.maps[k]){if(remaining>0){s.stars=2;s.contracts=remaining>=2?3:1;remaining-=Math.min(2,remaining)}}A.equal(O.masteryHall(r).tier,0);let x=T.build('luminaries',1,'normal');T.solve(x);let q=settle(r,x);A.equal(O.masteryHall(r).earned,61);A.equal(O.masteryHall(r).tier,1);A.ok(q.finished.some(s=>s.includes('会馆已升级')));
const report={games:newKeys.length,chapters:routes.length,objectives:routes.length*2,qualifiedRoutes:routes.length*2,normalRoutesBothMedals:routes.length,rewardChecks,focusRoutes:skills.length,scope:'Engine routes using actual controls, objective predicates, first-earn settlement, backup hydration and threshold fixtures; not human playtests.',routes,skills};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/mastery-expansion-audit.json',JSON.stringify(report,null,2)+'\n');
console.log('PASS',report.qualifiedRoutes,'qualified routes;',report.objectives,'new objectives;',rewardChecks,'reward/migration cases;',skills.length,'actual precision-power completions; 5 halls and crossing');

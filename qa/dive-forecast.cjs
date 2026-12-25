'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');require('../dist/tide-core');
const T=TideCity,{diveStep}=require('./tide-policy.cjs'),copy=x=>JSON.parse(JSON.stringify(x));
function candidates(s){let b=s.board,ops=[['end'],['guard'],['loot'],['skill']];for(let i=0;i<36;i++){ops.push(['move',i]);if(s.skill==='dash')ops.push(['skill',i])}for(let e of T.alive(s)){ops.push(['hit',e.uid]);if(s.skill==='beam'||s.skill==='stun')ops.push(['skill',e.uid])}return ops.filter(a=>T.diveLegal(s,a))}
let total=0,states=0,risky=0,safeChoice=0,damage=0,absorptions=0,skillCases={},ops={},routes=[];
for(let r of T.REGIONS)for(let mode of Object.keys(T.MODES))for(let c of T.CREW){
 let spec={region:r.id,mode,who:c.id,seed:T.hash('dive-forecast:'+r.id+':'+mode+':'+c.id),up:{suit:2,tank:2}},s=T.diveCreate(spec),trace=[],round=0;
 for(let i=0;i<500&&!['won','lost'].includes(s.phase);i++){
  if(s.phase==='explore'&&(i%5===0||s.board.ap===0)&&round++<100){
   let snapshot=JSON.stringify(s),a=candidates(s),rows=[];
   for(let cmd of a){let q=T.diveForecast(s,cmd),x=copy(s);A.ok(q);A.deepEqual(q.action,cmd);
    if(cmd[0]!=='end')A.ok(T.diveApply(x,cmd));let b=x.board,incoming=T.alive(x).reduce((sum,e)=>sum+(!e.stun&&e.intent.includes(b.player)?e.damage:0),0),expectedDamage=Math.min(x.hp,Math.max(0,incoming-b.shield)),expectedAbsorb=Math.min(b.shield,incoming);
    A.equal(q.hpAfterAction,x.hp);A.equal(q.airAfterAction,x.air);A.equal(q.apAfterAction,b.ap);A.equal(q.chargeAfterAction,b.charge);A.equal(q.incoming,incoming);A.equal(q.absorbed,expectedAbsorb);A.equal(q.damage,expectedDamage);A.ok(T.diveApply(x,['end']));
    A.equal(q.hpAfter,x.hp);A.equal(q.airAfter,x.air);A.equal(q.lost,x.phase==='lost');if(q.lost)risky++;if(q.damage)damage++;if(q.absorbed)absorptions++;ops[cmd[0]]=(ops[cmd[0]]||0)+1;if(cmd[0]==='skill')skillCases[s.skill]=(skillCases[s.skill]||0)+1;total++;rows.push(q)
   }
   if(rows.some(q=>q.lost)&&rows.some(q=>!q.lost))safeChoice++;
   A.equal(JSON.stringify(s),snapshot);A.equal(T.diveForecast(s,['exit']),null);A.equal(T.diveForecast(s,['move',-1]),null);A.equal(T.diveForecast(s,['guard',9]),null);states++;
  }
  let a=diveStep(s);A.ok(T.diveApply(s,a));trace.push(a)
 }
 A.ok(['won','lost'].includes(s.phase));A.deepEqual(T.replay('dive',{spec,log:trace}),s);routes.push({region:r.id,mode,crew:c.id,phase:s.phase,score:s.score,hp:s.hp,air:s.air,turns:trace.length,digest:crypto.createHash('sha256').update(JSON.stringify(trace)).digest('hex')})
}
A.ok(total>20000&&states>3000&&risky>0&&safeChoice>0&&absorptions>0&&Object.keys(skillCases).length===6,JSON.stringify({total,states,risky,safeChoice,absorptions,skillCases}));let report={scope:'Exactly one legal action then hypothetical end round, no hidden next-floor data or player actions; synthetic state coverage, not human win rates.',routes:routes.length,states,total,lethalActions:risky,statesWithLethalAndSafeAction:safeChoice,damage,absorptions,ops,skillCases,routeDigest:crypto.createHash('sha256').update(JSON.stringify(routes)).digest('hex')};A.equal(report.routeDigest,'2feb8480dde171420ad56c8412966e9f6bbebc358ab0bec62620d830bdfa43c4');fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/dive-forecast-v16.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));

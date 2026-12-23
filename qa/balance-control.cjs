'use strict';
// Same 64 procedural seeds per stage/mode as Preview11's noisy-control diagnostic.
// 'legacy' retains the earlier input policy; 'adapted' looks at the new rules but still
// has aim noise and reaction delay. Simulators are not human or physical device tests.
const fs=require('node:fs'),A=require('node:assert/strict'),C=require('../test-constellation.cjs'),CA=ConstellationAction;require('../dist/quality-contracts.js');const Q=QualityContracts;
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const prior={
 archery:{casual:[384,274],normal:[384,210],expert:[384,149]},
 shield:{casual:[384,111],normal:[384,35],expert:[338,8]},
 curl:{casual:[384,384],normal:[384,383],expert:[384,369]}
};
let rows=[];
for(let k of ['archery','shield','curl'])for(let s=1;s<=6;s++)for(let mode of ['casual','normal','expert'])for(let policy of ['legacy','adapted']){
 let n=64,qualified=0,both=0,medals=0,missed=0,skills=0,sweeps=0,wards=0,gates=0,repairs=0;
 for(let seed=0;seed<n;seed++){
  let R=rng(1229+seed*811+13*s),x=C.run(k,s-1,mode,14519+seed*19937),g=x.g,clock=0,wait=0,active=null;
  for(let i=0;i<18000&&!g.done;i++){
   if(k==='archery'){
    if(!g.shot){if(!wait){if(policy==='adapted'&&(!g.wardOpen(g.time+1.06)||!g.wardOpen(g.time+1.24))){g.update(.02);continue}if(g.arrowType!==g.target.seal)g.action('arrow');if(g.focus>0&&g.level>=2)g.action('focus');let p=g.targetAt(g.time+1);g.pointer('down',p.x+(R()-.5)*10,p.y+(R()-.5)*28,1);wait=1+Math.floor(R()*10)}
     if(--wait===0)g.action('fire')}
   }else if(k==='shield'){
    if(clock<=0){if(policy==='adapted'&&g.canRepair)g.action('repair');let m=g.meteors.filter(v=>!v.processed).sort((a,b)=>(a.r-CA.RS)/a.v-(b.r-CA.RS)/b.v)[0];if(m){if(m.kind!==g.polarity)g.action('phase');if(g.focus>0&&g.level>=2&&!g.guardPulse&&(policy==='legacy'||m.heavy||(m.r-CA.RS)/m.v<.18&&g.focus>=2))g.action('focus');let a=m.a+(R()-.5)*.95;g.pointer('down',CA.CENTER.x+Math.cos(a)*80,CA.CENTER.y+Math.sin(a)*80,1)}clock=.12+R()*.14}clock-=.02;
   }else {
    if(!g.stone){if(g.stoneType!==g.laneType)g.action('stone');let dy=(R()-.5)*30,dx=(R()-.5)*32,t2=2*Math.hypot(g.target.x-CA.CSTART.x,g.target.y-CA.CSTART.y)/g.friction;
     if(policy==='legacy'){active=null;g.pointer('down',g.target.x-g.wind*t2*.28+dx,g.target.y+dy,1);g.action('launch')}
     else{active=C.curlPlan(g);C.curlLaunch(g,{...active,x:active.x+dx,y:active.y+dy})}
    }if(active)C.curlSweep(g,active.style);
   }g.update(.02);
  }
  A.ok(g.done,k+':'+s+':'+mode);if(x.result.ok){qualified++;let q=Q.inspect(k,s,g);both+=+q.every(a=>a.met);medals+=q.filter(a=>a.met).length}missed+=g.missed||0;skills+=g.focusUses||0;sweeps+=g.finished?.reduce((a,b)=>a+(b.swept||0),0)||0;wards+=g.wardBlocks||0;gates+=g.gateFailures||0;repairs+=g.repairs||0;
 }
 rows.push({game:k,chapter:s,mode,policy,runs:n,qualified,bothObjectivesOnWin:both,individualObjectivesOnWin:medals,misses:missed,skillsUsed:skills,sweepSeconds:Math.round(sweeps*10)/10,wardBlocks:wards,gateFailures:gates,repairs})
}
let summary={};for(let r of rows){let k=[r.game,r.mode,r.policy].join(':');let a=summary[k]||{runs:0,qualified:0,bothObjectivesOnWin:0};for(let f in a)a[f]+=r[f];summary[k]=a}
let comparison={};for(let [game,byMode]of Object.entries(prior))for(let [mode,[won,both]]of Object.entries(byMode))comparison[game+':'+mode]={before:{runs:384,qualified:won,bothObjectivesOnWin:both},sameOldPolicy:summary[game+':'+mode+':legacy'],adaptedPolicy:summary[game+':'+mode+':adapted']};
const result={scope:'Procedural free levels, controlled synthetic spatial errors/delay, not human fun measurements or actual campaign badge settlement. Historical Preview11 numbers from saved 6912-run diagnostic. Adapted policy uses new rule information and actual cloned physics search for curl, not hidden state modification.',runs:rows.reduce((n,r)=>n+r.runs,0),comparison,summary,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/balance-control-v16.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',result.runs,'noisy-control simulations');for(let [k,v]of Object.entries(comparison))console.log(k,JSON.stringify(v));

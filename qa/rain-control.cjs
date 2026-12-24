'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('../test-horizon.cjs');require('../dist/quality-contracts.js');
const modes=['casual','normal','expert'],dt=.025,profiles=[{name:'precise',sample:.15,lag:.075},{name:'moderate',sample:.30,lag:.15},{name:'coarse',sample:.60,lag:.20}],results=[];
for(let stage=3;stage<=6;stage++)for(let mode of modes)for(let profile of profiles)for(let select of ['primary','nearest']){
 let wins=0,both=0,dist=0,mistakes=0,n=32,flower=0;
 for(let z=0;z<n;z++){
  let x=H.run('rain',stage-1,mode,47039+z*65537+stage*811),g=x.g,r=Frontier.rng(8341+z*317+stage*81),next=0,pending=null,slot=-1,chosen=null,prev=g.x;
  for(let step=0;step<4000&&!g.done;step++){
   let t=step*dt;
   if(pending&&pending.t<=t+1e-8){if(pending.color>=0)g.action('c'+pending.color);g.pointer('down',pending.x,500,2);g.pointer('up',pending.x,500,2);pending=null}
   if(t>=next-1e-8){next=t+profile.sample*(.85+.3*r());let first=g.drops[0];if(first){if(first.slot!==slot){slot=first.slot;let options=g.drops.filter(d=>d.slot===slot);chosen=select==='nearest'?options.sort((a,b)=>Math.abs(a.x-g.x)-Math.abs(b.x-g.x))[0]:first}
    pending={t:t+profile.lag,x:chosen.color===-1?(chosen.x>240?75:405):chosen.x,color:chosen.color};
   }}
   g.update(dt);dist+=Math.abs(prev-g.x);prev=g.x;
  }
  if(x.result?.ok){wins++;both+=+QualityContracts.inspect('rain',stage,g).every(x=>x.met)}mistakes+=g.miss;flower+=g.flower;
 }
 results.push({stage,mode,profile:profile.name,select,wins,both,dist:Math.round(dist/n),mistakes,flower})
}
const summaries=[];
for(let profile of profiles)for(let select of ['primary','nearest']){
 let r=results.filter(x=>x.profile===profile.name&&x.select===select),summary={profile:profile.name,select,runs:r.length*32,wins:r.reduce((a,b)=>a+b.wins,0),both:r.reduce((a,b)=>a+b.both,0),meanTravel:Math.round(r.reduce((a,b)=>a+b.dist,0)/r.length),mistakes:r.reduce((a,b)=>a+b.mistakes,0)};
 summaries.push(summary);console.log(summary)
}
const regressingCells=results.filter((r,i)=>i%2&&r.wins<results[i-1].wins).map(r=>({stage:r.stage,mode:r.mode,profile:r.profile,primary:results[results.indexOf(r)-1].wins,nearest:r.wins}));
for(let i=0;i<summaries.length;i+=2){let a=summaries[i],b=summaries[i+1];A.ok(b.meanTravel<a.meanTravel*.9);A.ok(b.wins>=a.wins);A.ok(b.both>=a.both)}
A.equal(summaries[0].wins,384);A.equal(summaries[1].wins,384);A.ok(summaries[5].mistakes<summaries[4].mistakes);
let report={scope:'Paired deterministic artificial sampling and delay, 25ms physics. Nearest chooses one visible branch per logical slot; not player win rates or hardware latency. Individual low-cadence cells can decline due to quota choices.',runs:results.length*32,profiles,summaries,regressingCells,rows:results};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/rain-control-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',report.runs,'paired sampled routes; individual cells with lower nearest-policy win counts:',regressingCells);

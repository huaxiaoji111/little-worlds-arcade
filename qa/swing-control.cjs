'use strict';
const fs=require('node:fs'),H=require('../test-horizon.cjs');require('../dist/quality-contracts.js');const Q=QualityContracts,N=32,dt=.025,rows=[];
const profiles=[{name:'precise',sample:.05,lag:.025,noise:1},{name:'moderate',sample:.15,lag:.075,noise:9},{name:'coarse',sample:.3,lag:.15,noise:20}],modes=['casual','normal','expert'];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),tap=(g,x)=>{g.pointer('down',x,500,2);g.pointer('up',x,500,2)};
for(let game of ["sling"])for(let stage=1;stage<=6;stage++)for(let mode of modes)for(let p of profiles){
 let wins=0,both=0,any=0,timeouts=0,reasons={},winTime=0;
 for(let i=0;i<N;i++){
  let x=H.run(game,stage-1,mode,26837+i*65537+stage*811),g=x.g,R=rng(7539+i*129+stage*337),next=0,pending=[],target=null;
  const jitter=()=>p.noise*(2*R()-1),add=(fn,t)=>pending.push({fn,t});
  for(let step=0;step<8000&&!g.done;step++){
   let now=step*dt;while(pending.length&&pending[0].t<=now+1e-8)pending.shift().fn();
   if(now>=next){next=now+p.sample*(.85+.3*R());
    if(game==='sling'&&!g.flight&&!pending.length){if(g.gold<g.goldNeed&&!g.route)g.action('route');if(g.ready&&Math.abs(g.target-g.angle+jitter()*.002)<g.window*.55)add(()=>g.action('release'),now+p.lag)}
   }
   g.update(dt)
  }
  if(x.result?.ok){wins++;let v=Q.inspect(game,stage,g);both+=Number(v.every(a=>a.met));any+=Number(v.some(a=>a.met));winTime+=g.time}else if(!g.done)timeouts++;else {let k=x.result.copy||'failure';reasons[k]=(reasons[k]||0)+1}
 }
 rows.push({game,stage,mode,profile:p.name,runs:N,wins,both,any,timeouts,reasons,meanWinTime:wins?Math.round(winTime/wins*10)/10:null});
}
const d={note:'Simulated sampled/delayed controls with existing public-state policy. Not human playtest or empirical device latency. A failed sample is a diagnosis of controller sensitivity, not proof of impossible or unfair human gameplay.',runs:rows.reduce((a,b)=>a+b.runs,0),profiles,rows};const final=p=>rows.find(x=>x.stage===6&&x.mode==='expert'&&x.profile===p);require('node:assert/strict').equal(final('precise').wins,N);require('node:assert/strict').equal(final('moderate').wins,N);require('node:assert/strict').ok(final('coarse').wins>=N*.75);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/swing-control-v16.json',JSON.stringify(d,null,2)+'\n');
for(let a of rows.filter(r=>r.stage===6&&r.mode==='expert'))console.log(a.game,a.profile,a.wins+'/'+a.runs,'both',a.both,'timeout',a.timeouts);

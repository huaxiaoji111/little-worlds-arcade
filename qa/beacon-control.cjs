'use strict';
// Synthetic controls only: compare a basic current-light policy and one that
// uses the displayed rotating-pattern forecast. No automatic in-game steering.
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('../test-horizon.cjs');require('../dist/quality-contracts.js');
const modes=['casual','normal','expert'],dt=.025,profiles=[{name:'precise',sample:.15,lag:.075},{name:'moderate',sample:.30,lag:.15},{name:'coarse',sample:.60,lag:.20}],rows=[];
function routeChoice(g,target,profile,forecast){
 const path=Horizon.waterRoutes(g.w,g.walls,g.posNow).get(target);
 if(!path?.length||g.cooldown>0)return null;
 let d=path[0],next=Horizon.adjacent(g.posNow,d,g.w);
 if(!forecast)return !g.lit(next,g.time+.18)||g.lit(g.posNow)||g.shadow.has(next)?'d'+d:null;
 // Independent sample of the upcoming displayed phase pattern. Consider only
 // neighbors that shorten the route; never issue teleport/storage edits.
 const back=Horizon.waterRoutes(g.w,g.walls,target),t=g.time+profile.lag,span=profile.sample+.05;
 function light(cell){let n=0;for(let u=0;u<span;u+=.025)if(g.lit(cell,t+u))n+=.025;return n}
 let choice=[0,1,2,3].map(d=>({d,cell:Horizon.adjacent(g.posNow,d,g.w)})).filter(a=>a.cell>=0&&!g.walls.has(a.cell)&&back.get(a.cell)?.length===path.length-1).map(a=>({...a,risk:light(a.cell)})).sort((a,b)=>a.risk-b.risk||a.d-b.d)[0];
 if(!choice)return null;
 return choice.risk<=.18||choice.risk<=light(g.posNow)+.025||g.shadow.has(choice.cell)?'d'+choice.d:null;
}
for(let stage=3;stage<=6;stage++)for(let mode of modes)for(let p of profiles)for(let forecast of [false,true]){
 let wins=0,both=0,all=0,damage=0,attempts=0,rejected=0,meanTime=0;
 for(let z=0;z<32;z++){
  let x=H.run('beacon',stage-1,mode,8139+z*65537+stage*811),g=x.g,R=Frontier.rng(7919+z*317+stage*81),count=g.stamps.size,next=0,pending=null;
  for(let n=0;n<8000&&!g.done;n++){
   let t=n*dt;
   if(pending&&pending.at<=t+1e-8){if(pending.action==='stamp'){attempts++;let eligible=g.stampReady;g.action('stamp');if(!eligible)rejected++}else g.action(pending.action);pending=null}
   if(t>=next-1e-8){
    next=t+p.sample*(.85+.3*R());let target=g.stamps.size?[...g.stamps].sort((a,b)=>Horizon.waterRoutes(g.w,g.walls,g.posNow).get(a).length-Horizon.waterRoutes(g.w,g.walls,g.posNow).get(b).length)[0]:g.pearls.size?g.pearlOrder.find(n=>g.pearls.has(n)):g.exit;
    let action=null;
    if(g.posNow===target&&g.stampTarget===null&&g.stamps.has(target)){if(forecast?g.darkWindow(target)>g.stampNeed+p.lag+.025:!g.lit(target))action='stamp'}
    else if(g.stampTarget===null)action=routeChoice(g,target,p,forecast);
    if(action)pending={at:t+p.lag,action};
   }
   g.update(dt);
  }
  if(x.result?.ok){wins++;both+=+QualityContracts.inspect('beacon',stage,g).every(x=>x.met)}if(g.stamped===count)all++;
  damage+=g.maxHP-g.hp;meanTime+=g.time;
 }
 rows.push({stage,mode,profile:p.name,forecast,runs:32,wins,both,all,damage,attempts,rejected,meanTime:Math.round(meanTime/32*10)/10});
}
const summaries=[];
for(let p of profiles)for(let forecast of [false,true]){
 let subset=rows.filter(r=>r.profile===p.name&&r.forecast===forecast),s={profile:p.name,forecast,runs:subset.length*32};
 for(let k of ['wins','both','all','damage','attempts','rejected'])s[k]=subset.reduce((n,x)=>n+x[k],0);
 s.meanTime=Math.round(subset.reduce((n,x)=>n+x.meanTime,0)/subset.length*10)/10;summaries.push(s);console.log(s)
}
for(let i=0;i<summaries.length;i++){A.equal(summaries[i].wins,384);A.equal(summaries[i].all,384)}
for(let i=1;i<summaries.length;i+=2){A.equal(summaries[i].rejected,0);A.ok(summaries[i].attempts<summaries[i-1].attempts)}
A.ok(summaries[5].both>summaries[4].both&&summaries[5].damage<summaries[4].damage*.6);
const regressingCells=rows.filter((r,i)=>i%2&&r.both<rows[i-1].both).map(r=>({stage:r.stage,mode:r.mode,profile:r.profile,basic:rows[rows.indexOf(r)-1].both,forecast:r.both}));
let report={scope:'Deterministic 25ms physics sampled and delayed legal commands. Forecast policy uses phase pattern and stamp duration; not human or physical Android performance.',runs:rows.length*32,profiles,summaries,regressingCells,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/beacon-control-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',report.runs,'diagnostic sampled routes');

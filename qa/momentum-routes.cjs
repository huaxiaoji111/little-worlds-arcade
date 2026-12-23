'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
require('../dist/new-worlds');require('../dist/nova-ocean');
const M=['casual','normal','expert'],runs=[];
const make=(k,stage,difficulty)=>{const api={scenario:{stage},difficulty,sfx(){},toast(){},end(score,title,copy,stats,qual){this.result={score,qual:qual.campaignQualified}}};return {api,g:new ArcadeNew[k](api)}};
for(const difficulty of M)for(let stage=3;stage<=6;stage++){
 let {api,g}=make('jump',stage,difficulty),p=g.player;
 for(let i=0;!g.done&&i<g.level.n*16;i++){
  if(p.ground===null){g.update(1/60);continue}
  let target=g.platforms[p.ground+1]||g.platforms[Math.max(1,p.ground-1)];p.target=g.px(target);g.jump();
  for(let t=0;t<180&&!g.done&&p.ground===null;t++){
   p.target=g.px(target);if(p.vy>=0&&p.y<target.y-4&&g.glideCharges&&g.glideUsed<1)g.action('glide');g.update(1/60)
  }
 }
 A.ok(g.done&&api.result?.qual,difficulty+' jump '+stage+' '+JSON.stringify(api.result));A.ok(g.glideUsed>=1);
 runs.push({game:'jump',difficulty,stage,score:api.result.score,glides:g.glideUsed,falls:g.falls});
}
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
for(const difficulty of M)for(let stage=3;stage<=6;stage++){
 let {api,g}=make('sail',stage,difficulty);g.action('trim');
 for(let i=0;i<12000&&!g.done;i++){
  if(i%7===0){let p=g.current(),y=p.y-g.cam+96;
   g.pointer('down',p.x,y>=90&&y<=570?y:100);
   // Press once to correct course, before spending the shared charge on boost.
   const aim=Math.atan2(g.target.y-g.boat.y,g.target.x-g.boat.x);
   if(!g.pivots&&g.energy>=24&&Math.abs(wrap(aim-g.boat.a))>.18)g.action('pivot');
   else if(g.energy>45&&g.index<4)g.action('boost')
  }g.update(.025)
 }
 A.ok(g.done&&api.result?.qual,difficulty+' sail '+stage+' '+JSON.stringify(api.result));A.ok(g.pivots>=1,difficulty+' sail '+stage+' no pivot');
 runs.push({game:'sail',difficulty,stage,score:api.result.score,pivots:g.pivots,hits:g.hits});
}
// Dispatch one actual arrival through the automatic queue, then use the normal risk-aware landing policy.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function distPoint(a,b,c){let z=clamp(((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/((c.x-b.x)**2+(c.y-b.y)**2||1),0,1);return Math.hypot(a.x-b.x-z*(c.x-b.x),a.y-b.y-z*(c.y-b.y))}
for(const difficulty of M)for(let stage=3;stage<=6;stage++){
 let {api,g}=make('air',stage,difficulty);let queued=false;
 for(let i=0;i<12000&&!g.done;i++){
  if(!queued&&g.planes.length===1){g.selected=g.planes[0].id;g.action('queue');queued=true}
  if(i%6===0)for(let p of g.planes.filter(p=>p.mode!=='land'&&!p.queue).sort((a,b)=>a.fuel-b.fuel)){
   let opts=g.runways.filter(r=>g.runwayEligible(p,r.id));
   if(!opts.length)continue;
   function risk(r){let z=0;for(let q of g.planes){if(q===p)continue;for(let o of g.weather)if(q===g.planes[0]&&distPoint(o,p,{x:r.x,y:r.fixY})<o.r+12)z+=2;if(distPoint(q,p,{x:r.x,y:r.fixY})<34)z+=5;if(q.mode==='land'&&q.runway!==r.id){let other=g.runways[q.runway];if(other&&Math.abs(other.x-q.x)>100&&Math.abs(p.x-r.x)>100&&Math.sign(other.x-q.x)!==Math.sign(r.x-p.x))z+=5}}return z+Math.hypot(p.x-r.x,p.y-r.fixY)/330}
   opts.sort((a,b)=>risk(a)-risk(b));if(risk(opts[0])>4&&p.fuel>14)continue;g.pointer('down',p.x,p.y);if(g.selected===p.id)g.action('run'+opts[0].id)
  }
  g.update(.025)
 }
 A.ok(g.done&&api.result?.qual,difficulty+' air '+stage+' '+JSON.stringify(api.result));A.ok(g.queuedClearances>=1);
 runs.push({game:'air',difficulty,stage,score:api.result.score,queuedClearances:g.queuedClearances,landed:g.landed,incidents:g.incidents});
}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/momentum-route-audit.json',JSON.stringify({scope:'36 complete fixed campaign routes using new glide, pivot and arrival queue controls; 4 late stages per difficulty; deterministic engine policy, not manual player testing.',runs},null,2)+'\n');console.log('PASS',runs.length,'complete campaigns using new mechanics');

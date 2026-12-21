const assert=require('node:assert/strict');
require('./dist/nova-ocean.js');
const {sail:Sail,air:Air}=globalThis.ArcadeNew;
const records=[];
function api(stage,mode){return {scenario:{stage},difficulty:mode,last:null,end(score,title,copy,stats,qual){this.last={score,title,copy,stats,qual};},sfx(){}}}
const dt=.025;
function sailBot(stage,mode,random=false){const a=api(stage,mode),g=new Sail(a);if(random){a.scenario=null;g.scenario=null;g.setup(stage-1)}
 let i=0,prev=0;g.action('trim');
 while(!g.done&&i++<12000){
  if(i%7===0){let p=g.current(),y=p.y-g.cam+96;if(y>=90&&y<=570)g.pointer('down',p.x,y);else g.pointer('down',p.x,100);if(g.energy>45&&g.index<4)g.action('boost')}
  g.update(dt);
 }
 return {r:a.last,g};
}
function numRound(n){return Math.round(n*10)/10}
function log(g,r){return {index:g.index+1,mode:g.difficulty,score:r?.score??-1,qual:r?.qual?.campaignQualified,landed:g.landed,buoy:g.buoy,hits:g.hits,inc:g.incidents,clock:numRound(g.clock),t:numRound(g.t),gained:g.gained}}
function airBot(stage,mode,random=false){const a=api(stage,mode),g=new Air(a);if(random){a.scenario=null;g.scenario=null;g.setup(stage-1)}
 let i=0;
 while(!g.done&&i++<12000){
  if(i%6===0){let planes=g.planes.filter(p=>p.mode!=='land').sort((a,b)=>a.fuel-b.fuel);for(let p of planes){let opts=g.runways.filter(r=>g.runwayEligible(p,r.id)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));if(!opts.length)continue;
   // Avoid predicted route conflicts; choose whichever clearance minimizes overlap with active aircraft.
   function risk(r){let d=Math.hypot(p.x-r.x,p.y-r.fixY),duration=d/((p.kind==='heavy'?69:p.kind==='express'?104:82)*g.cfg.speed);
     let drift=0;for(let q of g.planes){if(q===p)continue;let distPoint=(a,b,c)=>{let z=clamp(((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/((c.x-b.x)**2+(c.y-b.y)**2||1),0,1);return Math.hypot(a.x-b.x-z*(c.x-b.x),a.y-b.y-z*(c.y-b.y))};for(let o of g.weather){if(q===g.planes[0]&&distPoint(o,p,{x:r.x,y:r.fixY})<o.r+12)drift+=2}let min=distPoint(q,p,{x:r.x,y:r.fixY});if(min<34)drift+=5;if(q.mode==='land'&&q.runway!==r.id){let other=g.runways[q.runway];if(other&&Math.abs(other.x-q.x)>100&&Math.abs(p.x-r.x)>100&&Math.sign(other.x-q.x)!==Math.sign(r.x-p.x))drift+=5}}
     return drift+d/330
   }
   const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));opts.sort((a,b)=>risk(a)-risk(b));let riskNum=risk(opts[0]);if(riskNum>4&&p.fuel>14)continue;
   g.pointer('down',p.x,p.y);if(g.selected===p.id)g.action('run'+opts[0].id);
  }}
  g.update(dt);
 }
 return {r:a.last,g};
}
const modes=['casual','normal','expert'];
for(let mode of modes)for(let stage=1;stage<=6;stage++){
 let {r,g}=sailBot(stage,mode);console.log('sail',log(g,r));records.push({game:'sail',...log(g,r)}); 
}
for(let mode of modes)for(let stage=1;stage<=6;stage++){
 let {r,g}=airBot(stage,mode);console.log('air',log(g,r));records.push({game:'air',...log(g,r)});
}
let fail=records.filter(r=>!r.qual);console.log('Failures:',fail.length,fail);
assert.equal(fail.length,0,'fixed campaigns must all be solvable');
for(let r of records){let goals=r.game==='sail'?[650,840,1020,1210,1410,1610]:[900,1220,1530,1690,1950,2280];assert(r.score>=goals[r.index-1],'score must meet odyssey gate')}
for(let Klass of [Sail,Air])for(let stage=1;stage<=6;stage++){let a=api(stage,'normal'),g=new Klass(a);for(let i=0;i<10000&&!g.done;i++)g.update(.1);assert.equal(a.last?.qual?.campaignQualified,false,'idle cannot pass '+Klass.name+' '+stage);assert(g.done)}
let freeTotal={sail:0,air:0},freeOK={sail:0,air:0};for(let m of modes)for(let s=1;s<=6;s++)for(let t=0;t<10;t++){
 let sr=sailBot(s,m,true),ar=airBot(s,m,true);freeTotal.sail++;freeTotal.air++;if(sr.r?.qual?.campaignQualified)freeOK.sail++;if(ar.r?.qual?.campaignQualified)freeOK.air++;
}
console.log('Randomized free layouts',freeOK,freeTotal);
let a=api(1,'normal'),s=new Sail(a);s.action('boost');assert.equal(s.energy,15);s.action('boost');assert.equal(s.energy,15);assert.equal(s.boost,2.2);s.score=999999;s.finish(false,'forced failure');assert.equal(a.last.qual.campaignQualified,false);
let q=api(2,'normal'),air=new Air(q);air.t=100;let runs=air.runways;air.spawn();let p=air.planes[0];air.selected=p.id;p.kind='heavy';assert.equal(air.clear(0),false);assert.equal(air.clear(1),true);assert.equal(runs[1].active,p.id);air.hold();assert.equal(runs[1].active,null);assert.equal(p.mode,'hold');air.guide(p,12,650);assert.equal(p.anchor.x,40);assert.equal(p.anchor.y,420);p.fuel=0.001;air.step(.025);assert(!air.planes.includes(p));assert.equal(air.incidents,1);
let grad={addColorStop(){}};
let c=new Proxy({createLinearGradient(){return grad}},{get(t,p){return p in t?t[p]:function(){}},set(t,p,v){t[p]=v;return true}});
for(const Klass of [Sail,Air])for(let stage=1;stage<=6;stage++){let a=api(stage,'normal'),g=new Klass(a);g.update(.1);g.draw(c);assert(g.hud().length===4);assert(typeof g.control()==='string');g.selecting=true;g.draw(c)}
console.log('PASS 36 campaigns, 12 idle rejections, clearance/holding/fuel/boost boundaries, Canvas smoke.');

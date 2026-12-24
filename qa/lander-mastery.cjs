'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('../test-horizon.cjs');
require('../dist/quality-contracts.js');const Q=QualityContracts,modes=['casual','normal','expert'],rows=[],dt=.025;
function steer(g){const dx=g.padX-g.x,desired=Math.max(-85,Math.min(85,dx*1.35)),error=desired-g.vx,axis=Math.abs(dx)<5&&Math.abs(g.vx)<7?0:Math.abs(error)>7?Math.sign(error):0;g.key('ArrowLeft',axis<0);g.key('ArrowRight',axis>0);g.key('ArrowDown',axis===0)}
for(let s=1;s<=6;s++)for(let mode of modes)for(let z=-1;z<24;z++)for(let assist of [false,true]){
 let x=H.run('lander',s-1,mode,z<0?undefined:42121+s*113+z*8929),g=x.g;
 if(assist){g.action('assist');for(let n=0;n<3200&&!g.done;n++){steer(g);g.update(dt)}}else H.solve.lander(g);
 A.ok(x.result?.ok,JSON.stringify({s,mode,z,assist,result:x.result}));A.ok(g.cleared);A.ok(Math.abs(g.x-g.padX)<=g.padW/2-14);A.ok(Math.abs(g.vx)<=g.maxHorizontal);A.ok(g.vy<=g.maxVertical);A.ok(g.fuel>=g.reserve);const medals=Q.inspect('lander',s,g);rows.push({stage:s,mode,seed:z,assist,both:medals.every(v=>v.met),fuel:Number(g.fuel.toFixed(2)),landingSpeed:Number(Math.max(Math.abs(g.vx),Math.abs(g.vy)).toFixed(2))});
}
// Two touches cannot steal the held engine; cancel releases the actual owner.
let x=H.run('lander',5,'expert'),g=x.g;
g.pointer('down',20,240,4);A.equal(g.holdId,4);g.pointer('down',460,260,9);A.equal(g.holdId,4);g.pointer('cancel',460,260,9);A.ok(g.holdEngine);g.pointer('cancel',20,240,4);A.equal(g.holdId,null);A.equal(g.holdEngine,false);A.equal(g.holdX,0);
// Real lateral thrust followed by a single-use sidejet consumes exactly 0.8 fuel.
g.action('right');for(let i=0;i<14;i++)g.update(dt);let v=g.vx,f=g.fuel;A.ok(v>=6);g.action('sidejet');A.equal(g.sideJet,0);A.equal(g.sideJetUsed,1);A.ok(Math.abs(g.vx-v*.4)<1e-8);A.ok(Math.abs(g.fuel-f+.8)<1e-8);g.action('sidejet');A.equal(g.sideJetUsed,1);A.ok(Math.abs(g.fuel-f+.8)<1e-8);
// Enabling assist alone cannot steer toward a distant pad or manufacture a win.
let idle;for(let seed=1;seed<2000;seed++){let y=H.run('lander',5,'expert',seed);if(Math.abs(y.g.padX-y.g.x)>110&&Math.sign(y.g.wind)!==Math.sign(y.g.padX-y.g.x)){idle=y;break}}
A.ok(idle);idle.g.action('assist');for(let n=0;n<3200&&!idle.g.done;n++){A.equal(idle.g.axis,0);idle.g.update(dt)}A.ok(idle.result&&!idle.result.ok);A.ok(!idle.g.cleared);
// The neutral-brake forecast is nonmutating and estimates the true touchdown
// under the stated no-thrust policy (away from wall clamps / velocity caps).
let verified=0;
for(let z=0;z<15;z++){
 let y=H.run('lander',5,'normal',7133+z*4481),h=y.g;h.action('assist');for(let n=0;n<3000&&!h.done&&h.floor-24-h.y>120;n++){steer(h);h.update(dt)}A.ok(!h.done);h.action('assist');h.key('ArrowLeft',false);h.key('ArrowRight',false);h.key('ArrowDown',true);let before=[h.x,h.y,h.vx,h.vy,h.fuel,h.score,h.time,h.cleared],pred=h.landingPreview();A.deepEqual(before,[h.x,h.y,h.vx,h.vy,h.fuel,h.score,h.time,h.cleared]);if(pred.x<=35||pred.x>=445||pred.vy>145)continue;for(let n=0;n<1500&&!h.done;n++)h.update(.005);A.ok(h.done);A.ok(Math.abs(h.x-pred.x)<2.5,JSON.stringify({pred,actual:h.x}));verified++
}
A.ok(verified>=10);
let report={scope:'Independent authored and procedural chapter routes, actual legal input events, exact gate, safe pad/velocity and fuel reserve; no physical Android or human trials.',routes:rows.length,manual:rows.filter(x=>!x.assist).length,assisted:rows.filter(x=>x.assist).length,forecastChecks:verified,invariants:['single-pointer ownership','finite fuel-cost sidejet','no autonomous horizontal steering','no automatic win','nonmutating neutral forecast'],rows};fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/lander-mastery-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',report.routes,'lander routes and',verified,'forecast checks');

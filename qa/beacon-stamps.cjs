'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),H=require('../test-horizon.cjs');require('../dist/quality-contracts.js');
const modes=['casual','normal','expert'],dt=.025,rows=[];
const seedFor=(stage,z)=>z<0?undefined:8139+z*65537+stage*811;
function pilot(g,action=a=>g.action(a)){
 let target=g.stamps.size?[...g.stamps].sort((a,b)=>Horizon.waterRoutes(g.w,g.walls,g.posNow).get(a).length-Horizon.waterRoutes(g.w,g.walls,g.posNow).get(b).length)[0]:g.pearls.size?g.pearlOrder.find(n=>g.pearls.has(n)):g.exit;
 if(g.posNow===target){if(g.stampReady)action('stamp');return}
 if(g.cooldown>0||g.stampTarget!==null)return;
 let path=Horizon.waterRoutes(g.w,g.walls,g.posNow).get(target),d=path[0],next=Horizon.adjacent(g.posNow,d,g.w);
 if(!g.lit(next,g.time+.18)||g.lit(g.posNow)||g.shadow.has(next))action('d'+d)
}
// Exact primary-route baseline is from the released Preview 17 source parent.
let primary=[];
for(let stage=1;stage<=6;stage++)for(let mode of modes)for(let z=-1;z<32;z++){
 let x=H.run('beacon',stage-1,mode,seedFor(stage,z)),g=x.g;H.solve.beacon(g);A.ok(x.result?.ok);
 primary.push([!!x.result?.ok,x.result?.score,g.hp,g.steps,g.time,g.pearls.size]);
}
const digest=crypto.createHash('sha256').update(JSON.stringify(primary)).digest('hex');
A.equal(digest,'c479340a170f2f5f143f3c184c6cd22590e7184a9e473ec2250707b088d849f4','primary route baseline changed');
let forecasts=0;
for(let stage=3;stage<=6;stage++)for(let mode of modes)for(let z=-1;z<64;z++){
 let x=H.run('beacon',stage-1,mode,seedFor(stage,z)),g=x.g,count=g.stamps.size;
 A.equal(count,stage>=5?3:2);
 for(let cell of g.stamps){
  A.ok(!g.shadow.has(cell)&&!g.walls.has(cell));A.ok(Horizon.waterRoutes(g.w,g.walls,0).has(cell));
  // Independent samples just before and after every predicted dark-window
  // boundary; preserve the original rotating row/column light semantics.
  if(z<4)for(let ph=0;ph<g.w*2;ph++)for(let frac of [.01,.31,.89]){
   const t=(ph+frac)*g.phaseTime,w=g.darkWindow(cell,t);
   const litAt=t=>{let p=Math.floor(t/g.phaseTime);return cell%g.w===p%g.w||(g.double&&Math.floor(cell/g.w)===(p+2)%g.w)};
   if(litAt(t))A.equal(w,0);
   else{A.ok(Number.isFinite(w)&&w>0);A.equal(litAt(t+w-1e-5),false);A.equal(litAt(t+w+1e-5),true);for(let a=t;a<t+w-1e-5;a+=g.phaseTime*.13)A.equal(litAt(a),false)}
   forecasts++
  }
 }
 for(let i=0;i<8000&&!g.done;i++){
  pilot(g);let before=g.stamped;g.update(dt);A.ok(g.stamped-before<=1);A.equal(g.stamped+g.stamps.size,count);
 }
 A.ok(x.result?.ok,JSON.stringify({stage,mode,z,stamps:g.stamped,hp:g.hp,time:g.time,result:x.result}));A.equal(g.stamped,count);A.equal(g.stamps.size,0);
 rows.push({stage,mode,seed:z,stamps:g.stamped,both:QualityContracts.inspect('beacon',stage,g).every(x=>x.met),time:g.time,score:x.result.score});
}
// A primary route plus explicit hold case, with exactly the same navigation,
// delays, exposure and pearl collection with or without optional rewards.
let x=H.run('beacon',5,'expert'),g=x.g,commands=[];
for(let n=0;n<8000&&!g.done;n++){pilot(g,a=>{commands.push([n,a]);g.action(a)});g.update(dt)}
A.ok(x.result?.ok);A.equal(g.stamped,3);let y=H.run('beacon',5,'expert'),h=y.g,c=0;
for(let n=0;n<8000&&!h.done;n++){while(c<commands.length&&commands[c][0]===n){let a=commands[c++][1];if(a!=='stamp')h.action(a)}h.update(dt)}
A.ok(y.result?.ok);A.deepEqual([g.hp,g.steps,g.time,g.pearls.size],[h.hp,h.steps,h.time,h.pearls.size]);A.equal(h.stamped,0);
A.equal(x.result.score,g.goal+Math.min(1000,600+g.hp*58-g.steps*3+3*35));A.equal(y.result.score,h.goal+Math.min(1000,600+h.hp*58-h.steps*3));A.ok(x.result.score>y.result.score);
// A real route to the first stamp. A too-short dark window may not start;
// repeated clicks cannot reset progress; walking away cancels with no credit.
let q=H.run('beacon',5,'expert'),a=q.g,target=[...a.stamps][0];
for(let n=0;n<3000&&a.posNow!==target;n++){
 if(a.cooldown<=0){let p=Horizon.waterRoutes(a.w,a.walls,a.posNow).get(target),d=p[0],next=Horizon.adjacent(a.posNow,d,a.w);if(!a.lit(next,a.time+.18)||a.lit(a.posNow)||a.shadow.has(next))a.action('d'+d)}
 a.update(dt)
}
A.equal(a.posNow,target);
for(let n=0;n<300&&!a.stampReady&&!a.done;n++)a.update(dt);A.ok(a.stampReady);while(a.cooldown>0)a.update(dt);A.ok(a.stampReady);
a.action('stamp');const started=a.stampStart;A.equal(a.stampTarget,target);a.update(.05);a.action('stamp');A.equal(a.stampStart,started);let direction=[0,1,2,3].find(d=>{let n=Horizon.adjacent(a.posNow,d,a.w);return n>=0&&!a.walls.has(n)});a.action('d'+direction);A.equal(a.stampTarget,null);A.equal(a.stamped,0);A.ok(a.stamps.has(target));
// Another real route: verify a 0.32-second hold cannot be shortened by
// repeated clicks or a different physics frame cadence.
q=H.run('beacon',5,'expert');a=q.g;for(let n=0;n<3000&&!a.stampReady&&!a.done;n++){if(a.posNow!==[...a.stamps][0]){let t=[...a.stamps][0];if(a.cooldown<=0){let d=Horizon.waterRoutes(a.w,a.walls,a.posNow).get(t)[0],next=Horizon.adjacent(a.posNow,d,a.w);if(!a.lit(next,a.time+.18)||a.lit(a.posNow)||a.shadow.has(next))a.action('d'+d)}}a.update(dt)}
A.ok(a.stampReady);let refresh=[];a.api.refreshGameplay=()=>refresh.push([a.stampTarget,a.stamped]);a.action('stamp');A.deepEqual(refresh,[[a.posNow,0]]);for(let delta of [.10,.10,.10,.019]){a.update(delta);A.equal(a.stamped,0);a.action('stamp')}a.update(.002);A.equal(a.stamped,1);A.equal(a.stampTarget,null);A.deepEqual(refresh.at(-1),[null,1]);A.equal(refresh.length,2);a.action('stamp');A.equal(a.stamped,1);
let b=H.run('beacon',5,'expert').g;b.pointer('down',100,300,3);A.equal(b.swipe.id,3);b.pointer('down',440,300,8);A.equal(b.swipe.id,3);b.pointer('cancel',440,300,8);A.equal(b.swipe.id,3);b.pointer('cancel',100,300,3);A.equal(b.swipe,null);
let report={scope:'Deterministic rules, real legal input routes and exact dark-window diagnostics; not human or physical Android trials.',primaryBaselineCases:primary.length,primaryBaselineDigest:digest,optionalRoutes:rows.length,optionalBothMastery:rows.filter(x=>x.both).length,forecasts,scorePair:{primary:y.result.score,stamps:x.result.score},invariants:['exact original primary results','single-use stamps','exact 0.32-second dark-window duration','movement cancels','no score/pearl/step bypass','pointer ownership'],rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/beacon-stamps-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',primary.length,'unchanged primary routes;',rows.length,'all-stamp wins;',report.optionalBothMastery,'dual mastery;',forecasts,'forecast checks;',report.scorePair);

'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.document={getElementById(){return null}};
require('./dist/core');require('./dist/games');require('./dist/new-worlds');require('./dist/nova-ocean');require('./dist/nova-arcade');require('./dist/strategy-new');
const M=['casual','normal','expert'],api=(s,d)=>({scenario:{stage:s,goal:99999,quickPlay:true,seed:213534},difficulty:d,sfx(){},toast(){},end(){}}),tick=(g,t)=>{for(let i=0;i<Math.ceil(t*60);i++)g.update(1/60)};
const results=[];const add=(game,mode,data)=>results.push({game,mode,...data});
for(const mode of M){
 // Compare actual trajectory at a falling apex. Both players have the same route and starting jump.
 const J=ArcadeNew.jump,ja=new J(api(4,mode)),jb=new J(api(4,mode));
 for(let g of [ja,jb]){g.player.target=g.px(g.platforms[1]);A.ok(g.jump())}
 while(ja.player.vy<0){tick(ja,1/60);tick(jb,1/60)}
 const prev=ja.player.y;A.ok(ja.glide());A.equal(ja.glideCharges,0);A.equal(ja.glide(),false);
 tick(ja,.2);tick(jb,.2);A.ok(ja.player.y<jb.player.y);A.ok(ja.player.y>=prev-1);
 const old=ja.glideUsed;ja.action('glide');A.equal(ja.glideUsed,old);let early=new J(api(1,mode));A.equal(early.glide(),false);add('jump',mode,{glideFinalY:ja.player.y,normalFinalY:jb.player.y,chargeUsed:ja.glideUsed});
 // Controlled pivot slows movement and rotates faster than ordinary steering, at a real energy cost.
 const S=ArcadeNew.sail,sa=new S(api(4,mode)),sb=new S(api(4,mode));
 for(let g of [sa,sb]){g.target={x:g.boat.x+170,y:g.boat.y};g.boat.vx=0;g.boat.vy=0}
 const before=sa.energy;A.ok(sa.pivot());A.equal(sa.energy,before-24);A.equal(sa.pivot(),false);sa.action('boost');A.equal(sa.boost,0);
 tick(sa,.42);tick(sb,.42);const sp=a=>Math.hypot(a.boat.vx,a.boat.vy);
 A.ok(sp(sa)<sp(sb)*.65);A.ok(Math.abs(sa.boat.a-sb.boat.a)>.05);add('sail',mode,{pivotSpeed:sp(sa),cruiseSpeed:sp(sb),energyCost:24,angleDelta:Math.abs(sa.boat.a-sb.boat.a)});
 // Real runway assignments. Occupancy and cooldown respected. Queue sorting tests use spawned heavy flights.
 const Air=ArcadeNew.air,air=new Air(api(5,mode));A.ok(air.spawn());let first=air.planes[0];air.selected=first.id;A.ok(air.clear(1));
 // Find two heavy arrivals without moving simulated positions into conflict; spawn using actual schedule.
 for(let n=0;n<air.future.length&&air.planes.filter(p=>p.kind==='heavy').length<2;n++){let f=air.future[air.incoming];if(!f)break;let slot=air.sectors[f.slot];for(let p of air.planes)if(Math.hypot(p.x-slot.x,p.y-slot.y)<44){p.x=240;p.y=425}A.ok(air.spawn())}
 let hs=air.planes.filter(p=>p.kind==='heavy');A.ok(hs.length>=2);for(let p of hs.slice(0,2)){A.ok(air.queue(p));A.equal(p.queue.runway,1);A.equal(air.queue(p),false)}
 air.dispatchQueue();A.equal(air.runways[1].active,first.id);A.equal(air.queuedClearances,0);
 air.release(first);air.runways[1].cool=1;air.dispatchQueue();A.equal(air.queuedClearances,0);air.runways[1].cool=0;
 hs[1].fuel=8;air.dispatchQueue();A.equal(air.runways[1].active,hs[1].id);A.equal(hs[1].mode,'land');A.equal(hs[1].queue,null);A.ok(hs[0].queue);air.hold(hs[0]);A.equal(hs[0].queue,null);add('air',mode,{queuedClearances:air.queuedClearances,criticalFuelPrioritized:true,heavyRestrictedToB:true,cancelWorks:true});
 // Near-planet test fixture sampled from actual stage body geometry. Tangential impulse conserves radial safety margin.
 const O=ArcadeNew.orbit,o=new O(api(4,mode));A.equal(o.sling(),false);const m=o.planets[0];o.ship.x=m.x+m.r+42;o.ship.y=m.y;o.ship.vx=0;o.ship.vy=30;o.ship.a=Math.PI/2;
 A.equal(o.slingTarget(),m);let f=o.fuel;A.ok(o.sling());A.equal(o.fuel,f-42);A.ok(o.ship.vy>180);A.ok(o.ship.vx>0);A.equal(o.sling(),false);add('orbit',mode,{tangentialVelocity:o.ship.vy,fuelCost:42,radialVelocity:o.ship.vx});
 // Validate reflected path via an independent mirror calculation and a launched puck.
 const F=ArcadeNew.forge,fo=new F(api(4,mode));fo.serve=0;fo.pl.x=240;fo.pl.y=490;fo.puck.x=240;fo.puck.y=455;fo.energy=100;
 fo.action('bank');A.equal(fo.bankSide,-1);let route=fo.shotPath(),wall=24+11;A.equal(route.bounce.x,wall);A.ok(route.bounce.y>100&&route.bounce.y<455);
 A.ok(fo.strike());A.equal(fo.energy,64);A.ok(fo.puck.vx<0);A.equal(fo.bankShots,1);
 let t=(wall-240)/fo.puck.vx;let by=455+fo.puck.vy*t;A.ok(Math.abs(by-route.bounce.y)<1e-6);let reflectedX=wall+(-fo.puck.vx)*(route.goalY-by)/fo.puck.vy;A.ok(Math.abs(reflectedX-route.goalX)<1e-6);
 add('forge',mode,{energyCost:36,bounceY:by,reflectedX,goalX:route.goalX});
 // Supply canister requires a real swim away and back. No instant oxygen or repeated supply.
 const R=ArcadeGames.Reef,r=new R(api(4,mode));r.loot=[];r.hazards=[];r.jellies=[];r.player.x=r.player.tx=240;r.player.y=r.player.ty=300;r.oxygen=r.maxOxygen-12;
 const oxygen=r.oxygen;A.ok(r.action('cache'));A.ok(r.oxygen<oxygen);const deployCost=oxygen-r.oxygen;A.equal(r.action('cache'),false);r.player.tx=370;tick(r,.8);A.ok(r.cache.armed);r.player.tx=240;tick(r,.8);let beforeAir=r.oxygen;A.ok(r.action('cache'));A.ok(r.oxygen>beforeAir);A.equal(r.cacheUsed,true);A.equal(r.action('cache'),false);A.equal(r.cacheRefills,1);add('reef',mode,{deployCost,recovered:r.oxygen-beforeAir,retrievalCount:r.cacheRefills});
 // Brake gives a real approach-time advantage while sacrificing the shield charge.
 const T=ArcadeGames.Train,ta=new T(api(4,mode)),tb=new T(api(4,mode));ta.energy=tb.energy=80;ta.next=tb.next=99;ta.addRow();tb.addRow();
 A.ok(ta.action('brake'));A.equal(ta.energy,52);A.equal(ta.action('brake'),false);tick(ta,.25);tick(tb,.25);A.ok(ta.objects[0].z<tb.objects[0].z*.6);A.ok(ta.distance<tb.distance*.6);add('train',mode,{brakeZ:ta.objects[0].z,normalZ:tb.objects[0].z,cost:28});
 // Proofed recipe is made from actual ingredients and used by an empty oven.
 const B=ArcadeNew.bakery,ba=new B(api(4,mode)),bb=new B(api(4,mode));let recipe=ba.orders[0].recipe;
 for(let k of recipe.ing){ba.select(k);bb.select(k)}
 A.ok(ba.prepareProof());A.equal(ba.tray.length,0);A.equal(ba.prepareProof(),false);bb.bake(0);const duration=bb.oven.duration;
 let age=ba.proof.need;tick(ba,age+.04);A.ok(ba.proof);ba.bake(0);A.ok(ba.oven.proofed);A.equal(ba.proof,null);A.equal(ba.proofsUsed,1);A.ok(Math.abs(ba.oven.duration/duration-.65)<1e-6);A.ok(ba.goldWindow(ba.oven)>bb.goldWindow(bb.oven));let proofedDuration=ba.oven.duration,bonus=ba.goldWindow(ba.oven)-bb.goldWindow(bb.oven);tick(ba,proofedDuration+.04);A.equal(ba.oven.state,'done');ba.bake(0);A.equal(ba.oven.state,'ready');A.equal(ba.oven.quality,'gold');ba.serve(0);A.ok(ba.served>0);A.ok(ba.score>0);add('bakery',mode,{ordinaryDuration:duration,proofedDuration,goldWindowBonus:bonus,served:ba.served,score:ba.score});
 let spoil=new B(api(4,mode));for(let k of spoil.orders[0].recipe.ing)spoil.select(k);A.ok(spoil.prepareProof());tick(spoil,spoil.proof.need+spoil.proof.life+.1);A.equal(spoil.proof,null);A.equal(spoil.proofsSpoiled,1);
}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/momentum-strategy-audit.json',JSON.stringify({scope:'8 new mechanic policies, paired trajectory/resource tests and legal input constraints in three difficulty modes; queue/trajectory geometry uses controlled scenario fixtures; not a human playtest.',checks:results.length,results},null,2)+'\n');console.log('PASS',results.length,'strategy and physics policy checks');

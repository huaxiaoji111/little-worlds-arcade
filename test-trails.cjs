'use strict';
const A=require('node:assert/strict');global.window=global;
for(let f of ['catalog','progress','odyssey','backup'])require('./dist/'+f);
const O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog,B=ArcadeBackup;
let r=O.init(P.init({reef:123,profile:{xp:900,coins:42},favorites:['reef'],stats:{reef:{played:3,completed:1}}},M));
A.equal(O.trails(r).length,14);A.ok(O.trails(r).every(t=>!t.done&&!t.claimed&&t.progress===0));
A.ok(!O.claimTrail(r,'logic').ok);A.ok(!O.claimTrail(r,'__proto__').ok);
const t=O.TRAILS[0];for(let [k,i,s] of t.stages){r.odyssey.maps[k][i-1].stars=s}
A.ok(O.trails(r)[0].done);const prev={...r.profile};const claim=O.claimTrail(r,t.id);A.ok(claim.ok);A.equal(r.profile.xp,prev.xp+t.xp);A.equal(r.profile.coins,prev.coins+t.coins);A.equal(r.profile.earned,prev.earned+t.coins);
A.ok(!O.claimTrail(r,t.id).ok);A.equal(r.profile.coins,prev.coins+t.coins);
let storage={getItem(){return null}};let text=B.encode(r,storage),rr=B.decode(text,M,P,O).record;A.equal(rr.reef,123);A.equal(rr.profile.coins,r.profile.coins);A.ok(O.trails(rr)[0].claimed);A.ok(!O.claimTrail(rr,t.id).ok);
// Old edition-8 backup has no claim map/new game records. Verify migration keeps old achievements.
let old=JSON.parse(text);old.edition=8;delete old.record.odyssey.trailClaims;for(let k of Object.keys(HorizonSpec)){delete old.record[k];delete old.record.stats[k];delete old.record.odyssey.maps[k]}
for(let k of Object.keys(M).slice(0,47)){old.record.stats[k].completed=1;old.record.odyssey.maps[k].forEach(x=>x.stars=3);old.record.stats[k].mastery=90}
rr=B.decode(JSON.stringify(old),M,P,O).record;
A.equal(rr.stats.bridges.completed,0);A.equal(rr.odyssey.maps.bridges.length,6);A.ok(ArcadeMilestones.find(x=>x.id==='all47').test(rr));A.ok(ArcadeMilestones.find(x=>x.id==='od282').test(rr));A.ok(!ArcadeMilestones.find(x=>x.id==='all60').test(rr));A.ok(O.trails(rr).every(t=>!t.claimed));
for(let t of O.TRAILS){for(let [k,i,s] of t.stages)rr.odyssey.maps[k][i-1].stars=s;A.ok(O.claimTrail(rr,t.id).ok)}
A.ok(ArcadeMilestones.find(x=>x.id==='trails6').test(rr));
console.log('PASS 14 permanent cross-world trails, 70 objectives, unique rewards, 8.0 migration, backup and historical achievements');

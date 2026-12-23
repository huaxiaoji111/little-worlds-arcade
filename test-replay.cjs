'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
for(const k of ['catalog','progress','odyssey','quality-contracts','backup','forge-core','forge-stations'])require('./dist/'+k);
const O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog,F=StarForge;
const date='2026-12-23',modes=Object.keys(P.MODES);A.deepEqual(modes,['casual','normal','expert']);
function fresh(){return O.init(P.init({},M))}
function settle(r,k,i,mode,score,passed,start=true){let sc=O.scenario(k,i);if(start)O.start(r,k,sc,mode);return O.complete(r,k,sc,score,mode,date,P.complete(r,M,k,score,mode,date,{campaign:true,qualified:passed&&score>=sc.goal}),{campaignQualified:passed})}
let r=fresh(),stages=0,attempts=0,records=0;
for(let k of O.KEYS)for(let stage=1;stage<=6;stage++){
 const goal=O.scenario(k,stage).goal,s=r.odyssey.maps[k][stage-1];
 A.ok(O.unlocked(r,k,stage));
 for(let [j,d] of modes.entries()){
  O.start(r,k,O.scenario(k,stage),d); // abandoned play counts as an attempt but not a completion
  let bad=settle(r,k,stage,d,goal+10000,false);A.equal(bad.campaign.passed,false);A.equal(bad.campaign.modeRecord,false);
  let good=settle(r,k,stage,d,goal+j*20,true),row=O.stageMode(s,d);A.equal(good.campaign.modeNew,true);A.equal(good.campaign.earned,j+1);A.equal(good.campaign.modeBest,goal+j*20);A.equal(row.tries,3);A.equal(row.finishes,2);A.equal(row.clears,1);A.equal(row.best,goal+10000);A.equal(row.bestClear,goal+j*20);
  A.equal(s.stars,j+1);records++;attempts+=3;
 }
 let score=s.best,stars=s.stars,legacy=s.modes.expert.bestClear;let replay=settle(r,k,stage,'normal',goal+100,true);A.equal(s.best,score);A.equal(s.stars,stars);A.equal(s.modes.expert.bestClear,legacy);A.equal(replay.campaign.modeNew,false);A.ok(!replay.finished.some(x=>x.includes('远征新星章')||x.includes('远征首通')));attempts++;stages++;
}
A.equal(stages,504);A.equal(records,1512);A.equal(r.odyssey.totalAttempts,attempts);A.deepEqual(O.modeSummary(r),{casual:504,normal:504,expert:504});A.equal(O.nextExpedition(r).mastery,true);for(let k of QualityContracts.keys)for(let s of r.odyssey.maps[k])s.contracts=3;A.equal(O.nextExpedition(r),null);
let s=r.odyssey.maps.luminaries[0],original=JSON.parse(JSON.stringify(s));s.stars=1;s.modes={casual:s.modes.casual};let next=O.nextExpedition(r);A.deepEqual(next,{game:'luminaries',stage:1,review:true,mode:'normal'});s.stars=2;A.equal(O.nextExpedition(r).mode,'expert');Object.assign(s,original);
let raw=fresh();raw.odyssey.maps.reef[0]={stars:3,best:9900,tries:99,clears:12};let old=O.init(P.init(JSON.parse(JSON.stringify(raw)),M)),row=old.odyssey.maps.reef[0];A.ok(O.stageMode(row,'expert').legacy);A.equal(O.stageMode(row,'expert').bestClear,0);A.equal(O.stageMode(row,'normal').legacy,false);A.equal(O.stageMode(row,'casual').clears,0);let first=settle(old,'reef',1,'expert',300,true);A.equal(first.campaign.modeNew,false);A.ok(first.campaign.modeFirstRecorded);A.equal(O.stageMode(row,'expert').bestClear,300);A.equal(row.best,9900);
let restored=ArcadeBackup.decode(ArcadeBackup.encode(r,{getItem(){return null}}),M,P,O).record;A.deepEqual(restored.odyssey.maps,r.odyssey.maps);A.equal(restored.odyssey.totalAttempts,attempts);let poison=O.stageHistory({stars:0,modes:{normal:{tries:2,finishes:99,clears:99,best:-1,bestClear:100},extreme:{tries:88,clears:88}}});A.deepEqual(Object.keys(poison),['normal']);A.equal(poison.normal.clears,2);A.equal(poison.normal.finishes,2);A.equal(poison.normal.bestClear,0);
for(let mode of modes){
 let f=F.normalize(null),a=F.beginPact(f,10,mode);A.equal(F.patron(a),null);A.equal(F.pFuseQuote(a,a.items[0].id),null);A.equal(F.pOrder(f,a.items[0].id),null);
 // Controlled fixture checks guards and exact resource effects; legal full runs are in qa/patron-policy.
 a.day=4;a.items=[{id:1,kind:2,level:2,value:68,stress:20,protected:true},{id:2,kind:2,level:1,value:40,stress:10,protected:false},{id:3,kind:0,level:1,value:36,stress:0,protected:false}];a.moves=3;a.coins=24;
 let q=F.pFuseQuote(a,1);A.ok(q&&q.donor===2&&q.level===3&&q.value===97);A.equal(F.pFuse(f,1,3),null);A.equal(F.pFuse(f,1,1),null);A.ok(F.pFuse(f,1,2));A.equal(a.items.length,2);A.equal(a.items[0].protected,false);A.equal(a.coins,18);A.equal(a.moves,2);A.equal(a.fusions,1);A.equal(F.pFuse(f,1,2),null);A.equal(a.items.reduce((n,b)=>n+b.value,0),133);
 let pat=F.patron(a);Object.assign(a.items[0],{kind:pat.kind??a.items[0].kind,level:Math.max(3,pat.level),value:Math.max(100,pat.minValue),stress:0});let before=a[pat.currency],other=a[pat.currency==='coins'?'tribute':'coins'];let order=F.pOrderQuote(a,a.items[0]);A.ok(order&&order.bonus>0);A.deepEqual(F.patron(a),pat);A.equal(F.pOrder(f,1).amount,order.amount);A.equal(a[pat.currency],before+order.amount);A.equal(a[pat.currency==='coins'?'tribute':'coins'],other);A.equal(a.moves,2);A.equal(a.patronOrders,1);A.ok(a.patronDone);A.equal(F.pOrder(f,3),null);
 // Saved state keeps daily claim and fusion counters; a new day resets only the claim.
 a.next=4;let z=F.normalize(JSON.parse(JSON.stringify(f)));A.deepEqual(z.pact.active,a);a.tribute=F.quota(a);F.pEndDay(f);A.equal(a.day,5);A.equal(a.patronDone,false);A.equal(a.patronOrders,1);A.equal(a.fusions,1);
}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/replay-history-audit.json',JSON.stringify({stages,difficultyRecords:records,attempts,modeSummary:O.modeSummary(r),forgeChecks:3,scope:'Ledger settlement, new and historical save migration, three-mode separation, invalid scores and controlled forge fixtures; not gameplay win count.'},null,2)+'\n');
console.log('PASS',stages,'chapter records /',records,'independent mode records /',attempts,'attempts; migration, failed score separation, replays, forge quote/consume/once-per-day/fusion/persistence');

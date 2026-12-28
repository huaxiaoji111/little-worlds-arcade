'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
const r={distance:4,risk:false,damageAfter:0};
A.deepEqual(T.raceRecommendationOutcome(r,4,false),{distanceDelta:0,matched:true,hit:false});
A.deepEqual(T.raceRecommendationOutcome(r,3,true),{distanceDelta:-1,matched:false,hit:true});
A.deepEqual(T.raceRecommendationOutcome(r,5,false),{distanceDelta:1,matched:false,hit:false});
A.equal(T.raceRecommendationOutcome(null,4,false),null);
for(let seed=0;seed<24;seed++){const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'}),q=T.raceForecast(s,['drive',s.lane,'coast']),rc=T.raceRecommendationReceipt({op:'coast',label:'巡航',q}),o=T.raceRecommendationOutcome(rc,q.distance,false);A.equal(o.distanceDelta,0)}
console.log('PASS deterministic recommendation outcome receipts with negative and seeded cases');

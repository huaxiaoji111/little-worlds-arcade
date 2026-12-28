'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
const q={distance:4,risk:false,damageAfter:0};
const r=T.raceRecommendationReceipt({op:'coast',label:'巡航',q});
A.deepEqual(r,{op:'coast',label:'巡航',score:40,band:'high',risk:false,distance:4,damageAfter:0});
A.equal(T.raceRecommendationReceipt(null),null);
A.equal(T.raceRecommendationReceipt({op:'bad',q:null}),null);
for(let seed=0;seed<24;seed++){
  const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'});
  const forecast=T.raceForecast(s,['drive',s.lane,'coast']);
  const receipt=T.raceRecommendationReceipt({op:'coast',label:'巡航',q:forecast});
  A.equal(receipt?.op,'coast');
  A.equal(receipt?.score,T.raceRecommendationScore(forecast));
  A.equal(receipt?.band,T.raceRecommendationBand(forecast));
}
console.log('PASS deterministic recommendation receipt with negative and seeded cases');

'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
A.equal(T.raceRecommendationBand(null),'low');
A.equal(T.raceRecommendationBand({distance:4,risk:false,damageAfter:0}),'high');
A.equal(T.raceRecommendationBand({distance:3,risk:false,damageAfter:0}),'medium');
A.equal(T.raceRecommendationBand({distance:4,risk:true,damageAfter:1}),'low');
A.equal(T.raceRecommendationBand({distance:1,risk:true,damageAfter:4}),'low');
for(let seed=0;seed<24;seed++){
  const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'});
  const f=T.raceForecast(s,['drive',s.lane,'coast']);
  A.equal(T.raceRecommendationBand(f),T.raceRecommendationScore(f)>=40?'high':T.raceRecommendationScore(f)>=20?'medium':'low');
}
console.log('PASS deterministic tide recommendation bands with negative and seeded cases');

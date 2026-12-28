'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
const safe={distance:4,risk:false,damageAfter:0};
const risky={distance:7,risk:true,damageAfter:1};
const farther={distance:5,risk:false,damageAfter:2};
A.equal(T.raceRecommendationCompare(safe,risky),-5);
A.equal(T.raceRecommendationCompare(safe,farther),5);
A.equal(T.raceRecommendationCompare(safe,{distance:4,risk:false,damageAfter:0}),0);
A.equal(T.raceRecommendationCompare(null,safe),0);
for(let seed=0;seed<24;seed++){
  const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'});
  const labels=['accelerate','coast','brake','boost','drift'];
  const forecasts=labels.map(op=>T.raceForecast(s,['drive',s.lane,op])).filter(Boolean);
  const sorted=[...forecasts].sort(T.raceRecommendationCompare);
  for(let i=1;i<sorted.length;i++)A.ok(T.raceRecommendationCompare(sorted[i-1],sorted[i])<=0);
}
console.log('PASS deterministic tide recommendation score tie-break with seeded action sets');

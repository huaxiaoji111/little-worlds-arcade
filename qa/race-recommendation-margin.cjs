'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
A.equal(T.raceRecommendationMargin(null),0);
A.equal(T.raceRecommendationMargin([]),0);
A.equal(T.raceRecommendationMargin([40]),0);
A.equal(T.raceRecommendationMargin([40,30,10]),10);
A.equal(T.raceRecommendationMargin([10,40,30]),10);
A.equal(T.raceRecommendationMargin([4,4,1]),0);
A.equal(T.raceRecommendationMargin([4,'x',2]),2);
for(let seed=0;seed<24;seed++){
  const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'});
  const labels=['accelerate','coast','brake','boost','drift'];
  const scores=labels.map(op=>{const q=T.raceForecast(s,['drive',s.lane,op]);return q?T.raceRecommendationScore(q):null}).filter(Number.isFinite);
  const sorted=[...scores].sort((a,b)=>b-a);
  A.equal(T.raceRecommendationMargin(scores),sorted.length>1?sorted[0]-sorted[1]:0);
}
console.log('PASS deterministic tide recommendation margin with seeded action sets and negative cases');

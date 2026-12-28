'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
A.equal(T.raceRecommendationScore(null),0);
A.equal(T.raceRecommendationScore({distance:4,risk:false,damageAfter:0}),40);
A.equal(T.raceRecommendationScore({distance:4,risk:true,damageAfter:1}),10);
A.equal(T.raceRecommendationScore({distance:1,risk:true,damageAfter:4}),0);
for(let seed=0;seed<24;seed++){const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'}),f=T.raceForecast(s,['drive',s.lane,'coast']);A.equal(T.raceRecommendationScore(f),Math.max(0,f.distance*10-(f.risk?25:0)-f.damageAfter*5))}
console.log('PASS centralized tide recommendation score with negative and seeded cases');

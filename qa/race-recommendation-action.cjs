'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
const safe={distance:4,risk:false,damageAfter:0};
const risky={distance:7,risk:true,damageAfter:1};
A.equal(T.raceRecommendationPick(null),null);
A.equal(T.raceRecommendationPick([]),null);
A.equal(T.raceRecommendationPick([{op:'safe',q:safe},{op:'risky',q:risky}]).op,'safe');
A.equal(T.raceRecommendationPick([{op:'bad',q:null},{op:'safe',q:safe}]).op,'safe');
A.equal(T.raceRecommendationPick([{op:'one'}]),null);
for(let seed=0;seed<24;seed++){
  const s=T.raceCreate({region:'library',mode:'normal',seed,who:'manta'});
  const items=['accelerate','coast','brake','boost','drift'].map(op=>({op,q:T.raceForecast(s,['drive',s.lane,op])}));
  const picked=T.raceRecommendationPick(items);
  const legal=items.filter(x=>x.q).sort((a,b)=>T.raceRecommendationCompare(a.q,b.q));
  A.equal(picked?.op,legal[0]?.op);
}
console.log('PASS deterministic recommendation pick and interactive action coverage');

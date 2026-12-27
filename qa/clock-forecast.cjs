'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
let checked=0;
for(let n of [4,5,6,7])for(let seed=0;seed<12;seed++){
 const s=T.clockCreate({n,seed});A.ok(s);const before=JSON.stringify(s);const f=T.clockForecast(s);
 A.ok(f);A.equal(f.steps,0);A.equal(f.remaining,s.budget);A.deepEqual(f.program,[]);
 A.equal(JSON.stringify(s),before);
 for(const cmd of ['F','L','R','P','W']){
  const q=JSON.parse(JSON.stringify(s));if(T.clockLegal(q,['add',cmd])){A.ok(T.clockApply(q,['add',cmd]));const p=T.clockForecast(q);A.ok(p);A.equal(p.steps,0);A.equal(JSON.stringify(s),before);checked++}
 }
}
A.equal(T.clockForecast(null),null);
console.log('PASS clock program forecast',JSON.stringify({checked,negative:'null and live state unchanged'}));

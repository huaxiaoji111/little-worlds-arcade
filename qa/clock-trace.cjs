'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;let cases=0;
for(const n of [4,5,6])for(let seed=0;seed<10;seed++){
 const s=T.clockCreate({n,seed});T.clockApply(s,['add','F']);const before=JSON.stringify(s),f=T.clockForecast(s);
 A.ok(f&&f.trace.length>0);A.equal(f.trace[0].step,0);A.equal(f.trace.at(-1).phase,f.phase);A.equal(JSON.stringify(s),before);A.ok(f.trace.every(q=>Number.isInteger(q.pos)&&Number.isInteger(q.step)));cases++;
}
console.log('PASS clock forecast trace',JSON.stringify({cases,negative:'forecast trace leaves live program unchanged'}));

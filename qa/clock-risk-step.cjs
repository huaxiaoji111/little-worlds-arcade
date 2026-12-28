'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
A.equal(T.clockForecastRisk(null),null);
A.equal(T.clockForecastRisk({trace:[{step:0,crash:false},{step:3,crash:false}]}),null);
A.deepEqual(T.clockForecastRisk({trace:[{step:0,crash:false},{step:4,pos:7,cmd:'F',crash:true}]}),{step:4,pos:7,cmd:'F'});
for(let seed=0;seed<24;seed++){const s=T.clockCreate({seed,n:5}),f=T.clockForecast(s);A.equal(f&&T.clockForecastRisk(f)?.step,f?.crash?f.trace.find(x=>x.crash)?.step:undefined)}
console.log('PASS deterministic clock forecast risk-step detection with negative and seeded cases');

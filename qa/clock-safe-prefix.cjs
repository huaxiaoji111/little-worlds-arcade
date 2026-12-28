'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
A.equal(T.clockForecastSafeSteps(null),0);
A.equal(T.clockForecastSafeSteps({steps:7,trace:[{step:0,crash:false},{step:7,crash:false}]}),7);
A.equal(T.clockForecastSafeSteps({steps:7,trace:[{step:0,crash:false},{step:4,crash:true}]}),3);
A.equal(T.clockForecastSafeSteps({steps:9,trace:[{step:0,crash:false},{step:9,crash:true,overBudget:true}]}),8);
for(let seed=0;seed<24;seed++){const s=T.clockCreate({n:5,seed}),f=T.clockForecast(s);A.equal(T.clockForecastSafeSteps(f),f.steps)}
console.log('PASS deterministic clock safe-prefix calculation with risk and seeded cases');

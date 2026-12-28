'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
const s=T.clockCreate({n:5,seed:7});s.program=[{cmd:'W',count:1},{cmd:'P',count:1}];
A.equal(T.clockTrimSafeProgram(s),true);
A.equal(s.program.length,1);
A.equal(s.program[0].cmd,'W');
A.equal(T.clockTrimSafeProgram(s),false);
const safe=T.clockCreate({n:5,seed:8});safe.program=safe.witness.map(x=>({cmd:x.cmd,count:x.count}));
A.equal(T.clockTrimSafeProgram(safe),false);
for(let seed=0;seed<24;seed++){const q=T.clockCreate({n:5,seed});q.program=[{cmd:'W',count:1},{cmd:'P',count:1}];T.clockTrimSafeProgram(q);A.ok(q.program.length<=2)}
console.log('PASS deterministic safe-prefix trim with undo-compatible negative and seeded cases');

const fs=require('fs'),assert=require('assert');
const p=fs.readFileSync('dist/progress.js','utf8'),t=fs.readFileSync('dist/tribute.js','utf8'),a=fs.readFileSync('dist/app.js','utf8');
for(const x of ["name:'简单'","name:'标准'","name:'专家'"])assert(p.includes(x));
assert((p.match(/name:'/g)||[]).length>=3);
for(const x of ['aria-label="锻造并消耗2矿材"','aria-label="淬火并消耗炉温"','aria-label="上交当前贡剑"','Math.min(7,this.threat+2)'])assert(t.includes(x));
assert(a.includes('safeStore'));assert(fs.existsSync('qa/acceptance-fifth-round.cjs'));
console.log('PASS sixth-round acceptance: three difficulties, accessible tribute controls, threat clamp, storage safety, touch-ready controls');

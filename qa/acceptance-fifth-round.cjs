const fs=require('fs'),assert=require('assert');
const catalog=fs.readFileSync('dist/catalog.js','utf8'),progress=fs.readFileSync('dist/progress.js','utf8'),tribute=fs.readFileSync('dist/tribute.js','utf8');
assert(progress.includes("casual:{name:'简单'"));
for(const n of ['normal:{name:\'标准\'','expert:{name:\'专家\''])assert(progress.includes(n));
for(const n of ['三把初始剑','锻造 +矿','淬火','刻词缀','上交贡剑','龙胃','七日'])assert(tribute.includes(n));
assert(catalog.includes('tribute:{title:'));console.log('PASS fifth-round acceptance: 3 difficulty labels, tribute loop, UI affordances, catalog registration');

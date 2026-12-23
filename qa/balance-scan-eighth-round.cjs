const fs=require('fs'),assert=require('assert');
const s=fs.readFileSync('dist/odyssey.js','utf8');
const blocks=[...s.matchAll(/([a-zA-Z]+):\{name:[\s\S]*?stages:\[([\s\S]*?)\]\}/g)];
let chapters=0,issues=[];
for(const [,id,body] of blocks){const rows=[...body.matchAll(/\['([^']+)',\s*(\d+),\s*'([^']+)'/g)];chapters+=rows.length;if(rows.length!==6)issues.push(id+':'+rows.length+' stages');for(const r of rows){if(!r[3].trim())issues.push(id+':empty objective')}}
assert(chapters>=84,'expected at least 84 worlds/chapter groups');assert.equal(issues.length,0,issues.join(','));
const app=fs.readFileSync('dist/app.js','utf8');assert(app.includes('重新加载大厅')&&app.includes('当前局尚未结算'));
const modes=fs.readFileSync('dist/progress.js','utf8');assert(modes.includes("name:'简单'")&&modes.includes("name:'标准'")&&modes.includes("name:'专家'"));
console.log(`PASS eighth-round balance scan: ${chapters} chapter definitions, no empty objectives, unified retry/exit copy, three difficulty labels`);

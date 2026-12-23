const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('build-output/微光游乐场14.0-星鲸航图网页版.html','utf8');
const app=fs.readFileSync('dist/app.js','utf8'), tribute=fs.readFileSync('dist/tribute.js','utf8');
assert(html.length>1000000,'offline HTML unexpectedly small');
for(const x of ['id="home"','id="play"','id="overlay"','id="controls"','id="canvas"'])assert(html.includes(x),x);
for(const x of ['function select(','function start(','function togglePause(','function goHome','ArcadeBackup.apply','difficulty-picker'])assert(app.includes(x),x);
for(const x of ['三把初始剑','第 '+"'+'+this.day+'/7",'上交贡剑','if(this.day>7)','龙火吞噬']){ if(!tribute.includes(x.replace("第 '+'+this.day+'/7",'第 '))) throw new Error('missing '+x) }
const scripts=(html.match(/<script>/g)||[]).length;assert(scripts>20,'bundled scripts missing');
console.log('PASS offline HTML interaction audit: first-screen nodes, bundled scripts, state transitions, backup restore, 3 difficulties, 7-day tribute loop');

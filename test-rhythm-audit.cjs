const fs=require('fs'),vm=require('vm'),assert=require('assert');
let stored={},w={localStorage:{getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v}};vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'dist/puzzle-new.js'),'utf8'),{window:w});let R=w.ArcadeNew.rhythm;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function chart(difficulty,song=0,stage=0){let result=[],tones=[];let r=new R({difficulty,scenario:stage?{stage}:null,sfx(){},toast(){},tone(...x){tones.push([r.t,x])},end(...x){result.push(x)}});if(!stage)r.chooseSong(song);return {r,result,tones}}
let charts=0,minGap={casual:10,normal:10,expert:10},removed=0;
function audit(c){
 const r=c.r,prev=[-1e6,-1e6,-1e6,-1e6];
 for(const n of r.notes){assert(n.t>=0&&n.t<r.length);assert(n.lane>=0&&n.lane<4);let gap=n.t-prev[n.lane];assert(gap>=r.minGap-1e-6,'gap '+gap);minGap[r.difficulty]=Math.min(minGap[r.difficulty],gap);prev[n.lane]=n.t;}
 for(let i=0;i<r.chords.length;i++){let p=r.notes.filter(n=>n.chord===i);assert(p.length===2&&p[0].lane!==p[1].lane&&p[0].t===p[1].t)}
 for(let i=0;i<r.echoes.length;i++){let p=r.notes.filter(n=>n.echo===i);assert(p.length===2&&p[0].lane!==p[1].lane&&p[0].t<p[1].t)}
 for(let n of r.notes.filter(n=>n.extra||n.tail))assert(r.beats.some(b=>b.t===n.t));
 charts++;
}
function run(c,mode,seed=1){
 let r=c.r;let rand=rng(seed),events=[];r.startSong();
 if(mode==='perfect'||mode==='human'){
  for(const n of r.notes){if(mode==='human'&&rand()<.11)continue;let offset=mode==='human'?(rand()-.5)*r.goodWindow*1.1:0;events.push({t:n.t+offset,l:n.lane});if(mode==='human'&&rand()<.025)events.push({t:n.t+.08,l:(n.lane+1)%4})}
 }else if(mode==='spam'){
  for(let time=0;time<r.length+.25;time+=.04)for(let lane=0;lane<4;lane++)events.push({t:time,l:lane});
 }else if(mode==='allbeats'){
  for(let time of [...new Set(r.notes.map(n=>n.t))])for(let lane=0;lane<4;lane++)events.push({t:time,l:lane});
 }
 events.sort((a,b)=>a.t-b.t);
 let index=0;while(r.t<r.length+.8&&!r.ended){let step=Math.min(1/60,events[index]?.t-r.t||1/60);if(step>1e-8)r.update(step);while(events[index]&&events[index].t<=r.t+1e-8){r.tap(events[index++].l)}}
 assert(r.ended&&c.result.length===1);assert(r.perfect+r.good+r.miss===r.total);assert(r.score>=0&&Number.isFinite(r.score));return {score:r.score,acc:r.accuracy(true).toFixed(3),coverage:(r.hits/r.total).toFixed(3),q:c.result[0][4].campaignQualified,strays:r.strays,notes:r.total};
}
for(let difficulty of ['casual','normal','expert'])for(let song=0;song<9;song++){let c=chart(difficulty,song);audit(c);let perfect=run(c,'perfect');assert(perfect.acc==='1.000'&&perfect.coverage==='1.000'&&c.r.duetsHit===c.r.chords.length&&c.r.echoHits===c.r.echoes.length);assert(c.tones.length>=c.r.beats.length*2);}
for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){
 let perfect=run(chart(difficulty,0,stage),'perfect'),human=run(chart(difficulty,0,stage),'human'),spam=run(chart(difficulty,0,stage),'spam'),all=run(chart(difficulty,0,stage),'allbeats');
 assert(perfect.q);assert(!spam.q&&!all.q,JSON.stringify({stage,difficulty,spam,all}));console.log(stage,difficulty,JSON.stringify({perfect,human,spam,all}));
}
let c=chart('normal',0,1),r=c.r;r.startSong();while(r.t<0)r.update(.027);let n=r.notes[0],orig=r.hits;r.tap(n.lane);r.tap(n.lane);assert.equal(r.hits,orig+1);r.tap(-1);assert.equal(r.hits,orig+1);r.finish();assert(!r.ended);console.log('Charts:',charts,'minimum gaps:',JSON.stringify(minGap),'records keys',Object.keys(JSON.parse(stored['odyssey-rhythm-records-v1'])).length)

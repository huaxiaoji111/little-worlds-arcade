'use strict';
const A=require('node:assert/strict'),{MOS,genMosaic,Mosaic}=require('../dist/nova-logic-builder.js'),fs=require('node:fs');
// Independent enumeration uses public line clues ONLY (no engine candidate
// generators, no underlying solution pattern). Stop when two answers found.
const allCache=new Map();
function options(n,clue,split){
 if(!allCache.has(n)){let arr=[];for(let m=0;m<1<<n;m++){let runs=[],length=0,left=0,right=0;for(let i=0;i<=n;i++){let bit=i<n&&(m>>i&1);if(bit){length++;if(i<Math.floor(n/2))left++;else right++}else if(length){runs.push(length);length=0}}arr.push({m,key:runs.join(','),l:left,r:right})}allCache.set(n,arr)}
 return allCache.get(n).filter(x=>clue?x.key===clue.join(','):!split||x.l===split[0]&&x.r===split[1]).map(x=>x.m);
}
function unique(n,h,limit=2){let row=h.row.map((c,i)=>options(n,c,h.rowSplit?.[i])),col=h.col.map((c,i)=>options(n,c,h.colSplit?.[i])),count=0,nodes=0,witness=null,order=Array.from({length:n},(_,i)=>i).sort((a,b)=>row[a].length-row[b].length);
 function solve(d,cc,rs){nodes++;if(d===n){count++;if(count===1)witness=rs.slice();return}
  let at=order[d];for(let m of row[at]){let q=cc.map((arr,i)=>arr.filter(x=>(x>>at&1)===(m>>i&1)));if(q.some(a=>!a.length))continue;let next=rs.slice();next[at]=m;solve(d+1,q,next);if(count>=limit)return}
 }
 solve(0,col,[]);return {count,nodes,grid:witness?.map(m=>Array.from({length:n},(_,i)=>m>>i&1))};
}
module.exports={unique};
if(require.main===module){
let rows=[],total=0,essential=0,count=Number(process.argv[2]||24),all=new Set(),minRemoved=Infinity;
for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){
 let rec={stage,mode,samples:0,splitMin:Infinity,splitMax:0,essentialMin:Infinity,essentialMax:0,essentialProofs:0,maxSearchNodes:0,patterns:0};
 let patterns=new Set();for(let i=0;i<=count;i++){let p=genMosaic(MOS[stage-1],i?131071*i+17*stage:100+stage,!!i,mode),h=p.hints,n=MOS[stage-1].n;
  let s=unique(n,h);A.equal(s.count,1);A.deepEqual(s.grid,p.solution);
  let splits=0,critical=0;for(let axis of ['row','col'])for(let j=0;j<n;j++)if(h[axis+'Split']?.[j]){
   splits++;let copy=JSON.parse(JSON.stringify(h));copy[axis+'Split'][j]=null;let a=unique(n,copy);
   if(a.count===2){critical++;essential++}
  }
  A.equal(splits,p.splitCount);
  if(stage<3)A.equal(splits,0);else {A.equal(splits,p.splitTarget);A.ok(critical>=(stage===6?2:1),'a split clue must rule out alternate public solutions');minRemoved=Math.min(minRemoved,critical)}
  A.ok(critical>=p.neededSplitCount);rec.samples++;rec.splitMin=Math.min(rec.splitMin,splits);rec.splitMax=Math.max(rec.splitMax,splits);rec.essentialMin=Math.min(rec.essentialMin,critical);rec.essentialMax=Math.max(rec.essentialMax,critical);rec.maxSearchNodes=Math.max(rec.maxSearchNodes,s.nodes);rec.essentialProofs+=critical;patterns.add(JSON.stringify(p.solution));all.add(stage+JSON.stringify(p.solution));total++;
 }
 rec.patterns=patterns.size;rows.push(rec);console.log('PASS',stage,mode,rec.samples,'unique hybrid maps, split',rec.splitMin+'..'+rec.splitMax,'essential',rec.essentialMin+'..'+rec.essentialMax,'distinct',rec.patterns);
}
// Actual input/settlement including error feedback for split or ordinary clues.
let out=[],g=new Mosaic({scenario:{stage:6},difficulty:'normal',sfx(){},toast(){},end(...a){out.push(a)}}),a=unique(g.n,g.puzzle.hints).grid,p=g.geom();
for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++)if(a[y][x]){g.pointer('down',p.x+(x+.5)*p.step,p.y+(y+.5)*p.step,1);g.pointer('up',0,0,1)}
let y=g.puzzle.hints.rowSplit.findIndex(Boolean),x=a[y].findIndex(v=>v===1);if(x<0)x=0;g.pick(y,x);A.equal(g.submit(),false);A.ok(g.badRows.includes(y));A.equal(out.length,0);g.pick(y,x);A.ok(g.submit());A.equal(out.length,1);A.equal(out[0][4].campaignQualified,true);
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/mosaic-hybrid-audit.json',JSON.stringify({scope:'Independent row DFS from visible run lengths and split ink counts, with witnesses of two solutions upon removing essential split clues. Not human playability.',total,essentialProofs:essential,uniquePatterns:all.size,rows},null,2)+'\n');console.log('PASS',total,'unique maps',essential,'proven necessary split statements',all.size,'distinct silhouettes');
}

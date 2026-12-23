'use strict';
const fs=require('node:fs'),D=require('../test-dream.cjs'),A=require('node:assert/strict');
const modes=['casual','normal','expert'],N=Number(process.argv[2]||30),keys=['nonogram','domino','flood','crown'];
const seq=n=>Array.from({length:n},(_,i)=>i),med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
const pair=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
const adj=(p,w,h)=>[p-w,p+w,p%w?p-1:-1,p%w<w-1?p+1:-1].filter(q=>q>=0&&q<w*h);
function tap(g,p){const {x,y}=Dream.pos(g.grid,p);g.pointer('down',x,y,1);g.pointer('up',x,y,1)}
function nonogram(g){let n=g.n,board=Array(n*n).fill(-1),axes=[...seq(n).map(y=>seq(n).map(x=>y*n+x)),...seq(n).map(x=>seq(n).map(y=>y*n+x))],opts=[...g.rows,...g.cols].map(c=>DreamPuzzle.patterns(n,c)),rounds=0,again=true;
 for(let j of g.givens||[])board[j]=1;if(!g.markAll)for(let j of g.seals||[])board[j]=0;while(again){again=false;rounds++;for(let j=0;j<axes.length;j++){let a=axes[j];opts[j]=opts[j].filter(p=>p.every((v,i)=>board[a[i]]===-1||board[a[i]]===v));A.ok(opts[j].length);for(let i=0;i<n;i++)if(board[a[i]]===-1&&opts[j].every(p=>p[i]===opts[j][0][i])){board[a[i]]=opts[j][0][i];again=true}}}
 let unknown=board.filter(v=>v<0).length; if(!unknown){g.action('fill');board.forEach((v,p)=>{if(v&&!g.board[p])tap(g,p)});if(!g.done){g.action('cross');board.forEach((v,p)=>{if(!v&&(g.markAll||g.seals.has(p)))tap(g,p)})}A.ok(g.done)}return {lineLogicSolved:!unknown,unknown,rounds,actions:g.moves}}
function domino(g){let used=Array(g.n).fill(false),stock={...g.stock},count=0,nodes=0,first=null,path=[],cap=150000,aborted=false;
 function dfs(){if(++nodes>cap){aborted=true;return}if(count>=2||aborted)return;let p=-1,opts=null;for(let i=0;i<g.n;i++)if(!used[i]){let q=adj(i,g.w,g.h).filter(j=>!used[j]&&stock[pair(g.board[i],g.board[j])]>0&&!g.closed.has(pair(i,j))&&[i,j].every(p=>!g.orient.has(p)||g.orient.get(p)===(Math.abs(i-j)===1?'H':'V')));if(!q.length)return;if(!opts||q.length<opts.length){p=i;opts=q;if(q.length===1)break}}if(p<0){count++;if(!first)first=path.slice();return}used[p]=true;for(let q of opts){let k=pair(g.board[p],g.board[q]);used[q]=true;stock[k]--;path.push([p,q]);dfs();path.pop();stock[k]++;used[q]=false;if(count>=2||aborted)break}used[p]=false}
 dfs();if(first){for(let [p,q] of first){tap(g,p);tap(g,q)}A.ok(g.done)}return {countAtMost2:count,nodes,aborted,actions:g.moves}}
function flood(g){
 // Bounded visible-state search: prefer maximal area gain; respect public ink and final hue.
 let nodes=0,cap=250000,seen=new Set,solution=null;
 function dfs(board,ink,path){if(++nodes>cap)return false;let area=DreamPuzzle.region(board,g.w,g.w).size;if(area===board.length&&(g.goalColor<0||board[0]===g.goalColor)){solution=path;return true}if(path.length===g.limit)return false;
 let key=board.join('')+'|'+ink.join(',')+'|'+path.length;if(seen.has(key))return false;seen.add(key);
 let opts=seq(g.k).filter(k=>k!==board[0]&&ink[k]>0).map(k=>{let b=DreamPuzzle.flood(board,g.w,g.w,k);return {k,b,size:DreamPuzzle.region(b,g.w,g.w).size}}).filter(q=>q.size>area||area===board.length&&q.k===g.goalColor).sort((a,b)=>b.size-a.size);
 for(let q of opts){let rem=ink.slice();rem[q.k]--;if(dfs(q.b,rem,[...path,q.k]))return true;if(nodes>cap)return false}return false}
 let solved=dfs(g.board.slice(),g.ink.slice(),[]);if(solved){for(let k of solution)g.action('c'+k);A.ok(g.done)}return {solved,nodes,actions:g.moves,budget:g.limit,spare:g.limit-g.moves}
}
function crown(g){let n=g.n,cols=Array(n).fill(-1);for(let p of g.fixed)cols[Math.floor(p/n)]=p%n;let nodes=0,path=null,cap=150000;
 function good(y,x){for(let j=0;j<n;j++)if(j!==y&&cols[j]>=0&&(cols[j]===x||Math.abs(cols[j]-x)===Math.abs(j-y)))return false;return !g.blocked.has(y*n+x)&&(!g.district||cols.every((v,j)=>v<0||j===y||g.district[j*n+v]!==g.district[y*n+x]))}
 function dfs(){if(++nodes>cap)return false;let row=-1,ops=null;for(let i=0;i<n;i++)if(cols[i]<0){let ok=seq(n).filter(x=>good(i,x));if(!ok.length)return false;if(!ops||ok.length<ops.length){row=i;ops=ok}}if(row<0){if(g.dark>=0&&cols.filter((v,j)=>(v+j)%2).length!==g.dark)return false;path=cols.slice();return true}for(let x of ops){cols[row]=x;if(dfs())return true;cols[row]=-1}return false}
 let ok=dfs();if(ok){for(let y=0;y<n;y++){let p=y*n+path[y];if(!g.fixed.includes(p))tap(g,p)}A.ok(g.done)}return {nodes,solved:ok,actions:g.moves}}
const solvers={nonogram,domino,flood,crown},out={note:'Independent public-state diagnostic for four reworked games. Nonogram uses line-only propagation and stops when no cell can be forced; Domino counts legal pairings up to 2 (alternative legal tilings are not a bug); Flood searches public ink, hue and region state; Crown uses minimum remaining row candidates. Search counts are solver-specific, not estimates of human playability.',seedsPerCell:N,cases:0,games:{}};
for(let key of keys){let cells=[];for(let stage=1;stage<=6;stage++)for(let mode of modes){let samples=[];for(let i=0;i<N;i++){let r=D.build(key,stage,mode,Math.imul(i+3131,2654435761)>>>0),s=solvers[key](r.g);if(r.g.done)A.equal(r.result[0][4].campaignQualified,true,key+' settlement');samples.push(s);out.cases++}let entry={stage,mode,samples};let metrics={};for(let k of Object.keys(samples[0])){let vals=samples.map(s=>s[k]);if(typeof vals[0]==='boolean')metrics[k]=vals.filter(Boolean).length;else metrics[k+'Median']=med(vals)}if(key==='domino')metrics.multipleLegal= samples.filter(s=>s.countAtMost2>=2).length;entry.metrics=metrics;cells.push(entry)}out.games[key]=cells;console.log(key,JSON.stringify(cells.filter(x=>x.mode==='expert').map(x=>[x.stage,x.metrics])))}
fs.writeFileSync('build-output/logic-depth-audit.json',JSON.stringify(out,null,2)+'\n');

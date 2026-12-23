'use strict';
// Independent rule-based planners: don't read generator solutions, scramble or route history.
// Seed witnesses for all eight; separate bounded visible planners for six, and explicit limitations.
const A=require('node:assert/strict'),fs=require('node:fs'),C=require('./test-constellation.cjs'),H=require('./test-horizon.cjs');
const keys=['constella','lantern','cargo','weave','bridges','sudoku','slide','maze'],modes=['casual','normal','expert'],N=Number(process.argv[2]||20);
const ids=n=>Array.from({length:n},(_,i)=>i), D=[[0,-1],[-1,0],[0,1],[1,0]],key=(g,d)=>g.key(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'][d],true);
function next(p,d,w){let x=p%w+D[d][0],y=Math.floor(p/w)+D[d][1];return x>=0&&y>=0&&x<w&&y<w?y*w+x:-1}
function tap(g,p){g.pointer('down',p.x,p.y,1);g.pointer('up',p.x,p.y,1)}
function median(a){let b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null}
function bridges(g){
 let vals=g.edges.map((_,j)=>g.fixed.has(j)?g.links[j]:g.capacity[j]===0?0:-1),inc=ids(g.n).map(n=>g.edges.map((e,j)=>e.includes(n)?j:-1).filter(j=>j>=0)),nodes=0;
 function dfs(){nodes++;let ix=-1,avail=null;
  for(let n=0;n<g.n;n++){let remain=g.required[n]-inc[n].reduce((s,j)=>s+Math.max(0,vals[j]),0),open=inc[n].filter(j=>vals[j]<0),cap=open.reduce((s,j)=>s+g.capacity[j],0);if(remain<0||remain>cap)return null;if(!open.length)continue;
   for(let j of open){let lo=Math.max(0,remain-cap+g.capacity[j]),hi=Math.min(remain,g.capacity[j]),choices=ids(hi-lo+1).map(v=>v+lo);if(!avail||choices.length<avail.length){ix=j;avail=choices}}
  }
  if(ix<0){let seen=new Set([0]),q=[0];for(let a of q)for(let j of inc[a])if(vals[j]>0){let b=g.edges[j].find(x=>x!==a);if(!seen.has(b)){seen.add(b);q.push(b)}}return seen.size===g.n?vals.slice():null}
  for(let v of avail){vals[ix]=v;let r=dfs();if(r)return r}vals[ix]=-1;return null
 }
 let v=dfs();A.ok(v);for(let j=0;j<v.length;j++)for(let t=g.links[j];t<v[j]&&!g.done;t++)g.flip(j);return {nodes,steps:g.moves}
}
function sudoku(g){
 let n=g.w,b=g.given.slice(),nodes=0,branches=0;let cages=g.cages.map(c=>({...c}));let cageBy=new Map(cages.flatMap(c=>c.cells.map(p=>[p,c])));
 function legal(p,v){let row=Math.floor(p/n),col=p%n;for(let j=0;j<n;j++){if(b[row*n+j]===v||b[j*n+col]===v)return false}let y=Math.floor(row/g.bh)*g.bh,x=Math.floor(col/g.bw)*g.bw;for(let a=y;a<y+g.bh;a++)for(let k=x;k<x+g.bw;k++)if(b[a*n+k]===v)return false;let c=cageBy.get(p);if(!c)return true;let sum=v,z=0,used=new Set([v]);for(let q of c.cells)if(q!==p){if(!b[q])z++;else {if(used.has(b[q]))return false;used.add(b[q]);sum+=b[q]}}let can=ids(n).map(q=>q+1).filter(q=>!used.has(q));return can.length>=z&&sum+can.slice(0,z).reduce((a,b)=>a+b,0)<=c.sum&&sum+can.slice(can.length-z).reduce((a,b)=>a+b,0)>=c.sum}
 let out=[],limit=100000;function dfs(){if(++nodes>limit)return;let p=-1,ops=null;for(let q=0;q<b.length;q++)if(!b[q]){let can=ids(n).map(j=>j+1).filter(v=>legal(q,v));if(!can.length)return;if(!ops||can.length<ops.length){ops=can;p=q;if(can.length===1)break}}
  if(p<0){out.push(b.slice());return}if(ops.length>1)branches++;for(let v of ops){b[p]=v;dfs();b[p]=0;if(out.length>1||nodes>limit)return}}
 dfs();A.equal(out.length,1,'public clues uniquely solved');A.ok(nodes<=limit);for(let j=0;j<b.length&&!g.done;j++)if(!g.given[j]){tap(g,g.pos(j));g.key(String(out[0][j]),true)}return {nodes,branches,steps:g.moves,empty:g.given.filter(v=>!v).length}
}
function maze(g){
 const encode=(a,b,p,f)=>[a,b,p,f].join(','),start=[g.left,g.right,g.phase,g.flags],q=[start],prev=new Map([[encode(...start),null]]);let found=null;
 for(let z of q){let [a,b,p,f]=z,k=encode(...z);if(a===g.goal1&&b===g.goal2&&(!g.runes.length||f===3)){found=k;break}
  let map=g.modeRule===0?[0,3,2,1]:g.modeRule===1?[2,1,0,3]:g.modeRule===2?[3,0,1,2]:p?[2,1,0,3]:[0,3,2,1];
  for(let d=0;d<4;d++){let x=next(a,d,g.w),y=next(b,map[d],g.w);if(x<0||g.wall1.has(x))x=a;if(y<0||g.wall2.has(y))y=b;if(x===a&&y===b)continue;let w=[x,y,g.modeRule===3?1-p:0,f|(x===g.runes[0]?1:0)|(y===g.runes[1]?2:0)],v=encode(...w);if(!prev.has(v)){prev.set(v,[k,d]);q.push(w)}}
 }
 A.ok(found);let path=[];for(let r=prev.get(found);r;r=prev.get(r[0]))path.push(r[1]);path.reverse();for(let d of path)g.action('d'+d);return {nodes:prev.size,steps:path.length}
}
function lantern(g){
 // Independent binary elimination, visible switch geometry only (no use of CP.lightsSolve).
 let n=g.w*g.w,rows=ids(n).map(i=>({m:0n,v:g.board[i]})),col=ids(n).filter(j=>!g.locked.has(j));
 for(let j of col){let x=j%g.w,y=Math.floor(j/g.w);for(let k of ids(n)){let dx=Math.abs(k%g.w-x),dy=Math.abs(Math.floor(k/g.w)-y);if(k===j||(g.diagonal.has(j)?dx===1&&dy===1:dx+dy===1))rows[k].m|=1n<<BigInt(j)}}
 let rank=0,piv=[];for(let j of col){let bit=1n<<BigInt(j),p=rows.findIndex((r,i)=>i>=rank&&!!(r.m&bit));if(p<0)continue;[rows[rank],rows[p]]=[rows[p],rows[rank]];for(let k=0;k<n;k++)if(k!==rank&&(rows[k].m&bit)){rows[k].m^=rows[rank].m;rows[k].v^=rows[rank].v}piv.push(j);rank++}
 A.ok(rows.slice(rank).every(r=>!r.v));let v=piv.filter((_,i)=>rows[i].v);for(let j of v)tap(g,g.pos(j));return {steps:v.length,rank,available:col.length}
}
function solveCargo(g,cap=12000){
 let init=[...g.boxIds].sort((a,b)=>a[1]-b[1]).map(x=>x[0]),target=[...g.targetIds].sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
 const md=(a,b)=>Math.abs(a%8-b%8)+Math.abs(Math.floor(a/8)-Math.floor(b/8));
 const heuristic=a=>g.labeled?a.reduce((s,p,i)=>s+md(p,target[i]),0):a.reduce((s,p)=>s+Math.min(...target.map(t=>md(p,t))),0);
 const code=(p,b)=>p+'|'+(g.labeled?b:b.slice().sort((a,b)=>a-b)).join(',');
 const heap=[];function push(x){heap.push(x);for(let i=heap.length-1;i>0;){let p=(i-1)>>1;if(heap[p].f<=x.f)break;heap[i]=heap[p];heap[p]=x;i=p}}function pop(){let out=heap[0],x=heap.pop();if(heap.length){heap[0]=x;for(let i=0;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=x.f)break;heap[i]=heap[j];heap[j]=x;i=j}}return out}
 let start={p:g.player,b:init,w:0,c:0,path:[],f:heuristic(init)*3},vis=new Map([[code(start.p,start.b),0]]);push(start);let expanded=0;
 while(heap.length&&expanded<cap){let a=pop();expanded++;if(!heuristic(a.b)){for(let d of a.path)key(g,d);return {nodes:expanded,steps:a.w,pushCost:a.c}}
  let occupied=new Set(a.b),walk=new Map([[a.p,[]]]),q=[a.p];for(let p of q)for(let d=0;d<4;d++){let v=next(p,d,8);if(v<0||g.walls.has(v)||occupied.has(v)||walk.has(v))continue;walk.set(v,[...walk.get(p),d]);q.push(v)}
  for(let [i,p] of a.b.entries())for(let d=0;d<4;d++){let to=next(p,d,8),back=next(p,(d+2)%4,8);if(to<0||g.walls.has(to)||occupied.has(to)||!walk.has(back))continue;
   let wrong=g.labeled?target[i]!==to:!target.includes(to),wall=di=>{let p=next(to,di,8);return p<0||g.walls.has(p)};if(wrong&&(wall(0)||wall(2))&&(wall(1)||wall(3)))continue;
   let b=a.b.slice();b[i]=to;let path=[...walk.get(back),d],w=a.w+path.length,c=a.c+(g.heavy&&i%2?2:1);if(w>g.budget||g.heavy&&c>g.energyLimit)continue;let k=code(p,b),score=w+c;if((vis.get(k)??Infinity)<=score)continue;vis.set(k,score);push({p,b,w,c,path:[...a.path,...path],f:w+c+heuristic(b)*5})
  }
 }return {nodes:expanded,unsolved:true}
}
function exactSlide(g,cap=120000){
 // IDA* on public board, immutable target cells and blocked rails. Budgeted, not guaranteed on hardest seeds.
 let b=g.board.slice(),t=g.target,loc=Object.fromEntries(t.map((v,i)=>[v,i])),n=g.w,blank=g.blank,explored=0,path=[];
 const h=()=>b.reduce((a,v,i)=>a+(v?Math.abs(i%n-loc[v]%n)+Math.abs(Math.floor(i/n)-Math.floor(loc[v]/n)):0),0);
 function dfs(p,depth,limit,prev){if(++explored>cap)return Infinity;let est=h(),v=depth+est;if(v>limit)return v;if(est===0)return true;let min=Infinity;for(let d=0;d<4;d++){if(d===prev)continue;let q=next(p,d,n);if(q<0||g.fixed.has(q)||g.closed.has(p<q?p+':'+q:q+':'+p))continue;[b[p],b[q]]=[b[q],b[p]];path.push(d);let r=dfs(q,depth+1,limit,(d+2)%4);if(r===true)return true;path.pop();[b[p],b[q]]=[b[q],b[p]];min=Math.min(min,r);if(explored>cap)break}return min}
 let limit=h();while(limit<=g.budget&&explored<=cap){let r=dfs(blank,0,limit,-1);if(r===true){for(let d of path)key(g,d);return {nodes:explored,steps:path.length}}if(!Number.isFinite(r))break;limit=r}return {nodes:explored,unsolved:true}
}
const visible={constella:g=>({nodes:C.solve.constella(g),steps:g.used.size}),lantern,cargo:solveCargo,bridges,sudoku,slide:exactSlide,maze};
const report={note:'All seeded witness cases use legal runtime input. Independent public-state planners do not read hidden generator paths; bounded Cargo/Slide misses are reported, not mistaken for impossible levels. Weave is witness-tested only. Computational effort and shortest paths are proxies, not human difficulty.',games:{}};
function lib(k){return ['constella','lantern','cargo','weave'].includes(k)?C:H}
for(let k of keys){let l=lib(k),summary=report.games[k]={witness:0,visible:0,visibleMiss:0,stages:[]};
 for(let i=0;i<6;i++){let row={stage:i+1,visibleAttempts:0,visibleSolved:0,steps:[],nodes:[],misses:[],witness:0,boards:[]};for(let m of modes)for(let seed=0;seed<N;seed++){
  let num=Math.imul(seed+169+126*i,2654435761)>>>0,x=l.run(k,i,m,num);l.solve[k](x.g);A.ok(x.result?.ok,k+' witness '+i+' '+m+' '+num);summary.witness++;row.witness++;
  if(visible[k]&&seed<3){let y=l.run(k,i,m,num);let r=visible[k](y.g);row.visibleAttempts++;if(y.result?.ok){row.visibleSolved++;summary.visible++;if(r.steps!==undefined)row.steps.push(r.steps);if(r.nodes!==undefined)row.nodes.push(r.nodes)}else {A.ok(r.unsolved,k+' visible planner did not settle '+i+' '+m);summary.visibleMiss++;row.misses.push({seed:num,mode:m,expanded:r.nodes})}}
 }
 row.medianSteps=median(row.steps);row.medianSearchStates=median(row.nodes);delete row.steps;delete row.nodes;delete row.boards;summary.stages.push(row)
 }
 console.log(k,summary.witness+' witness',summary.visible+' visible',summary.visibleMiss+' bounded misses',summary.stages.map(s=>s.medianSteps).join(','))
}
// Direct adversarial regression: do not infer usability from witness wins.
let x=C.run('constella',5,'expert'),g=x.g;let wrong=g.nodes.find(n=>n!==g.start);g.select(wrong);A.equal(g.trail.length,0);C.solve.constella(g);A.ok(x.result.ok);
x=C.run('lantern',5,'expert');g=x.g;let locked=[...g.locked][0],b=g.board.slice(),moves=g.moves;g.press(locked);A.deepEqual(g.board,b);A.equal(g.moves,moves);let diag=[...g.diagonal].find(j=>!g.locked.has(j));let before=g.board.slice();g.press(diag);let x0=diag%g.w,y0=Math.floor(diag/g.w);A.ok(g.board.every((v,j)=>v===(before[j]^Number(j===diag||Math.abs(j%g.w-x0)===1&&Math.abs(Math.floor(j/g.w)-y0)===1))));
x=C.run('cargo',5,'expert');g=x.g;g.boxes=new Set(g.targets);let pairs=[...g.targetIds];g.boxIds=new Map(pairs.map(([p,id])=>[p,(id+1)%pairs.length]));A.equal(g.placed,0,'wrong cargo IDs cannot settle');
x=C.run('weave',5,'expert');g=x.g;let [k,d]=[...g.gears][0];b=g.board.slice();g.rotate(k[0],+k[1],-d);A.deepEqual(g.board,b);g.rotate(k[0],+k[1],d);for(let p of g.pins)A.equal(g.board[p],g.target[p]);g.action('undo');A.deepEqual(g.board,b);
x=H.run('bridges',5,'expert');g=x.g;let j=[...g.fixed][0],v=g.links[j];g.flip(j);A.equal(g.links[j],v);j=g.capacity.indexOf(0);if(j>=0){g.flip(j);A.equal(g.links[j],0)}
x=H.run('sudoku',5,'expert');g=x.g;j=g.given.indexOf(0);g.cursor=j;g.action('notes');g.action('n1');A.equal(g.board[j],0);A.ok(g.notes[j].has(1));g.action('undo');A.ok(!g.notes[j].has(1));g.action('notes');A.equal(g.noteMode,false);A.ok(g.cages.some(c=>c.cells.length===3));
x=H.run('slide',5,'expert');g=x.g;b=g.board.slice();g.move([...g.fixed][0]);A.deepEqual(g.board,b);A.ok(g.target.some((v,j)=>v!==(j+1)%g.board.length));A.ok(g.closed.has('5:6'));
x=H.run('maze',5,'expert');g=x.g;g.left=g.goal1;g.right=g.goal2;g.flags=0;g.check();A.ok(!g.done,'cannot finish without runes');g.flags=3;g.check();A.ok(x.result.ok);
report.negativeMechanics=8;report.campaignCurves={cargo:{},maze:{}};
for(let m of modes){let lower=ids(6).map(i=>C.run('cargo',i,m).g.lowerBound),paths=ids(6).map(i=>H.run('maze',i,m).g.solution.length);A.ok(lower.every((v,i)=>!i||v>lower[i-1]),'authored Cargo push-distance lower bound must increase in every difficulty');A.ok(paths.every((v,i)=>!i||v>paths[i-1]),'authored Maze shortest route must increase in every difficulty');report.campaignCurves.cargo[m]=lower;report.campaignCurves.maze[m]=paths}

if(process.env.WAVE4_REPORT)fs.writeFileSync(process.env.WAVE4_REPORT,JSON.stringify(report,null,2)+'\n');
console.log('PASS all eight rule-specific negative tests');

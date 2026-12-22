/* Atlas laboratory — four procedurally constructed, independently solvable games. */
(function(g){
'use strict';
const V=g.SkyVoyage,R=V.random,H=V.hash,SH=V.shuffle,range=n=>Array.from({length:n},(_,i)=>i),own=(o,k)=>o&&Object.hasOwn(o,k),obj=x=>x&&typeof x==='object'&&!Array.isArray(x),integer=(x,a,b,d=a)=>Number.isSafeInteger(x)?Math.max(a,Math.min(b,x)):d,eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const GAMES=[
 {id:'beacons',name:'星门路由',art:'voyage-lab0',desc:'沿三轨有向星门前进，精确匹配燃料与三种星标数量。'},
 {id:'balance',name:'云舟载衡',art:'voyage-lab1',desc:'把所有货箱分配给三个船舱，同时满足载重与色彩配额。'},
 {id:'stained',name:'双彩花窗',art:'voyage-lab2',desc:'由两种色块的行列连续段线索推理唯一玻璃图案。'},
 {id:'schedule',name:'工署时隙',art:'voyage-lab3',desc:'在有限工位、禁止时段、工期和前置任务下安排全部工作。'}
],GAME=Object.fromEntries(GAMES.map(x=>[x.id,x])),CHAPTERS=6,MAX_LOG=256;
function puzzleSpec(raw){
 if(!obj(raw)||!own(GAME,raw.game)||!Number.isSafeInteger(raw.stage)||raw.stage<0||raw.stage>CHAPTERS||!Number.isSafeInteger(raw.seed)||raw.seed<0||raw.seed>0xffffffff)return null;
 return {game:raw.game,stage:raw.stage,seed:raw.seed};
}
function chapter(game,n){return {game,stage:n,seed:H('sky-atlas-official:'+game+':'+n)}}
function genBeacons(r,n){
 let len=4+Math.floor((n-1)/2),cols=range(len).map(()=>range(3).map(()=>({cost:1+Math.floor(r()*4),color:Math.floor(r()*3)}))),path=range(len).map(()=>Math.floor(r()*3)),gates=range(len-1).map((_,i)=>range(3).map(a=>range(3).map(b=>r()<.62||a===path[i]&&b===path[i+1]))),goal={cost:0,counts:[0,0,0]};
 for(let i=0;i<len;i++){let x=cols[i][path[i]];goal.cost+=x.cost;goal.counts[x.color]++}
 return {cols,gates,goal,witness:path};
}
function genBalance(r,n){
 let count=6+2*Math.floor((n-1)/2),items=range(count).map((_,i)=>({id:i,weight:1+Math.floor(r()*7),color:Math.floor(r()*3)})),inds=SH(range(count),r),solution=range(count).map(()=>-1);inds.forEach((k,i)=>solution[k]=i%3);
 let goals=range(3).map((_,i)=>({weight:items.filter(x=>solution[x.id]===i).reduce((s,x)=>s+x.weight,0),counts:range(3).map(c=>items.filter(x=>solution[x.id]===i&&x.color===c).length)}));
 return {items,goals,witness:solution}
}
function clue(row){let out=[],last=0,n=0;for(let x of row){if(x&&x===last)n++;else{if(last)out.push([last,n]);last=x;n=x?1:0}}if(last)out.push([last,n]);return out}
function sameClue(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function rowOptions(n,cl,fixed){let a=[],len=Math.pow(3,n);for(let mask=0;mask<len;mask++){let x=mask,row=range(n).map(()=>{let v=x%3;x=Math.floor(x/3);return v});if(fixed.some(([j,v])=>row[j]!==v))continue;if(sameClue(clue(row),cl))a.push(row)}return a}
function solveStained(n,rows,cols,fixed,limit=2){
 let rr=rows.map((a,i)=>rowOptions(n,a,fixed.filter(x=>Math.floor(x[0]/n)===i).map(([k,v])=>[k%n,v]))),cc=cols.map((a,j)=>rowOptions(n,a,fixed.filter(x=>x[0]%n===j).map(([k,v])=>[Math.floor(k/n),v]))),out=[];
 function dfs(i,board,candidates){if(out.length>=limit)return;if(i===n){out.push(board.flat());return}for(let row of rr[i]){let next=candidates.map((cs,j)=>cs.filter(x=>x[i]===row[j]));if(next.every(x=>x.length))dfs(i+1,[...board,row],next);if(out.length>=limit)return}}dfs(0,[],cc);return out;
}
function genStained(r,n){
 let size=4+Math.floor((n-1)/2),solution=range(size*size).map(()=>Math.floor(r()*3)),rows=range(size).map(i=>clue(solution.slice(i*size,(i+1)*size))),cols=range(size).map(j=>clue(range(size).map(i=>solution[i*size+j]))),fixed=[],order=SH(range(size*size),r);
 // Reveal only as many cells as needed to guarantee a unique solution.
 let solutions=solveStained(size,rows,cols,fixed);while(solutions.length!==1&&order.length){let k=order.shift();fixed.push([k,solution[k]]);solutions=solveStained(size,rows,cols,fixed)}
 return {size,rows,cols,fixed,witness:solution}
}
function genSchedule(r,n){
 let count=4+Math.floor(n/2),len=7+Math.floor(n/2),lanes=2+Number(n>=5),jobs=[],witness=[],blocked=range(lanes).map(()=>range(len).map(()=>false)),occupied=range(lanes).map(()=>range(len).map(()=>false));
 for(let j=0;j<count;j++){
  let duration=1+Math.floor(r()*Math.min(3,2+Number(n>=3))),prev=j>0&&r()<.48?j-1:-1,earliest=prev<0?0:witness[prev][1]+jobs[prev].duration;let slots=range(lanes).flatMap(l=>range(len-duration+1).filter(t=>t>=earliest&&range(duration).every(k=>!occupied[l][t+k])).map(t=>[l,t]));
  if(!slots.length){prev=-1;earliest=0;duration=1;slots=range(lanes).flatMap(l=>range(len).filter(t=>!occupied[l][t]).map(t=>[l,t]))}
  let [l,t]=slots[Math.floor(r()*slots.length)];for(let k=0;k<duration;k++)occupied[l][t+k]=true;witness.push([l,t]);
  let allowed=range(lanes).filter(i=>i===l||r()<.7);jobs.push({id:j,name:['校准','装配','补给','测绘','检修','观测','封存','转运'][j],duration,open:Math.max(0,t-Math.floor(r()*3)),deadline:Math.min(len,t+duration+Math.floor(r()*3)),prev,allowed});
 }
 for(let l=0;l<lanes;l++)for(let t=0;t<len;t++)if(!occupied[l][t]&&r()<.18+n*.018)blocked[l][t]=true;
 return {len,lanes,jobs,blocked,witness}
}
function generate(raw){let s=puzzleSpec(raw);if(!s)return null;let n=s.stage||1+s.seed%CHAPTERS,r=R(H(s.seed+':'+s.game+':'+n)),p=({beacons:genBeacons,balance:genBalance,stained:genStained,schedule:genSchedule})[s.game](r,n);return {...p,spec:s}}
function initialise(raw){let p=generate(raw);if(!p)return null;return {p,spec:p.spec,phase:'work',moves:0,hints:0,stack:[],data:p.spec.game==='beacons'?[]:p.spec.game==='balance'?p.items.map(()=>-1):p.spec.game==='stained'?range(p.size*p.size).map(k=>p.fixed.find(x=>x[0]===k)?.[1]??-1):p.jobs.map(()=>[-1,-1])}}
function copyData(s){return s.data.map(x=>Array.isArray(x)?x.slice():x)}
function totals(s){let p=s.p;if(s.spec.game==='beacons'){let cost=0,counts=[0,0,0];s.data.forEach((j,i)=>{let a=p.cols[i][j];cost+=a.cost;counts[a.color]++});return {cost,counts}}
 if(s.spec.game==='balance')return range(3).map((_,j)=>({weight:p.items.filter(x=>s.data[x.id]===j).reduce((a,b)=>a+b.weight,0),counts:range(3).map(c=>p.items.filter(x=>s.data[x.id]===j&&x.color===c).length)}));return null}
function validSchedule(s){let p=s.p,b=range(p.lanes).map(()=>range(p.len).map(()=>-1));for(let j of p.jobs){let [l,t]=s.data[j.id];if(l<0||t<0||!j.allowed.includes(l)||t<j.open||t+j.duration>j.deadline||j.prev>=0&&(s.data[j.prev][1]<0||t<s.data[j.prev][1]+p.jobs[j.prev].duration))return false;
 for(let k=t;k<t+j.duration;k++){if(p.blocked[l][k]||b[l][k]>=0)return false;b[l][k]=j.id}}
 return true}
function isSolved(s){let p=s.p,d=s.data;if(s.spec.game==='beacons'){if(d.length!==p.cols.length)return false;let t=totals(s);return t.cost===p.goal.cost&&eq(t.counts,p.goal.counts)}
 if(s.spec.game==='balance'){if(d.includes(-1))return false;return totals(s).every((x,i)=>x.weight===p.goals[i].weight&&eq(x.counts,p.goals[i].counts))}
 if(s.spec.game==='stained'){if(d.includes(-1))return false;let n=p.size;return p.rows.every((c,i)=>sameClue(clue(d.slice(i*n,(i+1)*n)),c))&&p.cols.every((c,j)=>sameClue(clue(range(n).map(i=>d[i*n+j])),c))}
 if(s.spec.game==='schedule')return validSchedule(s);return false
}
function schedulePlace(s,id,l,t){
 let p=s.p,j=p.jobs[id];if(!j)return false;if(l===-1&&t===-1)return true;
 if(!j.allowed.includes(l)||!Number.isInteger(t)||t<j.open||t+j.duration>j.deadline||range(j.duration).some(i=>p.blocked[l][t+i]))return false;
 return p.jobs.every(other=>{let [a,b]=s.data[other.id];return other.id===id||a!==l||b<0||b+other.duration<=t||t+j.duration<=b})
}
function act(s,a){
 if(s.phase!=='work'||!Array.isArray(a)||a.length<1||a.length>4)return false;let [op,i,j,k]=a,p=s.p,g=s.spec.game;
 if(op==='undo'&&s.stack.length){s.data=s.stack.pop();s.moves++;return true}
 if(op==='restart'&&a.length===1){let t=initialise(s.spec);s.data=t.data;s.stack=[];s.moves++;return true}
 if(op==='hint'&&a.length===1&&s.hints<3){s.hints++;return true}
 if(op==='submit'&&a.length===1){s.moves++;if(isSolved(s))s.phase='won';return true}
 if(op!=='set'||!Number.isSafeInteger(i))return false;
 if(g==='beacons'){
  if(a.length!==2||i<0||i>=3||s.data.length>=p.cols.length||s.data.length&& !p.gates[s.data.length-1][s.data.at(-1)][i])return false;s.stack.push(copyData(s));s.data.push(i);
 }else if(g==='balance'){
  if(a.length!==3||i<0||i>=p.items.length||!Number.isSafeInteger(j)||j<-1||j>2||s.data[i]===j)return false;s.stack.push(copyData(s));s.data[i]=j;
 }else if(g==='stained'){
  if(a.length!==3||i<0||i>=s.data.length||p.fixed.some(x=>x[0]===i)||!Number.isSafeInteger(j)||j<-1||j>2||s.data[i]===j)return false;s.stack.push(copyData(s));s.data[i]=j;
 }else if(g==='schedule'){
  if(a.length!==4||!Number.isSafeInteger(j)||!Number.isSafeInteger(k)||!schedulePlace(s,i,j,k)||eq(s.data[i],[j,k]))return false;s.stack.push(copyData(s));s.data[i]=[j,k];
 }else return false;
 s.moves++;if(s.stack.length>MAX_LOG)s.stack.shift();return true;
}
function witnessActions(p){let g=p.spec.game;if(g==='beacons')return p.witness.map(x=>['set',x]);if(g==='balance')return p.witness.map((x,i)=>['set',i,x]);if(g==='stained')return p.witness.map((x,i)=>['set',i,x]).filter(a=>!p.fixed.some(f=>f[0]===a[1]));return p.witness.map((x,i)=>['set',i,x[0],x[1]])}
function replay(run){if(!obj(run)||!Array.isArray(run.log)||run.log.length>MAX_LOG)return null;let s=initialise(run.spec);if(!s)return null;for(let a of run.log)if(!act(s,a))return null;return s}
function normalize(raw){let r={serial:0,points:0,chapters:Object.fromEntries(GAMES.map(q=>[q.id,range(CHAPTERS).map(()=>({stars:0,best:0}))])),free:Object.fromEntries(GAMES.map(q=>[q.id,{wins:0,best:0}])),active:null};
 if(!obj(raw))return r;r.serial=integer(raw.serial,0,999999);r.points=integer(raw.points,0,99999);
 for(let q of GAMES){r.chapters[q.id]=range(CHAPTERS).map(i=>{let x=raw.chapters?.[q.id]?.[i];return {stars:integer(x?.stars,0,3),best:integer(x?.best,0,10000)}});let x=raw.free?.[q.id];r.free[q.id]={wins:integer(x?.wins,0,9999),best:integer(x?.best,0,10000)}}
 if(obj(raw.active)&&raw.active.id===r.serial&&r.serial>0){let s=replay(raw.active);if(s?.phase==='work')r.active={id:r.serial,spec:s.spec,log:raw.active.log.map(a=>a.slice())}}
 return r
}
function init(record){record.atlaslab=normalize(record.atlaslab);return record}
function unlock(r,g,stage){return own(GAME,g)&&Number.isInteger(stage)&&stage>=0&&stage<=CHAPTERS&&(!stage||stage===1||r.chapters[g][stage-2].stars>0)}
function begin(record,game,stage,seed){let r=record.atlaslab;if(r.active||!unlock(r,game,stage))return false;let s=stage?chapter(game,stage):puzzleSpec({game,stage:0,seed:seed===undefined?H('atlas-free:'+game+':'+r.serial):seed});if(!s)return false;r.serial++;r.active={id:r.serial,spec:s,log:[]};return true}
function action(record,a){let r=record.atlaslab;if(!r.active||r.active.log.length>=MAX_LOG)return null;let s=replay(r.active);if(!s||!act(s,a))return null;r.active.log.push(a.slice());if(s.phase==='won'){
 let ideal=witnessActions(s.p).length+1,score=Math.max(100,1000-18*Math.max(0,s.moves-ideal)-150*s.hints),stars=score>=900?3:score>=650?2:1,points=0;if(s.spec.stage){let row=r.chapters[s.spec.game][s.spec.stage-1];points=Math.max(0,stars-row.stars)*2;row.stars=Math.max(row.stars,stars);row.best=Math.max(row.best,score)}else{let row=r.free[s.spec.game];row.wins=Math.min(9999,row.wins+1);row.best=Math.max(row.best,score)}r.points=Math.min(99999,r.points+points);r.active=null;return {state:s,result:{stars,score,points,game:s.spec.game,stage:s.spec.stage}}}
 if(r.active.log.length>=MAX_LOG){r.active=null;return {state:s,result:{lost:true,game:s.spec.game,stage:s.spec.stage}}}return {state:s,result:null}
}
function abandon(record){if(!record.atlaslab.active)return false;record.atlaslab.active=null;return true}
g.AtlasLab={GAMES,GAME,CHAPTERS,MAX_LOG,chapter,puzzleSpec,generate,initialise,totals,validSchedule,clue,solveStained,isSolved,schedulePlace,act,witnessActions,replay,normalize,init,unlock,begin,action,abandon};
})(typeof window==='undefined'?globalThis:window);

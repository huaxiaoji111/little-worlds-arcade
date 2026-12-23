'use strict';
// Solver routes use only published constraints, not the authored witness. Flood also uses a
// bounded independent beam: a failure there is not a claim of impossibility or human difficulty.
const A=require('node:assert/strict'),fs=require('node:fs'),D=require('../test-dream.cjs'),C=require('../test-constellation.cjs');
const modes=['casual','normal','expert'],N=Number(process.argv[2]||12),rows=[];
const tap=(g,x,y)=>g.pointer('down',x,y,1),seq=n=>Array.from({length:n},(_,j)=>j);
function auction(g,aware=true){
 let out=null,nodes=0,counts=Array(g.k).fill(0),ids=[],used=new Set();
 function visit(j,money,points,rare,pairs){
  nodes++;
  if(money>=g.reserve&&points>=g.target-(aware?0:g.pairNeed*18)&&g.catNeed.every((v,k)=>counts[k]>=v)&&rare>=g.rareNeed&&(!aware||pairs>=g.pairNeed)){out=ids.slice();return true}
  if(j>=g.total||money<g.reserve)return false;
  const q=g.lots[j];if(money-q.price>=g.reserve){let pair=q.pair>=0&&g.pairs[q.pair].some(k=>used.has(k))?1:0;ids.push(j);counts[q.cat]++;used.add(j);if(visit(j+1,money-q.price,points+q.value+(aware?pair*18:0),rare+Number(q.rare),pairs+pair))return true;ids.pop();counts[q.cat]--;used.delete(j)}
  return visit(j+1,money,points,rare,pairs)
 }
 visit(0,g.fund,0,0,0);return {out,nodes}
}
function clock(g,aware=true){
 let nodes=0,slots=Array(g.n).fill(null),busy=Array.from({length:g.m},()=>Array(g.h).fill(false)),energy=Array(g.h).fill(0),domains=g.jobs.map(q=>q.allowed.flatMap(m=>seq(g.h).filter(t=>t>=q.early&&t+q.d<=q.late&&!g.maintenance.some(p=>Math.floor(p/g.h)===m&&p%g.h>=t&&p%g.h<t+q.d)).map(t=>({m,t}))));
 function fits(j,{m,t}){let q=g.jobs[j];return seq(q.d).every(v=>!busy[m][t+v]&&(!aware||energy[t+v]+q.power<=g.powerCap[t+v]))&&g.links.every(([a,b])=>a===j&&slots[b]?t+q.d<=slots[b].t:b===j&&slots[a]?slots[a].t+g.jobs[a].d<=t:true)}
 function step(left){nodes++;if(nodes>300000)return false;if(!left)return true;let j=-1,best=null;for(let a=0;a<slots.length;a++){if(slots[a])continue;let d=domains[a].filter(v=>fits(a,v));if(!d.length)return false;if(!best||d.length<best.length){j=a;best=d}}for(let v of best){slots[j]=v;for(let t=v.t;t<v.t+g.jobs[j].d;t++){busy[v.m][t]=true;energy[t]+=g.jobs[j].power}if(step(left-1))return true;for(let t=v.t;t<v.t+g.jobs[j].d;t++){busy[v.m][t]=false;energy[t]-=g.jobs[j].power}slots[j]=null}return false}
 return {out:step(g.n)?slots:null,nodes}
}
function dock(g,aware=true){
 let nodes=0,a=Array(g.n).fill(-1),load=Array(g.m).fill(0),frag=load.slice(),cold=load.slice();
 function fits(j,k){let q=g.cargo[j],s=g.ships[k];return s.types.includes(q.type)&&(!q.seal||q.ship===k)&&load[k]+q.w<=s.capacity&&(!q.fragile||frag[k]<s.fragileCap)&&(!aware||cold[k]+q.chill<=s.coldCap)}
 function step(left){nodes++;if(!left)return true;let j=-1,best=null;for(let x=0;x<g.n;x++){if(a[x]>=0)continue;let d=seq(g.m).filter(k=>fits(x,k));if(!d.length)return false;if(!best||d.length<best.length){j=x;best=d}}let q=g.cargo[j];for(let k of best){a[j]=k;load[k]+=q.w;frag[k]+=Number(q.fragile);cold[k]+=q.chill;if(step(left-1))return true;load[k]-=q.w;frag[k]-=Number(q.fragile);cold[k]-=q.chill;a[j]=-1}return false}
 return {out:step(g.n)?a:null,nodes}
}
function placeClock(g,j,v){tap(g,28+(j%5+.5)*85,455+Math.floor(j/5)*66+30);tap(g,72+(v.t+.5)*380/g.h,220+v.m*64+25)}
function placeDock(g,j,v){tap(g,28+(j%4+.5)*106,373+Math.floor(j/4)*57+24);tap(g,30+(v+.5)*420/g.m,240)}
function runAuction(g,ids){while(!g.done)g.action(ids.includes(g.index)?'buy':'pass')}
function play(kind,g,plan){if(kind==='auction')runAuction(g,plan);else for(let [j,v]of plan.entries()){if(g.done)break;(kind==='clockwork'?placeClock:placeDock)(g,j,v)}}
function oldViolations(kind,g,plan){
 if(kind==='auction')return g.pairs.filter(p=>p.every(j=>plan.includes(j))).length<g.pairNeed;
 if(kind==='clockwork')return g.powerCap.some((cap,t)=>plan.reduce((a,v,j)=>a+(v.t<=t&&t<v.t+g.jobs[j].d?g.jobs[j].power:0),0)>cap);
 return g.ships.some((s,k)=>plan.reduce((a,v,j)=>a+(v===k?g.cargo[j].chill:0),0)>s.coldCap)
}
function cappedFlood(g){
 // Independent bitboard growth: immutable original colors outside the connected region.
 const n=g.board.length,w=g.w,all=(1n<<BigInt(n))-1n,colors=Array(g.k).fill(0n),left=seq(n).reduce((a,j)=>a|(j%w===0?1n<<BigInt(j):0n),0n),right=left<<BigInt(w-1),W=BigInt(w);
 g.initial.forEach((k,j)=>colors[k]|=1n<<BigInt(j));function spread(mask,k){let prev=-1n;while(prev!==mask){prev=mask;let adj=((mask&~left)>>1n)|((mask&~right)<<1n)|(mask>>W)|(mask<<W);mask|=adj&colors[k]&all}return mask}
 function pop(a){let r=0;while(a){a&=a-1n;r++}return r}
 const origin={mask:spread(1n,g.initial[0]),col:g.initial[0],altar:0,ink:g.ink.slice(),path:[]};
 const done=s=>s.mask===all&&s.altar===g.altars.length&&(g.goalColor<0||s.col===g.goalColor);
 function step(s,k,ignore=false){if(k===s.col||!s.ink[k])return null;let a={mask:spread(s.mask,k),col:k,altar:s.altar,ink:s.ink.slice(),path:s.path.concat(k)};a.ink[k]--;let q=g.altars[a.altar];if(q&&q.color===k&&a.path.length<=q.deadline&&(a.mask>>BigInt(q.cell)&1n))a.altar++;q=g.altars[a.altar];if(!ignore&&q&&a.path.length>=q.deadline)return null;return a}
 function verify(plan){let s=origin;for(let k of plan){if(done(s))break;s=step(s,k);if(!s)return false}return done(s)}
 let greedy=origin;
 while(greedy.path.length<g.limit&&!done(greedy)){let options=seq(g.k).map(k=>step(greedy,k,true)).filter(Boolean);if(!options.length)break;options.sort((a,b)=>pop(b.mask)-pop(a.mask)||Number(b.col===g.goalColor)-Number(a.col===g.goalColor));if(greedy.mask===all&&options[0].col!==g.goalColor)break;greedy=options[0]}
 let nodes=0;
 const dist=(mask,q)=>{let x=q.cell%w,y=Math.floor(q.cell/w),d=2*w;if(mask>>BigInt(q.cell)&1n)return 0;for(let j=0;j<n;j++)if(mask>>BigInt(j)&1n)d=Math.min(d,Math.abs(j%w-x)+Math.abs(Math.floor(j/w)-y));return d};
 function rank(a,diverse){let q=g.altars[a.altar];return a.altar*(diverse?300:600)+pop(a.mask)*(diverse?9:6)-(q?dist(a.mask,q)*(diverse?22:13):0)+a.ink.reduce((x,y)=>x+Math.min(2,y),0)*.12}
 function search(width,diverse){let beam=[origin],found=null;for(let t=0;t<g.limit&&!found;t++){let next=new Map();outer:for(let a of beam)for(let k=0;k<g.k;k++){let b=step(a,k);if(!b)continue;nodes++;if(done(b)){found=b.path;break outer}let key=b.mask.toString(36)+':'+b.col+':'+b.altar+':'+b.ink.join(',');if(!next.has(key))next.set(key,b)}if(found)break;let ordered=[...next.values()].map(b=>[b,rank(b,diverse)]).sort((a,b)=>b[1]-a[1]).map(v=>v[0]);if(diverse){let counts=new Map(),pick=[],later=[];for(let b of ordered){let key=b.altar+':'+b.col+':'+b.ink.join(','),n=counts.get(key)||0;if(n<3){counts.set(key,n+1);pick.push(b)}else later.push(b)}ordered=pick.concat(later)}beam=ordered.slice(0,width);if(!beam.length)break}return found}
 let found=search(130,false)||search(750,true);
 return {out:found,nodes,old:greedy.path,oldWin:done(greedy),verify}
}
let negative={power:0,cold:0,pair:0,altarUndo:0,echoRest:0,retryNoCredit:0,auctionCatalog:0};
for(let kind of ['auction','clockwork','dockyard','flood','echo'])for(let stage=4;stage<=6;stage++)for(let mode of modes){
 let a={game:kind,stage,mode,runs:0,qualified:0,independent:0,oldIncompatible:0,nodes:0};
 for(let i=-1;i<N;i++){
  let seed=i<0?undefined:15829+i*65537+stage*721;
  if(kind==='echo'){
   let x=C.run(kind,stage-1,mode,seed),g=x.g,beats=0,rests=0;let v=0;
   while(!g.done&&v++<g.need+2){for(let j=0;j<600&&g.phase==='preview';j++)g.update(.05);A.equal(g.phase,'respond');let notes=(g.transform==='reverse'||g.transform==='both'?g.notes.slice().reverse():g.notes.slice()).map(n=>n===4?4:(n+g.shift)%4);if(i===-1&&v===1){let n=notes[0];g.key(String(n+1),true);A.equal(g.resonance,0);let wrong=(notes[1]+1)%5;g.key(String(wrong+1),true);A.equal(g.resonance,0);A.equal(g.errors,1);negative.retryNoCredit++;for(let j=0;j<600&&g.phase==='preview';j++)g.update(.05)}
    for(let n of notes){if(n===4){rests++;g.action('rest')}else g.key(String(n+1),true)}beats+=notes.length;
   }A.ok(x.result?.ok);A.equal(g.resonance,beats);A.equal(g.rests,rests);A.ok(rests>=g.need);a.independent++;a.oldIncompatible++;negative.echoRest+=rests;
  }else{
   let x=D.build(kind,stage,mode,seed),g=x.g;
   if(kind==='flood'){
    let r=cappedFlood(g);A.ok(r.verify(g.solution),'independent bitboard verifies generated route');if(r.out){A.ok(r.verify(r.out));a.independent++}if(!r.oldWin)a.oldIncompatible++;a.nodes+=r.nodes;let plan=r.out||g.solution;
    if(i===-1){for(let k of plan){let p=g.altar;g.action('c'+k);if(g.altar>p&&!g.done){let before=g.moves;g.action('undo');A.equal(g.altar,p);A.equal(g.moves,before-1);g.action('c'+k);A.equal(g.altar,p+1);negative.altarUndo++;break}}let z=D.build(kind,stage,mode,seed);g=z.g;x=z}
    for(let k of plan){if(!g.done)g.action('c'+k)}A.ok(x.result[0]?.[4].campaignQualified,'flood actual route');
   }else{
    let planner=kind==='auction'?auction:kind==='clockwork'?clock:dock,old=planner(g,false),r=planner(g,true);A.ok(r.out,kind+' no independent plan');a.independent++;a.nodes+=r.nodes;
    if(old.out&&oldViolations(kind,g,old.out)){a.oldIncompatible++;let z=D.build(kind,stage,mode,seed),q=z.g;if(kind==='auction'){play(kind,q,old.out);A.ok(!z.result[0]?.[4].campaignQualified);negative.pair++}else{for(let [j,v]of old.out.entries()){let before=q.masteryAudit.rejected;(kind==='clockwork'?placeClock:placeDock)(q,j,v);if(q.masteryAudit.rejected>before){A.match(q.message,kind==='clockwork'?/动力/:/冷链/);negative[kind==='clockwork'?'power':'cold']++;break}}}}
    if(kind==='auction'&&i===-1){g.action('catalog');A.ok(g.catalogOpen);g.action('buy');A.equal(g.index,0);g.action('catalog');A.ok(!g.catalogOpen);negative.auctionCatalog++}
    play(kind,g,r.out);A.ok(x.result[0]?.[4].campaignQualified,kind+' route failed');
   }
  }
  a.runs++;a.qualified++;
 }
 rows.push(a);console.log(kind,stage,mode,'independent',a.independent+'/'+a.runs,'old-incompatible',a.oldIncompatible,'nodes',a.nodes)
}
for(let k of Object.keys(negative))A.ok(negative[k]>0,k+' negative/mechanic witness missing');
let summary={};for(let a of rows){let b=summary[a.game]||{runs:0,qualified:0,independent:0,oldIncompatible:0};for(let k of Object.keys(b))b[k]+=a[k];summary[a.game]=b}
let result={scope:'Formal chapters 4–6 and repeated procedural seeds. Independent auction search, MRV power and cargo allocation, bitboard beam search, and transformed notes; all qualified routes use public inputs. Old policies ignore new rules; no human difficulty inference. Beam misses are not proof of impossibility.',routes:rows.reduce((a,b)=>a+b.runs,0),negative,summary,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/synergy-policy-v16.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',JSON.stringify({routes:result.routes,negative,summary}));

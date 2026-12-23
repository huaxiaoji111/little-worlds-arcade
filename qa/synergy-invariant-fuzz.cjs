'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),D=require('../test-dream.cjs'),C=require('../test-constellation.cjs');
const modes=['casual','normal','expert'],keys=['auction','clockwork','dockyard','flood','echo'],N=30,rows=[];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function verify(k,g,ink0){
 if(k==='auction'){A.ok(g.money>=0);A.equal(g.money,g.fund-g.collected.reduce((a,j)=>a+g.lots[j].price,0));A.equal(new Set(g.collected).size,g.collected.length);A.equal(g.points,g.collected.reduce((a,j)=>a+g.lots[j].value,0)+g.pairs.filter(p=>p.every(j=>g.collected.includes(j))).length*18);A.ok(g.index>=0&&g.index<=g.total)}
 if(k==='clockwork'){let energy=Array(g.h).fill(0),busy=Array.from({length:g.m},()=>Array(g.h).fill(false));g.slots.forEach((v,j)=>{if(!v)return;let q=g.jobs[j];A.ok(q.allowed.includes(v.m)&&v.t>=q.early&&v.t+q.d<=q.late);for(let t=v.t;t<v.t+q.d;t++){A.ok(!busy[v.m][t]);busy[v.m][t]=true;A.ok(!g.maintenance.includes(v.m*g.h+t));energy[t]+=q.power}});A.ok(energy.every((v,t)=>v<=g.powerCap[t]));A.ok(g.links.every(([a,b])=>!g.slots[a]||!g.slots[b]||g.slots[a].t+g.jobs[a].d<=g.slots[b].t))}
 if(k==='dockyard'){for(let j=0;j<g.ships.length;j++){let s=g.ships[j],q=g.cargo.filter((_,k)=>g.loads[k]===j);A.ok(q.every(v=>s.types.includes(v.type)&&(!v.seal||v.ship===j)));A.ok(q.reduce((a,v)=>a+v.w,0)<=s.capacity);A.ok(q.filter(v=>v.fragile).length<=s.fragileCap);A.ok(q.reduce((a,v)=>a+v.chill,0)<=s.coldCap)}}
 if(k==='flood'){A.ok(g.ink.every((v,j)=>v>=0&&v===ink0[j]-g.hist.filter(q=>q.k===j).length));A.ok(g.altar>=0&&g.altar<=g.altars.length);A.equal(g.hist.length,g.moves);A.ok(g.covered>=1&&g.covered<=g.board.length)}
 if(k==='echo'){A.ok(g.resonance>=g.rests&&g.rests>=0);A.ok(g.round>=0&&g.round<=g.need);A.ok(g.errors<=g.maxErrors);A.ok(g.replay>=0);A.ok(g.index>=0&&g.index<=g.notes.length)}
}
let total=0,op=0,neg=0,finished=0,forecast=0,echoRetries=0;
for(let k of keys)for(let s=1;s<=6;s++)for(let mode of modes){
 let cases={game:k,stage:s,mode,runs:0,operations:0,rejected:0,finished:0};
 for(let z=0;z<N;z++){let R=rng(91271+s*271+z*7717+mode.length),seed=73901+z*65537+s*11,x=k==='echo'?C.run(k,s-1,mode,seed):D.build(k,s,mode,seed),g=x.g,ink0=g.ink?.slice();
  const rand=n=>Math.floor(R()*n),press=(x,y)=>g.pointer('down',x,y,1);
  const placeClock=(j,t,m)=>{press(28+(j%5+.5)*85,455+Math.floor(j/5)*66+30);press(72+(t+.5)*380/g.h,220+m*64+25)};
  const placeDock=(j,t)=>{press(28+(j%4+.5)*106,373+Math.floor(j/4)*57+24);press(30+(t+.5)*420/g.m,240)};
  for(let i=0;i<65;i++){
   let done=g.done,old=g.masteryAudit?.rejected||0,move=g.moves,score=g.score,settles=k==='echo'?Number(!!x.result):x.result.length;
   if(k==='auction'){g.action(['buy','pass','catalog','bogus'][rand(4)])}
   if(k==='clockwork'){if(rand(5)===0)g.action(['clear','nextjob','prevjob'][rand(3)]);else placeClock(rand(g.n),rand(g.h),rand(g.m))}
   if(k==='dockyard'){if(rand(6)===0)g.action('unload');else placeDock(rand(g.n),rand(g.m))}
   if(k==='flood'){if(rand(5)===0)g.action('undo');else{let color=rand(g.k),p=g.forecast(color),covered=g.covered,a=g.altar,valid=!g.done&&color!==g.board[0]&&g.ink[color]>0;g.action('c'+color);if(valid){A.equal(g.covered-covered,p.gain);A.equal(g.altar-a,Number(p.activate));forecast++}}}
   if(k==='echo'){let prior=g.resonance,r=g.round;for(let t=0;t<6&&g.phase==='preview'&&!g.done;t++)g.update(.16);if(g.phase==='respond'){let n=R()<.70?g.expected(g.index):rand(5);if(rand(13)===0)g.action('replay');else if(n===4)g.action('rest');else g.action('n'+n)}else g.action('n'+rand(4));if(g.round===r){A.equal(prior,g.resonance);echoRetries++}}
   verify(k,g,ink0);
   if(done){A.equal(g.score,score);A.equal(g.moves,move);A.equal(k==='echo'?Number(!!x.result):x.result.length,settles)}
   cases.operations++;cases.rejected+=Math.max(0,(g.masteryAudit?.rejected||0)-old)
  }
  cases.runs++;cases.finished+=Number(g.done)
 }
 rows.push(cases);total+=cases.runs;op+=cases.operations;neg+=cases.rejected;finished+=cases.finished;
}
let result={scope:'Seeded random public-pointer/command sequences, legal and illegal, invariants after every action; not a human difficulty or completion-rate metric.',runs:total,operations:op,rejections:neg,settled:finished,forecastChecks:forecast,nonCompleteEchoScoreChecks:echoRetries,rows};fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/synergy-invariant-fuzz.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',JSON.stringify({...result,rows:undefined}))

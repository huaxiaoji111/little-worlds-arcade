'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');require('../dist/forge-core');require('../dist/forge-stations');let F=StarForge;
const {play,runPact}=require('../test-forge.cjs');
const modes=['casual','normal','expert'],policies=['old','patron','fusion'],N=Number(process.argv[2])||80,rows=[],fixtures={};
function pay(r,a,target,retain=0){let need=Math.max(0,target-a.tribute);if(!need)return true;let best=null;for(let mask=0;mask<1<<a.items.length;mask++){let items=a.items.filter((_,i)=>mask&(1<<i));if(items.length>a.items.length-retain)continue;let val=items.reduce((n,v)=>n+v.value,0),cash=Math.max(0,need-val);if(cash>a.coins)continue;let score=(val+cash-need)*2+items.length*14+cash*1.1+items.reduce((n,v)=>n+v.level*4,0);if(!best||score<best.score)best={score,items,cash}}if(!best)return false;for(let v of best.items)A.ok(F.pCash(r,v.id,'tribute')>0);if(best.cash)A.ok(F.pPay(r,best.cash));return true}
function route(seed,mode,policy,keep=false){
 let r=F.normalize(null),a=F.beginPact(r,seed,mode),trace=[],dayLog=[];
 function step(action,...args){let v=F[action](r,...args);A.ok(v!==null&&v!==false&&v!==0,action+' '+args);if(keep)trace.push([a.day,action,...args]);return v}
 function collect(){if(a.patronDone||a.items.length<2)return false;let offers=a.items.map(b=>({b,q:F.pOrderQuote(a,b)})).filter(x=>x.q);if(!offers.length)return false;const {b,q}=offers.sort((x,y)=>(y.q.bonus-y.b.level*2)-(x.q.bonus-x.b.level*2))[0];if(a.day===12&&a.items.length<=2&&a.tribute>=F.quota(a))return false;
  if(keep&&!fixtures.order)fixtures.order={seed,mode,policy,argument:b.id,starforge:JSON.parse(JSON.stringify(r)),trace:trace.slice()};
  step('pOrder',b.id);A.equal(F.pOrder(r,b.id),null);return true}
 let lastFusion=0;
 while(r.pact.active&&a.day<=12){let target=F.quota(a);if(a.phase==='choice'){let order=['hammer','shield','merchant','leaf','phoenix','hourglass','prism','scale','vault'];let relic=a.choices.slice().sort((x,y)=>order.indexOf(x)-order.indexOf(y))[0];step('pChoose',relic)}
  if(policy!=='old')collect();
  let guard=0;while(a.moves&&guard++<24){
   if(policy==='fusion'&&a.day>=4&&a.day-lastFusion>=2&&a.moves>=2&&a.items.length>=3){
    let combos=a.items.map(b=>({b,q:F.pFuseQuote(a,b.id)})).filter(x=>x.q).sort((x,y)=>y.q.value-x.q.value);
    if(combos.length){let {b,q}=combos[0],stock=a.items.reduce((n,v)=>n+v.value,0),donor=a.items.find(v=>v.id===q.donor);
     if(stock-b.value-donor.value+q.value+a.coins-6>=Math.max(0,target-a.tribute)+16){
      if(keep&&!fixtures.fusion)fixtures.fusion={seed,mode,policy,argument:b.id+':'+q.donor,starforge:JSON.parse(JSON.stringify(r)),trace:trace.slice()};
      step('pFuse',b.id,q.donor);lastFusion=a.day;if(policy!=='old')collect();continue;
     }
    }
   }
   let all=a.items.filter(v=>v.level<10);if(!all.length){if(!F.pBuy(r))break;continue}
   let pat=F.patron(a);const expected=b=>b.value*(.36-F.chances(a,b).break/100)-b.stress*.1;
   let v=all.sort((x,y)=>expected(y)-expected(x))[0];if(policy!=='old'&&pat&&!a.patronDone){
    const candidates=all.filter(b=>pat.kind===null||b.kind===pat.kind).filter(b=>b.level<pat.level||b.stress<=pat.stress+18).sort((x,y)=>{const merit=b=>Math.min(pat.level,b.level)*12+Math.min(b.value,pat.minValue)*.3-b.stress*.6-F.chances(a,b).break*.4;return merit(y)-merit(x)});
    if(candidates.length&&a.moves>=2&&a.day<12)v=candidates[0];
   }
   let c=F.chances(a,v),care=c.break>16&&v.stress>12&&a.moves>1;
   if(policy!=='old'&&pat&&!a.patronDone&&v.level>=pat.level&&v.stress>pat.stress&&v.stress<=pat.stress+18)care=true;
   step('pHit',v.id,care?'care':'bold');
   if(policy!=='old')collect();
  }
  if(!pay(r,a,target,a.day===12?1:Math.min(1,Math.max(0,a.items.length-2))))pay(r,a,target,a.day===12?1:0);
  if(a.tribute<target&&a.coins)step('pPay',Math.min(a.coins,target-a.tribute));
  dayLog.push({day:a.day,quota:target,tribute:a.tribute,stock:a.items.length,patronOrders:a.patronOrders,fusions:a.fusions});
  const end=step('pEndDay');if(end.finished)return {won:false,day:a.day,orders:a.patronOrders,fusions:a.fusions,broken:a.broken,days:keep?dayLog:undefined};
  // Check that an ordinary JSON save round-trip preserves every mechanic mid-run.
  A.deepEqual(F.normalize(JSON.parse(JSON.stringify(r))).pact.active,a);
 }
 if(!r.pact.active||a.phase!=='trial'||!a.items.length){if(r.pact.active)F.endPact(r,false);return {won:false,day:a.day,orders:a.patronOrders,fusions:a.fusions,broken:a.broken,days:keep?dayLog:undefined}}
 let v=a.items.slice().sort((a,b)=>b.value-a.value)[0],t=F.pTrial(r,v.id),score=play(t),res=F.pSettle(r,t,score);A.equal(F.pSettle(r,t,score),null);
 return {won:res.ok,day:13,orders:a.patronOrders,fusions:a.fusions,broken:a.broken,score:res.score,days:keep?dayLog:undefined}
}
for(let mode of modes)for(let policy of policies){let summary={mode,policy,runs:N,wins:0,orders:0,fusions:0,ordersAndWin:0,fusionsAndWin:0,daysReached:0,broken:0},samples=[];
 for(let i=0;i<N;i++){let seed=F.hash('patron-policy:'+i),v=route(seed,mode,policy,true);summary.wins+=+v.won;summary.orders+=v.orders;summary.fusions+=v.fusions;summary.ordersAndWin+=+(v.won&&v.orders>0);summary.fusionsAndWin+=+(v.won&&v.fusions>0);summary.daysReached+=v.day;summary.broken+=v.broken;if(v.won&&samples.length<2)samples.push({seed,...v});}
 if(policy==='patron')A.ok(summary.ordersAndWin>0,mode+' patron no legal winning route');
 if(policy==='fusion')A.ok(summary.fusionsAndWin>0,mode+' fusion no legal winning route');
 A.ok(summary.wins>0,mode+' '+policy+' no clear');rows.push({...summary,samples});console.log('PASS',mode,policy,summary.wins+'/'+N+' wins',summary.orders+' orders',summary.fusions+' fusions',summary.fusionsAndWin+' fusion wins');
}
A.ok(fixtures.order&&fixtures.fusion);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/patron-policy-audit.json',JSON.stringify({runs:modes.length*policies.length*N,rows,note:'Three scripted policies; identical seeds per mode, no state injection during routes, exact quota settlement, real guardian station operation. Not human win rates. Order/fusion fixtures are legal snapshots for browser tests.'},null,2)+'\n');fs.writeFileSync('build-output/patron-browser-fixtures.json',JSON.stringify(fixtures));

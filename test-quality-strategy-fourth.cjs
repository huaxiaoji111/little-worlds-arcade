'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('./test-horizon.cjs');
const modes=['casual','normal','expert'],keys=['gridpower','convoy','observatory','habitat'],ids=n=>Array.from({length:n},(_,i)=>i),N=Number(process.argv[2]||20);
function grid(g){
 const gs=g.generators,all=(1<<g.n)-1;let best=null,examined=0;
 function tree(mask){let groups=ids(g.n);const root=j=>{while(groups[j]!==j)j=groups[j];return j};let out=[],cost=0,count=ids(g.n).filter(j=>mask>>j&1).length;for(let j of ids(g.edges.length).sort((a,b)=>g.cost[a]-g.cost[b])){let [a,b]=g.edges[j];if(g.closed.has(j)||!(mask>>a&1)||!(mask>>b&1))continue;let x=root(a),y=root(b);if(x===y)continue;groups[x]=y;out.push(j);cost+=g.cost[j]}return out.length===count-1?{out,cost}:null}
 for(let mask=1;mask<=all;mask++){if(!(mask>>gs[0]&1)||gs.length===2&&(mask>>gs[1]&1)||gs.length===1&&mask!==all)continue;
  if([...g.priority].some(([p,q])=>Boolean(mask>>p&1)!==(q===gs[0])))continue;
  let d1=0,d2=0;for(let p of ids(g.n))if(mask>>p&1)d1+=g.demand[p];else d2+=g.demand[p];if(d1>g.supply[gs[0]]||gs.length>1&&d2>g.supply[gs[1]])continue;
  examined++;let a=tree(mask),b=gs.length===1?{out:[],cost:0}:tree(all^mask);if(a&&b&&(!best||a.cost+b.cost<best.cost))best={out:[...a.out,...b.out],cost:a.cost+b.cost}
 }
 A.ok(best&&best.cost<=g.budget,'visible affordable forest');for(let j of best.out)g.toggle(j);g.action('submit');return {examined,cost:best.cost}
}
function convoy(g){
 let layer=new Map([[''+g.food+':'+g.energy+':0',{f:g.food,e:g.energy,c:0,d:0,p:[]}]]),examined=0;
 for(let [i,day] of g.days.entries()){let next=new Map();for(let s of layer.values())for(let a=0;a<4;a++){let w=day.weather,f=s.f-[2,3+w,1,1-day.forage][a],e=s.e+[-2-w,-4-w,5,1][a],c=Math.max(0,s.c+(a<2?w:a===2?-3:-1)),d=s.d+(a<2?Math.max(0,[3,5][a]-w):0);if(f<0||e<0||c>g.frostLimit)continue;let waypoint=g.waypoints.find(q=>q.day===i+1);if(waypoint&&d<waypoint.dist)continue;f=Math.min(f,g.capFood);e=Math.min(e,g.capEnergy);if(!Number.isFinite(g.frostLimit))c=0;
  let k=[f,e,c].join(':'),prev=next.get(k);if(!prev||prev.d<d)next.set(k,{f,e,c,d,p:[...s.p,a]});examined++}
 layer=next}
 let best=[...layer.values()].filter(s=>s.f>=g.reserveFood&&s.e>=g.reserveEnergy).sort((a,b)=>b.d-a.d)[0];A.ok(best&&best.d>=g.need);for(let a of best.p)g.action('p'+a);return {examined,distance:best.d,checkpoints:g.waypoints.length}
}
function observatory(g){
 let layers=ids(g.limit+1).map(()=>new Map()),start={energy:g.energy,mask:0,sector:-1,value:0,path:[]};layers[0].set([start.energy,start.mask,start.sector].join(','),start);let best=null,examined=0;
 function eligible(s){let chosen=g.events.filter((t,j)=>s.mask&(1<<j));return new Set(chosen.map(t=>t.sector)).size>=g.rules.sectorGoal&&(!g.rules.longRequired||chosen.some(t=>t.duration===2))}
 function put(t,s){let k=[s.energy,s.mask,s.sector].join(','),old=layers[t].get(k);if(!old||old.value<s.value)layers[t].set(k,s)}
 for(let t=0;t<=g.limit;t++)for(let q of layers[t].values()){if(t===g.limit||q.energy===0){if(eligible(q)&&(!best||q.value>best.value))best=q;continue}examined++;put(t+1,{...q,path:[...q.path,-1]});for(let [j,e] of g.events.entries()){let cost=e.cost+Number(q.sector>=0&&q.sector!==e.sector),length=e.duration||1;if(q.mask&(1<<j)||t<e.start||t+length-1>e.end||t+length>g.limit||cost>q.energy)continue;put(t+length,{energy:q.energy-cost,mask:q.mask|1<<j,sector:e.sector,value:q.value+e.value,path:[...q.path,j]})}}
 A.ok(best&&best.value>=g.need);for(let j of best.path){if(j<0)g.action('wait');else{g.sel=j;g.action('observe')}}return {examined,value:best.value}
}
function habitat(g,seed){
 const size=g.board.length,n=g.w,open=ids(size).filter(j=>!g.protected.has(j)&&!g.migration.has(j)),remain=g.roster.slice(),b=Array(size).fill(-1);for(let [p,a] of g.migration){b[p]=a;remain[a]--}
 let rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function evalBoard(b){let score=0,companions=[0,0,0];for(let p=0;p<size;p++){let a=b[p];if(a<0)continue;score+=a===g.terrain[p]?4:1;let near=[p>=n?p-n:-1,p%n?p-1:-1,p+n<size?p+n:-1,p%n<n-1?p+1:-1].filter(j=>j>=0);if(near.some(j=>b[j]>=0&&b[j]!==a))companions[a]++;for(let j of near)if(j>p&&b[j]>=0&&b[j]!==a)score++}let miss=companions.reduce((s,v,j)=>s+Math.max(0,g.companionGoal[j]-v),0);return {score,miss,fitness:score-14*miss}}
 let fill=[];for(let a of [0,1,2])for(let j=0;j<remain[a];j++)fill.push(a);while(fill.length<open.length)fill.push(-1);
 // Start with terrain matches, then swap assignments while preserving roster, required cells and protected cells.
 let pool=fill.slice();for(let p of open){let j=pool.indexOf(g.terrain[p]);if(j>=0){b[p]=pool[j];pool.splice(j,1)}else b[p]=-2}for(let p of open)if(b[p]===-2)b[p]=pool.pop();let v=evalBoard(b),tries=0;
 while((v.score<g.need||v.miss)&&tries<16000){tries++;let p=open[Math.floor(rnd()*open.length)],q=open[Math.floor(rnd()*open.length)];if(p===q||b[p]===b[q])continue;[b[p],b[q]]=[b[q],b[p]];let z=evalBoard(b),temp=1.6*(1-(tries%1500)/1500)+.07;if(z.fitness>=v.fitness||rnd()<Math.exp((z.fitness-v.fitness)/temp))v=z;else [b[p],b[q]]=[b[q],b[p]]}
 if(v.score<g.need||v.miss)return {miss:true,tries};for(let p=0;p<size;p++)if(b[p]>=0){g.action('a'+b[p]);g.place(p)}g.action('submit');return {tries,score:v.score}
}
const solve={gridpower:grid,convoy,observatory,habitat},report={note:'Independent visible-rule planners. Forecast pages expose all future weather; habitat search is bounded and may miss feasible boards. Witness tests separately cover every random case.',games:{}};
for(let k of keys){let row=report.games[k]={witness:0,visible:0,misses:[],stages:[]};for(let i=0;i<6;i++){let stage={stage:i+1,witness:0,visible:0,misses:0};for(let m of modes)for(let seed=0;seed<N;seed++){let num=Math.imul(seed+301+91*i,2654435761)>>>0,x=H.run(k,i,m,num);H.solve[k](x.g);A.ok(x.result?.ok,k+' legal witness');row.witness++;stage.witness++;
 if(seed<3){let y=H.run(k,i,m,num),r=solve[k](y.g,num);if(y.result?.ok){row.visible++;stage.visible++}else{A.ok(r.miss,k+' planner failed '+i+' '+m);row.misses.push({stage:i+1,mode:m,seed:num});stage.misses++}}
 }row.stages.push(stage)}console.log(k,row.witness,'witness',row.visible,'visible',row.misses.length,'bounded misses')}
let x=H.run('gridpower',5,'expert'),g=x.g,j=[...g.closed][0];if(j!==undefined){g.toggle(j);A.ok(!g.selected.has(j))}g.selected=new Set(g.edges.map((_,j)=>j));A.equal(g.state().homes,0,'joining distinct generators disqualifies both circuits');
x=H.run('convoy',5,'expert');g=x.g;g.day=g.days.findIndex(d=>d.weather>0);if(g.day>=0){g.frost=g.frostLimit;let d=g.day;g.execute(0);A.equal(g.day,d)}g.day=0;g.action('forecast');A.equal(g.forecastOffset,3);if(g.waypoints.length){g.day=g.waypoints[0].day-1;g.dist=0;g.frost=0;g.execute(2);A.equal(x.result.ok,false)}
x=H.run('observatory',5,'expert');g=x.g;j=g.events.findIndex(e=>e.duration===2);g.turn=g.events[j].end;let t=g.turn;g.act(j);A.equal(t,g.turn,'long exposure cannot fit end window');g.turn=g.limit-1;g.points=10000;g.mask=0;g.act(-1);A.equal(x.result.ok,false);
x=H.run('habitat',5,'expert');g=x.g;j=[...g.protected][0];g.place(j);A.equal(g.board[j],-1);g.board=g.solution.slice();let [p,a]=[...g.migration][0];g.board[p]=(a+1)%3;g.submit();A.equal(x.result.ok,false);
report.negativeMechanics=4;if(process.env.WAVE4_STRATEGY_REPORT)fs.writeFileSync(process.env.WAVE4_STRATEGY_REPORT,JSON.stringify(report,null,2)+'\n');
console.log('PASS four late-stage restrictions and all independent strategy witnesses');

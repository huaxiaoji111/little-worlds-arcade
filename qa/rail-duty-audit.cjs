'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
function solveRoute(edges,t,last){
 let q=[[0,t.src,0,[t.src]]],seen=new Set();
 while(q.length){let [c,l,p,path]=q.pop(),key=[c,l,p].join(':');if(seen.has(key))continue;seen.add(key);if(c===last){if(l===t.dest&&p===t.checkpoints.length)return path;continue}
   let must=t.checkpoints[p];for(let n of edges[c][l]){if(must&&must.col===c+1&&must.lane!==n)continue;q.push([c+1,n,p+(must?.col===c+1?1:0),[...path,n]])}
 }return null;
}
function plan(g){
 let last=g.spec.cols-1,paths=g.trains.map(t=>solveRoute(g.edges,t,last));A.ok(paths.every(Boolean));let due=[],previous=0,depart=0,prevHolds=0;
 for(let t of g.trains){let holds=t.checkpoints.filter(q=>q.hold).length,travel=last+holds;let start=Math.max(1,depart+1+prevHolds,previous-travel+2),arrival=start+travel-1;
  if(t.gate!==null&&arrival%2!==t.gate){start++;arrival++}
  due.push(start);previous=arrival;depart=start;prevHolds=holds
 }A.ok(previous<=g.deadline,'independent schedule '+previous+' > deadline '+g.deadline+' stage '+g.stage+' mode '+g.mode);return {paths,due,arrival:previous}
}
function run(g){let {paths,due,arrival}=plan(g),stops=0;
 for(let i=1;i<=arrival;i++){
  // Normalize last tick's dwell signals before applying this tick's holds.
  for(let a of g.active){if(a.pending){A.ok(g.signal(a.col,a.lane,false));stops++;}else{A.ok(g.signal(a.col,a.lane,true));A.ok(g.setSwitch(a.col,a.lane,paths[a.id][a.col+1]))}}
  if(due[g.queued]===i){A.ok(g.dispatch());let a=g.active.at(-1);A.ok(g.signal(a.col,a.lane,true));A.ok(g.setSwitch(a.col,a.lane,paths[a.id][a.col+1]))}
  A.ok(g.tick(),'tick '+i+' '+g.note)
 }
 A.equal(g.delivered,g.spec.num);A.equal(g.incidents,0);A.equal(g.turn,arrival);A.equal(stops,g.trains.reduce((t,x)=>t+x.checkpoints.filter(q=>q.hold).length,0));return {stops,arrival}
}
module.exports={solveRoute,plan,run};
if(require.main===module){
 const {Rail}=require('../dist/nova-logic-builder'),n=Number(process.argv[2]||30);let rows=[],runs=0,trains=0,dwells=0;
 for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){
  let data={stage,mode,runs:0,totalTrains:0,totalStops:0,maxTurn:0,minSpare:Infinity};
  for(let seed=0;seed<=n;seed++){let ended=[];let g=new Rail({scenario:seed?null:{stage},difficulty:mode,sfx(){},toast(){},end(...a){ended.push(a)}});if(seed){g.r=()=>((seed*374761393)>>>0)/4294967296;g.begin(stage)}let r=run(g);if(!seed){A.equal(ended.length,1);A.ok(ended[0][4].campaignQualified);A.ok(ended[0][0]>=g.spec.goal)}data.runs++;data.totalTrains+=g.spec.num;data.totalStops+=r.stops;data.maxTurn=Math.max(data.maxTurn,r.arrival);data.minSpare=Math.min(data.minSpare,g.deadline-r.arrival)}
  rows.push(data);runs+=data.runs;trains+=data.totalTrains;dwells+=data.totalStops;console.log('PASS',stage,mode,data.runs,'schedules',data.totalStops,'mandatory parking actions','max turn',data.maxTurn,'min spare',data.minSpare)
 }
 // Prove a red inspection tower cannot be skipped by driving through.
 let g=new Rail({scenario:{stage:6},difficulty:'normal',sfx(){},toast(){},end(){}});let a=plan(g);A.ok(g.dispatch());while(!g.active[0].pending){let t=g.active[0];A.ok(g.setSwitch(t.col,t.lane,a.paths[0][t.col+1]));A.ok(g.tick())}let before=JSON.stringify(g.active),turn=g.turn,safety=g.safety;A.equal(g.tick(),false);A.equal(JSON.stringify(g.active),before);A.equal(g.turn,turn);A.equal(g.safety,safety-1);let t=g.active[0];g.signal(t.col,t.lane,false);A.ok(g.tick());A.equal(g.active[0].pending,false);
 // Prove a wrong lane at either mandatory checkpoint is rejected pre-commit.
 g=new Rail({scenario:{stage:6},difficulty:'normal',sfx(){},toast(){},end(){}});a=plan(g);A.ok(g.dispatch());let q=g.trains[0].checkpoints[0];
 while(g.active[0].col<q.col-1){let t=g.active[0];g.setSwitch(t.col,t.lane,a.paths[0][t.col+1]);A.ok(g.tick())}
 t=g.active[0];let other=g.edges[t.col][t.lane].find(x=>x!==q.lane);if(other===undefined){other=(q.lane+1)%g.spec.lanes;g.edges[t.col][t.lane].push(other)}g.setSwitch(t.col,t.lane,other);before=JSON.stringify(g.active);turn=g.turn;A.equal(g.tick(),false);A.equal(g.turn,turn);A.equal(JSON.stringify(g.active),before);
 fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/rail-duty-audit.json',JSON.stringify({scope:'Graph-only route search, collision-free ordered departure schedule and executable red-tower inspections. Not human playtime or skill.',runs,trains,mandatoryStops:dwells,rows},null,2)+'\n');console.log('PASS',runs,'schedules',trains,'trains',dwells,'mandatory red-tower stops and rollback checks');
}

'use strict';
const A=require('node:assert/strict');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0}};
for(const f of ['catalog','progress','odyssey','backup','frontier-core','horizon-puzzles','horizon-strategy','horizon-action'])require('./dist/'+f);
const H=Horizon,M=ArcadeCatalog,O=ArcadeOdyssey,P=ArcadeProgress,keys=Object.keys(HorizonSpec),modes=['casual','normal','expert'];
function run(k,i,mode,seed){let result=null,calls=0,sc=O.scenario(k,i+1);let g=new ArcadeNew[k]({difficulty:mode,scenario:seed===undefined?sc:null,sfx(){},tone(){},toast(){},end(score,title,copy,stats,q){A.equal(++calls,1,k+' settlement once');result={score,title,copy,stats,ok:q.campaignQualified}}});if(seed!==undefined){g.freeSeed=seed;g.prepare(i);g.action('begin')}return {g,sc,get result(){return result}}}
const tap=(g,p,id=1)=>{g.pointer('down',p.x,p.y,id);g.pointer('up',p.x,p.y,id)};
const key=(g,k)=>{g.key(k,true);g.key(k,false)};
const tick=(g,fn,n=12000,dt=.025)=>{for(let i=0;i<n&&!g.done;i++){fn(g,i);g.update(dt)}};
function bridges(g){for(let j=0;j<g.edges.length&&!g.done;j++){let [a,b]=g.edges[j],p=g.pos(a),q=g.pos(b);for(let v=g.links[j];v<g.solution[j]&&!g.done;v++)tap(g,{x:(p.x+q.x)/2,y:(p.y+q.y)/2})}}
function sudoku(g){A.equal(H.sudokuCount(g.given,g.w,g.bh,g.bw,2,g.cages),1);for(let j=0;j<g.board.length&&!g.done;j++)if(!g.given[j]){tap(g,g.pos(j));key(g,String(g.solution[j]))}}
function slide(g){for(let d of g.solution){if(g.done)break;key(g,H.K[d])}}
function maze(g){for(let d of g.solution){if(g.done)break;g.action('d'+d)}}
function balance(g){for(let j=0;j<g.solution.length&&!g.done;j++){tap(g,g.gemPos(g.solution[j]));tap(g,g.slotPos(j))}}
function gridpower(g){for(let j of g.solution){let [a,b]=g.edges[j],p=g.pos(a),q=g.pos(b);tap(g,{x:(p.x+q.x)/2,y:(p.y+q.y)/2})}g.action('submit')}
function convoy(g){for(let a of g.best.path){if(g.done)break;g.action('p'+a)}}
function observatory(g){for(let j of g.best.path){if(g.done)break;if(j<0)g.action('wait');else{let guard=0;while(g.sel!==j&&guard++<=g.events.length)g.action('next');g.action('observe')}}}
function habitat(g){for(let j=0;j<g.solution.length&&!g.done;j++)if(g.solution[j]>=0){g.action('a'+g.solution[j]);tap(g,g.pos(j))}g.action('submit')}
function lander(g){tick(g,x=>{
 const dx=x.padX-x.x;let desired=HorizonLanderTarget(x,dx);let err=desired-x.vx;let axis=Math.abs(dx)<5&&Math.abs(x.vx)<7?0:Math.abs(err)>7?Math.sign(err):0;
 x.key('ArrowLeft',axis<0);x.key('ArrowRight',axis>0);x.key('ArrowDown',axis===0);let remain=x.floor-24-x.y,goal=Math.min(!x.cleared&&Math.abs(dx)>x.gateW*.32?18:remain<25?16:88,Math.sqrt(Math.max(0,remain)*2*45)*.80);x.key(' ',x.vy>Math.max(9,goal));
 },7000,.025)}
function HorizonLanderTarget(x,dx){const remain=x.floor-24-x.y;return Math.max(-85,Math.min(85,dx*1.35))}
function sling(g){tick(g,x=>{if(!x.flight){if(x.gold<x.goldNeed&&!x.route)x.action('route');if(x.ready&&Math.abs(x.target-x.angle)<x.window*.55)x.action('release')}},7000,.025)}
function rain(g){tick(g,x=>{let d=x.drops.filter(d=>!d.done).sort((a,b)=>(521-a.y)/a.speed-(521-b.y)/b.speed)[0];if(d){let xx=d.color===-1?(d.x>240?75:405):d.x;if(d.color>=0)x.action('c'+d.color);tap(x,{x:xx,y:500},2)}},10000,.025)}
function beacon(g){let queue=[],target=null;
 tick(g,x=>{if(x.cooldown>0)return;if(!x.pearls.size)target=x.exit;else if(x.ordered)target=x.pearlOrder.find(n=>x.pearls.has(n));else if(target===null||!x.pearls.has(target))target=[...x.pearls].map(n=>({n,len:H.waterRoutes(x.w,x.walls,x.posNow).get(n).length})).sort((a,b)=>a.len-b.len)[0].n;
  if(x.posNow===target)return;let path=H.waterRoutes(x.w,x.walls,x.posNow).get(target),d=path[0],next=H.adjacent(x.posNow,d,x.w);
  // Wait for the next square to become dark unless currently exposed; then take the shortest escape.
  if(!x.lit(next,x.time+.18)||x.lit(x.posNow)||x.shadow.has(next))x.action('d'+d);
 },12000,.025)}
const solve={bridges,sudoku,slide,maze,balance,gridpower,convoy,observatory,habitat,lander,sling,rain,beacon};
function check(x,k){A.ok(x.result,k+' no settlement '+JSON.stringify(x.g.hud()));A.ok(x.result.ok,k+': '+JSON.stringify(x.result));A.ok(x.result.score>=x.sc.goal);x.g.action('begin');x.g.update(.1);x.g.key('Enter',true)}
if(require.main!==module){module.exports={run,solve};}else{
let total=0;for(let k of keys){let wins=0;for(let i=0;i<6;i++)for(let m of modes){let x=run(k,i,m);solve[k](x.g);check(x,k+' '+m+' '+i);wins++;total++}console.log(k,wins+'/18')}A.equal(total,234);
const SEEDS=process.argv.includes("--stress")?60:6;let free=0;for(let k of keys){for(let i=0;i<6;i++)for(let s=0;s<SEEDS;s++){let x=run(k,i,modes[s%3],41721+s*8929+i*113);solve[k](x.g);check(x,k+' free '+i+' '+s);free++}console.log(k,SEEDS*6+' seeded modes')}A.equal(free,13*6*SEEDS);
let x=run('slide',5,'expert');let old=x.g.board.slice();x.g.move(-1);A.deepEqual(x.g.board,old);
x=run('sudoku',5,'expert');let fixed=x.g.given.findIndex(Boolean);x.g.set(fixed,x.g.given[fixed]===1?2:1);A.equal(x.g.board[fixed],x.g.given[fixed]);
x=run('balance',5,'expert');let n=x.g.solution[0];x.g.choose(n);x.g.place(0);x.g.place(1);A.notEqual(x.g.slots[0],x.g.slots[1]);A.equal(x.g.slots[0],n);let bad=x.g.gems.findIndex(q=>q.seal===1);if(bad>=0&&!x.g.used.has(bad)){x.g.choose(bad);let j=x.g.slots.findIndex((v,k)=>v===-1&&k<x.g.d);if(j>=0){let before=x.g.slots.slice();x.g.place(j);A.deepEqual(x.g.slots,before)}}
x=run('gridpower',5,'expert');x.g.action('submit');A.ok(!x.result.ok);
x=run('habitat',5,'expert');x.g.action('submit');A.ok(!x.result.ok);
x=run('convoy',5,'expert');while(!x.g.done)x.g.action('p2');A.ok(!x.result.ok);
x=run('observatory',5,'expert');while(!x.g.done)x.g.action('wait');A.ok(!x.result.ok);
x=run('lander',5,'expert');x.g.pointer('down',20,230,19);A.ok(x.g.holdEngine);x.g.pointer('cancel',20,230,19);A.ok(!x.g.holdEngine);tick(x.g,()=>{});A.ok(!x.result.ok);
x=run('sling',5,'expert');for(let i=0;i<9&&!x.g.done;i++){if(Math.abs(x.g.angle-x.g.target)>x.g.window)x.g.action('release');else x.g.update(.1)}A.ok(x.result&&!x.result.ok);
x=run('rain',5,'expert');x.g.pointer('down',123,300,8);x.g.pointer('cancel',123,300,8);A.equal(x.g.moveId,null);
x=run('beacon',5,'expert');x.g.pointer('down',30,300,6);x.g.pointer('cancel',30,300,6);A.equal(x.g.swipe,null);tick(x.g,()=>{});A.ok(!x.result.ok);
console.log('PASS '+total+' 9.0 campaign and '+free+' seeded free modes; errors and input cancellation');

}

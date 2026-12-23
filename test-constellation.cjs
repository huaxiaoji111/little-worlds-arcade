'use strict';
const A=require('node:assert/strict');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0}};
for(const f of ['catalog','progress','odyssey','backup','frontier-core','constellation-puzzles','constellation-strategy','constellation-action'])require('./dist/'+f);
const keys=Object.keys(ConstellationSpec),O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog,CP=ConstellationPuzzle,CS=ConstellationStrategy,CA=ConstellationAction,modes=['casual','normal','expert'];
function run(key,i,mode,seed){let out=null,calls=0;const sc=O.scenario(key,i+1),g=new ArcadeNew[key]({difficulty:mode,scenario:seed===undefined?sc:null,sfx(){},toast(){},tone(){},end(score,title,copy,stats,q){A.equal(++calls,1,key+' single settlement');A.ok(Array.isArray(stats)&&Number.isFinite(score)&&score>=0);A.equal(typeof q.campaignQualified,'boolean');out={score,ok:q.campaignQualified,reason:q.reason}}});if(seed!==undefined){g.freeSeed=seed;g.prepare(i);g.action('begin')}return {g,sc,get result(){return out}}}
const click=(g,x,y)=>g.pointer('down',x,y,1);
const key=(g,k)=>g.key(k,true);
const tick=(g,fn,cap=20000,dt=.025)=>{for(let k=0;k<cap&&!g.done;k++){fn(g);g.update(dt)}};
function constellation(g){
 // Plan from graph, direction markings and visible rune order only. Does not read layout generator's trail.
 const starts=g.start!==null?[g.start]:g.odd.length?g.odd:g.nodes;
 const E=g.edges.map(([a,b],j)=>({a,b,bit:1<<j,from:g.directed.get(CP.edge(a,b))})),full=(1<<E.length)-1;
 let seen=new Set(),steps=0;function dfs(a,mask,rune){if(mask===full)return [a];let k=a+':'+mask+':'+rune;if(seen.has(k))return null;seen.add(k);steps++;
  for(let e of E){if(mask&e.bit||e.a!==a&&e.b!==a||e.from!==undefined&&e.from!==a)continue;let b=e.a===a?e.b:e.a,idx=g.runes.indexOf(b);if(idx>rune)continue;let next=dfs(b,mask|e.bit,rune+Number(idx===rune));if(next)return [a,...next]}return null}
 const path=starts.map(a=>dfs(a,0,0)).find(Boolean);A.ok(path,'visible directed Euler path');path.forEach(n=>click(g,g.points[n].x,g.points[n].y));return steps;
}
function lantern(g){let solution=CP.lightsSolve(g.board,g.w,g.diagonal,g.locked);A.ok(solution);solution.forEach(n=>{let p=g.pos(n);click(g,p.x,p.y)})}
function cargo(g){for(let d of g.solution){if(g.done)break;key(g,['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'][d])}}
function weave(g){for(let [t,j,d]of g.scramble.slice().reverse()){if(g.done)break;let s=320/g.w,x=t==='r'?(d===1?52:428):80+(j+.5)*s,y=t==='r'?258+(j+.5)*s:(d===1?240:594);click(g,x,y)}}
function inn(g){while(!g.done){let room=g.guestPlan[g.turn],r=g.rooms[room];if(g.cleaning&&r.dirty)click(g,g.roomPos(room).x,g.roomPos(room).y);A.ok(g.open(r));A.equal(r.type,g.guest.type);click(g,g.roomPos(room).x,g.roomPos(room).y)}}
function aqueduct(g){for(let mask of g.plan.path){for(let j=0;j<3;j++)if(mask>>j&1)click(g,93+j*147,350);g.action('advance')}}
function museum(g){let steps=0;while(!g.done&&steps++<g.limit+2){let h=-1,j=-1;if(g.restorationGoal&&!g.restorations){j=g.choices.findIndex(a=>a.restored&&g.repairKits>0);if(j>=0){h=g.halls.findIndex(h=>h.type===g.choices[j].type&&h.items.length<h.slots);if(h<0)h=g.halls.findIndex(h=>h.items.length<h.slots)}}if(g.eraRules&&j<0){for(let era of [1,2]){let choices=g.halls.map((hall,i)=>!hall.items.some(x=>x.era===era)&&hall.items.length<hall.slots?i:-1).filter(i=>i>=0);if(choices.length&&(g.hallRules||!g.relics.some(x=>x.era===era))){j=g.choices.findIndex(a=>a.era===era&&(!a.restored||g.repairKits>0));if(j>=0){h=choices.find(i=>g.halls[i].type===g.choices[j].type)??choices[0];break}}}if(j<0&&g.relics.filter(a=>a.era===2).length<g.rareGoal){j=g.choices.findIndex(a=>a.era===2&&(!a.restored||g.repairKits>0));if(j>=0){h=g.halls.findIndex(h=>h.type===g.choices[j].type&&h.items.length<h.slots);if(h<0)h=g.halls.findIndex(h=>h.items.length<h.slots)}}}if(j<0){j=g.choices.findIndex(a=>a.cost===4);h=g.halls.findIndex(h=>h.type===g.choices[j].type&&h.items.length<h.slots);if(h<0)h=g.halls.findIndex(h=>h.items.length<h.slots)}A.ok(j>=0&&h>=0);click(g,93+j*147,250);click(g,125+h*230,445)}}
function market(g){while(!g.done){let c=g.contract;if(c&&c.day===g.day){g.action('contract');A.ok(g.contractDone.has(c.day),JSON.stringify({stage:g.level,diff:g.diff,day:g.day,c,inv:g.inv,lots:g.lots,ap:g.ap,price:g.price,feedback:g.message}))}c=g.contract;let near=c&&c.day-g.day<=2,early=near&&c.day-g.day===2&&c.k===2;let reserve=near?c.qty:0,rk=reserve?c.k:-1,n=g.prices[g.day+1];if(n){let missing=()=>Math.max(0,reserve-(early?0:g.inv[rk]||0));for(let j of [0,1,2])while(g.ap&&j!==rk&&g.inv[j]&&(g.total+missing()>g.cap||g.cash<missing()*(g.price[rk]||0)))click(g,93+j*147,470);while(!early&&g.ap&&missing()&&g.total<g.cap&&g.cash>=g.price[rk])click(g,93+rk*147,410);let sell=[0,1,2].sort((a,b)=>(g.price[b]-n[b])-(g.price[a]-n[a]));for(let j of sell)while(g.ap&&g.inv[j]>(j===rk?reserve:0)&&(n[j]<=g.price[j]||j===2&&g.level>=3&&g.lots[2][0]<g.day))click(g,93+j*147,470);let buy=[0,1,2].sort((a,b)=>(n[b]-g.price[b])-(n[a]-g.price[a]));for(let j of buy)while(!early&&g.ap&&g.total<g.cap&&g.cash>=g.price[j]&&n[j]-g.price[j]>g.fees+1&&(!near||!missing()))click(g,93+j*147,410)}g.action('advance')}}
function archery(g){tick(g,x=>{if(!x.shot&&x.wardOpen(x.time+1)){if(x.arrowType!==x.target.seal)x.action('arrow');let p=x.targetAt(x.time+1);click(x,p.x,p.y);x.action('fire')}},20000,.02)}
function shield(g){tick(g,x=>{let m=x.meteors.filter(m=>!m.processed).sort((a,b)=>(a.r-CA.RS)/a.v-(b.r-CA.RS)/b.v)[0];if(m){if(m.kind!==x.polarity)x.action('phase');click(x,CA.CENTER.x+Math.cos(m.a)*80,CA.CENTER.y+Math.sin(m.a)*80)}},20000,.02)}
function echo(g){tick(g,x=>{if(x.phase==='respond')key(x,String(x.expected(x.index)+1))},20000,.10)}
// Test-side search simulates only the current shot on an isolated engine clone.
// The actual run is played through pointer and command calls, never by altering physics state.
function curlSweep(g,style){if(!g.stone)return;let y=g.stone.y,desired=style==='band'?y<414&&y>340:style==='late'?y<304:style==='early'?y>414:style==='all';desired=!!desired&&g.sweepFuel>0;if(desired!==g.sweep)g.action('sweep')}
function curlLaunch(g,p){click(g,p.x,p.y);for(let i=0;i<Math.abs(p.power);i++)g.action(p.power>0?'more':'less');g.action('launch');if(p.brake)g.action('focus')}
function curlPlan(g,brake=false,allowedStyles=null){
 const target=g.target,start=CA.CSTART,t2=2*Math.hypot(target.x-start.x,target.y-start.y)/g.friction,guess=target.x-g.wind*t2*.28;
 if(!g.ice&&!brake)return {x:guess,y:target.y,power:0,style:'none',brake:false};
 function sim(p){let x=Object.create(Object.getPrototypeOf(g));Object.assign(x,g,{api:{sfx(){},end(){}},fx:[],message:'',messageTime:0});x.feedback=()=>{};x.burst=()=>{};let end=null;x.finishShot=function(){let s=this.stone;end={x:s.x,y:s.y,points:this.pointsFor(s),gate:!this.gate||s.gatePass};this.stone=null};curlLaunch(x,p);for(let n=0;n<500&&x.stone;n++){curlSweep(x,p.style);x.tick(.025)}return end||{x:0,y:0,points:0,gate:false}}
 let best=null,quality=-1e9;
 for(let style of (allowedStyles||(g.ice?.kind==='rough'?['band','none','early','late','all']:g.ice?['none','late','band','early','all']:['none']))){
  for(let power of (brake?[3,4,2,5,1,0,6]:[0,1,-1,2,-2,3,-3])){
   let x=guess,y=target.y;
   for(let j=0;j<8;j++){
    let p={x,y,power,style,brake},r=sim(p),d=Math.hypot(r.x-target.x,r.y-target.y),value=r.points*100+(r.gate?15:0)-d*.12;
    if(value>quality){quality=value;best=p}if(r.points===5)return p;
    let nx=Math.max(44,Math.min(436,x+(target.x-r.x)*.88)),ny=Math.max(141,Math.min(505,y+(target.y-r.y)*.85));if(Math.abs(nx-x)+Math.abs(ny-y)<.05)break;x=nx;y=ny;
   }
  }
 }
 return best;
}
function curl(g,onBrake=false){let active=null,used=false;tick(g,x=>{if(!x.stone){if(x.stoneType!==x.laneType)x.action('stone');active=curlPlan(x,onBrake&&!used&&x.focus>0);curlLaunch(x,active);if(active.brake)used=true}curlSweep(x,active.style)},20000,.025)}
const solve={constella:constellation,lantern,cargo,weave,inn,aqueduct,museum,market,archery,shield,echo,curl};
function check(x,k){A.ok(x.result,k+' did not settle');A.ok(x.result.ok,k+': '+JSON.stringify(x.result));A.ok(x.result.score>=x.sc.goal);x.g.update(.1);x.g.action('advance');x.g.key('Enter',true)}
if(require.main!==module){module.exports={run,solve,curlPlan,curlLaunch,curlSweep};}else{
let total=0;for(const k of keys){let won=0;for(let i=0;i<6;i++)for(const mode of modes){let x=run(k,i,mode);solve[k](x.g);check(x,k);won++;total++}console.log(k,won+'/18')}A.equal(total,216);
let free=0;for(let k of keys){for(let i=0;i<6;i++)for(let s=0;s<6;s++){let x=run(k,i,modes[s%3],12345+s*38719+i*9877);solve[k](x.g);check(x,k+' free seed '+s+' stage '+i);free++}}
console.log('PASS '+free+' generated free-play/seed/difficulty cases');
// Failures, control edge cases, cancellation and no repeat settlement.
let f=run('lantern',5,'expert'),g=f.g;while(!g.done){let p=g.pos([...Array(g.board.length).keys()].find(j=>!g.locked.has(j)));click(g,p.x,p.y)}A.equal(f.result.ok,false);A.ok(f.result.score<f.sc.goal);
f=run('cargo',5,'expert');g=f.g;let d=g.solution[0];A.notEqual(d,undefined);while(!g.done){key(g,['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'][d]);if(!g.done)g.action('undo')}A.equal(f.result.ok,false);
f=run('inn',5,'expert');g=f.g;while(!g.done)g.action('reject');A.equal(f.result.ok,false);
f=run('aqueduct',5,'expert');g=f.g;while(!g.done)g.action('advance');A.equal(f.result.ok,false);
f=run('museum',5,'expert');g=f.g;while(!g.done)g.action('skip');A.equal(f.result.ok,false);
f=run('market',5,'expert');g=f.g;let start=g.cash;g.action('sell');A.equal(g.cash,start);while(!g.done)g.action('advance');A.equal(f.result.ok,false);
f=run('archery',5,'expert');g=f.g;tick(g,x=>{if(!x.shot){click(x,145,151);x.action('fire')}},20000,.025);A.equal(f.result.ok,false);
f=run('shield',5,'expert');g=f.g;tick(g,x=>{let m=x.meteors.filter(m=>!m.processed).sort((a,b)=>a.r-b.r)[0];if(m)click(x,CA.CENTER.x-Math.cos(m.a)*80,CA.CENTER.y-Math.sin(m.a)*80)},20000,.025);A.equal(f.result.ok,false);
f=run('echo',5,'expert');g=f.g;tick(g,x=>{if(x.phase==='respond')x.action('n'+((x.expected(x.index)+1)%4))},20000,.1);A.equal(f.result.ok,false);
f=run('curl',5,'expert');g=f.g;click(g,47,500);g.action('launch');g.pointer('down',240,410,3);A.ok(g.sweeping);g.pointer('cancel',240,410,3);A.ok(!g.sweeping);tick(g,x=>{if(!x.stone){click(x,47,500);x.action('launch')}},20000,.025);A.equal(f.result.ok,false);
// Migration: 7.0 35-game archive and all its original achievements retain their meaning.
let old=O.init(P.init({balanceVersion:5,reef:123,stats:{reef:{played:8,completed:7}},profile:{xp:883,coins:121,owned:['base','nova'],theme:'nova'},favorites:['prism','reef']},M));
old.odyssey.maps.prism[0]={stars:3,best:999,tries:3,clears:2};for(let k of keys){delete old.stats[k];delete old[k];delete old.odyssey.maps[k]}
let encoded=JSON.parse(ArcadeBackup.encode(old,{getItem(){return null}}));encoded.edition=7;let restored=ArcadeBackup.decode(JSON.stringify(encoded),M,P,O).record;
A.equal(restored.reef,123);A.equal(restored.profile.xp,883);A.equal(restored.profile.coins,121);A.equal(restored.profile.theme,'nova');A.equal(restored.odyssey.maps.prism[0].stars,3);A.deepEqual(restored.favorites,['prism','reef']);
for(let k of keys){A.equal(restored.stats[k].played,0);A.equal(restored.odyssey.maps[k].length,6);A.ok(O.unlocked(restored,k,1)&&!O.unlocked(restored,k,2))}
for(let k of Object.keys(M).slice(0,35))restored.stats[k].completed=1;
A.ok(ArcadeMilestones.find(x=>x.id==='all35').test(restored));A.ok(!ArcadeMilestones.find(x=>x.id==='all47').test(restored));
for(let k of keys)restored.odyssey.maps[k][0].stars=3;
A.ok(!ArcadeMilestones.find(x=>x.id==='nova10').test(restored),'8.0 clears cannot substitute for 6.0 collection');
A.ok(ArcadeMilestones.find(x=>x.id==='constella12').test(restored));
console.log('PASS 216 8.0 expedition cases, '+free+' procedural free modes, failure and pointer cancellation, 7.0 progress and achievement migration');

}

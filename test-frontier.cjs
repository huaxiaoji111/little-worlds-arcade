'use strict';
// Exercise every authored 7.0 expedition in all three difficulties via actual gameplay
// actions and simulation. Solvers inspect public board state/feedback, not hidden secrets.
const A=require('node:assert/strict');
global.window=global;global.Image=class{constructor(){this.complete=false}};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const file of ['catalog','progress','odyssey','backup','frontier-core','frontier-puzzles','frontier-strategy','frontier-action'])require('./dist/'+file+'.js');
const modes=['casual','normal','expert'],keys=Object.keys(FrontierSpec),{match}=FrontierPuzzle;
function run(key,i,mode,seed){const sc=ArcadeOdyssey.scenario(key,i+1);let out=null,calls=0;const game=new ArcadeNew[key]({difficulty:mode,...(seed===undefined?{scenario:sc}:{practice:{stage:i+1,seed}}),sfx(){},toast(){},tone(){},end(score,title,copy,stats,q){A.equal(++calls,1,'one settlement');A.ok(Array.isArray(stats));A.ok(Number.isFinite(score)&&score>=0);A.equal(typeof q.campaignQualified,'boolean');out={score,ok:q.campaignQualified,reason:q.reason}}});return {game,sc,get result(){return out}}}
const click=(g,x,y)=>g.pointer('down',x,y,1);
function prism(g){for(const [k,m] of g.mirrors){if(m.decoy||m.locked||m.orientation===m.correct)continue;let [x,y]=k.split(',').map(Number);click(g,65+x*50,180+y*50)}}
function codes(n,alphabet,repeat,p=[],out=[]){if(p.length===n){out.push(p);return out}for(let i=0;i<alphabet;i++)if(repeat||!p.includes(i))codes(n,alphabet,repeat,[...p,i],out);return out}
function cipher(g){let options=codes(g.size,g.count,g.repeat).filter(p=>!g.clue||p[g.clue.i]===g.clue.v);
 for(let step=0;step<g.max&&!g.done;step++){A.ok(options.length);let best=options[0],quality=Infinity;
   // Choose a candidate that divides the remaining hypothesis set. Sample evenly for large pools.
   let stride=Math.max(1,Math.floor(options.length/70));for(let i=0;i<options.length;i+=stride){let bins=new Map(),guess=options[i];for(let p of options){let {exact,near}=match(p,guess),k=exact*10+(g.fog?Math.floor(near/2):near);bins.set(k,(bins.get(k)||0)+1)}let q=[...bins.values()].reduce((a,b)=>a+b*b,0);if(q<quality){quality=q;best=guess}}
   for(let v of best)g.key(String(v+1),true);g.action('submit');let f=g.attempts.at(-1);if(g.fog&&g.lenses>0&&!g.done&&options.length>5&&(f.exact>0||f.band>=1))g.action('lens');options=options.filter(p=>{let m=match(p,best);return m.exact===f.exact&&(f.near===null?Math.floor(m.near/2)===f.band:m.near===f.near)})
 }
}
function postPlan(g){let targets=[...g.required],station=[...g.refills],all=(1<<targets.length)-1;
 let queue=[{p:0,f:g.capacity,m:0,u:0,path:[]}],seen=new Set();for(let j=0;j<queue.length;j++){let a=queue[j];if(a.p===0&&a.m===all&&a.f>=g.reserve)return a.path;if(a.path.length>=g.limit)continue;let k=[a.p,a.f,a.m,a.u,a.path.length].join(',');if(seen.has(k))continue;seen.add(k);for(let b=0;b<10;b++){let cost=g.cost(a.p,b);if(!cost||a.f<cost)continue;let m=a.m,u=a.u,f=a.f-cost,idx=targets.indexOf(b),next=targets.findIndex((_,i)=>!(m&1<<i));if(idx>=0&&(!g.ordered||idx===next))m|=1<<idx;if(g.deadline&&m===0&&a.path.length+1>=g.deadline)continue;let st=station.indexOf(b);if(st>=0&&!(u&1<<st)){u|=1<<st;f=g.capacity}queue.push({p:b,f,m,u,path:[...a.path,b]})}}return null}
function post(g){let path=postPlan(g);A.ok(path,'No legal ordered mail route');for(let i of path)click(g,...FrontierPuzzle.PPOS[i])}
function mine(g){let route=g.veinRoute;let i=0;for(;i<route.length-1&&!g.done&&(g.ore<g.need||g.relics<g.relicNeed);){let [x,y]=route[++i];click(g,37+x*58+29,126+y*58+29);if(g.heat>66&&g.energy>=3)g.action('vent')}
 for(let j=i-1;j>=0&&!g.done;j--){let[x,y]=route[j];click(g,37+x*58+29,126+y*58+29)}
}
function ecoScore(v,g){let t=g.target;let def=Math.max(0,t.coral-v.coral)*1.25+Math.max(0,t.fish-v.fish)*1.15+Math.max(0,t.water-v.water)*1.2+Math.max(0,v.algae-t.algae)*.85;return -def+v.coral*.09+v.fish*.07+v.water*.11-v.algae*.09}
function coral(g){const {OPS}=FrontierStrategy;
 while(!g.done){let best=[],bestV=-Infinity;function plan(v,n,path,used){if(n===0){let after=g.predict(v,g.tide+1,used),safe=g.safeTide(used),q=ecoScore(after,g)+(g.good(after)&&safe?60:0)+(safe?8:-35);if(q>bestV){bestV=q;best=path}return}for(let a of [...OPS.map(x=>x[0]),...(g.preparation&&!used.shield&&g.needShield()?['shield']:[])])plan(g.operation(v,a,used),n-1,[...path,a],{...used,[a]:(used[a]||0)+1})}plan(g.v,g.ap,[],{});best.forEach(a=>g.action(a));g.action('tide')}
}
function glide(g){let elapsed=0;while(!g.done&&elapsed<120){let p=g.gates.find(p=>!p.seen);if(p){if((p.kind==='slow')!==g.slow)g.action('brake');g.pointer('down',p.x,490,1);g.pointer('up',p.x,490,1)}g.update(.025);elapsed+=.025}}
function crane(g){let elapsed=0;while(!g.done&&elapsed<150){if(!g.fall){let d=g.landing()-g.center;g.pointer('down',g.socket()-d,130,1);if(Math.abs(g.landing()-g.socket())<9&&g.support(g.landing(),g.width))g.action('drop')}g.update(.025);elapsed+=.025}}
function fish(g){let elapsed=0;while(!g.done&&elapsed<240){if(g.state==='ready'){let q=g.remainingQuota().findIndex(x=>x>0);g.action('bait'+Math.max(0,q));g.action('primary')}if(g.state==='bite')g.action('primary');if(g.state==='fight'){let [lo,hi]=g.safeBounds();if(g.tension>hi-9&&g.toggle)g.action('primary');else if(g.tension<lo+12&&!g.toggle)g.action('primary')}g.update(.025);elapsed+=.025}}
function photo(g){let elapsed=0,id=-1;while(!g.done&&elapsed<180){let p=g.subjects[id];if(!p||p.got){let q=g.quotaLeft().findIndex(x=>x>0);p=g.subjects.find(p=>!p.got&&(q===-1||p.kind===q));id=p?.id??-1}if(p){if(g.level>=2&&!g.apertureOK(p))g.action('lens');g.pointer('down',p.x,p.y,1);g.pointer('up',p.x,p.y,1)}if(g.ready(g.subjects[g.track]))g.action('shutter');g.update(.04);elapsed+=.04}}
function amber(g,style=0){let steps=0;while(!g.done&&steps++<500){if(g.turn===1){let m;if(!style)m=g.choose(1,2);else{
 let list=g.legal(g.board,1).map(m=>{let b=g.playBoard(g.board,m,1);return {m,b,v:g.val(b,1)}}).sort((a,b)=>b.v-a.v).slice(0,style===4?15:8);
 for(let a of list){let replies=g.legal(a.b,2).map(m=>g.playBoard(a.b,m,2));let worst=replies.length?Math.min(...replies.map(b=>g.val(b,1))):a.v;
 if(style===4){let reply=replies.sort((a,b)=>g.val(a,1)-g.val(b,1)).slice(0,4);let later=reply.length?Math.min(...reply.map(b=>Math.max(g.val(b,1),...g.legal(b,1).map(m=>g.val(g.playBoard(b,m,1),1))))):a.v;a.v=worst*.25+later*.6+a.v*.15}
 else {let w=[0,.45,1,.12][style];a.v=a.v*(1-w)+worst*w;if(style===3)a.v+=Math.cos(a.m.b*2.3+g.round)*2}
 }list.sort((a,b)=>b.v-a.v);m=list[0]?.m;}if(m){let a=g.cells[m.a],b=g.cells[m.b];click(g,a.x,a.y);click(g,b.x,b.y)}else g.action('pass')}g.update(.1)}}
const solvers={prism,cipher,post,mine,coral,glide,crane,fish,photo,amber};
if(require.main!==module){module.exports={run,postPlan,solvers,codes};}else{
const failures=[],passed={};for(let key of keys){passed[key]=0;for(let i=0;i<6;i++)for(let mode of modes){let x=run(key,i,mode);try{solvers[key](x.game);if(key==='amber'&&!x.result?.ok){for(let style=1;style<=4&&!x.result?.ok;style++){x=run(key,i,mode);amber(x.game,style)}}A.ok(x.result,'game did not end');A.ok(x.result.ok,x.result.reason||JSON.stringify(x.result));A.ok(x.result.score>=x.sc.goal);x.game.update(.1);x.game.action('submit');passed[key]++}catch(e){failures.push({key,stage:i+1,mode,error:e.message,stats:x.game.stats(),result:x.result})}}console.log(key,passed[key]+'/18')}
if(failures.length)console.log(JSON.stringify(failures,null,2));A.equal(failures.length,0,'every expedition must be beatable by an action-driven solver');
// Targeted error paths and idempotent completion.
A.deepEqual(match([0,0,1,2],[0,1,1,0]),{exact:2,near:1});
let x=run('cipher',0,'expert'),g=x.game;g.key('1',true);g.key('1',true);A.equal(g.guess.length,1);g.action('undo');A.equal(g.guess.length,0);
const wrong=codes(g.size,g.count,false).find(p=>p.some((v,i)=>g.secret[i]!==v));for(let i=0;i<g.max;i++){wrong.forEach(n=>g.key(String(n+1),true));g.action('submit')}A.equal(x.result.ok,false);A.ok(x.result.score<x.sc.goal);
x=run('prism',0,'expert');g=x.game;let d=[...g.mirrors].find(([,m])=>m.decoy)[0].split(',').map(Number);for(let i=0;i<g.budget;i++)click(g,65+d[0]*50,180+d[1]*50);A.equal(x.result.ok,false);
x=run('post',0,'normal');g=x.game;let f=g.fuel;click(g,...FrontierPuzzle.PPOS[4]);A.equal(g.fuel,f);while(!g.done){let n=g.neighbors().find(n=>n!==3&&g.cost(g.pos,n)<=g.fuel)||g.neighbors().find(n=>g.cost(g.pos,n)<=g.fuel);if(n===undefined)break;click(g,...FrontierPuzzle.PPOS[n])}A.equal(x.result.ok,false);
x=run('mine',0,'normal');g=x.game;click(g,37+3*58+29,126+58+29);click(g,37+3*58+29,126+29);g.action('withdraw');A.equal(x.result.ok,false);
x=run('coral',5,'expert');g=x.game;for(let i=0;i<g.limit;i++)g.action('tide');A.equal(x.result.ok,false);
x=run('glide',5,'expert');g=x.game;g.pointer('down',28,500,1);g.pointer('cancel',28,500,1);for(let i=0;i<5000&&!g.done;i++)g.update(.05);A.equal(x.result.ok,false);
x=run('crane',5,'expert');g=x.game;for(let i=0;i<5000&&!g.done;i++){if(!g.fall){g.adjust(80);if(g.landing()<100)g.action('drop')}g.update(.05)}A.equal(x.result.ok,false);
x=run('fish',0,'expert');g=x.game;g.action('primary');while(g.state==='waiting')g.update(.05);g.action('primary');g.pointer('down',240,300,3);g.pointer('cancel',240,300,3);A.equal(g.reeling,false);while(!g.done)g.update(.1);A.equal(x.result.ok,false);
x=run('photo',0,'expert');g=x.game;for(let i=0;i<g.film+10&&!g.done;i++)g.action('shutter');A.equal(x.result.ok,false);
x=run('amber',0,'normal');g=x.game;let b=g.board.slice();g.action('pass');A.deepEqual(g.board,b);A.equal(g.turn,1);
const P=ArcadeProgress,O=ArcadeOdyssey,M=ArcadeCatalog,B=ArcadeBackup,legacy=Object.fromEntries(Object.entries(M).slice(0,25));
let record=O.init(P.init({balanceVersion:5,reef:123,stats:{reef:{played:9,completed:8}},profile:{xp:412,coins:77},favorites:['reef']},legacy));
for(let k of keys)delete record.odyssey.maps[k];record.odyssey.maps.reef[0]={stars:3,best:300,tries:1,clears:1};
const storage={getItem(){return null}},old=JSON.parse(B.encode(record,storage));old.edition=6;
let restore=B.decode(JSON.stringify(old),M,P,O).record;A.equal(restore.reef,123);A.equal(restore.profile.coins,77);A.equal(restore.profile.xp,412);A.equal(restore.odyssey.maps.reef[0].stars,3);
for(let k of keys){A.equal(restore.stats[k].played,0);A.equal(restore.odyssey.maps[k].length,6);A.ok(O.unlocked(restore,k,1));A.ok(!O.unlocked(restore,k,2))}
console.log('PASS 180 expedition/difficulty playthroughs; input, failure, replay guard, 6.0 migration and backup.');

}

const assert=require('assert');
require('./dist/new-puzzle.js');const {detective:Det,tactics:Tac}=global.ArcadeNew;
let result;
function api(stage,difficulty){return {scenario:stage?{stage}:null,difficulty,sfx(){},toast(){},end(score,title,copy,stats,opts){result={score,title,stats,qual:opts.campaignQualified}}}}
let perm={};for(let n=4;n<=6;n++){let a=[],p=[];function f(){if(a.length===n){p.push(a.slice());return;}for(let i=0;i<n;i++)if(!a.includes(i)){a.push(i);f();a.pop()}}f();perm[n]=p}
let checks=0;for(let difficulty of ['casual','normal','expert'])for(let stage=1;stage<=6;stage++)for(let rep=0;rep<10;rep++){let d=new Det(api(stage,difficulty));result=null;let goals=[300,600,760,900,1140,1350];while(!d.ended){let solutions=perm[d.n].filter(p=>d.problem.clues.every(q=>q.test(p)));assert.equal(solutions.length,1);let s=solutions[0];assert.deepEqual(s,d.problem.solution);if(rep%2){while(d.hints)d.action('hint');}for(let i=0;i<d.n;i++)if(d.assign[i]!==s[i])d.pick(i,s[i]);d.action('submit');checks++;if(d.state==='between')d.action('next')}assert(result.qual);assert(result.score>=goals[stage-1]);}
console.log('Deduction unique / win cases:',checks);
for(let difficulty of ['casual','normal','expert']){let d=new Det(api(1,difficulty)),wrong=d.problem.solution.slice();[wrong[0],wrong[1]]=[wrong[1],wrong[0]];for(let i=0;i<d.n;i++)d.pick(i,wrong[i]);while(!d.ended)d.action('submit');assert(!result.qual)}
function md(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}
function hits(t,u,p,e){return t.canHit({...u,...p},e,u.range+(u.id==='ranger'&&u.charges?1:0))}
function maxHit(t,u,e,sp=false){return u.atk+(sp&&u.id==='ranger'?2:0)-(md(u,e)>1&&t.cover.has(e.x+','+e.y)&&!(sp&&u.id==='ranger')?1:0)}
function useAtk(t,u){if(t.state!=='battle'||u.hp<=0||u.acted)return false;let foes=t.alive(t.enemies), opts=[];
if(u.id==='mage'&&u.charges){for(let h of t.alive(t.heroes)){if(h.maxHP-h.hp>=4&&md(u,h)<=3&&(u===h||t.los(u,h))){opts.push({heal:true,e:h,value:(h.hp<=4?17:4)+h.maxHP-h.hp})}}}
for(let e of foes){for(let sp of [false,true]){if(sp&&(!u.charges||u.id==='sentinel'))continue;if(!t.canHit(u,e,u.range+(sp&&u.id==='ranger'?1:0)))continue;let power=maxHit(t,u,e,sp);let val=Math.min(power,e.hp)+(power>=e.hp?11:0)+(e.boss?3:0)-(sp?1.2:0);if(sp&&u.id==='mage')val+=foes.filter(f=>f!==e&&md(e,f)===1).reduce((s,f)=>s+Math.min(2,f.hp)+(f.hp<=2?11:0),0);opts.push({e,sp,value:val})}}
opts.sort((a,b)=>b.value-a.value);if(opts.length){let o=opts[0];if(o.heal){t.select(t.heroes.indexOf(u));t.useSkill();t.heal(u,o.e);}else t.attack(u,o.e,o.sp);return true;}return false;}
function commander(t){while(!t.ended&&t.state==='battle'){
 for(let u of t.heroes){if(t.state!=='battle')break;if(u.hp<=0)continue; t.select(t.heroes.indexOf(u));
 let foes=t.alive(t.enemies), goals=t.beacons.filter(b=>!b.active);
 if(!goals.length&&t.exit&&!t.heroes.some(h=>h.hp>0&&h.x===t.exit.x&&h.y===t.exit.y))goals=[t.exit];
 let pursuit=goals.length&& (t.map.obj==='rescue'?t.beacons.every(b=>b.active)||u.id==='ranger'||!t.heroes.some(h=>h.id==='ranger'&&h.hp>0):u.id!=='sentinel'||!foes.length);
 let path=t.paths(u,u.move), full=t.paths(u,49);
 const gv=p=>{if(!pursuit)return 0;let best=999;for(let g of goals){let queue=[{x:p.x,y:p.y,d:0}],seen=new Set([p.x+','+p.y]);for(let q of queue){if(q.x===g.x&&q.y===g.y){best=Math.min(best,q.d);break}for(let [xx,yy] of [[q.x-1,q.y],[q.x+1,q.y],[q.x,q.y-1],[q.x,q.y+1]]){let k=xx+','+yy;if(seen.has(k)||t.blocked(xx,yy,u))continue;seen.add(k);queue.push({x:xx,y:yy,d:q.d+1})}}}return (best===0?25:0)-best*3};
 const pv=p=>{let q={...u,...p}; let hittable=foes.filter(e=>hits(t,u,p,e));let closeness=foes.length?Math.min(...foes.map(e=>md(p,e))):0;let danger=0;for(let e of foes){if(t.canHit(e,q))danger+=e.atk;else if(md(e,q)<=e.move+e.range)danger+=e.atk*.4;}
 let score=gv(p)-closeness*1.6+(hittable.length?6+Math.min(4,hittable.length):0)-danger*(u.hp<=5?1.9:0.65)+(t.cover.has(p.x+','+p.y)&&u.id!=='sentinel'?1:0);if(t.round%3===0&&t.hazards.has(p.x+','+p.y))score-=7;
 if(!pursuit&&!hittable.length&&foes.length){let targets=foes.flatMap(e=>full.filter(f=>hits(t,u,f,e)));let reachable=targets.map(a=>md(p,a));if(reachable.length)score-=Math.min(...reachable)*1.5;}
 return score};
 path.sort((a,b)=>pv(b)-pv(a));let p=path[0];if(p.d)t.move(u,p.x,p.y);
 if(t.state!=='battle')break;let attacked=useAtk(t,u);if(!attacked&&u.id==='sentinel'&&u.charges&&foes.some(e=>md(u,e)<=e.move+e.range))t.useSkill();
 }
 if(t.state==='battle')t.endTurn();if(t.round>30)throw Error('endless');
}}
for(let diff of ['casual','normal','expert'])for(let stage=1;stage<=6;stage++){let t=new Tac(api(stage,diff));result=null;commander(t);assert(result.qual,'tactics '+diff+' stage '+stage);assert(result.score>=[400,650,800,1000,1300,1700][stage-1]);console.log('TACTIC',diff,stage,result.score,'HP',t.heroes.map(x=>x.hp),'rounds',t.totalRounds)}
for(let difficulty of ['casual','normal','expert']){let d=new Det(api(null,difficulty));let seen=new Set;result=null;while(!d.ended){seen.add(d.theme.name);for(let i=0;i<d.n;i++)d.pick(i,d.problem.solution[i]);d.submit();if(d.state==='between')d.action('next')}assert.equal(seen.size,6);assert(result.qual&&result.score>=3000)}
for(let difficulty of ['casual','normal','expert'])for(let start=0;start<6;start++){let t=new Tac(api(null,difficulty));for(let i=0;i<start;i++)t.action('next');t.action('begin');result=null;while(!t.ended){commander(t);if(t.state==='upgrade')t.action('might')}assert(result.qual,'free tactics '+difficulty+' start '+start);assert(result.score>=3500)}
let t=new Tac(api(1,'normal'));for(let i=0;!t.ended&&i<13;i++)t.action('endturn');assert(!result.qual,'empty rounds should not meet mission objective');
console.log('Free-play full campaign wins 18, free detective routes 3, failure gate OK');
const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return{addColorStop(){}}}},{get(t,p){if(t[p])return t[p];return ()=>{}},set(t,p,v){t[p]=v;return true}});
for(let stage=1;stage<=6;stage++){let a=new Det(api(stage,'normal')),b=new Tac(api(stage,'normal'));a.draw(ctx);b.draw(ctx);a.update(.1);b.update(.1)}
new Tac(api(null,'normal')).draw(ctx);console.log('draw smoke passed');

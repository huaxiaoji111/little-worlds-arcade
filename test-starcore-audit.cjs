const fs=require('fs'),vm=require('vm');
function load(seed=1,W=390,H=700){
 // VM with deterministic PRNG + minimal DOM; actual game code, not rewritten simulation.
 const events={},messages=[],stored={};let nodes=new Map();
 const nop=()=>{};function el(){const events={};return {events,children:[],dataset:{},style:{setProperty:nop},classList:{toggle:nop,remove:nop,add:nop},addEventListener:(k,f)=>events[k]=f,appendChild(n){this.children.push(n)},setAttribute:nop,getContext:()=>({setTransform:nop}),setPointerCapture:nop,hasPointerCapture:()=>false,releasePointerCapture:nop}}
 let M=Object.create(Math);M.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const c={Math:M,innerWidth:W,innerHeight:H,devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame:nop,document:{getElementById(k){if(!nodes.has(k))nodes.set(k,el());return nodes.get(k)},createElement:el,addEventListener:nop},window:{addEventListener:(k,f)=>events[k]=f,parent:{postMessage:d=>messages.push(d)},SFX:{enabled:true,play:nop,init:nop,toggle:nop}},localStorage:{getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v},Image:class {},console};vm.createContext(c);
 let source=fs.readFileSync(require('path').join(__dirname,'dist/legacy/starcore/game.js'),'utf8').replace(/\}\)\(\);\s*$/, 'globalThis.test={start,step,get g(){return game},get mode(){return mode},get choices(){return choices},chooseUpgrade,pointer:(x,y)=>{pointer.active=true;pointer.x=x;pointer.y=y},clearPointer,tryDash,tryOverdrive,configScenario,campaignReady,spawnEnemy,endGame,damagePlayer,hurtEnemy,events:null};})();');
 vm.runInContext(source,c);
 return {t:c.test,events,messages,stored,nodes,parent:c.window.parent};
}
function setup(seed,stage,difficulty,width,height){let c=load(seed,width,height);c.events.message({source:c.parent,data:{type:'arcade:config',difficulty,scenario:{stage}}});c.t.start();return c}
const assert=require('assert');
for(let stage=1;stage<=6;stage++){let c=setup(stage,stage,'normal',390,700),g=c.t.g,s=g.scenario;g.score=s.goal;assert.equal(c.t.campaignReady(g),false);g.kills=s.minKills;g.moveDistance=s.minMove;g.time=s.minTime||0;g.bossKills=s.minBoss||0;g.elites=s.minElites||0;assert.equal(c.t.campaignReady(g),true);g.p.hp=0;assert.equal(c.t.campaignReady(g),false)}
let c=setup(4,4,'normal',390,630);let g=c.t.g;g.p.x=195;g.p.y=118;g.enemies.length=0;g.spawn=1e5;g.p.shot=1e5;g.p.inv=1e5;g.time=g.bossNext;c.t.step(.03);assert(g.boss);for(let i=0;i<200;i++)c.t.step(.03);assert(g.boss.entered,'boss must enter arena even while player directly under portal');assert(g.boss.y>=112+g.boss.r-1);for(let i=0;i<225;i++)g.enemies.push({});g.boss=null;assert(c.t.spawnEnemy('boss'),'boss may spawn when ordinary enemy cap reached');console.log('starcore force-entry, cap, six gates pass');
let controls=setup(2,1,'normal',390,700),a=controls.t.g,arena=controls.nodes.get('arena').events;
arena.pointerdown({pointerType:'touch',pointerId:1,clientX:a.p.x+100,clientY:a.p.y});
arena.pointerdown({pointerType:'touch',pointerId:2,clientX:a.p.x-100,clientY:a.p.y});
let startX=a.p.x;controls.t.step(.03);assert(a.p.x>startX,'second touch may not steal movement');
arena.pointerup({pointerId:2});startX=a.p.x;controls.t.step(.03);assert(a.p.x>startX,'second touch release may not stop first');
arena.pointercancel({pointerId:1});startX=a.p.x;controls.t.step(.03);assert.equal(a.p.x,startX);
controls.events.message({source:controls.parent,data:{type:'arcade:pause'}});assert.equal(controls.t.mode,'paused');controls.events.message({source:controls.parent,data:{type:'arcade:resume'}});assert.equal(controls.t.mode,'playing');
a.p.repair=1;a.p.shield=9;a.enemies=[];a.spawn=1e6;controls.t.step(.03);assert.equal(a.p.shield,9,'repair cannot remove existing shield');
a.p.hp=1;a.p.shield=0;a.p.inv=0;controls.t.damagePlayer(100);let deadResult=controls.messages.filter(m=>m.type==='arcade:result');controls.t.damagePlayer(100);controls.t.endGame();assert.equal(controls.messages.filter(m=>m.type==='arcade:result').length,deadResult.length);assert.equal(deadResult[0].campaignQualified,false);assert.equal(JSON.parse(controls.stored['starcore-record-v1']).score,0,'campaign must not alter free best');
console.log('starcore pointer, pause/resume, shield, death idempotence, free-record separation pass');
const weights={damage:8,shots:18,rate:17,pierce:12,orbit:8,nova:10,arc:11,missile:12,blast:8,shield:4,regen:7,repair:8,crit:7,heal:3,magnet:7,dash:6,critHeal:4,speed:4,harvest:1,frost:5};
function run(seed,stage,difficulty,width=390,height=700,bot=true){
 const {t,messages}=setup(seed,stage,difficulty,width,height);const g=t.g,p=g.p;
 let dt=1/30,moveX=0,moveY=1,lastDir=0;
 for(let k=0;k<30*180;k++){
  if(t.mode==='gameover')break;
  if(t.mode==='upgrade'){let scores=t.choices.map(q=>(weights[q.id]||5)+((q.id==='heal'||q.id==='shield'||q.id==='repair')&&p.hp/p.maxHp<.45?14:0)+(q.id==='damage'&&p.shots>2?5:0));t.chooseUpgrade(scores.indexOf(Math.max(...scores)));continue}
  if(bot&&k%5===0){let best=-Infinity;for(let i=0;i<19;i++){
    let a=i/18*Math.PI*2,x=i===18?0:Math.cos(a),y=i===18?0:Math.sin(a),px=Math.max(20,Math.min(width-20,p.x+x*p.speed*.38)),py=Math.max(112,Math.min(height-20,p.y+y*p.speed*.38));
    let v=-Math.hypot(px-width*.5,py-(height+112)/2)*.027-Math.hypot(p.x+x*p.speed*.38-px,p.y+y*p.speed*.38-py)*.11;
    for(const e of g.enemies){if(e.hp<=0)continue;let futureX=e.x+Math.cos(e.angle||0)*e.speed*.33,futureY=e.y+Math.sin(e.angle||0)*e.speed*.33,d=Math.hypot(futureX-px,futureY-py);v-=Math.max(0,100+e.r-d)*.42+Math.max(0,45+e.r-d)*1.7}
    for(const b of g.hostile){let d=Math.hypot(b.x+b.vx*.30-px,b.y+b.vy*.30-py);v-=Math.max(0,47-d)*1.3;}
    for(const gem of g.gems){let d0=Math.hypot(gem.x-p.x,gem.y-p.y),d=Math.hypot(gem.x-px,gem.y-py);if(!gem.follow){v+=Math.max(0,250-d)*.05*gem.value/(gem.kind==='coin'?15:1);v+=Math.max(-50,Math.min(50,d0-d))*.10}}
    if(v>best){best=v;moveX=x;moveY=y;}
   }
   t.pointer(p.x+moveX*1000,p.y+moveY*1000)
  }
  if(bot&&k%3===0){if(p.nextDash<=0&&(g.enemies.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<100+e.r)||g.hostile.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<25)))t.tryDash();if(g.overdrive>=100)t.tryOverdrive()}
  t.step(dt)
 }
 let result=messages.findLast(m=>m.type==='arcade:result');return {q:result?.campaignQualified||false,t:Math.round(g.time),score:g.score,k:g.kills,b:g.bossKills,e:g.elites,h:Math.round(p.hp),lv:g.level}
}
for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){
 let results=[];for(let seed=1;seed<=3;seed++)results.push(run(seed,stage,difficulty));assert(results.every(r=>r.q));console.log(stage,difficulty,JSON.stringify(results));
}
if(process.env.IDLE)for(let stage=1;stage<=6;stage++){let r=run(1,stage,'normal',390,700,false);assert(!r.q);console.log('idle',stage,r)}

(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas=$('arena'), ctx=canvas.getContext('2d'), TAU=Math.PI*2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), rnd=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fmtTime=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const pad=n=>String(Math.floor(n)).padStart(6,'0');
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
const sfx=n=>window.SFX?.play(n);
let W=innerWidth,H=innerHeight,DPR=1,clock=0,last=performance.now(),mode='menu', game=null;
let keys=new Set(), pointer={active:false,x:0,y:0,id:null},stars=[],shake=0,flash=0,announceTime=0,toastTime=0,choices=[];
let record={score:0,time:0}, nextDifficulty='normal', nextScenario=null, nextHull='vanguard', pausedByArcade=false;
const SCENARIOS=[
 {name:'初航校准',goal:800,minKills:10,minMove:400,minTime:14,magnet:45,spawn:1.12,boss:45,desc:'额外采集引力 · 快速进化'},
 {name:'彗尾追猎',goal:1200,minKills:18,minMove:700,minTime:22,spawn:.85,boss:43,enemy:'fast',desc:'高速敌群 · 冲锋舰'},
 {name:'紫电封锁',goal:1800,minKills:25,minMove:1000,minTime:30,spawn:.86,boss:40,enemy:'shooter',arc:1,desc:'远程弹幕 · 电磁模块支援'},
 {name:'裂隙讨伐',goal:2400,minKills:30,minMove:1400,minBoss:1,spawn:.94,boss:24,enemy:'tank',desc:'提前遭遇轮换首领'},
 {name:'星舰坟场',goal:3200,minKills:40,minMove:1800,minBoss:1,minElites:3,spawn:.82,boss:35,enemy:'medic',elite:.18,desc:'精英装甲 · 修复船'},
 {name:'终极星暴',goal:4500,minKills:50,minMove:2400,minBoss:2,minElites:5,spawn:.72,boss:29,enemy:'charger',elite:.22,desc:'全部敌群 · 高压多段首领'}
];
const HULLS=[
 {id:'vanguard',name:'曙光先驱',tag:'均衡',desc:'标准战斗参数，初始护盾 1 层',color:'#83efff',apply:p=>{p.shield=1}},
 {id:'comet',name:'彗星游侠',tag:'机动',desc:'移速 +22%，冲刺更短，生命 −18%',color:'#dbff99',apply:p=>{p.hp=p.maxHp=Math.round(p.maxHp*.82);p.speed*=1.22;p.dashCd*=.72;p.dashPower*=1.2}},
 {id:'aegis',name:'泰坦守卫',tag:'重装',desc:'生命 +38%，双护盾，初始环刃',color:'#ffd2a0',apply:p=>{p.hp=p.maxHp=Math.round(p.maxHp*1.38);p.speed*=.83;p.shield=2;p.orbit=1}},
 {id:'oracle',name:'紫电预言者',tag:'法术',desc:'初始闪电与暴击，拾取范围扩大',color:'#d4adff',apply:p=>{p.hp=p.maxHp=Math.round(p.maxHp*.9);p.arc=1;p.magnet+=35;p.crit+=.17}}
];
function configScenario(v){const n=Number(v?.stage),goal=Number(v?.goal);return Number.isInteger(n)&&n>=1&&n<=6?{...SCENARIOS[n-1],stage:n,goal:Number.isFinite(goal)&&goal>0?Math.floor(goal):SCENARIOS[n-1].goal}:null;}
function campaignReady(g){const s=g.scenario;return !!s&&g.score>=s.goal&&g.kills>=s.minKills&&g.moveDistance>=s.minMove&&g.time>=(s.minTime||0)&&g.bossKills>=(s.minBoss||0)&&g.elites>=(s.minElites||0)&&g.p.hp>0;}
function goalsText(s){return s.goal+' 分 · 击破 '+s.minKills+' · 移动 '+s.minMove+(s.minTime?' · 生存 '+s.minTime+'s':'')+(s.minBoss?' · 首领 '+s.minBoss:'')+(s.minElites?' · 精英 '+s.minElites:'');}
function missingGoals(g){const s=g.scenario;if(!s)return [];let out=[];if(g.score<s.goal)out.push('积分 '+g.score+'/'+s.goal);if(g.kills<s.minKills)out.push('击破 '+g.kills+'/'+s.minKills);if(g.bossKills<(s.minBoss||0))out.push('首领 '+g.bossKills+'/'+s.minBoss);if(g.elites<(s.minElites||0))out.push('精英 '+g.elites+'/'+s.minElites);if(g.time<(s.minTime||0))out.push('生存 '+Math.floor(g.time)+'/'+s.minTime+'s');if(g.moveDistance<s.minMove)out.push('移动 '+Math.floor(g.moveDistance)+'/'+s.minMove);return out;}
function goalsProgress(g){return missingGoals(g)[0]||'目标达成';}
function renderMenu(){const note=$('difficultyNote');note.textContent='当前难度 · '+DIFF[nextDifficulty].label+(nextScenario?' · '+nextScenario.name+' / '+nextScenario.goal+'分':' · 无尽模式');$('scenarioText').textContent=nextScenario?nextScenario.desc+' · '+goalsText(nextScenario)+'（全部达标结算）':'7种敌群 · 3种轮换首领 · 20种模块';for(const el of $('hullList').children)el.classList.toggle('chosen',el.dataset.hull===nextHull);}

const DIFF={
 casual:{label:'休闲',hp:125,damage:27,enemyHp:.86,enemySpeed:.88,spawn:1.2,enemyDamage:.78},
 normal:{label:'标准',hp:100,damage:25,enemyHp:1,enemySpeed:1,spawn:1,enemyDamage:1},
 expert:{label:'高手',hp:90,damage:25,enemyHp:1.22,enemySpeed:1.12,spawn:.82,enemyDamage:1.18}
};
function emit(type, data={}){if(window.parent!==window)window.parent.postMessage({type,game:'starcore',...data},'*');}
window.addEventListener('message',e=>{
 if(e.source!==window.parent||window.parent===window)return;
 const m=e.data;if(!m||typeof m!=='object')return;
 if(m.type==='arcade:config'){
   if(Object.prototype.hasOwnProperty.call(DIFF,m.difficulty))nextDifficulty=m.difficulty; if('scenario' in m)nextScenario=configScenario(m.scenario);renderMenu();
   if(typeof m.sound==='boolean'&&window.SFX&&window.SFX.enabled!==m.sound){window.SFX.toggle();audioLabel();}
 }else if(m.type==='arcade:pause'&&(mode==='playing'||mode==='paused')){pausedByArcade=true;pause();}
 else if(m.type==='arcade:resume'&&pausedByArcade){if(mode==='paused')resume();pausedByArcade=false;}
});
const safeCount=v=>Number.isFinite(Number(v))?clamp(Number(v),0,Number.MAX_SAFE_INTEGER):0;
try{const loaded=JSON.parse(localStorage.getItem('starcore-record-v1')||'{}');record={score:safeCount(loaded.score),time:safeCount(loaded.time),boss:safeCount(loaded.boss),run:safeCount(loaded.run),modLog:loaded.modLog&&typeof loaded.modLog==='object'&&!Array.isArray(loaded.modLog)?loaded.modLog:{},hull:loaded.hull||'vanguard'};if(HULLS.some(h=>h.id===record.hull))nextHull=record.hull}catch{}
const arenaImage=new Image();arenaImage.src='./arena.webp';const stormImage=new Image();stormImage.src='./scene-starcore-storm.webp';
function resize(){
 W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);
 stars=Array.from({length:Math.min(150,Math.floor(W*H/10000))},()=>({x:Math.random()*W,y:Math.random()*H,r:rnd(.4,1.65),a:rnd(.12,.8),phase:rnd(0,TAU)}));
 if(game){game.p.x=clamp(game.p.x,24,W-24);game.p.y=clamp(game.p.y,playTop(),H-28);for(const gem of game.gems){gem.x=clamp(gem.x,16,W-16);gem.y=clamp(gem.y,playTop(),H-16)}clearPointer();}
}
window.addEventListener('resize',resize);resize();
const playTop=()=>H<500?74:112;
function updateRecord(){ $('menuBest').textContent=pad(record.score); $('menuTime').textContent=fmtTime(record.time); }
updateRecord();
for(const h of HULLS){const b=document.createElement('button');b.className='hull-card';b.dataset.hull=h.id;b.type='button';b.style.setProperty('--hull-color',h.color);b.innerHTML='<small>'+h.tag+'</small><b>'+h.name+'</b><span>'+h.desc+'</span>';b.onclick=()=>{nextHull=h.id;renderMenu();sfx('select')};$('hullList').appendChild(b)}
renderMenu();
function audioLabel(){
 const enabled=window.SFX?.enabled!==false;
 $('menuSound').textContent=enabled?'♪ 音效开启':'♪ 音效关闭';$('sound').textContent=enabled?'♪':'×';
 $('sound').setAttribute('aria-pressed',String(enabled));$('menuSound').setAttribute('aria-pressed',String(enabled));
}
function soundToggle(){window.SFX?.toggle();audioLabel();}
$('menuSound').addEventListener('click',soundToggle);$('sound').addEventListener('click',soundToggle);audioLabel();
function createGame(){
 const cfg=DIFF[nextDifficulty];
 const scenario=nextScenario;const g={difficulty:nextDifficulty,cfg,scenario,hull:nextHull,p:{x:W/2,y:Math.max(playTop()+35,H/2),r:14,hp:cfg.hp,maxHp:cfg.hp,speed:245,angle:-Math.PI/2,dx:0,dy:-1,damage:cfg.damage,rate:.32,shot:0,shots:1,pierce:0,magnet:92,crit:.08,orbit:0,orbitDamage:18,regen:0,dashCd:3.3,dashPower:75,nextDash:0,dashing:0,inv:0,dashHits:new Set(),blast:0,frost:0,shield:0,arc:0,missile:0,repair:0,nova:0,harvest:0,critHeal:0,missileCd:1,novaCd:8},
 enemies:[],bullets:[],hostile:[],gems:[],particles:[],texts:[],rings:[],time:0,score:0,kills:0,level:1,xp:0,need:5,combo:0,comboTimeout:0,bossKills:0,bossNext:scenario?.boss||45,wave:1,spawn:.25,overdrive:0,overdriveTime:0,overdriveUses:0,contracts:0,contract:null,dashCount:0,energyCollected:0,upgradePending:false,mods:{},hudT:0,boss:null,elapsed:0,bossIndex:0,pickups:0,elites:0,moveDistance:0,combatCleared:false,disruptCD:0,disruptUses:0,disrupted:0}; 
 HULLS.find(h=>h.id===nextHull).apply(g.p);
 if(scenario){g.p.magnet+=scenario.magnet||0;g.p.arc+=scenario.arc||0;}
 return g;
}
function clearPointer(){const id=pointer.id;pointer.active=false;pointer.id=null;if(id!==null&&canvas.hasPointerCapture?.(id)){try{canvas.releasePointerCapture(id)}catch{}}}
function start(){
 window.SFX?.init();game=createGame();assignContract();pausedByArcade=false;emit('arcade:start'); mode='playing';shake=0;flash=0;announceTime=0;keys.clear();clearPointer();
 for(const id of ['menu','paused','upgrade','gameover','bossbar'])show(id,false);
 show('hud',true);$('build').innerHTML='';updateHUD();announce(game.scenario?game.scenario.name+' · 目标 '+game.scenario.goal+'分':HULLS.find(h=>h.id===game.hull).name+' · 保持移动',2);sfx('select');
 // A quick first wave makes the first run immediately interactive.
 for(let i=0;i<5;i++){const a=i/5*TAU+rnd(-.22,.22),r=Math.min(285,Math.max(138,Math.min(W,H)*.31));spawnEnemy('drone',{x:clamp(game.p.x+Math.cos(a)*r,25,W-25),y:clamp(game.p.y+Math.sin(a)*r,playTop()+15,H-25)});}
}
function title(){pausedByArcade=false;mode='menu';game=null;keys.clear();clearPointer();show('menu',true);show('hud',false);show('paused',false);show('upgrade',false);show('gameover',false);updateRecord();}
function pause(){if(mode!=='playing')return;mode='paused';clearPointer();keys.clear();show('paused',true);}
function resume(){if(mode!=='paused')return;pausedByArcade=false;mode='playing';show('paused',false);keys.clear();clearPointer();last=performance.now();}
$('start').onclick=start;$('again').onclick=start;$('restart').onclick=start;$('back').onclick=title;$('quit').onclick=title;$('resume').onclick=resume;$('pause').onclick=pause;
$('settle').onclick=()=>{if(mode==='paused')endGame(false,true)};$('dash').onclick=()=>tryDash();$('overdrive').onclick=()=>tryOverdrive();$('disrupt').onclick=()=>tryDisrupt();
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('blur',()=>{keys.clear();clearPointer();});
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 if(k==='escape'){if(e.repeat)return;if(mode==='playing')pause();else if(mode==='paused')resume();return;}
 if(mode==='upgrade'&&['1','2','3'].includes(k)&&!e.repeat){chooseUpgrade(+k-1);return;}
 if(mode==='playing'){keys.add(k);if((k===' '||k==='shift')&&!e.repeat)tryDash();if(k==='e'&&!e.repeat)tryOverdrive();if(k==='q'&&!e.repeat)tryDisrupt();}
 if(mode==='menu'&&k==='enter'&&!e.repeat)start();
 if(mode==='gameover'&&k==='enter'&&!e.repeat)start();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown',e=>{if(mode!=='playing'||pointer.active||(e.pointerType==='mouse'&&e.button!==0))return;pointer={active:true,x:e.clientX,y:e.clientY,id:e.pointerId};try{canvas.setPointerCapture?.(e.pointerId)}catch{}});
canvas.addEventListener('pointermove',e=>{if(pointer.active&&pointer.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY;}});
function release(e){if(e.pointerId===pointer.id){pointer.active=false;pointer.id=null;}}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
function announce(msg,time=2){$('announcement').textContent=msg;$('announcement').classList.add('show');announceTime=time;}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');toastTime=2;}
function movement(){
 let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
 let y=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
 if(pointer.active&&!x&&!y){x=pointer.x-game.p.x;y=pointer.y-game.p.y;if(Math.hypot(x,y)<13){x=0;y=0}}
 const d=Math.hypot(x,y);return d?[x/d,y/d]:[0,0];
}
function tryDash(){
 if(mode!=='playing'||game.p.nextDash>0)return;
 const p=game.p,[x,y]=movement();
 if(x||y){p.dx=x;p.dy=y;}
 game.dashCount++;p.dashing=.24;p.nextDash=p.dashCd;p.inv=Math.max(.42,p.inv);p.dashHits.clear();shake=7;
 ring(p.x,p.y,15,122,.38,'#64faff',3);burst(p.x,p.y,'#65ffff',22,220);sfx('dash');
 // The initial shockwave rewards a close-range escape.
 for(const e of game.enemies){if(e.hp>0&&dist(p,e)<100+e.r){hurtEnemy(e,p.dashPower);p.dashHits.add(e);}}
}
function charge(amount){if(game.overdriveTime<=0)game.overdrive=Math.min(100,game.overdrive+amount);}
function disruptEnabled(g){return !!g&&(g.scenario?g.scenario.stage>=3:g.time>=30)}
function tryDisrupt(){const g=game;if(mode!=='playing'||!disruptEnabled(g)||g.overdrive<55||g.overdriveTime>0||g.disruptCD>0)return false;
 const p=g.p,near=g.hostile.filter(b=>b.ttl>0&&dist(p,b)<=148).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,8);if(!near.length)return false;
 const erased=new Set(near);g.hostile=g.hostile.filter(b=>!erased.has(b));g.overdrive-=55;g.disruptCD=5;g.disruptUses++;g.disrupted+=near.length;ring(p.x,p.y,15,148,.5,'#d4b3ff',4);burst(p.x,p.y,'#c79dff',18,155);toast('脉冲偏转 · 消除 '+near.length+' 发近距弹幕');sfx('dash');updateHUD();return true}
function tryOverdrive(){
 if(mode!=='playing'||game.overdrive<100||game.overdriveTime>0)return;
 const g=game,p=g.p;
 g.overdrive=0;g.overdriveTime=6;g.overdriveUses++;p.inv=Math.max(p.inv,1);if(p.nova)for(const e of g.enemies)if(e.hp>0&&dist(p,e)<250)hurtEnemy(e,p.damage*(2+p.nova));
 for(const b of g.hostile)if(dist(p,b)<225)b.ttl=0;
 g.hostile=g.hostile.filter(b=>b.ttl>0);
 ring(p.x,p.y,18,225,.55,'#ffe49b',5);burst(p.x,p.y,'#ffda7c',48,240);
 shake=8;announce('星核过载 · 6秒',1.5);sfx('win');updateHUD();
}
function assignContract(){
 const g=game,n=g.contracts;
 const list=[
 {key:'kills',label:'击破敌舰',target:10+Math.floor(n/6)*6},
 {key:'energyCollected',label:'拾取能量',target:12+Math.floor(n/6)*6},
 {key:'dashCount',label:'释放冲刺',target:4+Math.floor(n/6)},
 {key:'time',label:'坚持作战',target:20+Math.floor(n/6)*5}, {key:'pickups',label:'搜集战利品',target:2+Math.floor(n/6)}, {key:'overdriveUses',label:'过载爆发',target:1+Math.floor(n/6)}
 ];
 const c=list[n%list.length];g.contract={...c,base:g[c.key]};
}
function checkContract(){
 const g=game,c=g.contract;
 if(g[c.key]-c.base<c.target)return;
 g.contracts++;const bonus=220+g.contracts*30;g.score+=bonus;
 g.p.hp=Math.min(g.p.maxHp,g.p.hp+12);charge(24);
 toast('任务完成！ +'+bonus+' 分 · 生命+12');sfx('level');assignContract();
}
function spawnPoint(){
 const side=Math.floor(Math.random()*4),m=55;
 if(side===0)return{x:rnd(0,W),y:playTop()-m};
 if(side===1)return{x:W+m,y:rnd(playTop(),H)};
 if(side===2)return{x:rnd(0,W),y:H+m};
 return{x:-m,y:rnd(playTop(),H)};
}
const types={
 drone:{r:13,hp:38,speed:70,score:30,xp:1,color:'#ff785d'},
 fast:{r:10,hp:28,speed:147,score:45,xp:1,color:'#c0ff69'},
 shooter:{r:15,hp:72,speed:58,score:65,xp:2,color:'#b998ff'},
 tank:{r:21,hp:170,speed:37,score:90,xp:3,color:'#ffcc6e'},
 charger:{r:14,hp:78,speed:75,score:90,xp:3,color:'#ff8f5d'},
 medic:{r:14,hp:96,speed:60,score:125,xp:4,color:'#65f7ac'},
 bomber:{r:18,hp:116,speed:65,score:110,xp:3,color:'#ff8bdc'},
 boss:{r:49,hp:1420,speed:43,score:1300,xp:18,color:'#ff79bf'}
};
function spawnEnemy(type,pos){
 if(!game||(type!=='boss'&&game.enemies.length>=220)||(type==='boss'&&game.boss))return;
 const t=types[type],at=pos||spawnPoint(),scale=1+game.time*.004+game.bossKills*.075;
 const bossKind=type==='boss'?(game.bossIndex+++(game.scenario?.stage===4?1:0))%3:0;
 const elite=type!=='boss'&&Math.random()<((game.scenario?.elite||0)+(game.time>50?Math.min(.20,.045+game.time*.00045):0));
 const hp=Math.round(t.hp*scale*game.cfg.enemyHp*(elite?1.75:1)*(type==='boss'?(bossKind===2?1.18:bossKind===1?.90:1):1));
 const e={type,x:at.x,y:at.y,r:t.r,hp,maxHp:hp,speed:t.speed*(1+Math.min(.45,game.time*.0025))*game.cfg.enemySpeed,score:Math.round(t.score*(elite?2:1)),xp:Math.ceil(t.xp*(elite?1.5:1)),color:elite?'#ffed81':t.color,angle:0,shoot:rnd(.8,2.1),hit:0,seed:rnd(0,10),orbitHit:0,slow:0,bossPhase:0,bossKind,elite,chargeTime:rnd(2.5,3.5),rush:0,telegraph:0,entered:false};
 game.enemies.push(e);
 if(type==='boss'){game.boss=e;const name=['裂隙守卫','彗星猎手','虚空君主'][bossKind];$('bossName').textContent=name;show('bossbar',true);sfx('boss');announce('⚠ '+name+' 已降临',3);}
 return e;
}
function spawnWave(){
 const g=game,t=g.time;
 const n=t<14?1:Math.min(5,1+Math.floor(t/28));
 const widthFactor=clamp(W/900,.65,1.4);
 g.spawn= Math.max(.26,1.27-t*.008)/widthFactor*g.cfg.spawn*(g.scenario?.spawn||1);
 for(let i=0;i<n;i++){
   let roll=Math.random(),type='drone';
   if(g.scenario?.enemy&&t>3&&roll<.42)type=g.scenario.enemy;
   else if(t>40&&roll<.10)type='medic';
   else if(t>32&&roll<.21)type='bomber';
   else if(t>19&&roll<.32)type='charger';
   else if(t>23&&roll<.45)type='tank';
   else if(t>13&&roll<.61)type='shooter';
   else if(t>7&&roll<.77)type='fast';
   if(g.scenario?.stage===2&&t>10&&roll>.82)type='charger';
   spawnEnemy(type);
 }
}
function makeBullet(x,y,a,speed,damage,pierce=0,enemy=false,color='#adffff'){
 const b={x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:enemy?4.5:3.1,ttl:enemy?5:1.9,damage,pierce,color,seen:new Set()};
 (enemy?game.hostile:game.bullets).push(b);
}
function shoot(){
 const g=game,p=g.p;let nearest=null,best=Infinity;
 for(const e of g.enemies){if(e.hp<=0)continue;const d=(e.x-p.x)**2+(e.y-p.y)**2;if(d<best){best=d;nearest=e;}}
 if(!nearest){p.shot=.12;return;}
 const a=Math.atan2(nearest.y-p.y,nearest.x-p.x);p.shot=p.rate*(g.overdriveTime>0?.53:1);p.angle=a;
 for(let j=0;j<p.shots;j++){const offset=(j-(p.shots-1)/2)*.17;let d=p.damage;const critical=Math.random()<p.crit;if(critical)d*=2;makeBullet(p.x+Math.cos(a)*14,p.y+Math.sin(a)*14,a+offset,550,d,p.pierce,false,critical?'#ffdd87':'#8ffeff');}
 burst(p.x+Math.cos(a)*17,p.y+Math.sin(a)*17,'#9affff',3,45);sfx('shoot');
}
function moduleAttacks(dt){
 const g=game,p=g.p;
 if(p.arc&&(p.arcCd=(p.arcCd||0)-dt)<=0){p.arcCd=Math.max(.7,2.3-p.arc*.22);let at=p;
 for(let j=0;j<1+p.arc;j++){const targets=g.enemies.filter(e=>e.hp>0&&dist(e,at)<170+p.arc*22&&!e.arcHit);targets.sort((a,b)=>dist(a,at)-dist(b,at));if(!targets.length)break;const e=targets[0];g.bolts??=[];g.bolts.push({x:at.x,y:at.y,x2:e.x,y2:e.y,life:.18});e.arcHit=true;hurtEnemy(e,p.damage*.52+p.arc*8);at=e;}
 for(const e of g.enemies)e.arcHit=false;}
 if(p.missile&&(p.missileCd-=dt)<=0){p.missileCd=Math.max(.55,2-p.missile*.28);const n=Math.min(p.missile,4);for(let j=0;j<n;j++){const a=p.angle+(j-(n-1)/2)*.7;makeBullet(p.x,p.y,a,330,p.damage*(1.3+p.missile*.12),0,false,'#ffc979');const b=g.bullets[g.bullets.length-1];b.homing=true;b.ttl=2.8;b.r=5;}}
 if(p.nova&&(p.novaCd-=dt)<=0){p.novaCd=Math.max(4,9-p.nova);const r=105+p.nova*22;ring(p.x,p.y,10,r,.6,'#fbceff',4);for(const e of g.enemies)if(e.hp>0&&dist(e,p)<r)hurtEnemy(e,p.damage*(.8+p.nova*.45));}
 if(p.repair&&(p.repairCd=(p.repairCd||0)-dt)<=0){p.repairCd=Math.max(9,22-p.repair*3);if(p.shield<2+p.repair)p.shield++;}
 if(g.bolts){for(const b of g.bolts)b.life-=dt;g.bolts=g.bolts.filter(b=>b.life>0)}
}
function burst(x,y,color,n,speed=120){
 if(!game)return;const arr=game.particles;const max=Math.min(n,Math.max(0,650-arr.length));
 for(let i=0;i<max;i++){let a=rnd(0,TAU),v=rnd(speed*.25,speed),life=rnd(.18,.7);arr.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color,life,max:life,r:rnd(1.2,3.4)});}
}
function ring(x,y,from,to,life,color,width=2){if(game.rings.length<80)game.rings.push({x,y,from,to,life,max:life,color,width});}
function floating(x,y,txt,color='#c3eeff',big=false){if(game.texts.length<75)game.texts.push({x,y,txt,color,life:.72,max:.72,big});}
function hurtEnemy(e,damage){
 if(e.hp<=0||mode!=='playing'||!Number.isFinite(damage)||damage<=0)return;
 e.hp-=damage;e.hit=.10;if(game.p.frost)e.slow=.75;
 if(damage>=game.p.damage*1.8)floating(e.x,e.y-12,Math.round(damage),'#ffde85',true);
 if(e.hp<=0)killEnemy(e);
}
function killEnemy(e){
 const g=game,p=g.p;
 if(e.dead)return;e.dead=true;g.kills++;if(e.elite){g.elites++;p.hp=Math.min(p.maxHp,p.hp+4);};charge(e.type==='boss'?28:4);g.combo++;g.comboTimeout=2.4;
 const mult=1+Math.min(3,Math.floor(g.combo/5))*.25;
 const gain=Math.round(e.score*mult);g.score+=gain;
 burst(e.x,e.y,e.color,e.type==='boss'?75:14,e.type==='boss'?340:150);
 ring(e.x,e.y,e.r,e.r*3.4,.30,e.color,2);
 if(e.type==='boss'){
   g.bossKills++;g.boss=null;show('bossbar',false);announce('守卫摧毁！ 星核过载',2.6);
   p.hp=Math.min(p.maxHp,p.hp+35);g.xp+=e.xp;flash=.48;shake=20;sfx('win');
   for(let i=0;i<8;i++)g.gems.push({x:clamp(e.x+rnd(-65,65),18,W-18),y:clamp(e.y+rnd(-65,65),playTop(),H-18),r:7,value:2,kind:'xp'});
 }else{
   g.gems.push({x:clamp(e.x,10,W-10),y:clamp(e.y,playTop(),H-12),r:5.5,value:e.xp,kind:'xp'});
   if(e.elite||Math.random()<.055){const kinds=['health','shield','coin','bomb'];let kind=kinds[Math.floor(Math.random()*4)];g.gems.push({x:clamp(e.x,10,W-10),y:clamp(e.y,playTop(),H-12),r:8,value:kind==='health'?18:kind==='coin'?85:1,kind});}
   if(Math.random()<.045)g.gems.push({x:clamp(e.x+rnd(-12,12),10,W-10),y:clamp(e.y,playTop(),H-12),r:8,value:15,kind:'health'});
   sfx('kill');
 }
 if(p.critHeal&&g.kills%Math.max(3,8-p.critHeal)===0)p.hp=Math.min(p.maxHp,p.hp+3+p.critHeal*2);
 if(e.type==='bomber'){ring(e.x,e.y,4,115,.5,'#ff9ab6',3);if(dist(e,p)<115)damagePlayer(12);}
 if(p.blast&&e.type!=='boss'){
   ring(e.x,e.y,4,60+p.blast*11,.28,'#ffc48d',2);
   // Queue splash so simultaneous chained kills do not recurse.
   g.bursts??=[];g.bursts.push({x:e.x,y:e.y,r:55+p.blast*10,d:8+p.blast*7});
 }
}
function damagePlayer(amount){
 const g=game,p=g.p;
 if(p.inv>0||mode!=='playing')return;
 if(p.shield>0){p.shield--;p.inv=.75;ring(p.x,p.y,17,76,.4,'#a3ffec',3);sfx('hit');toast('护盾抵消了一次伤害');return;}
 amount=Math.round(amount*g.cfg.enemyDamage);p.hp=Math.max(0,p.hp-amount);p.inv=.85;shake=10;flash=.32;
 burst(p.x,p.y,'#ff6d9f',18,160);ring(p.x,p.y,15,55,.36,'#ff6a9a',3);floating(p.x,p.y-18,'−'+Math.round(amount),'#ff7495',true);sfx('hit');
 if(p.hp<=0)endGame();
}
function endGame(cleared=false,settled=false){
 const g=game;if(!g||mode==='gameover'||mode==='menu')return;cleared=(!!cleared||!!settled)&&campaignReady(g);mode='gameover';sfx(cleared?'win':'gameover');keys.clear();clearPointer();
 const isRecord=!g.scenario&&g.score>record.score;record.hull=g.hull;if(!g.scenario){record.run=(record.run||0)+1;record.boss=(record.boss||0)+g.bossKills;record.modLog=record.modLog||{};for(const id in g.mods)record.modLog[id]=Math.max(safeCount(record.modLog[id]),g.mods[id]);record.score=Math.max(record.score,g.score);record.time=Math.max(record.time,g.time);}
 try{localStorage.setItem('starcore-record-v1',JSON.stringify(record));}catch{}
 emit('arcade:result',{score:Math.max(0,Math.floor(g.score)),campaignQualified:!g.scenario||cleared,contractState:{contracts:g.contracts,hp:g.p.hp,maxHp:g.p.maxHp},reason:g.scenario&&!cleared?('尚缺：'+(missingGoals(g).join(' · ')||'需在生存状态下完成全部目标')):'',stats:[['生存时间',fmtTime(g.time)],['击破敌人',String(g.kills)],...(g.scenario?.minBoss?[['首领击破',String(g.bossKills)]]:[]),...(g.scenario?.minElites?[['精英击破',String(g.elites)]]:[]),['机动距离',String(Math.floor(g.moveDistance))],['进化等级',String(g.level)],['完成任务',String(g.contracts)],['过载次数',String(g.overdriveUses)],...(!g.scenario?.minBoss?[['首领击破',String(g.bossKills)]]:[]),...(!g.scenario?.minElites?[['精英击破',String(g.elites)]]:[]),['星舰',HULLS.find(h=>h.id===g.hull).name]]});
 $('finalTactics').textContent='完成任务 '+g.contracts+' 项 · 星核过载 '+g.overdriveUses+' 次 · 首领 '+g.bossKills+' · 精英 '+g.elites+' · '+HULLS.find(h=>h.id===g.hull).name;
 $('finalScore').textContent=g.score.toLocaleString();$('finalTime').textContent=fmtTime(g.time);$('finalKills').textContent=g.kills;$('finalLevel').textContent=g.level;
 $('endEyebrow').textContent=cleared?'MISSION COMPLETE':settled?'RUN COMPLETE':'SIGNAL LOST';$('endTitle').textContent=cleared?'远征完成！':settled?'平安返航':g.bossKills>0?'星辰陨落':'星核熄灭';$('endMessage').textContent=cleared?'成功完成目标，返回游乐场领取奖励！':settled?'本次探索成绩已保存。':g.bossKills>0?'你摧毁了 '+g.bossKills+' 名裂隙守卫。下一次，试着活得更久。':'这颗星落下了，但你的传奇没有结束。';
 show('newRecord',isRecord);show('upgrade',false);show('paused',false);show('gameover',true);updateRecord();updateHUD();
}
const upgrades=[
 {id:'damage',icon:'✹',name:'聚变增幅',desc:'子弹伤害 +35%。',apply:p=>p.damage*=1.35},
 {id:'speed',icon:'➤',name:'光速引擎',desc:'移动速度 +18%。',apply:p=>p.speed*=1.18,max:5},
 {id:'rate',icon:'≋',name:'超频回路',desc:'开火间隔缩短 22%。',apply:p=>p.rate=Math.max(.075,p.rate*.78),max:6},
 {id:'shots',icon:'⋔',name:'裂变弹幕',desc:'额外发射一颗子弹。',apply:p=>p.shots++,rare:true,max:6},
 {id:'pierce',icon:'⇥',name:'穿星射线',desc:'子弹额外穿透 1 个敌人。',apply:p=>p.pierce++,rare:true,max:4},
 {id:'heal',icon:'✚',name:'再生装甲',desc:'生命上限 +22，立即恢复 35 点生命。',apply:p=>{p.maxHp+=22;p.hp=Math.min(p.maxHp,p.hp+35);}},
 {id:'magnet',icon:'⊙',name:'引力捕捉',desc:'能量拾取半径 +60 像素。',apply:p=>p.magnet+=60,max:4},
 {id:'crit',icon:'✦',name:'奇点暴击',desc:'暴击几率 +18%，暴击伤害翻倍。',apply:p=>p.crit=Math.min(.9,p.crit+.18),max:5},
 {id:'orbit',icon:'◉',name:'星环利刃',desc:'增加一颗环绕星核的伤害卫星。',apply:p=>p.orbit++,rare:true,max:5},
 {id:'dash',icon:'ϟ',name:'脉冲推进',desc:'冲刺冷却 -20%，冲刺伤害 +30%。',apply:p=>{p.dashCd=Math.max(.9,p.dashCd*.8);p.dashPower*=1.3;},max:5},
 {id:'regen',icon:'♥',name:'纳米修复',desc:'每秒自动恢复 0.8 点生命。',apply:p=>p.regen+=.8,max:5},
 {id:'blast',icon:'✺',name:'链式湮灭',desc:'击破敌人时触发伤害爆炸。',apply:p=>p.blast++,rare:true,max:5},
 {id:'frost',icon:'❄',name:'时空凝滞',desc:'子弹命中时使敌人减速。',apply:p=>p.frost++,max:3},
 {id:'shield',icon:'⬡',name:'量子护盾',desc:'获得 2 层一次性免伤护盾。',apply:p=>p.shield+=2,rare:true},
 {id:'arc',icon:'ϟ',name:'电磁链路',desc:'定期释放可跳跃的链式闪电。',apply:p=>p.arc++,rare:true,max:5},
 {id:'missile',icon:'➶',name:'制导飞弹',desc:'定期发射自动追踪敌舰的飞弹。',apply:p=>p.missile++,rare:true,max:4},
 {id:'nova',icon:'✸',name:'超新星核心',desc:'周期性范围爆炸，过载时更强。',apply:p=>p.nova++,rare:true,max:5},
 {id:'repair',icon:'◈',name:'护盾增殖器',desc:'自动再生护盾，等级越高越快。',apply:p=>p.repair++,max:4},
 {id:'harvest',icon:'❖',name:'星屑精炼',desc:'拾取能量可获得额外积分。',apply:p=>p.harvest++,max:5},
 {id:'critHeal',icon:'♧',name:'生命回流',desc:'连续击破敌舰恢复生命。',apply:p=>p.critHeal++,max:4}
];
function checkLevel(){
 const g=game;if(mode!=='playing'||g.xp<g.need)return;
 g.xp-=g.need;g.level++;g.need=Math.floor(5+g.level*2.5+g.level*g.level*.18);
 mode='upgrade';keys.clear();clearPointer();show('upgrade',true);sfx('level');ring(g.p.x,g.p.y,18,150,.5,'#bbadff',3);
 const pool=upgrades.filter(u=>!u.max||(g.mods[u.id]||0)<u.max);
 choices=[];
 // Weighted random selection without replacement, with at least one uncommon module when possible.
 if(g.level===2){const first=pool.find(u=>u.id==='shots');if(first){choices.push(first);pool.splice(pool.indexOf(first),1);}}
 while(choices.length<3&&pool.length){let i=Math.floor(Math.random()*pool.length);choices.push(pool.splice(i,1)[0]);}
 $('upgradeCards').innerHTML='';
 choices.forEach((u,i)=>{
   const el=document.createElement('button');el.className='upgrade-card'+(u.rare?' rare':'');el.type='button';
   const artIndex=upgrades.indexOf(u);const art=artIndex<12?artIndex:u.id==='shield'?5:-1;const artAttr=art>=0?' art" style="--art-x:'+(art%4*100/3)+'%;--art-y:'+Math.floor(art/4)*50+'%':' ';
   el.innerHTML='<span class="num">'+(i+1)+'</span><span class="card-icon'+artAttr+'">'+u.icon+'</span><span class="rarity">'+(u.rare?'稀有模块':'强化模块')+'</span><strong>'+u.name+'</strong><div class="description">'+u.desc+'</div><span class="card-level">LV. '+((g.mods[u.id]||0)+1)+'</span>';
   el.addEventListener('click',()=>chooseUpgrade(i));$('upgradeCards').appendChild(el);
 });
 updateHUD();
}
function chooseUpgrade(index){
 if(mode!=='upgrade'||!choices[index])return;
 const g=game,u=choices[index];u.apply(g.p);g.mods[u.id]=(g.mods[u.id]||0)+1;mode='playing';show('upgrade',false);sfx('select');
 g.p.inv=Math.max(g.p.inv,.45);last=performance.now();updateBuild();updateHUD();toast(u.name+' 已安装');
 checkLevel();
}
function updateBuild(){
 $('build').innerHTML='';
 for(const u of upgrades){let n=game.mods[u.id];if(!n)continue;const item=document.createElement('div');item.className='build-item';item.innerHTML='<span>'+u.icon+'</span>'+u.name+' <strong>×'+n+'</strong>';item.title=u.desc;$('build').appendChild(item);}
}
function updateHUD(){
 if(!game)return;const g=game,p=g.p;
 $('healthNum').textContent=Math.ceil(p.hp)+'/'+p.maxHp;$('hpFill').style.width=(p.hp/p.maxHp*100)+'%';
 $('hpFill').style.background=p.hp/p.maxHp<.3?'linear-gradient(90deg,#d4477e,#ffac9a)':'';
 $('xpNum').textContent=g.xp+'/'+g.need;$('xpFill').style.width=clamp(g.xp/g.need*100,0,100)+'%';$('levelNum').textContent=String(g.level).padStart(2,'0');
 $('timer').textContent=fmtTime(g.time);$('wave').textContent='第 '+g.wave+' 波';$('score').textContent=pad(g.score);$('kills').textContent=g.kills+' 击破';
 $('combo').textContent=g.combo>=3?g.combo+' 连击':'';
 $('dangerText').textContent=g.scenario?goalsProgress(g):g.boss?'首领战进行中':g.time<8?'移动并收集能量':'距下次首领 '+Math.ceil(Math.max(0,g.bossNext-g.time))+'s';
 const ready=p.nextDash<=0;$('dashText').textContent=ready?(W<=540?'点击 · 就绪':'空格 · 就绪'):p.nextDash.toFixed(1)+'s 充能';$('dashFill').style.width=(100*(1-clamp(p.nextDash/p.dashCd,0,1)))+'%';$('dash').classList.toggle('cooldown',!ready);
 const c=g.contract,progress=clamp(Math.floor(g[c.key]-c.base),0,c.target);
 $('missionText').textContent=c.label+' '+progress+'/'+c.target+(c.key==='time'?'s':'');
 $('missionFill').style.width=(progress/c.target*100)+'%';
 const odReady=g.overdrive>=100&&g.overdriveTime<=0;
 const counter=$('disrupt');show('disrupt',disruptEnabled(g));counter.disabled=!(g.overdrive>=55&&g.overdriveTime<=0&&g.disruptCD<=0&&g.hostile.some(b=>b.ttl>0&&dist(p,b)<=148));$('disruptText').textContent=g.disruptCD>0?g.disruptCD.toFixed(1)+'s':'55 能量';
 $('overdriveText').textContent=g.overdriveTime>0?'爆发 '+Math.ceil(g.overdriveTime)+'s':odReady?(W>540?'E · 就绪':'点击 · 就绪'):Math.floor(g.overdrive)+'% 充能';
 $('overdriveFill').style.width=(g.overdriveTime>0?g.overdriveTime/6*100:g.overdrive)+'%';
 $('overdrive').classList.toggle('cooldown',!odReady&&g.overdriveTime<=0);$('overdrive').classList.toggle('charged',odReady||g.overdriveTime>0);
 if(g.boss){$('bossFill').style.width=clamp(g.boss.hp/g.boss.maxHp*100,0,100)+'%';$('bossHealth').textContent=Math.ceil(clamp(g.boss.hp/g.boss.maxHp*100,0,100))+'%';}
}
function step(dt){
 const g=game,p=g.p;
 g.time+=dt;g.elapsed+=dt;g.overdriveTime=Math.max(0,g.overdriveTime-dt);g.disruptCD=Math.max(0,g.disruptCD-dt);
 if(g.comboTimeout>0){g.comboTimeout-=dt;if(g.comboTimeout<=0)g.combo=0;}
 if(announceTime>0){announceTime-=dt;if(announceTime<=0)$('announcement').classList.remove('show');}
 p.inv=Math.max(0,p.inv-dt);p.nextDash=Math.max(0,p.nextDash-dt);p.dashing=Math.max(0,p.dashing-dt);
 if(p.regen)p.hp=Math.min(p.maxHp,p.hp+p.regen*dt);
 const [mx,my]=movement(),oldX=p.x,oldY=p.y;
 if((mx||my)&&p.dashing<=0){p.dx=mx;p.dy=my;}
 if(p.dashing>0){p.x+=p.dx*850*dt;p.y+=p.dy*850*dt;burst(p.x,p.y,'#65eaff',2,70);}
 else {p.x+=mx*p.speed*(g.overdriveTime>0?1.18:1)*dt;p.y+=my*p.speed*(g.overdriveTime>0?1.18:1)*dt;if(mx||my){if(!g.enemies.length)p.angle=Math.atan2(my,mx);if(Math.random()<.7)burst(p.x-Math.cos(p.angle)*11,p.y-Math.sin(p.angle)*11,'#53b6ee',1,30);}}
 p.x=clamp(p.x,20,W-20);p.y=clamp(p.y,Math.min(playTop(),H/2),H-20);g.moveDistance+=Math.hypot(p.x-oldX,p.y-oldY);
 p.shot-=dt;if(p.shot<=0)shoot();
 g.spawn-=dt;if(g.spawn<=0)spawnWave();
 const wave=1+Math.floor(g.time/15);if(wave>g.wave){g.wave=wave;if(g.time<g.bossNext-1&&!g.boss)announce('第 '+wave+' 波 · 强度上升',1.4);}
 if(g.time>=g.bossNext&&!g.boss&&spawnEnemy('boss',{x:W*.5,y:playTop()-70})){g.bossNext=g.time+(g.scenario?.boss||45);}
 // Delayed explosion chains, bounded per simulation step.
 if(g.bursts?.length){const b=g.bursts.splice(0,24);for(const s of b)for(const e of g.enemies)if(e.hp>0&&Math.hypot(e.x-s.x,e.y-s.y)<s.r+e.r)hurtEnemy(e,s.d);}
 for(const e of g.enemies){
   if(mode!=='playing')return;
   if(e.hp<=0)continue;
   const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);e.angle=a;
   e.hit=Math.max(0,e.hit-dt);e.orbitHit=Math.max(0,e.orbitHit-dt);e.slow=Math.max(0,e.slow-dt);
   let speed=e.speed*(e.slow>0?Math.max(.4,.67-p.frost*.08):1);
   if(e.type==='fast')speed*=1+.23*Math.sin(g.time*5+e.seed);
   if(e.entered&&(e.type==='charger'||e.type==='boss'&&e.bossKind===1)){
     e.chargeTime-=dt;if(e.chargeTime<.55&&e.chargeTime>0){e.telegraph=.6;speed=0;e.rushAngle=a;}else if(e.chargeTime<=0){e.rush=.72;e.chargeTime=e.type==='boss'?4:3.8;}
     if(e.rush>0){e.rush-=dt;e.x+=Math.cos(e.rushAngle??a)*290*dt;e.y+=Math.sin(e.rushAngle??a)*290*dt;speed*=.15;}e.telegraph=Math.max(0,e.telegraph-dt);
   }
   if(e.type==='medic'){e.shoot-=dt;if(e.shoot<=0){e.shoot=2.7;ring(e.x,e.y,5,115,.45,'#62ffb9',2);for(const other of g.enemies)if(other!==e&&other.hp>0&&dist(e,other)<115)other.hp=Math.min(other.maxHp,other.hp+other.maxHp*.17);}}
   if(e.type==='bomber'&&d<95)speed*=1.35;
   if(e.type==='shooter'||e.type==='boss'){
     let approach=e.type==='boss'?(e.bossKind===1?125:200):235;
     if(e.entered){if(d<approach-35)speed*=-.48;else if(d<approach)speed=0;}else{const x=clamp(e.x,e.r,W-e.r),y=clamp(e.y,playTop()+e.r,H-e.r),inward=Math.hypot(x-e.x,y-e.y);if(inward>.01){const travel=Math.min(inward,Math.max(speed,70)*dt);e.x+=(x-e.x)/inward*travel;e.y+=(y-e.y)/inward*travel;speed=0;}}
     e.shoot-=dt;
     if(e.shoot<=0&&d<Math.max(W,H)*.92&&e.y>playTop()-30){
       if(e.type==='shooter'){makeBullet(e.x,e.y,a,180+g.time*.25,11,0,true,'#d3a2ff');e.shoot=rnd(1.7,2.7);}
       else {
         e.bossPhase++;
         if(e.bossKind===2&&e.bossPhase%3===0){let summons=['medic','charger','bomber'];for(let i=0;i<3;i++)spawnEnemy(summons[i],{x:clamp(e.x+(i-1)*65,10,W-10),y:clamp(e.y+45,playTop()+14,H-15)});ring(e.x,e.y,10,136,.65,'#c98eff',4);}
         else if(e.bossKind===1&&e.bossPhase%2===0){for(let i=-3;i<=3;i++)makeBullet(e.x,e.y,a+i*.14,260,15,0,true,'#ffbb70');}
         else if(e.bossPhase%2===1){const n=14+Math.min(8,g.bossKills*2);for(let i=0;i<n;i++)makeBullet(e.x,e.y,i/n*TAU+g.time*.75,145+g.bossKills*14,13,0,true,'#ff6dba');}
         else {for(let i=-2;i<=2;i++)makeBullet(e.x,e.y,a+i*.17,230+g.bossKills*15,15,0,true,'#ffb3e3');ring(e.x,e.y,e.r,e.r*1.8,.4,'#ff81d8',3);}
         e.shoot=Math.max(.7,1.45-g.bossKills*.08);
       }
     }
   }
   e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt;
   if(e.x>=e.r-1&&e.x<=W-e.r+1&&e.y>=playTop()+e.r-1&&e.y<=H-e.r+1)e.entered=true;
   if(e.entered&&(e.type==='boss'||e.type==='shooter')){e.x=clamp(e.x,e.r,W-e.r);e.y=clamp(e.y,Math.min(playTop()+e.r,H/2),H-e.r);}
   // A light separation force keeps swarms from stacking into one target.
   for(let i=0;i<g.enemies.length;i++){const o=g.enemies[i];if(o===e||o.hp<=0)continue;const sx=e.x-o.x,sy=e.y-o.y,dd=sx*sx+sy*sy,range=(e.r+o.r)*.75;if(dd>0.01&&dd<range*range){const len=Math.sqrt(dd),push=(range-len)*.75*dt;e.x+=sx/len*push;e.y+=sy/len*push;}}
   if(p.dashing>0&&d<p.r+e.r+12&&!p.dashHits.has(e)){p.dashHits.add(e);hurtEnemy(e,p.dashPower*.8);}
   if(e.hp<=0)continue;
   if((e.type!=='boss'||e.entered)&&d<p.r+e.r){
     damagePlayer((e.type==='boss'?24:e.type==='tank'?19:e.type==='fast'?11:e.type==='charger'?18:13)*(e.elite?1.3:1));
     e.x-=dx/d*24;e.y-=dy/d*24;
   }
   if(e.entered&&(e.type==='boss'||e.type==='shooter')){e.x=clamp(e.x,e.r,W-e.r);e.y=clamp(e.y,Math.min(playTop()+e.r,H/2),H-e.r);}
   if(p.orbit&&e.orbitHit<=0){for(let i=0;i<p.orbit;i++){const a=g.time*2.6+i/p.orbit*TAU,rad=45+Math.min(16,p.orbit*3),ox=p.x+Math.cos(a)*rad,oy=p.y+Math.sin(a)*rad;if(Math.hypot(e.x-ox,e.y-oy)<e.r+10){e.orbitHit=.35;hurtEnemy(e,p.orbitDamage+p.damage*.35);break;}}}
 }
 if(mode==='gameover')return;
 moduleAttacks(dt);if(mode==='gameover')return;
 for(const b of g.bullets){
   if(b.homing){let tgt=g.enemies.filter(e=>e.hp>0&&!b.seen.has(e)).sort((a,c)=>dist(a,b)-dist(c,b))[0];if(tgt){const a=Math.atan2(tgt.y-b.y,tgt.x-b.x),cur=Math.atan2(b.vy,b.vx);const turn=clamp(Math.atan2(Math.sin(a-cur),Math.cos(a-cur)),-dt*5,dt*5);b.vx=Math.cos(cur+turn)*360;b.vy=Math.sin(cur+turn)*360;}}
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.ttl-=dt;
   if(b.ttl<=0)continue;
   for(const e of g.enemies){
     if(e.hp<=0||b.seen.has(e))continue;
     if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){
       b.seen.add(e);hurtEnemy(e,b.damage);burst(b.x,b.y,b.color,4,75);
       if(b.pierce<=0){b.ttl=0;break;}b.pierce--;
     }
   }
 }
 for(const b of g.hostile){
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.ttl-=dt;
   if(b.ttl>0&&Math.hypot(p.x-b.x,p.y-b.y)<p.r+b.r){b.ttl=0;damagePlayer(b.damage);if(mode==='gameover')break;}
 }
 if(mode==='gameover')return;
 const onScreen=b=>b.ttl>0&&b.x>-100&&b.x<W+100&&b.y>-100&&b.y<H+100;
 g.bullets=g.bullets.filter(onScreen);g.hostile=g.hostile.filter(onScreen);g.enemies=g.enemies.filter(e=>e.hp>0);
 for(const gem of g.gems){
   if(mode!=='playing')return;
   let d=dist(p,gem);
   if(d<p.magnet||(gem.follow&&d>0)){gem.follow=true;const v=260+(p.magnet-d)*1.8;const travel=Math.min(d,Math.max(180,v)*dt);gem.x+=(p.x-gem.x)/(d||1)*travel;gem.y+=(p.y-gem.y)/(d||1)*travel;}
   if(dist(p,gem)<20){gem.got=true;if(gem.kind!=='xp')g.pickups++;if(gem.kind==='health'){p.hp=Math.min(p.maxHp,p.hp+gem.value);floating(p.x,p.y-14,'+'+gem.value,'#8affc2',true);}else if(gem.kind==='shield'){p.shield++;toast('战利品 · 护盾 +1')}else if(gem.kind==='coin'){g.score+=gem.value;toast('战利品 · +'+gem.value+' 分')}else if(gem.kind==='bomb'){ring(p.x,p.y,14,260,.5,'#ffd58a',4);for(const e of g.enemies)if(e.hp>0&&dist(e,p)<260)hurtEnemy(e,p.damage*2);toast('战利品 · 星爆')}else{g.xp+=gem.value;g.energyCollected+=gem.value;charge(gem.value*2);g.score+=gem.value*(4+p.harvest*3);}sfx('pickup');}
 }
 if(mode==='gameover')return;
 g.gems=g.gems.filter(gem=>!gem.got);
 if(g.gems.length>450){for(let i=0;i<12;i++)g.gems[i].follow=true;}
 for(const pt of g.particles){pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vx*=Math.pow(.13,dt);pt.vy*=Math.pow(.13,dt);pt.life-=dt;}
 g.particles=g.particles.filter(pt=>pt.life>0);
 for(const t of g.texts){t.y-=37*dt;t.life-=dt;}g.texts=g.texts.filter(t=>t.life>0);
 for(const r of g.rings)r.life-=dt;g.rings=g.rings.filter(r=>r.life>0);
 checkContract();g.hudT-=dt;if(g.hudT<=0){updateHUD();g.hudT=.095;}
 if(campaignReady(g)){endGame(true);return;}checkLevel();
}
function backdrop(){
 ctx.fillStyle='#050a17';ctx.fillRect(0,0,W,H);
 const im=disruptEnabled(game)&&stormImage.complete?stormImage:arenaImage;if(im.complete&&im.naturalWidth){
   const scale=Math.max(W/im.naturalWidth,H/im.naturalHeight);
   const w=im.naturalWidth*scale,h=im.naturalHeight*scale;
   ctx.globalAlpha=.82;ctx.drawImage(im,(W-w)/2,(H-h)/2,w,h);ctx.globalAlpha=1;
 }
 const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.65);g.addColorStop(0,'#101b3810');g.addColorStop(1,'#02061078');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#71c4ff0a';ctx.lineWidth=1;ctx.beginPath();
 for(let x=0;x<W;x+=64){ctx.moveTo(x+.5,0);ctx.lineTo(x+.5,H);}for(let y=0;y<H;y+=64){ctx.moveTo(0,y+.5);ctx.lineTo(W,y+.5);}ctx.stroke();
 for(const s of stars){ctx.globalAlpha=s.a*(.7+.3*Math.sin(clock*1.35+s.phase));ctx.fillStyle='#b9d8ff';ctx.fillRect(s.x,s.y,s.r,s.r);}ctx.globalAlpha=1;
}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
function render(){
 backdrop();if(!game)return;
 const g=game,p=g.p,ships=window.Ships;
 ctx.save();if(shake>0&&mode==='playing')ctx.translate(rnd(-shake,shake),rnd(-shake,shake));
 // Draw rings and collected energy beneath ships.
 for(const r of g.rings){const t=1-r.life/r.max;ctx.globalAlpha=1-t;ctx.strokeStyle=r.color;ctx.lineWidth=r.width*(1-t*.7);ctx.beginPath();ctx.arc(r.x,r.y,r.from+(r.to-r.from)*t,0,TAU);ctx.stroke();}
 ctx.globalAlpha=1;
 for(const gem of g.gems){if(ships)ships.gem(ctx,gem.x,gem.y,gem.r,clock,gem.kind);else circle(gem.x,gem.y,gem.r,gem.kind==='health'?'#75ffc7':'#a78cff');}
 if(p.orbit){
   const rad=45+Math.min(16,p.orbit*3);ctx.strokeStyle='#aaf5ff29';ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,rad,0,TAU);ctx.stroke();
   for(let i=0;i<p.orbit;i++){const a=g.time*2.6+i/p.orbit*TAU,x=p.x+Math.cos(a)*rad,y=p.y+Math.sin(a)*rad;ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);ctx.shadowColor='#73faff';ctx.shadowBlur=15;ctx.fillStyle='#d5ffff';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,5);ctx.lineTo(0,2);ctx.lineTo(-7,5);ctx.closePath();ctx.fill();ctx.restore();}
 }
 for(const e of g.enemies){if(e.hp<=0)continue;if(ships)ships.enemy(ctx,e.x,e.y,e.r,e.type==='boss'?'boss':e.type,e.angle,clock,e.hit>0);else circle(e.x,e.y,e.r,e.color);
   if(e.type==='boss'&&e.bossKind){ctx.strokeStyle=e.bossKind===1?'#ffce769d':'#b499ffb3';ctx.lineWidth=3;ctx.setLineDash(e.bossKind===1?[9,9]:[2,5]);ctx.beginPath();ctx.arc(e.x,e.y,e.r+8+Math.sin(clock*6)*2,0,TAU);ctx.stroke();ctx.setLineDash([]);}
   if(e.elite||e.type==='medic'||e.type==='bomber'||e.type==='charger'){ctx.strokeStyle=e.color;ctx.lineWidth=e.elite?2:1.4;ctx.beginPath();ctx.arc(e.x,e.y,e.r+3,0,TAU);ctx.stroke();if(e.telegraph>0){ctx.strokeStyle='#ff764499';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.rushAngle)*150,e.y+Math.sin(e.rushAngle)*150);ctx.stroke()}}
   if(e.type!=='boss'&&e.hp<e.maxHp){ctx.fillStyle='#091122';ctx.fillRect(e.x-e.r,e.y-e.r-7,e.r*2,3);ctx.fillStyle=e.color;ctx.fillRect(e.x-e.r,e.y-e.r-7,e.r*2*clamp(e.hp/e.maxHp,0,1),3);}
 }
 if(g.bolts)for(const b of g.bolts){ctx.globalAlpha=b.life/.18;ctx.strokeStyle='#c8aaff';ctx.shadowColor='#af77ff';ctx.shadowBlur=12;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo((b.x+b.x2)*.5+rnd(-8,8),(b.y+b.y2)*.5+rnd(-8,8));ctx.lineTo(b.x2,b.y2);ctx.stroke();ctx.globalAlpha=1;ctx.shadowBlur=0}
 for(const b of g.bullets){ctx.strokeStyle=b.color;ctx.lineWidth=3.8;ctx.lineCap='round';ctx.shadowBlur=9;ctx.shadowColor=b.color;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.022,b.y-b.vy*.022);ctx.stroke();}
 ctx.shadowBlur=0;ctx.lineCap='butt';
 for(const b of g.hostile){ctx.shadowBlur=9;ctx.shadowColor=b.color;circle(b.x,b.y,b.r,b.color);ctx.shadowBlur=0;circle(b.x,b.y,1.9,'#fff0ff');}
 if(g.overdriveTime>0){ctx.strokeStyle='#ffdc8dcc';ctx.lineWidth=3;ctx.setLineDash([7,12]);ctx.beginPath();ctx.arc(p.x,p.y,31+Math.sin(clock*9)*3,-clock*2,-clock*2+TAU);ctx.stroke();ctx.setLineDash([]);}
 if(p.shield){ctx.strokeStyle='#82ffdaaa';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(p.x,p.y,26,clock,clock+TAU);ctx.stroke();ctx.setLineDash([]);}
 if(p.dashing>0){ctx.strokeStyle='#adffffbb';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.dx*42,p.y-p.dy*42);ctx.stroke();}
 if(ships)ships.player(ctx,p.x,p.y,p.angle,clock,1.15,p.inv>0);else circle(p.x,p.y,p.r,'#7affff');
 for(const pt of g.particles){ctx.globalAlpha=pt.life/pt.max;circle(pt.x,pt.y,pt.r,pt.color);}
 ctx.globalAlpha=1;
 for(const t of g.texts){ctx.globalAlpha=t.life/t.max;ctx.fillStyle=t.color;ctx.font=(t.big?'bold 17px':'bold 13px')+' system-ui';ctx.textAlign='center';ctx.fillText(t.txt,t.x,t.y);}
 ctx.globalAlpha=1;ctx.restore();
 if(flash>0){ctx.fillStyle='rgba(255,86,126,'+(flash*.21)+')';ctx.fillRect(0,0,W,H);}
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.035);last=now;clock+=dt;
 if(mode==='playing')step(dt);
 if(shake>0)shake=Math.max(0,shake-dt*28);
 if(flash>0)flash=Math.max(0,flash-dt*1.5);
 if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('show');}
 render();requestAnimationFrame(frame);
}
emit('arcade:ready',{best:Math.max(0,Math.floor(record.score))});
requestAnimationFrame(frame);
})();

/* Skywhale Atlas — original deterministic tactical expedition. */
(function(g){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),num=(x,a,b,d=a)=>Number.isSafeInteger(x)?clamp(x,a,b):d,own=(o,k)=>o&&Object.hasOwn(o,k),validDay=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function hash(s){let h=2166136261>>>0;for(let c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return h||1}
function random(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
const range=n=>Array.from({length:n},(_,i)=>i),shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ROUTES=[
 ['dawn','晨曦群岛','voyage-region0','初航群岛，风势温和','moth','turtle','whale'],
 ['storm','雷鸣云峡','voyage-region1','闪电与转向风切','moth','owl','ring'],
 ['frost','霜月海域','voyage-region2','寒潮和消耗加剧','manta','wisp','whale'],
 ['ruins','夕照遗迹','voyage-region3','古代机关与双重警戒','owl','wisp','ring'],
 ['reef','星珊礁谷','voyage-region4','潮汐灵兽与星尘涌动','turtle','jelly','phoenix'],
 ['eclipse','蚀星天境','voyage-region5','深空乱流，最强守门灵','jelly','manta','phoenix']
].map((v,i)=>({id:v[0],name:v[1],art:v[2],desc:v[3],enemies:[v[4],v[5]],boss:v[6],index:i}));
const ROUTE=Object.fromEntries(ROUTES.map(v=>[v.id,v]));
const MODES={casual:{name:'轻松',hull:6,damage:-1,health:-2,score:0.8},normal:{name:'标准',hull:0,damage:0,health:0,score:1},expert:{name:'专家',hull:-4,damage:3,health:7,score:1.4}};
const CREW=[
 {id:'fox',name:'绒尾领航员',art:'voyage-crew0',desc:'每回合第 1 张变轨卡额外 1 点能量，初始卡组带冲刺',deck:['dash','pulse'],unlock:0},
 {id:'rabbit',name:'铜耳修理师',art:'voyage-crew1',desc:'初始船体 +4，带急修与护舷',deck:['repair','ward'],unlock:0},
 {id:'otter',name:'墨河测绘师',art:'voyage-crew2',desc:'遭遇起始标记最前方灵兽，携测绘和聚焦',deck:['scan','focus'],unlock:1},
 {id:'raccoon',name:'蜜栗随船商',art:'voyage-crew3',desc:'出航多 12 星币，市集折扣 2',deck:['supply','burst'],unlock:2},
 {id:'owl',name:'霜羽医师',art:'voyage-crew4',desc:'每次途经港湾免费修复 3 船体，带两种防护',deck:['repair','brace'],unlock:3},
 {id:'cat',name:'星瞳观测者',art:'voyage-crew5',desc:'战斗起始能量 +1，携星束和星幕',deck:['ray','veil'],unlock:4}
];
const PERSON=Object.fromEntries(CREW.map(v=>[v.id,v]));
const CARDS=[
 ['pulse','星辉脉冲',1,'attack',5,'目标 5 辉力','voyage-supply4'],
 ['ward','铜壁护航',1,'block',6,'获得 6 护盾','voyage-supply1'],
 ['slide','侧翼转向',0,'move',0,'改变航道，最多 2 次零耗操作/回合','voyage-supply2'],
 ['dash','流星冲刺',1,'movehit',4,'变轨并对目标造成 4 辉力','voyage-supply2'],
 ['focus','聚光',1,'mark',7,'目标下次受到 +7 辉力','voyage-supply6'],
 ['repair','应急补缀',1,'heal',4,'恢复 4 船体，每场仅一次','voyage-supply1'],
 ['scan','勘测星图',0,'draw',2,'抽 2 张牌；零耗操作有限','voyage-supply3'],
 ['brace','稳舵',1,'blockcharge',5,'获得 5 护盾，下回合 +1 能量','voyage-supply7'],
 ['supply','补给脉冲',1,'supply',2,'补给 +2，每场仅一次','voyage-supply5'],
 ['burst','爆辉晶',2,'attack',13,'目标 13 辉力','voyage-supply4'],
 ['ray','星河束',2,'all',8,'所有灵兽各受到 8 辉力','voyage-supply0'],
 ['veil','月幕',2,'blockheal',11,'11 护盾、修复 2 船体','voyage-supply7'],
 ['echo','回声光',1,'attackdraw',4,'目标 4 辉力且抽 1 张牌','voyage-supply8'],
 ['pierce','破雾光矛',2,'pierce',17,'无视守护的 17 辉力','voyage-supply6'],
 ['harvest','星尘回收',1,'attackcash',6,'6 辉力；击破目标再得 5 星币','voyage-supply5'],
 ['shelter','云壳守护',1,'shelter',4,'4 护盾；若本回合变轨过，再加 5','voyage-supply1'],
 ['nova','耀星共鸣',3,'all',16,'所有目标各 16 辉力','voyage-supply8'],
 ['drift','引力漂移',0,'moveblock',3,'变轨并取得 3 护盾','voyage-supply2']
].map(v=>({id:v[0],name:v[1],cost:v[2],type:v[3],power:v[4],desc:v[5],art:v[6]}));
const CARD=Object.fromEntries(CARDS.map(v=>[v.id,v])),BASE=['pulse','pulse','pulse','ward','ward','slide','slide','burst','echo'];
const ENEMIES=[
 ['moth','雷翼飞蛾','voyage-foe0',14,6],['turtle','星珊灵龟','voyage-foe1',18,5],['wisp','琥珀晶灵','voyage-foe2',13,7],
 ['manta','霜月云鳐','voyage-foe3',17,7],['owl','钟羽守卫','voyage-foe4',19,6],['jelly','幽星水母','voyage-foe5',16,8],
 ['whale','古云星鲸','voyage-foe6',45,11],['ring','天环机关','voyage-foe7',49,11],['phoenix','日冕幻灵','voyage-foe8',53,12]
].map(v=>({id:v[0],name:v[1],art:v[2],hp:v[3],hit:v[4]}));
const ENEMY=Object.fromEntries(ENEMIES.map(v=>[v.id,v]));
const TREASURES=['月球仪','星贝明珠','黄铜六分仪','瓶中雷云','霜花结晶','日辉透镜','飞鱼金像','古藤星种','暗星棱镜','月影球仪','星渊螺珠','刻度真仪','远雷瓶','极光霜花','双日镜','天鱼遗像','古树化石','深空棱晶'].map((name,i)=>({id:'t'+i,name,art:'voyage-relic'+(i%9),route:Math.floor(i/3),rank:i%3+1}));
const MODULES=[
 ['hull','强化木壳','voyage-supply1',3,10,2,'每级基础船体 +3'],
 ['cargo','折叠货舱','voyage-supply5',3,9,2,'每级初始补给 +2'],
 ['chart','微光罗盘','voyage-supply2',3,12,2,'每级初始星币 +5'],
 ['lens','星辉透镜','voyage-supply6',2,15,3,'每级初始研究点 +1']
].map(v=>({id:v[0],name:v[1],art:v[2],max:v[3],cost:v[4],inc:v[5],desc:v[6]}));
const MODULE=Object.fromEntries(MODULES.map(v=>[v.id,v]));
const KINDS={fight:'灵兽遭遇',elite:'强敌遭遇',port:'漂浮港湾',salvage:'遗迹打捞',survey:'星象观测',storm:'湍云航段',boss:'区域守门灵'};
const STOPS=8,MAX_LOG=480,MAX_TURN=10,LIMIT_DECK=22;
function routesFor(seed,rid){let q=ROUTE[rid],r=random(hash(seed+':map:'+rid)),pool=['fight','salvage','survey','port','storm'];return range(STOPS).map(i=>{
 if(i===3||i===7)return [{id:i*3,kind:'boss',seed:Math.floor(r()*0xffffffff),name:i===3?'星环守门':'远境终章',index:i}];
 let choices=i===0?['fight','survey']:i===1||i===5?['fight','elite']:i===2||i===6?['port','elite','salvage']:shuffle(pool,r).slice(0,3);
 return choices.map((kind,j)=>({id:i*3+j,kind,seed:Math.floor(r()*0xffffffff),name:KINDS[kind],index:i}));
})}
function moduleLevels(v){let m={};for(let e of MODULES)m[e.id]=num(v?.[e.id],0,e.max,0);return m}
function spec(raw){if(!obj(raw)||!own(ROUTE,raw.route)||!own(MODES,raw.mode)||!own(PERSON,raw.crew)||!Number.isSafeInteger(raw.seed)||raw.seed<0||raw.seed>0xffffffff)return null;
 return {route:raw.route,mode:raw.mode,crew:raw.crew,seed:raw.seed>>>0,mods:moduleLevels(raw.mods),forge:num(raw.forge,0,2,0),daily:validDay(raw.daily)?raw.daily:''}}
function forgeBonus(record){let v=record?.starforge?.inventory||[];return Math.min(2,v.reduce((m,x)=>Math.max(m,x.tested>=2&&x.quality>=80?2:x.tested>=1&&x.quality>=65?1:0),0))}
function initialize(raw){let s=spec(raw);if(!s)return null;let q=ROUTE[s.route],mode=MODES[s.mode],c=PERSON[s.crew],hp=40+mode.hull+3*s.mods.hull+(s.crew==='rabbit'?4:0)+2*s.forge;
 return {spec:s,map:routesFor(s.seed,q.id),step:0,phase:'map',hull:hp,maxHull:hp,supply:12+2*s.mods.cargo,coins:14+5*s.mods.chart+(s.crew==='raccoon'?12:0),research:s.mods.lens,deck:[...BASE,...c.deck],relics:[],marks:0,encounters:0,damage:0,score:0,visited:[],fight:null,event:null,choices:null,notes:[],won:false};
}
function note(s,t){s.notes.push(t);if(s.notes.length>8)s.notes.shift()}
function lose(s,why){s.phase='lost';s.won=false;s.fight=null;s.event=null;s.choices=null;note(s,why)}
function heal(s,n){let old=s.hull;s.hull=Math.min(s.maxHull,s.hull+n);return s.hull-old}
function hurt(s,n){let dmg=Math.max(0,n);s.hull=Math.max(0,s.hull-dmg);s.damage+=dmg;if(!s.hull)lose(s,'船体无法继续航行');return dmg}
function gain(s,key,n){s[key]=clamp(s[key]+n,0,key==='supply'?30:key==='coins'?999:999)}
function intent(s,e,turn){
 let q=ROUTE[s.spec.route],r=random(hash(s.spec.seed+':intent:'+s.step+':'+e.id+':'+turn)),boss=e.boss,off=(e.maxHp-e.hp)>=Math.ceil(e.maxHp/2),hit=Math.max(3,ENEMY[e.kind].hit+Math.floor(q.index/2)+MODES[s.spec.mode].damage+(boss&&off?3:0)+(e.elite?1:0));
 let safe=Math.floor(r()*3),expert=s.spec.mode==='expert',sweep=boss&&(turn%4===0||expert&&turn%3===0||e.kind==='phoenix'&&off&&turn%3===0),wide=turn%3===0||expert&&turn%2===0||e.kind==='manta'&&turn%3===2,lanes=turn===1?[e.lane]:sweep?[0,1,2]:wide?[0,1,2].filter(v=>v!==safe):[safe];
 return {lanes,hit,guard:turn%4===2&&(e.kind==='turtle'||e.kind==='owl'||boss)?4+q.index+(e.kind==='ring'?3:0):0,drain:turn%4===3&&(e.kind==='jelly'||boss)?1:0};
}
function draw(s,n){let f=s.fight;for(let i=0;i<n&&f.hand.length<8;i++){if(!f.draw.length&&f.discard.length){f.draw=shuffle(f.discard,random(hash(s.spec.seed+':shuffle:'+s.step+':'+f.shuffles++)));f.discard=[]}if(!f.draw.length)break;f.hand.push(f.draw.pop())}}
function battle(s,node){
 let q=ROUTE[s.spec.route],boss=node.kind==='boss',elite=node.kind==='elite',r=random(node.seed),kind=boss?q.boss:q.enemies[Math.floor(r()*q.enemies.length)],kinds=boss?[kind]:elite||s.step>=5&&r()<.5?[kind,q.enemies.find(k=>k!==kind)]:[kind];
 let enemies=kinds.map((k,i)=>{let a=ENEMY[k],hp=a.hp+MODES[s.spec.mode].health+q.index*2+Math.floor(s.step/2)*2+(elite?3:0)+(boss&&s.step===7?12:0)+(boss&&s.spec.mode==='expert'?5:0);return {id:i,kind:k,hp,maxHp:hp,lane:i===0?1:Math.floor(r()*3),guard:0,mark:s.spec.crew==='otter'&&i===0?4:0,boss,elite}});
 let f={turn:1,energy:3+(s.spec.crew==='cat'?1:0),nextEnergy:0,zero:0,lane:1,block:0,moved:false,freeMove:false,used:{},enemies,hand:[],draw:shuffle(s.deck.map((id,i)=>({id,uid:i})),r),discard:[],exhaust:[],shuffles:0};
 s.fight=f;for(let e of enemies)e.intent=intent(s,e,1);draw(s,5);s.phase='battle';note(s,'灵兽出现，攻击预告已标记');
}
function strike(s,e,n,pierce=false){if(!e||e.hp<=0)return false;let f=s.fight,v=n+(e.mark||0);e.mark=0;if(!pierce){let a=Math.min(e.guard,v);e.guard-=a;v-=a}e.hp=Math.max(0,e.hp-v);return e.hp===0}
function cardRule(s,index,target,lane){
 let f=s.fight,c=f?.hand[index],a=c&&CARD[c.id];if(s.phase!=='battle'||!a)return false;
 if(a.cost>f.energy||a.cost===0&&f.zero>=2||(['heal','supply'].includes(a.type)&&f.used[a.type]))return false;
 if(['attack','mark','movehit','attackdraw','pierce','attackcash'].includes(a.type)&&!f.enemies.some(e=>e.id===target&&e.hp>0))return false;
 if(['move','movehit','moveblock'].includes(a.type)&&(!Number.isInteger(lane)||lane<0||lane>2||lane===f.lane))return false;
 return true;
}
function applyCard(s,index,target,lane){
 if(!cardRule(s,index,target,lane))return false;let f=s.fight,slot=f.hand.splice(index,1)[0],a=CARD[slot.id],e=f.enemies.find(e=>e.id===target&&e.hp>0);
 f.energy-=a.cost;if(!a.cost)f.zero++;
 if(['move','movehit','moveblock'].includes(a.type)){f.lane=lane;f.moved=true;if(s.spec.crew==='fox'&&!f.freeMove){f.freeMove=true;f.energy=Math.min(5,f.energy+1)}}
 if(['attack','movehit','attackdraw','pierce','attackcash'].includes(a.type)){let dead=strike(s,e,a.power,a.type==='pierce');if(dead&&a.type==='attackcash')gain(s,'coins',5)}
 if(a.type==='all')for(let e of f.enemies)strike(s,e,a.power);
 if(a.type==='mark')e.mark=Math.min(12,e.mark+a.power);
 if(['block','blockheal','blockcharge','moveblock','shelter'].includes(a.type))f.block=Math.min(35,f.block+a.power+(a.type==='shelter'&&f.moved?5:0));
 if(a.type==='blockcharge')f.nextEnergy=Math.min(2,f.nextEnergy+1);
 if(a.type==='blockheal')heal(s,2);
 if(a.type==='heal'){heal(s,a.power);f.used.heal=true}
 if(a.type==='supply'){gain(s,'supply',a.power);f.used.supply=true}
 if(a.type==='draw'||a.type==='attackdraw')draw(s,a.type==='draw'?a.power:1);
 (['heal','supply'].includes(a.type)?f.exhaust:f.discard).push(slot);
 if(f.enemies.every(e=>e.hp===0))battleWin(s);return true;
}
function battleWin(s){let node=s.visited.at(-1),bonus=node.kind==='boss'?18:node.kind==='elite'?13:8;s.fight=null;gain(s,'coins',bonus);gain(s,'research',node.kind==='boss'?3:node.kind==='elite'?2:1);s.encounters++;if(node.kind==='boss')s.marks++;note(s,'遭遇结束，获得 '+bonus+' 星币');reward(s,node)}
function endTurn(s){
 let f=s.fight;if(s.phase!=='battle'||!f)return false;
 for(let e of f.enemies.filter(x=>x.hp>0)){
   if(e.intent.lanes.includes(f.lane)){let a=Math.min(f.block,e.intent.hit);f.block-=a;hurt(s,e.intent.hit-a);if(s.phase==='lost')return true;if(e.intent.drain)gain(s,'supply',-e.intent.drain)}
   e.guard=Math.max(e.guard,e.intent.guard);
 }
 if(f.turn>=MAX_TURN){hurt(s,Math.ceil(s.maxHull*.4));if(s.phase!=='lost'){note(s,'风暴耗尽作战时间，航路中断');lose(s,'遭遇超时')}return true}
 f.turn++;f.energy=3+f.nextEnergy;f.nextEnergy=0;f.zero=0;f.block=0;f.moved=false;f.freeMove=false;f.discard.push(...f.hand);f.hand=[];for(let e of f.enemies.filter(x=>x.hp>0))e.intent=intent(s,e,f.turn);draw(s,5);return true;
}
function reward(s,node){let r=random(hash(node.seed+':reward')),pool=CARDS.filter(c=>!['pulse','ward','slide'].includes(c.id)).map(c=>c.id);s.choices=shuffle(pool,r).slice(0,3);s.phase='reward'}
function finishNode(s){s.fight=null;s.event=null;s.choices=null;s.step++;if(s.step===STOPS){s.phase='won';s.won=true;s.score=calculate(s);note(s,'星鲸航图完成！')}else s.phase='map'}
function calculate(s){return Math.max(0,Math.round((s.step*90+s.marks*130+s.encounters*45+s.research*20+s.hull*3+s.coins+s.supply*5-s.damage*1.2)*MODES[s.spec.mode].score))}
function chooseNode(s,id){
 if(s.phase!=='map'||s.step>=STOPS)return false;let node=s.map[s.step].find(x=>x.id===id);if(!node)return false;
 if(s.supply<=0){hurt(s,5);if(s.phase==='lost')return true;note(s,'补给耗尽，船体受损')}else gain(s,'supply',-1);
 s.visited.push(node);
 if(['fight','elite','boss'].includes(node.kind)){battle(s,node);return true}
 let r=random(node.seed);
 if(node.kind==='port'){s.event={kind:'port',actions:2,repair:8,supply:6,cost:s.spec.crew==='raccoon'?5:7};if(s.spec.crew==='owl')heal(s,3)}
 if(node.kind==='salvage'){let cells=shuffle(['relic','ore','coin','trap','ore','relic','coin','trap','ore'],r);s.event={kind:'salvage',cells,opened:[],moves:3,clues:cells.map((v,i)=>{let a=range(9).filter(j=>Math.abs(j%3-i%3)+Math.abs(Math.floor(j/3)-Math.floor(i/3))===1);return a.filter(j=>cells[j]==='trap').length})}}
 if(node.kind==='survey'){let goal=range(4).map(()=>Math.floor(r()*4));let board=goal.slice();let moves=2+Math.floor(s.step/3);for(let k=0;k<moves;k++){let i=Math.floor(r()*4);board[i]=(board[i]+1)%4;board[(i+1)%4]=(board[(i+1)%4]+1)%4}if(board.every((v,i)=>v===goal[i])){board[0]=(board[0]+1)%4;board[1]=(board[1]+1)%4}let solution=surveySolve(board,goal);s.event={kind:'survey',board,goal,limit:solution.length+2,moves:0}}
 if(node.kind==='storm'){let wind=range(3).map(()=>Math.floor(r()*3)-1),reachable=[1];for(let w of wind)reachable=[...new Set(reachable.flatMap(l=>range(3).filter(i=>Math.abs(l-i)<=1&&i+w>=0&&i+w<3).map(i=>i+w)))];let goal=reachable[Math.floor(r()*reachable.length)];s.event={kind:'storm',wind,goal,lane:1,legs:0,dam:0}}
 s.phase='event';return true;
}
function surveySolve(board,goal){
 let enc=a=>a.join(''),start=enc(board),end=enc(goal),queue=[[board.slice(),[]]],seen=new Set([start]);for(let j=0;j<queue.length;j++){let [b,p]=queue[j];if(enc(b)===end)return p;for(let k=0;k<4;k++){let n=b.slice();n[k]=(n[k]+1)%4;n[(k+1)%4]=(n[(k+1)%4]+1)%4;let key=enc(n);if(!seen.has(key)){seen.add(key);queue.push([n,[...p,k]])}}}return null
}
function eventAction(s,op,i){
 if(s.phase!=='event'||!s.event)return false;let e=s.event,node=s.visited.at(-1);
 if(op==='leave'){finishNode(s);return true}
 if(e.kind==='port'){
   if(e.actions<=0||!['repair','supply','card','cash','trim'].includes(op))return false;
   let cost=op==='cash'?0:op==='card'?e.cost+3:op==='trim'?4:e.cost;if(cost>s.coins||op==='repair'&&s.hull===s.maxHull||op==='supply'&&s.supply>=30||op==='card'&&s.deck.length>=LIMIT_DECK||op==='cash'&&s.supply<3||op==='trim'&&(!Number.isInteger(i)||i<0||i>=s.deck.length||s.deck.length<=8))return false;
   if(op==='repair')heal(s,e.repair);if(op==='supply')gain(s,'supply',6);
   if(op==='card')s.deck.push('harvest');if(op==='trim')s.deck.splice(i,1);if(op==='cash'){gain(s,'supply',-3);gain(s,'coins',4)}
   gain(s,'coins',-cost);e.actions--;return true;
 }
 if(e.kind==='salvage'&&op==='dig'&&Number.isInteger(i)&&i>=0&&i<9&&e.moves>0&&!e.opened.includes(i)){
   e.opened.push(i);e.moves--;let t=e.cells[i];if(t==='trap'){hurt(s,5);note(s,'打捞触发残存机关')}else if(t==='coin')gain(s,'coins',7);else if(t==='ore')gain(s,'supply',2);else {gain(s,'research',2);if(!s.relics.includes(node.id))s.relics.push(node.id)}
   if(s.phase==='lost')return true;if(!e.moves){note(s,'打捞完成');finishNode(s)}return true;
 }
 if(e.kind==='survey'&&op==='rotate'&&Number.isInteger(i)&&i>=0&&i<4&&e.moves<e.limit){e.board[i]=(e.board[i]+1)%4;e.board[(i+1)%4]=(e.board[(i+1)%4]+1)%4;e.moves++;if(e.board.every((v,j)=>v===e.goal[j])){gain(s,'research',3);gain(s,'coins',5);note(s,'星象完整校准，获得 3 研究');finishNode(s)}else if(e.moves===e.limit){note(s,'校准机会已耗尽');finishNode(s)}return true}
 if(e.kind==='storm'&&op==='steer'&&Number.isInteger(i)&&i>=0&&i<3&&Math.abs(i-e.lane)<=1){let dest=i+e.wind[e.legs];if(dest<0||dest>2){hurt(s,3);e.dam+=3;dest=clamp(dest,0,2)}if(s.phase==='lost')return true;e.lane=dest;e.legs++;if(e.legs===3){if(e.lane===e.goal){gain(s,'coins',9);gain(s,'research',1);note(s,'精准穿越云峡')}else {gain(s,'supply',-1);note(s,'偏离信标，额外消耗 1 补给')}finishNode(s)}return true}
 return false;
}
function apply(s,a){
 if(!Array.isArray(a)||a.length<1||a.length>4||typeof a[0]!=='string'||['won','lost'].includes(s.phase))return false;
 if(a[0]==='node'&&a.length===2&&Number.isSafeInteger(a[1]))return chooseNode(s,a[1]);
 if(a[0]==='card'&&a.length===4&&a.slice(1).every(Number.isSafeInteger))return applyCard(s,a[1],a[2],a[3]);
 if(a[0]==='end'&&a.length===1)return endTurn(s);
 if(a[0]==='event'&&a.length===3&&typeof a[1]==='string'&&Number.isSafeInteger(a[2]))return eventAction(s,a[1],a[2]);
 if(a[0]==='reward'&&a.length===2&&s.phase==='reward'&&typeof a[1]==='string'&&(a[1]==='skip'||a[1]==='repair'||s.choices.includes(a[1])&&s.deck.length<LIMIT_DECK)){if(a[1]==='repair')heal(s,5);else if(a[1]==='skip')gain(s,'coins',3);else s.deck.push(a[1]);finishNode(s);return true}
 return false;
}
function replay(run){if(!obj(run)||!Array.isArray(run.log)||run.log.length>MAX_LOG)return null;let s=initialize(run.spec);if(!s)return null;for(let a of run.log){if(!apply(s,a))return null}return s}
function routeRow(raw){let m={};for(let mode of Object.keys(MODES)){let x=raw?.[mode];m[mode]={wins:num(x?.wins,0,9999,0),best:num(x?.best,0,9999999,0),stars:num(x?.stars,0,3,0)}}return m}
function defaults(){return {serial:0,attempts:0,wins:0,points:0,modules:moduleLevels(),routes:Object.fromEntries(ROUTES.map(q=>[q.id,routeRow()])),collection:[],daily:{},history:[],active:null}}
function normalize(raw){
 let v=defaults();if(!obj(raw))return v;for(let k of ['serial','attempts','wins','points'])v[k]=num(raw[k],0,k==='points'?99999:999999,0);
 v.modules=moduleLevels(raw.modules);v.routes=Object.fromEntries(ROUTES.map(q=>[q.id,routeRow(raw.routes?.[q.id])]));
 v.collection=Array.isArray(raw.collection)?[...new Set(raw.collection.filter(k=>TREASURES.some(t=>t.id===k)))]:[];
 if(obj(raw.daily))for(let k of Object.keys(raw.daily).filter(validDay).sort().slice(-90)){let d=raw.daily[k];if(obj(d))v.daily[k]={best:num(d.best,0,9999999,0),won:d.won===true}}
 if(Array.isArray(raw.history))v.history=raw.history.filter(h=>obj(h)&&own(ROUTE,h.route)&&own(MODES,h.mode)&&own(PERSON,h.crew)).slice(0,12).map(h=>({route:h.route,mode:h.mode,crew:h.crew,won:h.won===true,score:num(h.score,0,9999999,0),step:num(h.step,0,STOPS,0),stars:num(h.stars,0,3,0),daily:validDay(h.daily)?h.daily:''}));
 if(obj(raw.active)&&raw.active.id===v.serial&&v.serial>0){let s=replay(raw.active);if(s&&!['won','lost'].includes(s.phase))v.active={id:v.serial,spec:s.spec,log:raw.active.log.map(a=>a.slice())}}
 return v;
}
function init(record){record.skyvoyage=normalize(record.skyvoyage);return record}
function rank(v){return ROUTES.filter(q=>Object.values(v.routes[q.id]).some(m=>m.wins>0)).length}
function unlock(v,id){let q=ROUTE[id];return !!q&&(q.index===0||Object.values(v.routes[ROUTES[q.index-1].id]).some(m=>m.wins>0))}
function moduleCost(v,id){let m=MODULE[id];return m&&m.cost+m.inc*v.modules[id]}
function moduleSource(id){return id==='cargo'?'starharbor':id==='lens'?'atlaslab':'skyvoyage'}
function upgradeRecord(record,id){let v=record.skyvoyage,m=MODULE[id],source=record[moduleSource(id)];if(!m||!source||v.active||v.modules[id]>=m.max||source.points<moduleCost(v,id))return false;source.points-=moduleCost(v,id);v.modules[id]++;return true}
function dailySpec(date){if(!validDay(date))return null;let seed=hash('skywhale-day:'+date),q=ROUTES[seed%6],c=CREW[Math.floor(seed/6)%CREW.length];return {route:q.id,crew:c.id,mode:'normal',seed,mods:moduleLevels(),forge:0,daily:date}}
function begin(record,route,mode,crew,daily='',seed){
 let v=record.skyvoyage;if(v.active||!own(ROUTE,route)||!own(MODES,mode)||!own(PERSON,crew))return false;
 let s=daily?dailySpec(daily):spec({route,mode,crew,seed:seed===undefined?hash('skywhale:'+v.serial+':'+route+':'+mode):seed,mods:v.modules,forge:forgeBonus(record),daily:''});
 if(!s||!daily&&(!unlock(v,route)||PERSON[crew].unlock>rank(v)))return false;
 v.serial++;v.attempts++;v.active={id:v.serial,spec:s,log:[]};return true
}
function stars(s){return s.won?1+(s.hull>=Math.ceil(s.maxHull*.45)?1:0)+(s.research>=8&&s.supply>=3?1:0):0}
function settle(record,s,abandon=false){
 let v=record.skyvoyage,run=v.active;if(!run||!s)return null;if(abandon){s.phase='lost';s.won=false}
 let score=calculate(s),n=stars(s),gainPoints=0,found=[];if(s.spec.daily){let d=v.daily[s.spec.daily]||{best:0,won:false};d.best=Math.max(d.best,score);if(s.won&&!d.won){d.won=true;gainPoints=5}v.daily[s.spec.daily]=d;for(let k of Object.keys(v.daily).sort().slice(0,-90))delete v.daily[k]}else{
  let row=v.routes[s.spec.route][s.spec.mode];row.best=Math.max(row.best,score);
  if(s.won){v.wins++;row.wins=Math.min(9999,row.wins+1);gainPoints=3+(n>row.stars?(n-row.stars)*5:0)+(row.wins===1?4:0);row.stars=Math.max(row.stars,n);let q=ROUTE[s.spec.route],ids=TREASURES.filter(t=>t.route===q.index&&t.rank<=n).map(t=>t.id);for(let id of ids)if(!v.collection.includes(id)){v.collection.push(id);found.push(id)}}else if(!abandon&&s.step>=4)gainPoints=1;
 }
 v.points=Math.min(99999,v.points+gainPoints);let h={route:s.spec.route,mode:s.spec.mode,crew:s.spec.crew,won:s.won,score,step:s.step,stars:n,daily:s.spec.daily};v.history.unshift(h);v.history=v.history.slice(0,12);v.active=null;return {...h,points:gainPoints,found,notes:s.notes.slice()};
}
function action(record,a){let v=record.skyvoyage,run=v.active;if(!run||run.log.length>=MAX_LOG)return null;let s=replay(run);if(!s||!apply(s,a))return null;run.log.push(a.slice());if(['won','lost'].includes(s.phase))return {state:s,result:settle(record,s)};if(run.log.length===MAX_LOG){lose(s,'航行操作达到安全上限');return {state:s,result:settle(record,s)}}return {state:s,result:null}}
function abandon(record){let s=replay(record.skyvoyage.active);return s?settle(record,s,true):null}
g.SkyVoyage={hash,random,shuffle,ROUTES,ROUTE,MODES,CREW,PERSON,CARDS,CARD,ENEMIES,ENEMY,TREASURES,MODULES,MODULE,KINDS,STOPS,MAX_LOG,LIMIT_DECK,normalize,init,rank,unlock,upgradeRecord,moduleSource,moduleCost,forgeBonus,dailySpec,spec,initialize,replay,apply,action,begin,abandon,stars,calculate,cardRule,surveySolve,routesFor};
})(typeof window==='undefined'?globalThis:window);

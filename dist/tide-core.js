/* Crystal Tide City — turn-based exploration, clockwork programming, and lane racing. */
(function(g){
'use strict';
const own=(o,k)=>Object.hasOwn(o,k),obj=x=>x&&typeof x==='object'&&!Array.isArray(x),clone=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),int=(x,a,b,d=a)=>Number.isInteger(x)&&x>=a&&x<=b?x:d;
function hash(x){let h=2166136261;for(let c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function rng(seed){let x=seed>>>0;return n=>{x=(x+0x6d2b79f5)>>>0;let a=x;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)%n}}
const MODES={casual:{name:'轻松',hp:10,air:12,power:-1,rival:-1},normal:{name:'标准',hp:4,air:0,power:0,rival:0},expert:{name:'专家',hp:5,air:-8,power:1,rival:1}};
const REGIONS=[
 {id:'library',name:'珊瑚藏书城',art:'tide-zone0',desc:'浅海回廊 · 适合入门',perk:'标准规则',risk:0},
 {id:'bell',name:'琥珀钟塔',art:'tide-zone1',desc:'长鸣之城 · 充能更快',perk:'每两轮恢复技能电荷',risk:1},
 {id:'amethyst',name:'紫晶深窟',art:'tide-zone2',desc:'晶尘迷阵 · 结晶能量',perk:'拾取水纹晶恢复 1 电荷',risk:2},
 {id:'palace',name:'蓝渊王城',art:'tide-zone3',desc:'深渊王城 · 高辉力灵兽',perk:'每次普通护盾额外 +1',risk:3},
 {id:'kelp',name:'萤藻幽庭',art:'tide-zone4',desc:'萤火海林 · 曲折路径',perk:'补气点额外恢复 3 气息',risk:4},
 {id:'mirror',name:'霜镜水殿',art:'tide-zone5',desc:'镜晶神殿 · 终极深潜',perk:'每层首轮拥有 3 电荷',risk:5}
],REG=Object.fromEntries(REGIONS.map(q=>[q.id,q]));
const CREW=[
 {id:'panda',name:'栗潮',art:0,hp:30,air:34,power:5,guard:3,skill:'pulse',need:0,desc:'均衡探索者 · 晶潮震荡：周围两格伤害'},
 {id:'rabbit',name:'跃贝',art:1,hp:25,air:38,power:4,guard:2,skill:'dash',need:4,desc:'机动者 · 潜跃：跳至两格内可达空格'},
 {id:'fox',name:'银绒',art:2,hp:27,air:34,power:4,guard:3,skill:'heal',need:8,desc:'疗愈者 · 珍珠愈合：恢复 7 体力'},
 {id:'otter',name:'机械獭',art:3,hp:28,air:35,power:5,guard:3,skill:'stun',need:12,desc:'工程师 · 灵能停滞：暂停一名守护灵'},
 {id:'owl',name:'明珀',art:4,hp:24,air:40,power:6,guard:2,skill:'beam',need:18,desc:'观测者 · 晶束：三格内直线贯穿'},
 {id:'turtle',name:'壳守',art:5,hp:36,air:30,power:5,guard:5,skill:'shell',need:24,desc:'守护者 · 珍珠壁垒：本回合盾 +9'}
],PERSON=Object.fromEntries(CREW.map(q=>[q.id,q]));
const FOES=[
 {id:'crab',name:'珊瑚蟹',art:0,hp:8,power:3,kind:'melee'},
 {id:'eel',name:'电光鳗',art:1,hp:7,power:3,kind:'line'},
 {id:'jelly',name:'梦光水母',art:2,hp:10,power:2,kind:'ring'},
 {id:'nautilus',name:'甲壳灵',art:3,hp:15,power:4,kind:'melee'},
 {id:'ray',name:'幽影鳐',art:4,hp:11,power:4,kind:'line'},
 {id:'octo',name:'珍珠章灵',art:5,hp:13,power:3,kind:'ring'},
 {id:'drake',name:'潮龙',art:6,hp:18,power:5,kind:'line'},
 {id:'golem',name:'珊瑚像',art:7,hp:23,power:5,kind:'ring'},
 {id:'whale',name:'王城守护',art:8,hp:34,power:6,kind:'boss'}
],FOE=Object.fromEntries(FOES.map(x=>[x.id,x]));
const MODULES=[{id:'suit',name:'潜衣',max:3,cost:[5,10,15],desc:'每级深潜体力 +3',art:3},{id:'tank',name:'气瓶',max:3,cost:[5,10,15],desc:'每级每层初始气息 +3',art:1},{id:'motor',name:'推进器',max:3,cost:[5,10,15],desc:'每级竞速初始能量 +1',art:7},{id:'cooler',name:'冷却环',max:3,cost:[5,10,15],desc:'每级竞速最大热量 +1',art:4}];
const upnorm=x=>Object.fromEntries(MODULES.map(u=>[u.id,int(x?.[u.id],0,u.max,0)])),DIR=[[-1,0],[0,1],[1,0],[0,-1]],N=6,FLOORS=6;
const near=(i,j,n=N)=>Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n));
function adj(i,n=N){let x=i%n,y=Math.floor(i/n);return DIR.map(([dy,dx])=>[y+dy,x+dx]).filter(([a,b])=>a>=0&&b>=0&&a<n&&b<n).map(([a,b])=>a*n+b)}
function direction(i,d,n){let y=Math.floor(i/n)+DIR[d][0],x=i%n+DIR[d][1];return y>=0&&x>=0&&y<n&&x<n?y*n+x:-1}
function reach(i,pass,n=N){let seen=new Set([i]),q=[i];while(q.length){let j=q.shift();for(let k of adj(j,n))if(pass(k)&&!seen.has(k)){seen.add(k);q.push(k)}}return seen}
function dist(i,j,pass,n=N){let seen=new Set([i]),q=[[i,0]];while(q.length){let [k,d]=q.shift();if(k===j)return d;for(let x of adj(k,n))if(pass(x)&&!seen.has(x)){seen.add(x);q.push([x,d+1])}}return 999}
function spec(raw,kind){if(!obj(raw)||typeof raw.region!=='string'||!own(REG,raw.region)||typeof raw.mode!=='string'||!own(MODES,raw.mode)||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>0xffffffff)return null;
 let daily=typeof raw.daily==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.daily)?raw.daily:'',who=kind==='dive'?'panda':'manta',map=kind==='dive'?PERSON:CRAFT;
 if(daily&&(raw.region!=='library'||raw.mode!=='normal'||raw.seed!==hash('tide'+kind+daily)))return null;return {region:raw.region,mode:raw.mode,seed:raw.seed,daily,who:daily?who:typeof raw.who==='string'&&own(map,raw.who)?raw.who:who,up:upnorm(daily?null:raw.up)}}
function floorMap(s){let r=REG[s.spec.region],c=MODES[s.spec.mode],rand=rng(s.spec.seed^Math.imul(s.floor,0x9e3779b9)^Math.imul(r.risk,0x127b453)),start=0,exit=35,wall=new Set(),reserved=new Set([start,exit,1,6,29,34]);
 for(let tries=0;tries<80&&wall.size<3+Math.floor(r.risk/2);tries++){let j=rand(36);if(reserved.has(j)||wall.has(j))continue;wall.add(j);if(reach(start,i=>!wall.has(i)).size!==36-wall.size)wall.delete(j)}
 let avail=Array.from({length:36},(_,i)=>i).filter(i=>!wall.has(i)&&!reserved.has(i));for(let i=avail.length-1;i>0;i--){let j=rand(i+1);[avail[i],avail[j]]=[avail[j],avail[i]]}
 let pick=(pred)=>{let ix=avail.findIndex(pred||(()=>true));if(ix<0)ix=0;return avail.splice(ix,1)[0]};
 let runes=[pick(i=>near(start,i)>=3),pick(i=>near(start,i)>=4)],treasure=pick(i=>near(start,i)>=4),air=pick(i=>near(start,i)>=2&&near(start,i)<=5);
 let enemies=[],num=(s.floor>=4?3:2)+(r.risk>=3?1:0)+(s.spec.mode==='expert'&&s.floor>=5?1:0),boss=s.floor===3||s.floor===6;
 for(let i=0;i<num;i++){let pool=s.floor<=2?['crab','eel','jelly']:s.floor<=4?['crab','eel','jelly','nautilus','ray','octo']:['nautilus','ray','octo','drake','golem'];let id=boss&&i===num-1?(s.floor===6?'whale':'golem'):pool[rand(pool.length)],f=FOE[id],cell=pick(j=>near(start,j)>=5),hp=f.hp+Math.floor(r.risk/2)+Math.floor(s.floor/3)+c.power*2;enemies.push({uid:i,kind:id,cell,hp,maxHp:hp,damage:Math.max(1,f.power+c.power+Math.floor(r.risk/3)),stun:0,boss:boss&&i===num-1,intent:[]})}
 return {wall:[...wall],runes,treasure,air,exit,player:start,enemies,turn:1,ap:3,shield:0,charge:r.id==='mirror'?3:2,usedSkill:false,found:0,cache:false,airFound:false,last:'',attacks:0}}
function diveCreate(raw){let q=spec(raw,'dive');if(!q)return null;let p=PERSON[q.who],m=MODES[q.mode],s={spec:q,floor:1,hp:p.hp+m.hp+3*q.up.suit,maxHp:p.hp+m.hp+3*q.up.suit,air:p.air+m.air+3*q.up.tank,maxAir:p.air+m.air+3*q.up.tank,power:p.power,skill:p.skill,tokens:0,relics:0,kills:0,score:0,phase:'explore',history:[],bonusPower:0,board:null};s.board=floorMap(s);telegraph(s);return s}
function alive(s){return s.board.enemies.filter(e=>e.hp>0)}
function telegraph(s){let b=s.board;for(let e of alive(s)){let d=near(e.cell,b.player),f=FOE[e.kind],targets=[];if(f.kind==='melee'){if(d<=1)targets=adj(e.cell)}else if(f.kind==='line'){if(d<=4){let dir=Math.abs(e.cell%N-b.player%N)>=Math.abs(Math.floor(e.cell/N)-Math.floor(b.player/N))?(b.player%N>=e.cell%N?1:3):(Math.floor(b.player/N)>=Math.floor(e.cell/N)?2:0),j=e.cell;for(let k=0;k<4;k++){j=direction(j,dir,N);if(j<0||b.wall.includes(j))break;targets.push(j)}}}
 else if(f.kind==='ring'){if(d<=2)targets=Array.from({length:36},(_,i)=>i).filter(i=>near(e.cell,i)<=2&&i!==e.cell)}
 else if(f.kind==='boss'){targets=b.turn%2===0?Array.from({length:36},(_,i)=>i).filter(i=>near(e.cell,i)<=3&&i!==e.cell):Array.from({length:36},(_,i)=>i).filter(i=>i%N===b.player%N||Math.floor(i/N)===Math.floor(b.player/N))}
 e.intent=e.stun?[]:targets}}
function diveLegal(s,a){if(!Array.isArray(a)||typeof a[0]!=='string')return false;let [op,x]=a,b=s.board;if(s.phase==='reward')return a.length===2&&op==='reward'&&['patch','air','power','relic'].includes(x);if(s.phase!=='explore')return false;
 if(op==='end')return a.length===1;if(op==='exit')return a.length===1&&b.player===b.exit&&b.runes.length===0&&!alive(s).some(e=>e.boss);
 if(b.ap<=0)return false;const empty=i=>Number.isInteger(i)&&i>=0&&i<36&&!b.wall.includes(i)&&!alive(s).some(e=>e.cell===i);
 if(op==='move')return a.length===2&&empty(x)&&near(b.player,x)===1;
 if(op==='hit')return a.length===2&&alive(s).some(e=>e.uid===x&&near(e.cell,b.player)===1);
 if(op==='guard')return a.length===1&&b.shield<12;
 if(op==='loot')return a.length===1&&(b.runes.includes(b.player)||b.player===b.treasure&&!b.cache||b.player===b.air&&!b.airFound);
 if(op==='skill'){if(b.usedSkill||b.charge<=0)return false;if(s.skill==='dash')return a.length===2&&empty(x)&&x!==b.player&&dist(b.player,x,i=>empty(i))<=2;if(s.skill==='stun')return a.length===2&&alive(s).some(e=>e.uid===x&&near(e.cell,b.player)<=3);if(s.skill==='beam')return a.length===2&&alive(s).some(e=>e.uid===x&&near(e.cell,b.player)<=3&&(e.cell%N===b.player%N||Math.floor(e.cell/N)===Math.floor(b.player/N))&&dist(b.player,e.cell,i=>!b.wall.includes(i))===near(e.cell,b.player));if(s.skill==='heal')return a.length===1&&s.hp<s.maxHp;if(s.skill==='pulse')return a.length===1&&alive(s).some(e=>near(e.cell,b.player)<=2);return a.length===1&&s.skill==='shell'&&b.shield<12}
 return false}
function damage(s,e,n){if(e.hp<=0)return;e.hp=Math.max(0,e.hp-n);if(e.hp===0){s.kills++;s.score+=e.boss?25:8}}
function loot(s){let b=s.board;if(b.runes.includes(b.player)){b.runes=b.runes.filter(x=>x!==b.player);b.found++;s.tokens++;s.score+=15; // found is cumulative, required by original floor: two
 if(s.spec.region==='amethyst')b.charge=Math.min(3,b.charge+1);b.last='取得水纹晶'}else if(b.player===b.treasure&&!b.cache){b.cache=true;s.relics++;s.score+=25;b.last='找到遗物'}else if(b.player===b.air&&!b.airFound){b.airFound=true;s.air=Math.min(s.maxAir,s.air+(s.spec.region==='kelp'?12:9));b.last='补充气息'}}
function canExit(s){return s.phase==='explore'&&s.board.player===s.board.exit&&s.board.runes.length===0&&!alive(s).some(e=>e.boss)}
function diveEnd(s){let b=s.board,hit=0,moved=0;for(let e of alive(s)){if(e.stun){e.stun--;continue}if(e.intent.length){if(e.intent.includes(b.player)){let d=Math.max(0,e.damage-b.shield);b.shield=Math.max(0,b.shield-e.damage);s.hp=Math.max(0,s.hp-d);hit+=d;b.attacks++}}else{let blocked=new Set([b.player,...b.wall,...alive(s).filter(x=>x.uid!==e.uid).map(x=>x.cell)]),pass=i=>i===b.player||!blocked.has(i),choices=adj(e.cell).filter(i=>!blocked.has(i)).sort((a,c)=>dist(a,b.player,pass)-dist(c,b.player,pass)||a-c);if(choices.length&&dist(choices[0],b.player,pass)<dist(e.cell,b.player,pass)){e.cell=choices[0];moved++}}}
 s.air=Math.max(0,s.air-1);b.shield=0;b.last='潮汐轮转：'+hit+' 体力损失 · '+moved+' 灵兽移动';if(s.hp<=0||s.air<=0){s.phase='lost';return}b.turn++;b.ap=3;b.usedSkill=false;if(b.turn%(s.spec.region==='bell'?2:3)===0)b.charge=Math.min(3,b.charge+1);telegraph(s)}
function diveApply(s,a){if(a?.[0]==='exit'){if(a.length!==1||!canExit(s))return false}else if(!diveLegal(s,a))return false;let [op,x]=a,b=s.board;
 if(s.phase==='reward'){if(x==='patch')s.hp=Math.min(s.maxHp,s.hp+9);if(x==='air')s.maxAir+=3;if(x==='power')s.bonusPower=Math.min(4,s.bonusPower+1);if(x==='relic'){s.relics++;s.score+=20} s.floor++;s.air=s.maxAir;s.hp=Math.min(s.maxHp,s.hp+5);s.board=floorMap(s);s.phase='explore';telegraph(s);return true}
 if(op==='exit'){s.history.push({floor:s.floor,hp:s.hp,air:s.air,turn:b.turn,relic:b.cache});s.score+=20+s.air;if(s.floor===FLOORS)s.phase='won';else s.phase='reward';return true}
 if(op==='end'){diveEnd(s);return true}
 b.ap--;
 if(op==='move'){b.player=x;b.last='潜移一步'}
 if(op==='hit'){let e=alive(s).find(e=>e.uid===x);damage(s,e,s.power+s.bonusPower);b.last='晶击 '+(s.power+s.bonusPower)}
 if(op==='guard'){b.shield=Math.min(12,b.shield+PERSON[s.spec.who].guard+(s.spec.region==='palace'?1:0));b.last='形成护盾'}
 if(op==='loot')loot(s);
 if(op==='skill'){b.charge--;b.usedSkill=true;let power=s.power+s.bonusPower;if(s.skill==='pulse'){for(let e of alive(s).filter(e=>near(e.cell,b.player)<=2))damage(s,e,power+1)}if(s.skill==='dash')b.player=x;if(s.skill==='heal')s.hp=Math.min(s.maxHp,s.hp+7);if(s.skill==='stun'){let e=alive(s).find(q=>q.uid===x);e.stun=1;e.intent=[];damage(s,e,3)}if(s.skill==='beam'){let e=alive(s).find(q=>q.uid===x);damage(s,e,power+5)}if(s.skill==='shell')b.shield=Math.min(12,b.shield+9);b.last='专属技能已施放'}
 return true}
// Pure, one-action tactical preview: clone the current public state, apply
// the selected legal action and preview END of this same round. No replay,
// random generation, next-floor state, reward, or mutation of the live run.
function diveForecast(s,a=['end']){
 if(!s||s.phase!=='explore'||!Array.isArray(a)||!['end','move','hit','guard','loot','skill'].includes(a[0])||!diveLegal(s,a))return null;
 let q=clone(s);if(a[0]!=='end'&&!diveApply(q,a))return null;
 let b=q.board,hp=q.hp,air=q.air,shield=b.shield,incoming=alive(q).filter(e=>!e.stun&&e.intent.includes(b.player)).reduce((n,e)=>n+e.damage,0),ap=b.ap,charge=b.charge;
 diveEnd(q);
 return {action:a.slice(),hpBefore:s.hp,airBefore:s.air,hpAfterAction:hp,airAfterAction:air,apAfterAction:ap,chargeAfterAction:charge,shield,incoming,absorbed:Math.min(shield,incoming),damage:hp-q.hp,hpAfter:q.hp,airAfter:q.air,lost:q.phase==='lost'};
}
function diveStars(s){return s.phase==='won'?1+(s.hp>=Math.ceil(s.maxHp*.4)?1:0)+(s.relics>=4&&s.hp>=Math.ceil(s.maxHp*.65)?1:0):0}
function raceForecast(s,a=['drive',s?.lane??1,'coast']){if(!s||s.phase!=='playing'||!raceLegal(s,a))return null;let q=clone(s),before={pos:s.pos,speed:s.speed,energy:s.energy,heat:s.heat,damage:s.damage,rank:s.rank};if(!raceDrive(q,a))return null;return {action:a.slice(),posBefore:before.pos,posAfter:q.pos,distance:q.pos-before.pos,speedBefore:before.speed,speedAfter:q.speed,energyBefore:before.energy,energyAfter:q.energy,heatBefore:before.heat,heatAfter:q.heat,damageBefore:before.damage,damageAfter:q.damage,risk:q.damage>before.damage,rankBefore:before.rank,rankAfter:q.rank,finish:q.pos===RACE_LEN};}
function raceRecommendationScore(f){return f?Math.max(0,f.distance*10-(f.risk?25:0)-f.damageAfter*5):0}
function raceRecommendationBand(f){const score=raceRecommendationScore(f);return score>=40?'high':score>=20?'medium':'low'}
function raceRecommendationMargin(scores){if(!Array.isArray(scores))return 0;const a=scores.filter(Number.isFinite).sort((x,y)=>y-x);return a.length>1?Math.max(0,a[0]-a[1]):0}
function raceRecommendationCompare(a,b){const sa=raceRecommendationScore(a),sb=raceRecommendationScore(b);if(sa!==sb)return sb-sa;const ar=!!a?.risk,br=!!b?.risk;if(ar!==br)return ar?1:-1;const ad=Number.isFinite(a?.distance)?a.distance:0,bd=Number.isFinite(b?.distance)?b.distance:0;if(ad!==bd)return bd-ad;const ax=Number.isFinite(a?.damageAfter)?a.damageAfter:0,bx=Number.isFinite(b?.damageAfter)?b.damageAfter:0;return ax-bx}
function raceRecommendationPick(items){if(!Array.isArray(items))return null;return items.filter(x=>x&&x.q).sort((a,b)=>raceRecommendationCompare(a.q,b.q))[0]||null}
function raceRecommendationReceipt(item){if(!item||!item.q)return null;const q=item.q;return {op:item.op||'',label:item.label||'',score:raceRecommendationScore(q),band:raceRecommendationBand(q),risk:!!q.risk,distance:q.distance,damageAfter:q.damageAfter}}
function raceRecommendationOutcome(receipt,actualDistance,hit){if(!receipt||!Number.isFinite(actualDistance))return null;const delta=actualDistance-receipt.distance;return {distanceDelta:delta,matched:delta===0&&!hit,hit:!!hit}}
/* Programmable ancient clockwork: generate a connected puzzle, BFS state witness, program slots. */
const CHAPTERS=30,CMDS=['F','L','R','P','W'],CMDNAME={F:'前行',L:'左转',R:'右转',P:'按机关',W:'等待'},rot=(d,x)=>((d+x+4)%4);
function clockSpec(raw){if(!obj(raw)||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>0xffffffff||!Number.isInteger(raw.n)||raw.n<4||raw.n>7)return null;let chapter=int(raw.chapter,0,CHAPTERS,0),daily=typeof raw.daily==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.daily)?raw.daily:'';if(chapter&&(daily||raw.n!==clockChapter(chapter).n||raw.seed!==clockChapter(chapter).seed)||daily&&(raw.n!==5||raw.seed!==hash('tideclock'+daily)))return null;return {seed:raw.seed,n:raw.n,chapter,daily}}
function clockChapter(i){return {seed:hash('tide-clock-chapter-'+i),n:i<=6?4:i<=15?5:i<=23?6:7,chapter:i,daily:''}}
function clockBoard(q,attempt=0){let n=q.n,total=n*n,rand=rng(q.seed^Math.imul(attempt+1,0xfa21)),start=0,end=total-1,wall=new Set();for(let i=0;i<total;i++){let k=rand(total);if(k===start||k===end||wall.has(k)||wall.size>=Math.floor(total*.16))continue;wall.add(k);if(reach(start,j=>!wall.has(j),n).size!==total-wall.size)wall.delete(k)}
 let free=Array.from({length:total},(_,j)=>j).filter(j=>!wall.has(j)&&j!==start&&j!==end);for(let i=free.length-1;i>0;i--){let j=rand(i+1);[free[i],free[j]]=[free[j],free[i]]}let gems=free.splice(0,n>=6?3:2),switchCell=free.shift(),gate=free.shift(),phaseGate=n>=5?free.shift():-1;
 return {n,wall:[...wall],gems,switchCell,gate,phaseGate,start,end,initialDir:1}}
function clockState(p){return {pos:p.start,dir:p.initialDir,door:0,phase:0,mask:0,steps:0,done:false,crash:false}}
function clockStep(p,s,cmd){if(s.done||s.crash||!CMDS.includes(cmd))return null;let q={...s};q.steps++;if(cmd==='F'){let i=direction(q.pos,q.dir,p.n);if(i<0||p.wall.includes(i)||i===p.gate&&!q.door||i===p.phaseGate&&q.phase!==0){q.crash=true;return q}q.pos=i;let x=p.gems.indexOf(i);if(x>=0)q.mask|=1<<x}else if(cmd==='L')q.dir=rot(q.dir,-1);else if(cmd==='R')q.dir=rot(q.dir,1);else if(cmd==='P'){if(q.pos!==p.switchCell){q.crash=true;return q}q.door^=1}q.phase^=1;if(q.pos===p.end&&q.mask===(1<<p.gems.length)-1&&q.door)q.done=true;return q}
function solveClock(p){let start=clockState(p),key=s=>[s.pos,s.dir,s.door,s.phase,s.mask].join(','),seen=new Set([key(start)]),queue=[[start,[]]];for(let i=0;i<queue.length;i++){let [s,a]=queue[i];if(s.done)return a;for(let c of CMDS){let q=clockStep(p,s,c);if(!q||q.crash)continue;let k=key(q);if(seen.has(k))continue;seen.add(k);queue.push([q,[...a,c]])}}return null}
function compress(a){let out=[];for(let c of a){let last=out.at(-1);if(last&&last.cmd===c&&last.count<4)last.count++;else out.push({cmd:c,count:1})}return out}
const clockCache=new Map();
function clockCreate(raw){let q=clockSpec(raw);if(!q)return null;let key=q.n+':'+q.seed,z=clockCache.get(key);if(!z){let p,w;for(let i=0;i<20;i++){p=clockBoard(q,i);w=solveClock(p);if(w)break}if(!w)return null;z={p,w};if(clockCache.size>=96)clockCache.delete(clockCache.keys().next().value);clockCache.set(key,z)}let p=clone(z.p),w=z.w,compressed=compress(w);return {spec:q,p,program:[],slots:compressed.length+(q.n<5?4:3),budget:w.length+8,witness:compressed,attempts:0,hints:0,undo:[],phase:'playing',last:''}}
function clockRun(s){let q=clockState(s.p),trace=[{...q,cmd:''}],used=0;for(let op of s.program)for(let j=0;j<op.count;j++){if(q.done||q.crash)break;if(++used>s.budget){q.crash=true;trace.push({...q,steps:used,cmd:op.cmd,overBudget:true});break}q=clockStep(s.p,q,op.cmd);trace.push({...q,cmd:op.cmd})}return {state:q,trace,used,won:q.done&&!q.crash}}
function clockLegal(s,a){if(s.phase!=='playing'||!Array.isArray(a))return false;let [op,i,x]=a;if(op==='add')return a.length===2&&CMDS.includes(i)&&s.program.length<s.slots;if(op==='count')return a.length===3&&Number.isInteger(i)&&i>=0&&i<s.program.length&&Number.isInteger(x)&&x>=1&&x<=4&&s.program[i].count!==x;if(op==='remove')return a.length===2&&Number.isInteger(i)&&i>=0&&i<s.program.length;if(op==='swap')return a.length===3&&Number.isInteger(i)&&Number.isInteger(x)&&i>=0&&x>=0&&i<s.program.length&&x<s.program.length&&i!==x;if(op==='undo')return a.length===1&&s.undo.length>0;if(op==='reset')return a.length===1&&s.program.length>0;if(op==='hint')return a.length===1&&s.hints<3;if(op==='run')return a.length===1&&s.program.length>0;if(op==='trim')return a.length===1&&!!clockForecastRisk(clockForecast(s))&&clockForecastSafeSteps(clockForecast(s))<s.program.reduce((n,x)=>n+x.count,0);return false}
function clockApply(s,a){if(!clockLegal(s,a))return false;let [op,i,x]=a;
 if(op==='run'){s.attempts++;let r=clockRun(s);s.last=r.won?'机关已开启':r.state.crash?'程序撞到障碍、错误机关或超出步数':'程序耗尽，目标尚未达成';if(r.won)s.phase='won';return true}
 if(op==='undo'){s.program=s.undo.pop();s.last='已撤回';return true}
 if(op==='trim'){return clockTrimSafeProgram(s)}
 if(op==='hint'){s.hints++;s.last='参考见证 '+s.witness.slice(0,Math.min(s.witness.length,2*s.hints)).map(x=>CMDNAME[x.cmd]+(x.count>1?'×'+x.count:'')).join(' → ');return true}
 s.undo.push(clone(s.program));if(s.undo.length>60)s.undo.shift();if(op==='add')s.program.push({cmd:i,count:1});if(op==='count')s.program[i].count=x;if(op==='remove')s.program.splice(i,1);if(op==='swap')[s.program[i],s.program[x]]=[s.program[x],s.program[i]];if(op==='reset')s.program=[];s.last='程序已更新';return true}
function clockStars(s){return s.phase==='won'?Math.max(1,3-s.hints-(s.attempts>3?1:0)):0}
function clockForecast(s){if(!s||s.phase!=='playing')return null;let q=clockRun(s);return {program:s.program.map(x=>({cmd:x.cmd,count:x.count})),steps:q.used,budget:s.budget,remaining:Math.max(0,s.budget-q.used),won:q.won,crash:!!q.state.crash,done:!!q.state.done,position:q.state.pos,phase:q.state.phase,hints:s.hints,trace:q.trace.map((x,i)=>({step:i,pos:x.pos,cmd:x.cmd,crash:!!x.crash,done:!!x.done,phase:x.phase,...(x.overBudget?{overBudget:true}:{})}))};}
function clockForecastRisk(f){if(!f||!Array.isArray(f.trace))return null;const q=f.trace.find(x=>x.crash);return q?{step:q.step,pos:q.pos,cmd:q.cmd,overBudget:!!q.overBudget}:null}
function clockForecastSafeSteps(f){if(!f)return 0;const risk=clockForecastRisk(f);return risk?Math.max(0,risk.step-1):f.steps}
function clockTrimSafeProgram(s){if(!s||s.phase!=='playing'||!s.program.length)return false;const f=clockForecast(s),safe=clockForecastSafeSteps(f),used=s.program.reduce((n,x)=>n+x.count,0);if(!clockForecastRisk(f)||safe>=used)return false;let remain=safe,next=[];for(const op of s.program){if(remain<=0)break;const count=Math.min(op.count,remain);next.push({cmd:op.cmd,count});remain-=count}if(!next.length)return false;s.undo.push(clone(s.program));if(s.undo.length>60)s.undo.shift();s.program=next;s.last='已保留安全前缀';return true}
/* Turn-based three-lane glider racing. Every sector is resolved by momentum and terrain. */
const CRAFTS=[{id:'manta',name:'碧鳐',art:0,max:5,energy:7,heat:8,need:0,desc:'均衡 · 速度5 / 能量7'},
 {id:'shell',name:'琥珀贝',art:1,max:4,energy:10,heat:9,need:4,desc:'续航 · 能量10'},
 {id:'crystal',name:'晶紫舟',art:2,max:6,energy:6,heat:6,need:8,desc:'高速 · 需要谨慎控热'},
 {id:'coral',name:'赤珊鱼',art:3,max:5,energy:8,heat:7,need:12,desc:'冲刺 · 加速更强'},
 {id:'moon',name:'银镜',art:4,max:5,energy:7,heat:10,need:18,desc:'冷却 · 热量上限10'},
 {id:'pearl',name:'金珠',art:5,max:6,energy:8,heat:8,need:24,desc:'终极 · 高速与续航'}],CRAFT=Object.fromEntries(CRAFTS.map(x=>[x.id,x]));
const RACE_LEN=54,RACE_TURNS=24,MANEUVERS={accelerate:'推进',coast:'巡航',brake:'减速冷却',boost:'晶潮冲刺',drift:'弯道贴流'};
function raceCreate(raw){let q=spec(raw,'race');if(!q)return null;let m=MODES[q.mode],r=REG[q.region],c=CRAFT[q.who],rand=rng(q.seed^Math.imul(r.risk,0x23af15)),track=Array.from({length:18},(_,i)=>{let curve=i%4===3||rand(9)<2+r.risk?rand(2)?'left':'right':'straight',blocked=i>0&&rand(8)<2+Math.floor(r.risk/2)?rand(3):-1,current=rand(3);return {curve,blocked,current}});track[0]={curve:'straight',blocked:-1,current:1};
 return {spec:q,turn:1,pos:0,lane:1,speed:2,energy:c.energy+q.up.motor,maxEnergy:c.energy+q.up.motor,heat:0,maxHeat:c.heat+q.up.cooler,damage:0,boosts:0,clean:0,track,rivals:Array.from({length:5},(_,i)=>({id:i,pos:0,lane:i%3,speed:2,heat:0})),history:[],phase:'playing',rank:6,last:''}}
function sector(s,pos){return s.track[Math.floor(pos/3)%s.track.length]}
function raceLegal(s,a){if(s.phase!=='playing'||!Array.isArray(a)||a.length!==3||a[0]!=='drive'||!Number.isInteger(a[1])||a[1]<0||a[1]>2||Math.abs(a[1]-s.lane)>1||!own(MANEUVERS,a[2]))return false;return a[2]!=='boost'||s.energy>=2&&s.heat+3<=s.maxHeat}
function raceDrive(s,a){if(!raceLegal(s,a))return false;let [,lane,op]=a,c=CRAFT[s.spec.who],r=REG[s.spec.region],m=MODES[s.spec.mode],v=s.speed,energy=s.energy,heat=s.heat,old=s.pos,sec=sector(s,old),loss=0,hit=false;
 if(op==='accelerate'){v=Math.min(c.max,v+1);heat++}if(op==='coast'){heat=Math.max(0,heat-1);energy=Math.min(s.maxEnergy,energy+1)}if(op==='brake'){v=Math.max(1,v-2);heat=Math.max(0,heat-3);energy=Math.min(s.maxEnergy,energy+1)}if(op==='boost'){energy-=2;v=Math.min(c.max+2,v+(c.id==='coral'?3:2));heat+=3;s.boosts++}if(op==='drift'){heat=Math.max(0,heat-2);if(sec.curve!=='straight'&&lane===(sec.curve==='left'?0:2)){v=Math.min(c.max+1,v+1);energy=Math.min(s.maxEnergy,energy+1)}else v=Math.max(1,v-1)}
 if(lane!==s.lane&&v>=6&&op!=='drift')heat++;
 if(heat>s.maxHeat){heat=Math.max(0,s.maxHeat-2);v=Math.max(1,v-2);s.damage++;hit=true}
 if(lane===sec.blocked&&lane!==s.lane){loss+=3;s.damage++;hit=true}let move=v+(lane===sec.current?1:0),cells=new Set();for(let p=old+1;p<=Math.min(RACE_LEN,old+move);p++){let i=Math.floor(p/3);if(i===Math.floor(old/3)||cells.has(i))continue;cells.add(i);let x=sector(s,p);if(x.blocked===lane){loss+=3;s.damage++;hit=true;break}if(x.curve!=='straight'&&v>=5&&op!=='drift'&&lane!==(x.curve==='left'?0:2)){loss+=2;heat++;s.damage++;hit=true}}
 let progress=Math.max(1,move-loss);s.pos=Math.min(RACE_LEN,old+progress);if(s.pos===RACE_LEN)s.finishFraction=(RACE_LEN-old)/progress;s.lane=lane;s.speed=hit?Math.max(1,v-2):v;s.energy=energy;s.heat=Math.min(s.maxHeat,heat);if(!hit)s.clean++;
 for(let q of s.rivals){if(q.pos>=RACE_LEN)continue;let x=sector(s,q.pos),rand=rng(s.spec.seed^Math.imul(s.turn,1234567)^Math.imul(q.id+1,0x123ab)),target=x.blocked===q.lane?x.current:x.curve==='left'?0:x.curve==='right'?2:x.current;q.lane+=Math.sign(target-q.lane);let step=4+Math.floor(r.risk/3)+m.rival+(q.id===0?1:0)+(rand(3)===0?1:0);if(x.blocked===q.lane)step-=2;if(x.curve!=='straight'&&q.lane!==(x.curve==='left'?0:2))step--;let before=q.pos,advance=Math.max(1,step);q.pos=Math.min(RACE_LEN,q.pos+advance);if(q.pos>=RACE_LEN){q.finish=s.turn;q.finishFraction=(RACE_LEN-before)/advance}}
 // Resolve simultaneous arrivals by their interpolated finish time within the turn.
 s.rank=1+s.rivals.filter(q=>q.pos>s.pos||q.pos===RACE_LEN&&s.pos===RACE_LEN&&(q.finish<s.turn||q.finish===s.turn&&q.finishFraction<s.finishFraction)).length;
 s.history.push({turn:s.turn,pos:s.pos,speed:s.speed,rank:s.rank,heat:s.heat,energy:s.energy,hit,lane,op});s.last=(hit?'擦碰/弯道耗速':'干净航行')+' · 前进 '+(s.pos-old)+' · 第 '+s.rank+' 名';
 if(s.pos>=RACE_LEN){s.phase=s.rank<=(s.spec.mode==='expert'?2:s.spec.mode==='normal'?3:4)?'won':'lost'}else if(s.turn>=RACE_TURNS)s.phase='lost';else s.turn++;return true}
function raceStars(s){return s.phase==='won'?1+(s.rank<=2?1:0)+(s.rank===1&&s.damage<=2?1:0):0}
const ENGINES={dive:{create:diveCreate,apply:diveApply,stars:diveStars,max:500},clock:{create:clockCreate,apply:clockApply,stars:clockStars,max:500},race:{create:raceCreate,apply:raceDrive,stars:raceStars,max:64}};
function readActionLog(kind, saved) {
 if (!own(ENGINES, kind) || !obj(saved) || !Array.isArray(saved.log)) return null;
 const engine = ENGINES[kind];
 if (saved.log.length > engine.max) return null;
 const state = engine.create(saved.spec);
 if (!state) return null;
 let applied = 0;
 for (const action of saved.log) {
  if (!Array.isArray(action) ||
      !action.every(value => typeof value === 'string' || Number.isInteger(value)) ||
      !engine.apply(state, action)) break;
  applied++;
 }
 return {state, applied, discarded: saved.log.length - applied};
}
function replay(kind, saved) {
 const result = readActionLog(kind, saved);
 return result && result.discarded === 0 ? result.state : null;
}
function restoreActive(kind, saved) {
 const result = readActionLog(kind, saved);
 if (!result || ['won', 'lost'].includes(result.state.phase)) return null;
 const {state, applied, discarded} = result;
 if (discarded && applied === 0) return null;
 const active = {spec: state.spec, log: clone(saved.log.slice(0, applied))};
 const recovered = discarded || int(saved.recovered, 1, ENGINES[kind].max, 0);
 if (recovered) active.recovered = recovered;
 return active;
}
const row=()=>({stars:0,wins:0,tries:0,best:0});
const rnorm=x=>({stars:int(x?.stars,0,3,0),wins:int(x?.wins,0,1e6,0),tries:int(x?.tries,0,1e6,0),best:int(x?.best,0,1e7,0)});
function normalize(x){x=obj(x)?x:{};let r={points:int(x.points,0,1e6,0),up:upnorm(x.up),dive:{},race:{},chapters:Array.from({length:CHAPTERS},(_,i)=>rnorm(x.chapters?.[i])),daily:{},active:{dive:null,clock:null,race:null}};
 for(let k of ['dive','race'])for(let q of REGIONS)r[k][q.id]=Object.fromEntries(Object.keys(MODES).map(m=>[m,rnorm(x[k]?.[q.id]?.[m])]));
 if(obj(x.daily))for(let day of Object.keys(x.daily).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort().slice(-180)){r.daily[day]=Object.fromEntries(Object.keys(ENGINES).map(k=>[k,rnorm(x.daily[day]?.[k])]))}
 for(let k of Object.keys(ENGINES))r.active[k]=restoreActive(k,x.active?.[k]);return r}
function init(r){r.tidecity=normalize(r.tidecity);return r}
function totalStars(r){return [...Object.values(r.dive),...Object.values(r.race)].flatMap(x=>Object.values(x)).concat(r.chapters).reduce((n,x)=>n+x.stars,0)}
function unlocked(r,k,id){let i=REGIONS.findIndex(x=>x.id===id);return i===0||i>0&&Object.values(r[k][REGIONS[i-1].id]).some(x=>x.stars>0)}
function chapterOpen(r,i){return Number.isInteger(i)&&i>=1&&i<=CHAPTERS&&(i===1||r.chapters[i-2].stars>0)}
function start(r,k,o){if(!own(ENGINES,k)||r.active[k]||!obj(o))return false;let spec;if(k==='clock'){if(o.daily)spec={seed:hash('tideclock'+o.daily),n:5,chapter:0,daily:o.daily};else if(o.chapter){if(!chapterOpen(r,o.chapter))return false;spec=clockChapter(o.chapter)}else spec={seed:o.seed,n:o.n,chapter:0}}else{let who=k==='dive'?PERSON:CRAFT;if(o.daily)spec={region:'library',mode:'normal',seed:hash('tide'+k+o.daily),daily:o.daily};else{if(!unlocked(r,k,o.region)||!own(MODES,o.mode)||!own(who,o.who)||who[o.who].need>totalStars(r))return false;spec={region:o.region,mode:o.mode,seed:o.seed,who:o.who,up:r.up}}}let s=ENGINES[k].create(spec);if(!s)return false;r.active[k]={spec:s.spec,log:[]};return true}
function operate(r,k,a){if(!own(ENGINES,k)||!r.active[k])return null;let e=ENGINES[k],x=r.active[k];if(x.log.length>=e.max)return null;let s=replay(k,x);if(!s||!e.apply(s,a))return null;x.log.push(clone(a));delete x.recovered;if(!['won','lost'].includes(s.phase))return {state:s,done:false};
 let z=e.stars(s),rec=null,delta=0,best=k==='dive'?s.score:k==='race'?Math.max(0,1000-(s.turn*15+s.rank*80+s.damage*25)):Math.max(0,1000-clockRun(s).used*10-s.hints*80);
 if(s.spec.daily){r.daily[s.spec.daily]??=Object.fromEntries(Object.keys(ENGINES).map(k=>[k,row()]));rec=r.daily[s.spec.daily][k]}else if(k==='clock'){if(s.spec.chapter)rec=r.chapters[s.spec.chapter-1]}else rec=r[k][s.spec.region][s.spec.mode];if(rec){rec.tries++;if(z)rec.wins++;delta=Math.max(0,z-rec.stars);rec.stars=Math.max(z,rec.stars);rec.best=Math.max(best,rec.best);r.points=Math.min(1e6,r.points+delta*(s.spec.daily?2:3))}
 r.active[k]=null;return {state:s,done:true,stars:z,points:delta*(s.spec.daily?2:3)}}
function abandon(r,k){if(!own(ENGINES,k)||!r.active[k])return false;r.active[k]=null;return true}
function upgrade(r,id){let u=MODULES.find(q=>q.id===id);if(!u||r.up[id]>=u.max||r.points<u.cost[r.up[id]])return false;r.points-=u.cost[r.up[id]];r.up[id]++;return true}
g.TideCity={MODES,REGIONS,REG,CREW,PERSON,FOES,FOE,MODULES,CRAFTS,CRAFT,MANEUVERS,RACE_LEN,RACE_TURNS,CHAPTERS,CMDNAME,CMDS,N,FLOORS,hash,rng,near,adj,dist,reach,direction,alive,canExit,diveCreate,diveApply,diveLegal,diveForecast,diveStars,clockChapter,clockCreate,clockRun,clockForecast,clockForecastRisk,clockForecastSafeSteps,clockTrimSafeProgram,clockLegal,clockApply,clockStars,solveClock,compress,raceCreate,sector,raceLegal,raceDrive,raceForecast,raceRecommendationScore,raceRecommendationBand,raceRecommendationMargin,raceRecommendationCompare,raceRecommendationPick,raceRecommendationReceipt,raceRecommendationOutcome,raceStars,normalize,init,totalStars,unlocked,chapterOpen,start,operate,abandon,upgrade,replay};
})(typeof window==='undefined'?globalThis:window);

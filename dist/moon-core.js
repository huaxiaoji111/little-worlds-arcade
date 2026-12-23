/* 15.0 Moon Grove — deterministic management, route defense and channel puzzles. */
(function(g){
'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),int=(x,a,b,d=a)=>Number.isInteger(x)&&x>=a&&x<=b?x:d,own=(o,k)=>Object.hasOwn(o,k),obj=x=>x&&typeof x==='object'&&!Array.isArray(x),clone=x=>JSON.parse(JSON.stringify(x));
function hash(x){let h=2166136261;for(let c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function rng(seed){let x=seed>>>0;return n=>{x=(x+0x6d2b79f5)>>>0;let a=x;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)%n}}
const MODES={casual:{name:'轻松',bonus:4,mul:.8},normal:{name:'标准',bonus:0,mul:1},expert:{name:'专家',bonus:-2,mul:1.22}},REGIONS=[
 {id:'marsh',name:'萤露沼庭',art:'moon-zone0',desc:'水脉充沛，适合湿地群落',water:8,rock:2,rain:2,goal:0},
 {id:'orchard',name:'蜜珀林苑',art:'moon-zone1',desc:'晴日绵长，生长较快',water:4,rock:3,rain:0,goal:1},
 {id:'frost',name:'霜镜花圃',art:'moon-zone2',desc:'薄霜频至，预留堆肥',water:5,rock:4,rain:1,goal:2},
 {id:'opal',name:'紫晶荒庭',art:'moon-zone3',desc:'石地较多，规划邻域',water:4,rock:6,rain:1,goal:3},
 {id:'moth',name:'银翅幽谷',art:'moon-zone4',desc:'雾日与灵兽潮，考验多样性',water:6,rock:3,rain:2,goal:4},
 {id:'crown',name:'月冠天苑',art:'moon-zone5',desc:'生态与防线的终极考验',water:5,rock:5,rain:1,goal:5}
],REG=Object.fromEntries(REGIONS.map(x=>[x.id,x]));
const PLANTS=[
 {id:'sprout',name:'弦月芽',cost:2,soil:'land',age:1,dew:2,food:0,eco:2,art:0,desc:'快熟产露'},
 {id:'bloom',name:'雾紫铃',cost:3,soil:'land',age:2,dew:0,food:1,eco:4,art:1,desc:'相邻不同花种增生境'},
 {id:'fruit',name:'蜜日果',cost:4,soil:'land',age:2,dew:1,food:3,eco:2,art:2,desc:'稳定产堆肥'},
 {id:'reed',name:'青风苇',cost:2,soil:'water',age:1,dew:3,food:0,eco:2,art:3,desc:'水地快熟'},
 {id:'lotus',name:'星晶莲',cost:4,soil:'water',age:3,dew:2,food:1,eco:5,art:4,desc:'水地高生境'},
 {id:'fern',name:'焰羽蕨',cost:3,soil:'land',age:2,dew:0,food:2,eco:3,art:5,desc:'耐霜，石地亦可种'},
 {id:'shroom',name:'银伞菌',cost:3,soil:'rock',age:1,dew:0,food:2,eco:3,art:6,desc:'岩地资源'},
 {id:'vine',name:'夜星藤',cost:4,soil:'land',age:3,dew:2,food:2,eco:5,art:7,desc:'邻成熟植物提早生长'},
 {id:'tree',name:'小月树',cost:6,soil:'land',age:4,dew:1,food:3,eco:8,art:8,desc:'长周期生态核心'}
],PLANT=Object.fromEntries(PLANTS.map(x=>[x.id,x]));
const BUILD=[
 {id:'well',name:'月露井',dew:5,food:2,art:0,desc:'每夜产 5 露，为相邻幼苗补水'},
 {id:'compost',name:'腐叶坛',dew:3,food:3,art:1,desc:'每夜产 3 肥，相邻植物成长加速'},
 {id:'glass',name:'暖晶房',dew:6,food:4,art:2,desc:'保护相邻植物抗霜，霜日照常生长'},
 {id:'shrine',name:'灵栖坛',dew:7,food:5,art:6,desc:'相邻成熟不同种类每种 +2 生境'}
],BLD=Object.fromEntries(BUILD.map(x=>[x.id,x]));
const WEATHER=[{id:'sun',name:'晴晖',desc:'晴日生长，水耗 +1'},{id:'rain',name:'星雨',desc:'补 5 露，幼苗免水耗'},{id:'mist',name:'薄雾',desc:'正常生长，额外 1 露'},{id:'frost',name:'月霜',desc:'未保护植物生长减慢'}];
const WEA=Object.fromEntries(WEATHER.map(x=>[x.id,x])),SIZE=5,DAYS=12,ROWS=5,COLS=7,WAVES=8;
const COMPANIONS=[
 {id:'rabbit',name:'露露',desc:'小小植物学家；初始 +2 肥',art:0,need:0},
 {id:'panda',name:'蜜团',desc:'精炼师；初始 +3 露',art:1,need:4},
 {id:'owl',name:'昼羽',desc:'观测员；守灯初始 +3 星屑',art:2,need:8},
 {id:'capy',name:'石眠',desc:'建造师；守灯核心 +2 耐久',art:3,need:12},
 {id:'fox',name:'晚风',desc:'巡游者；造园第 1 天多 1 行动',art:4,need:18},
 {id:'frog',name:'苔声',desc:'湿地学者；初始 +5 露',art:5,need:24},
 {id:'deer',name:'枝语',desc:'森灵藏书员；造园初始 +4 肥',art:6,need:30},
 {id:'ghost',name:'星铃',desc:'乐师；守灯初始 +5 星屑',art:7,need:38},
 {id:'hedge',name:'栗行',desc:'旅行商；造园 +3 肥，守灯 +3 星屑',art:8,need:48}
],COMP=Object.fromEntries(COMPANIONS.map(x=>[x.id,x]));
const UPGRADES=[{id:'spring',name:'露泉',desc:'每级造园初始 +3 露',max:3,cost:[5,9,14],art:0},{id:'soil',name:'育土',desc:'每级造园初始 +2 肥',max:3,cost:[5,9,14],art:1},{id:'beacon',name:'守灯',desc:'每级守灯初始 +3 星屑',max:3,cost:[5,9,14],art:4},{id:'hearth',name:'暖炉',desc:'每级守灯核心 +2 耐久',max:3,cost:[5,9,14],art:3}];
const upnorm=u=>Object.fromEntries(UPGRADES.map(x=>[x.id,int(u?.[x.id],0,x.max,0)]));
const nb=(i,w=SIZE,h=SIZE)=>[i-w,i%w<w-1?i+1:-1,i+w,i%w?i-1:-1].filter(j=>j>=0&&j<w*h);
const near=(i,j,w=COLS)=>Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w));
function terrain(seed,r){let a=Array(SIZE*SIZE).fill('land'),rand=rng(seed^0x13fa),cells=a.map((_,i)=>i);for(let i=cells.length-1;i>0;i--){let j=rand(i+1);[cells[i],cells[j]]=[cells[j],cells[i]]}for(let v of cells.slice(0,r.water))a[v]='water';for(let v of cells.slice(r.water,r.water+r.rock))a[v]='rock';return a}
function gardenSpec(s){if(!obj(s)||!own(REG,s.region)||!own(MODES,s.mode)||!Number.isInteger(s.seed)||s.seed<0||s.seed>0xffffffff)return null;let daily=typeof s.daily==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.daily)?s.daily:'';return {region:s.region,mode:s.mode,seed:s.seed,daily,comp:daily?'rabbit':own(COMP,s.comp)?s.comp:'rabbit',up:upnorm(daily?null:s.up)}}
function gardenCreate(raw){let spec=gardenSpec(raw);if(!spec||spec.daily&&(spec.region!=='marsh'||spec.mode!=='normal'||spec.seed!==hash('moongarden'+spec.daily)))return null;let r=REG[spec.region],m=MODES[spec.mode],u=spec.daily?upnorm():spec.up,c=spec.daily?'':spec.comp,rand=rng(spec.seed^0xefc3),climate=[[0,1,1,1,2,2,3,0],[0,0,0,0,1,2,2,3],[3,3,3,2,1,0,2,3],[0,0,2,3,2,0,1,3],[2,2,2,1,3,0,2,1],[0,1,2,3,3,1,0,2]][r.goal],weather=Array.from({length:DAYS},(_,i)=>i===0?'mist':WEATHER[climate[rand(climate.length)]].id);
 return {spec,day:1,ap:4+(c==='fox'?1:0),dew:17+m.bonus+3*u.spring+(c==='panda'?3:c==='frog'?5:0),food:12+m.bonus+2*u.soil+(c==='rabbit'?2:c==='deer'?4:c==='hedge'?3:0),cells:terrain(spec.seed,r).map(land=>({land,id:'',age:0,watered:false})),weather,history:[],status:'playing',last:'',seeds:0}}
function ecology(s){let mature=s.cells.map(c=>!!PLANT[c.id]&&c.age>=PLANT[c.id].age),species=new Set(),eco=0,dew=0,food=0;
 s.cells.forEach((c,i)=>{let p=PLANT[c.id];if(p&&mature[i]){species.add(c.id);let others=new Set(nb(i).filter(j=>mature[j]&&s.cells[j].id!==c.id).map(j=>s.cells[j].id));eco+=p.eco+Math.min(2,others.size);dew+=p.dew;food+=p.food}
 if(c.id==='well')dew+=5;if(c.id==='compost')food+=3;if(c.id==='shrine')eco+=2*new Set(nb(i).filter(j=>mature[j]).map(j=>s.cells[j].id)).size;});
 return {eco,dew,food,div:species.size,mature:mature.filter(Boolean).length,species:[...species]}}
function gardenGoal(s){let k=REG[s.spec.region].goal,m=s.spec.mode;return {eco:(m==='casual'?54:m==='normal'?82:98)+k*2,div:m==='casual'?4:m==='normal'?6:7,mature:m==='casual'?10:m==='normal'?13:14,stock:m==='expert'?8:m==='normal'?4:0}}
function gardenLegal(s,a){if(s.status!=='playing'||!Array.isArray(a)||typeof a[0]!=='string')return false;let [op,i,id]=a;if(op==='end')return a.length===1;if(op==='gather')return a.length===2&&s.ap>0&&['dew','food'].includes(i);if(!Number.isInteger(i)||i<0||i>=s.cells.length||s.ap<=0)return false;let c=s.cells[i],p=own(PLANT,id)?PLANT[id]:null,b=own(BLD,id)?BLD[id]:null;
 if(op==='plant')return a.length===3&&typeof id==='string'&&!c.id&&!!p&&(c.land===p.soil||(id==='fern'&&c.land==='rock'))&&s.food>=p.cost&&s.dew>=1;
 if(op==='build')return a.length===3&&typeof id==='string'&&!c.id&&!!b&&c.land!=='water'&&s.dew>=b.dew&&s.food>=b.food;
 if(op==='tend')return a.length===2&&!!PLANT[c.id]&&c.age<PLANT[c.id].age&&!c.watered&&s.dew>=2;
 if(op==='clear')return a.length===2&&!!c.id;
 return false}
function gardenEnd(s){let w=s.weather[s.day-1],old=ecology(s),a=s.cells.map(c=>({...c}));let d=old.dew+(w==='rain'?5:w==='mist'?3:0),f=old.food+1,pen=0;
 // Daily deterministic sequence: mature yield, weather, upkeep, growth (simultaneous).
 s.dew=clamp(s.dew+d,0,99);s.food=clamp(s.food+f,0,99);
 a.forEach((c,i)=>{let p=PLANT[c.id];if(!p||c.age>=p.age)return;let neighbors=nb(i).map(j=>a[j]),well=neighbors.some(x=>x.id==='well'),comp=neighbors.some(x=>x.id==='compost'),glass=neighbors.some(x=>x.id==='glass'),protectedF=c.id==='fern'||glass,wet=c.watered||well||c.land==='water'||w==='rain';let cost=wet?0:w==='sun'?2:1,advance=1+(comp?1:0)+(c.watered?1:0)+(c.id==='vine'&&neighbors.some(q=>PLANT[q.id]&&q.age>=PLANT[q.id].age)?1:0);
 if(w==='frost'&&!protectedF&&!c.watered)advance=Math.max(0,advance-1);if(s.dew<cost){advance=0;pen++}else s.dew-=cost;s.cells[i].age=Math.min(p.age,c.age+advance);s.cells[i].watered=false;});
 let e=ecology(s);s.history.push({day:s.day,weather:w,eco:e.eco,div:e.div,mature:e.mature,dew:s.dew,food:s.food,stalled:pen});s.last='夜间产出 '+d+' 露 / '+f+' 肥'+(pen?' · 缺水停长 '+pen+' 株':'');
 if(s.day>=DAYS){let q=gardenGoal(s);s.status=e.eco>=q.eco&&e.div>=q.div&&e.mature>=q.mature&&s.dew>=q.stock&&s.food>=q.stock?'won':'lost';return}
 s.day++;s.ap=4;}
function gardenApply(s,a){if(!gardenLegal(s,a))return false;let [op,i,id]=a;if(op==='end'){gardenEnd(s);return true}s.ap--;let c=s.cells[i];if(op==='gather'){if(i==='dew')s.dew=Math.min(99,s.dew+5);else s.food=Math.min(99,s.food+4);s.last='采集完成'}
 else if(op==='plant'){let p=PLANT[id];s.food-=p.cost;s.dew--;Object.assign(c,{id,age:0,watered:false});s.seeds++;s.last='种下'+p.name}
 else if(op==='build'){let b=BLD[id];s.dew-=b.dew;s.food-=b.food;Object.assign(c,{id,age:0,watered:false});s.last='建成'+b.name}
 else if(op==='tend'){s.dew-=2;c.watered=true;s.last='为幼苗浇灌'}
 else if(op==='clear'){if(PLANT[c.id])s.food=Math.min(99,s.food+1);else s.dew=Math.min(99,s.dew+1);Object.assign(c,{id:'',age:0,watered:false});s.last='腾出地块'}
 return true}
function gardenStars(s){let e=ecology(s),q=gardenGoal(s);return s.status==='won'?1+(e.eco>=q.eco+8&&e.div>=q.div?1:0)+(e.eco>=q.eco+18&&e.div>=Math.min(9,q.div+1)&&e.mature>=q.mature+1&&s.food>=10&&s.dew>=10?1:0):0}
/* Lantern defense: planned waves, deterministic tick-order, terrain and multiple lanes. */
const TOWERS=[
 {id:'lens',name:'棱镜台',cost:7,range:2,power:5,rate:2,art:3,desc:'稳定单体辉光'},
 {id:'chime',name:'风铃阵',cost:8,range:2,power:2,rate:3,art:4,desc:'减速 2 步，打断冲刺'},
 {id:'lantern',name:'焰灯塔',cost:10,range:2,power:4,rate:3,art:5,desc:'攻击近邻群体，破除护盾'},
 {id:'ward',name:'月盾塔',cost:9,range:2,power:4,rate:3,art:8,desc:'无视护甲，对幽灵加伤'},
 {id:'shrine',name:'灵泉坛',cost:8,range:1,power:2,rate:2,art:6,desc:'相邻塔 +2 辉力，自身轻攻击'},
 {id:'observatory',name:'星仪',cost:12,range:3,power:7,rate:4,art:7,desc:'远距重击，升级增加射程'}
],TOWER=Object.fromEntries(TOWERS.map(x=>[x.id,x]));
const FOES=[
 {id:'moth',name:'萤蛾',hp:13,armor:0,shield:0,speed:1,damage:1,art:0},
 {id:'bird',name:'云翎',hp:10,armor:0,shield:0,speed:2,damage:1,art:1},
 {id:'jelly',name:'雾灵',hp:13,armor:0,shield:6,speed:1,damage:2,art:2},
 {id:'beetle',name:'珀甲',hp:21,armor:3,shield:0,speed:1,damage:2,art:3},
 {id:'wolf',name:'银魄',hp:18,armor:1,shield:4,speed:2,damage:2,art:4},
 {id:'snail',name:'苔蜗',hp:31,armor:4,shield:0,speed:1,damage:3,art:5},
 {id:'drake',name:'小龙',hp:30,armor:2,shield:5,speed:2,damage:3,art:6},
 {id:'mask',name:'梦面',hp:28,armor:0,shield:12,speed:1,damage:3,art:7},
 {id:'serpent',name:'冠蛇',hp:78,armor:3,shield:15,speed:1,damage:5,art:8}
],FOE=Object.fromEntries(FOES.map(x=>[x.id,x]));
const STANCES=['first','strong','near'],SPELLS=['flare','slow','heal'];
// Both paths are contiguous orthogonal paths; the last cell is the shared beacon.
const PATHS=[
 [[7,8,9,16,17,18,19,20],[21,22,23,16,17,18,19,20]],
 [[0,1,2,9,10,17,18,19,20],[28,29,30,23,24,17,18,19,20]],
 [[7,8,15,22,23,24,25,18,19,20],[0,1,2,3,10,17,18,19,20]],
 [[0,7,14,15,16,9,10,11,12,19,20],[28,21,22,23,24,25,26,19,20]],
 [[7,8,9,10,11,18,25,26,27],[21,22,23,24,17,18,25,26,27]],
 [[0,1,8,15,16,17,10,11,12,19,20],[28,29,22,23,24,17,18,19,20]]
];
function defenseCreate(raw){let spec=gardenSpec(raw);if(!spec||spec.daily&&(spec.region!=='marsh'||spec.mode!=='normal'||spec.seed!==hash('moondefense'+spec.daily)))return null;let r=REG[spec.region],m=MODES[spec.mode],u=spec.daily?upnorm():spec.up,c=spec.daily?'':spec.comp,paths=PATHS[r.goal].map(p=>p.slice()),random=rng(spec.seed^0xd00d),blocked=new Set(paths.flat());let ruins=[];for(let i=0;i<35;i++)if(!blocked.has(i)&&random(13)<=(r.goal>3?1:0))ruins.push(i); // at most three randomly blocked cells, no path obstruction
 ruins=ruins.slice(0,3);let cells=Array.from({length:35},(_,i)=>blocked.has(i)?'path':ruins.includes(i)?'ruin':'build');
 return {spec,wave:1,coins:32+m.bonus+3*u.beacon+(c==='owl'?3:c==='ghost'?5:c==='hedge'?3:0),core:15+m.bonus+2*u.hearth+(c==='capy'?2:0),maxCore:15+m.bonus+2*u.hearth+(c==='capy'?2:0),charge:2,spell:'',cells,paths,towers:{},status:'playing',history:[],last:null,kills:0,leaks:0}}
function wavePlan(s){let r=REG[s.spec.region],n=s.wave,random=rng(s.spec.seed^Math.imul(n,0x1234)^r.goal),arr=[],pool=n<=2?['moth','bird','jelly']:n<=4?['moth','bird','jelly','beetle','wolf']:['bird','jelly','beetle','wolf','snail','drake','mask'];let count=5+n+Math.floor(n/2)+Math.floor(r.goal/2)+(s.spec.mode==='expert'?2:s.spec.mode==='casual'?-1:0);for(let i=0;i<count;i++){let id=pool[random(pool.length)],route=(i+random(2))%2;if(n===4&&i===count-1)id='snail';if(n===8&&i===count-1)id='serpent';let f=FOE[id];arr.push({id:i,kind:id,route,spawn:1+Math.floor(i/2)*2+(i%2),hp:Math.round(f.hp*(.76+n*.12+r.goal*.055)*MODES[s.spec.mode].mul),armor:f.armor,shield:f.shield,speed:f.speed,damage:f.damage})}return arr}
function towerCost(t){return Math.ceil(TOWER[t.id].cost*(t.level===1?.8:1.05))}
function defenseLegal(s,a){if(s.status!=='playing'||!Array.isArray(a)||typeof a[0]!=='string')return false;let [op,i,id]=a;if(op==='wave')return a.length===1;
 if(op==='spell')return a.length===2&&SPELLS.includes(i)&&s.charge>=1&&s.spell!==i&&(i!=='heal'||s.core<s.maxCore);
 if(op==='cancel')return a.length===1&&!!s.spell;
 if(!Number.isInteger(i)||i<0||i>=35||s.cells[i]!=='build')return false;let t=s.towers[i];
 if(op==='build')return a.length===3&&!t&&own(TOWER,id)&&s.coins>=TOWER[id].cost;
 if(op==='upgrade')return a.length===2&&!!t&&t.level<3&&s.coins>=towerCost(t);
 if(op==='sell')return a.length===2&&!!t;
 if(op==='stance')return a.length===3&&!!t&&STANCES.includes(id)&&t.stance!==id;
 return false}
function simulate(s,details=false){let plan=wavePlan(s),en=[],coins=0,kills=0,leaks=0,core=s.core,frames=[],ticks=0,stats={},towers=Object.entries(s.towers).map(([i,t])=>({i:+i,...t,cd:0})),spell=s.spell,shock=spell==='flare',slow=spell==='slow';if(spell==='heal')core=Math.min(s.maxCore,core+5);
 for(let tick=1;tick<=120;tick++){ticks=tick;let strikes=[];
  for(let q of plan.filter(q=>q.spawn===tick)){en.push({...q,max:q.hp,pos:0,freeze:slow?3:0,dead:false})}
  const living=()=>en.filter(e=>!e.dead),at=e=>s.paths[e.route][Math.min(e.pos,s.paths[e.route].length-1)];
  if(shock&&tick===7)for(let e of living()){e.shield=0;e.hp-=8;if(e.hp<=0)e.dead=true}
  for(let t of towers){let p=TOWER[t.id];if(t.cd){t.cd--;continue}let r=p.range+(t.id==='observatory'&&t.level===3?1:0),pool=living().filter(e=>near(t.i,at(e))<=r);if(!pool.length)continue;
   pool.sort((a,b)=>t.stance==='strong'?b.hp-a.hp||a.id-b.id:t.stance==='near'?near(t.i,at(a))-near(t.i,at(b))||b.pos-a.pos||a.id-b.id:(s.paths[a.route].length-a.pos)-(s.paths[b.route].length-b.pos)||a.id-b.id);
   let target=pool[0],group=t.id==='lantern'?living().filter(e=>near(at(e),at(target))<=1):[target],bonus=towers.filter(v=>v.id==='shrine'&&v.i!==t.i&&near(v.i,t.i)<=1).reduce((n,v)=>n+Math.min(3,v.level+1),0),power=p.power+(t.level-1)*3+Math.min(4,bonus);
   t.cd=Math.max(0,p.rate-1-(t.level===3&&['lens','ward'].includes(t.id)?1:0));
   for(let e of group){let damage=Math.max(1,power-(t.id==='ward'?0:e.armor))+(t.id==='ward'&&['jelly','mask'].includes(e.kind)?3:0);if(t.id==='chime')e.freeze=Math.max(e.freeze,2+(t.level>1?1:0));
    if(e.shield){let d=Math.min(e.shield,damage*(t.id==='lantern'?2:1));e.shield-=d;damage=Math.max(0,damage-Math.ceil(d/(t.id==='lantern'?2:1)))}e.hp-=damage;stats[t.i]=(stats[t.i]||0)+damage;if(e.hp<=0)e.dead=true;if(details)strikes.push([t.i,at(e)])}
  }
  for(let e of en){if(e.dead&&!e.counted){kills++;coins+=1+(e.kind==='serpent'?5:e.hp<=0&&['snail','drake','mask'].includes(e.kind)?1:0);e.counted=true;continue}if(e.dead)continue;if(e.freeze){e.freeze--;if(tick%6===0)e.pos+=1}else if(tick%2===0)e.pos+=e.speed;if(e.pos>=s.paths[e.route].length){e.dead=e.counted=true;leaks++;core-=e.damage}}
  if(details&&frames.length<120)frames.push({tick,core:Math.max(0,core),en:living().map(e=>({id:e.id,kind:e.kind,cell:at(e),hp:Math.max(0,e.hp),max:e.max,shield:e.shield})),strikes,kills,leaks});
  if(core<=0||(!living().length&&tick>=plan.at(-1).spawn))break;
 }
 // High slow uptime must not allow enemies to vanish at the tick limit.
 let survivors=en.filter(e=>!e.dead);if(ticks===120&&core>0&&survivors.length){for(let e of survivors){core-=e.damage;leaks++}}
 return {core:Math.max(0,core),coins,kills,leaks,ticks,stats,frames,plan:plan.length}}
function defenseApply(s,a){if(!defenseLegal(s,a))return false;let [op,i,id]=a,t=s.towers[i];if(op==='build'){s.coins-=TOWER[id].cost;s.towers[i]={id,level:1,stance:'first',paid:TOWER[id].cost}}
 else if(op==='upgrade'){let c=towerCost(t);s.coins-=c;t.paid+=c;t.level++}
 else if(op==='sell'){s.coins+=Math.floor(t.paid*.55);delete s.towers[i]}
 else if(op==='stance'){t.stance=id}
 else if(op==='spell'){s.spell=i}
 else if(op==='cancel'){s.spell=''}
 else if(op==='wave'){let x=simulate(s,false);s.core=x.core;s.kills+=x.kills;s.leaks+=x.leaks;s.coins=Math.min(150,s.coins+x.coins+5+(s.spec.mode==='casual'?3:s.spec.mode==='normal'?1:0)+(x.leaks===0?2:0));if(s.spell)s.charge--;if(s.wave%2===0)s.charge=Math.min(3,s.charge+1);s.history.push({wave:s.wave,kills:x.kills,leaks:x.leaks,core:x.core,coins:s.coins,ticks:x.ticks});s.last={...x,frames:[]};s.spell='';if(s.core<=0)s.status='lost';else if(s.wave===WAVES)s.status='won';else s.wave++;}
 return true}
function defenseStars(s){return s.status==='won'?1+(s.core>=Math.ceil(s.maxCore*.5)?1:0)+(s.core===s.maxCore&&s.leaks<=2?1:0):0}
/* channel network: procedurally generated spanning tree with locked stones. */
const DIR=[[-1,0],[0,1],[1,0],[0,-1]],rot=(m,n=1)=>{n=(n%4+4)%4;return ((m<<n)|(m>>(4-n)))&15};
const CHAPTERS=24;
function canalSpec(x){if(!obj(x)||!Number.isInteger(x.seed)||x.seed<0||x.seed>0xffffffff||!Number.isInteger(x.size)||x.size<4||x.size>7)return null;return {seed:x.seed,size:x.size,chapter:int(x.chapter,0,CHAPTERS,0),daily:typeof x.daily==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.daily)?x.daily:''}}
function canalChapter(c){return {seed:hash('moon-canal-chapter-'+c),size:4+Math.floor((c-1)/6),chapter:c,daily:''}}
function channelCreate(raw){let spec=canalSpec(raw);if(!spec||spec.daily&&(spec.chapter!==0||spec.size!==5||spec.seed!==hash('moonchannel'+spec.daily))||spec.chapter&&(spec.daily||spec.seed!==canalChapter(spec.chapter).seed||spec.size!==canalChapter(spec.chapter).size))return null;let n=spec.size,rand=rng(spec.seed),total=n*n,sol=Array(total).fill(0),seen=new Set([Math.floor(total/2)]),stack=[Math.floor(total/2)];
 while(stack.length){let i=stack.at(-1),x=i%n,y=Math.floor(i/n),options=DIR.map(([dy,dx],d)=>[y+dy,x+dx,d]).filter(([a,b])=>a>=0&&b>=0&&a<n&&b<n&&!seen.has(a*n+b));if(!options.length){stack.pop();continue}let [a,b,d]=options[rand(options.length)],j=a*n+b;sol[i]|=1<<d;sol[j]|=1<<((d+2)%4);seen.add(j);stack.push(j)}
 let locked=sol.map((m,i)=>m===15||i===Math.floor(total/2)||rand(n+3)===0),board=sol.map((m,i)=>locked[i]?m:rot(m,rand(4)));if(board.every((m,i)=>m===sol[i])){let i=board.findIndex((m,j)=>!locked[j]&&rot(m)!==m);if(i>=0)board[i]=rot(board[i])}
 return {spec,sol,locked,board,initial:board.slice(),moves:0,hints:0,undo:[],status:'playing',last:'',source:Math.floor(total/2)}}
function channelMeasure(s){let n=s.spec.size,leaks=0,edges=0,seen=new Set([s.source]),stack=[s.source],neighbors=(i)=>DIR.map(([dy,dx],d)=>{let y=Math.floor(i/n)+dy,x=i%n+dx;return [y>=0&&y<n&&x>=0&&x<n?y*n+x:-1,d]});
 for(let i=0;i<s.board.length;i++)for(let [j,d] of neighbors(i))if(s.board[i]&(1<<d)){if(j<0||!(s.board[j]&(1<<((d+2)%4))))leaks++;else edges++}
 while(stack.length){let i=stack.pop();for(let [j,d] of neighbors(i))if(j>=0&&!seen.has(j)&&(s.board[i]&(1<<d))&&(s.board[j]&(1<<((d+2)%4)))){seen.add(j);stack.push(j)}}
 return {leaks,edges:edges/2,lit:seen.size,cells:[...seen],solved:leaks===0&&seen.size===s.board.length}}
function channelLegal(s,a){if(s.status!=='playing'||!Array.isArray(a))return false;let [op,i]=a;if(op==='rotate'||op==='reverse')return a.length===2&&Number.isInteger(i)&&i>=0&&i<s.board.length&&!s.locked[i];if(op==='undo')return a.length===1&&s.undo.length>0;if(op==='hint')return a.length===1&&s.hints<3&&!channelMeasure(s).solved;if(op==='submit')return a.length===1&&channelMeasure(s).solved;if(op==='reset')return a.length===1;return false}
function channelApply(s,a){if(!channelLegal(s,a))return false;let [op,i]=a;if(op==='rotate'||op==='reverse'){s.undo.push([i,s.board[i]]);s.board[i]=rot(s.board[i],op==='rotate'?1:3);s.moves++;s.last='旋转石渠'}
 else if(op==='undo'){let [j,v]=s.undo.pop();s.board[j]=v;s.moves++;s.last='已撤回'}else if(op==='reset'){s.board=s.initial.slice();s.undo=[];s.last='重新布置；已用提示与操作次数保留'}
 else if(op==='hint'){let i=s.board.findIndex((m,j)=>!s.locked[j]&&m!==s.sol[j]);if(i>=0){s.undo.push([i,s.board[i]]);s.board[i]=s.sol[i];s.hints++;s.moves++;s.last='校准第 '+(Math.floor(i/s.spec.size)+1)+' 行第 '+(i%s.spec.size+1)+' 列'}}
 else if(op==='submit'){s.status='won';s.last='水脉连通'}return true}
function channelStars(s){return s.status==='won'?Math.max(1,3-s.hints-(s.moves>s.board.length*3?1:0)):0}
const ENGINES={garden:{create:gardenCreate,apply:gardenApply,legal:gardenLegal,stars:gardenStars,max:160},defense:{create:defenseCreate,apply:defenseApply,legal:defenseLegal,stars:defenseStars,max:220},channel:{create:channelCreate,apply:channelApply,legal:channelLegal,stars:channelStars,max:480}};
function replay(kind,x){let e=ENGINES[kind];if(!own(ENGINES,kind)||!e||!obj(x)||!Array.isArray(x.log)||x.log.length>e.max)return null;let s=e.create(x.spec);if(!s)return null;for(let a of x.log)if(!e.apply(s,a))return null;return s}
const row=()=>({stars:0,wins:0,tries:0,best:0});
function normRow(x){return {stars:int(x?.stars,0,3,0),wins:int(x?.wins,0,1e6,0),tries:int(x?.tries,0,1e6,0),best:int(x?.best,0,1e7,0)}}
function normalize(x){x=obj(x)?x:{};let r={points:int(x.points,0,1e6,0),up:upnorm(x.up),comp:own(COMP,x.comp)?x.comp:'rabbit',garden:{},defense:{},chapters:Array.from({length:CHAPTERS},(_,i)=>normRow(x.chapters?.[i])),daily:{},active:{garden:null,defense:null,channel:null}};
 for(let k of ['garden','defense'])for(let q of REGIONS)r[k][q.id]=Object.fromEntries(Object.keys(MODES).map(m=>[m,normRow(x[k]?.[q.id]?.[m])]));
 if(obj(x.daily))for(let d of Object.keys(x.daily).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-180)){r.daily[d]={};for(let k of Object.keys(ENGINES))r.daily[d][k]=normRow(x.daily[d]?.[k])}
 for(let k of Object.keys(ENGINES)){let a=x.active?.[k],s=replay(k,a);if(s&&s.status==='playing')r.active[k]={spec:s.spec,log:clone(a.log)}}
 if(COMP[r.comp].need>totalStars(r))r.comp='rabbit';return r}
function init(r){r.moon=normalize(r.moon);return r}
function totalStars(r){return Object.values(r.garden).concat(Object.values(r.defense)).flatMap(x=>Object.values(x)).concat(r.chapters).reduce((a,b)=>a+b.stars,0)}
function unlocked(r,k,id){let i=REGIONS.findIndex(x=>x.id===id);return i===0||i>0&&Object.values(r[k][REGIONS[i-1].id]).some(x=>x.stars>0)}
function chapterOpen(r,c){return Number.isInteger(c)&&(c===1||c>1&&c<=CHAPTERS&&r.chapters[c-2].stars>0)}
function start(r,k,opts){if(!own(ENGINES,k)||r.active[k]||!obj(opts))return false;let spec;if(k==='channel'){if(opts.daily)spec={seed:hash('moonchannel'+opts.daily),size:5,chapter:0,daily:opts.daily};else if(opts.chapter){if(!chapterOpen(r,opts.chapter))return false;spec=canalChapter(opts.chapter)}else spec={seed:opts.seed,size:opts.size,chapter:0}}
 else {if(opts.daily)spec={region:'marsh',mode:'normal',seed:hash('moon'+k+opts.daily),daily:opts.daily,comp:'rabbit',up:upnorm()};else {if(!unlocked(r,k,opts.region)||!own(MODES,opts.mode))return false;spec={region:opts.region,mode:opts.mode,seed:opts.seed,comp:r.comp,up:r.up}}}
 let s=ENGINES[k].create(spec);if(!s)return false;r.active[k]={spec:s.spec,log:[]};return true}
function operate(r,k,a){let e=ENGINES[k],x=r.active[k];if(!own(ENGINES,k)||!e||!x||x.log.length>=e.max)return null;let s=replay(k,x);if(!s||!e.apply(s,a))return null;x.log.push(clone(a));if(s.status==='playing')return {state:s,done:false};
 let stars=e.stars(s),rec=null,delta=0,best=k==='garden'?ecology(s).eco:k==='defense'?s.kills*3+s.core*5:s.board.length*10-s.moves;
 if(s.spec.daily){r.daily[s.spec.daily]??={garden:row(),defense:row(),channel:row()};rec=r.daily[s.spec.daily][k]}
 else if(k==='channel'){if(s.spec.chapter)rec=r.chapters[s.spec.chapter-1]}
 else rec=r[k][s.spec.region][s.spec.mode];
 if(rec){rec.tries++;if(stars)rec.wins++;delta=Math.max(0,stars-rec.stars);rec.stars=Math.max(rec.stars,stars);rec.best=Math.max(rec.best,best);r.points=Math.min(1e6,r.points+delta*(s.spec.daily?2:3))}
 r.active[k]=null;return {state:s,done:true,stars,delta,points:delta*(s.spec.daily?2:3),best}}
function abandon(r,k){if(!own(ENGINES,k)||!r.active[k])return false;r.active[k]=null;return true}
function upgrade(r,id){let x=UPGRADES.find(q=>q.id===id);if(!x)return false;let n=r.up[id];if(n>=x.max||r.points<x.cost[n])return false;r.points-=x.cost[n];r.up[id]++;return true}
function companion(r,id){if(!own(COMP,id)||COMP[id].need>totalStars(r))return false;r.comp=id;return true}
g.MoonGrove={MODES,REGIONS,REG,PLANTS,PLANT,BUILD,BLD,WEATHER,WEA,COMPANIONS,COMP,UPGRADES,FOES,FOE,TOWERS,TOWER,STANCES,SPELLS,PATHS,SIZE,DAYS,ROWS,COLS,WAVES,CHAPTERS,hash,rng,nb,near,rot,ecology,gardenGoal,gardenCreate,gardenLegal,gardenApply,gardenStars,defenseCreate,wavePlan,towerCost,defenseLegal,defenseApply,defenseStars,simulate,canalChapter,channelCreate,channelMeasure,channelLegal,channelApply,channelStars,normalize,init,totalStars,unlocked,chapterOpen,start,operate,abandon,upgrade,companion,replay};
})(typeof window==='undefined'?globalThis:window);

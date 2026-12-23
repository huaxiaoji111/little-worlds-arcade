/*! 13.0 Starfall Atelier. Original fictional crafting and quota strategy. All heat/material values are game units. */
(function(g){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),int=(x,max=1e7)=>Number.isFinite(Number(x))?clamp(Math.floor(Number(x)),0,max):0;
const hash=s=>{let n=2166136261;for(let c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n};
const rng=seed=>{let n=seed>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)};
const pick=(r,a)=>a[Math.floor(r()*a.length)],range=n=>Array.from({length:n},(_,i)=>i);
const ORES=['铜辉石','月蓝晶','森翠玉','星紫矿'],ALLOYS=['曙铜','月银','青森','星陨'],COLORS=['#e8a76e','#91d7ff','#8de6b3','#c2a5ff'],DISTRICTS=['曙光炉镇','月晶矿谷','翡翠林坊','星穹圣炉'];
const STATIONS=[['smelt','熔晶调律','用虚拟能量稳定脉冲区间。','forge-furnace'],['hammer','节拍锻形','对准指定锻点，在光针进入金区时落锤。','forge-anvil'],['quench','淬灵双律','双阀联动，使两个符文指标同步达到目标。','forge-quench'],['polish','光纹磨饰','依照箭头完成每一片光纹，划动或按方向键。','forge-finish'],['assemble','组装镶嵌','为三个插槽匹配部件、朝向与纹章。','forge-finish'],['enchant','星纹引导','在相邻格中依序连接符文，不能重复。','forge-quench']];
const forms=[
 ['blade','仪式星刃','blade',3,0,8,1],['shield','守护圆盾','shield',4,5,1,0],['staff','月灯法杖','staff',3,1,3,6],['hammer','工匠灵槌','hammer',4,3,6,0],['medallion','曜金徽章','medallion',2,2,0,7],['crown','星辉桂冠','crown',3,1,2,6]
];
const RECIPES=DISTRICTS.flatMap((_,tier)=>forms.map(([key,name,icon,ore,guard,force,grace],j)=>({
 id:tier+'-'+key,tier,key,name:ALLOYS[tier]+name,icon:key==='blade'?'blade'+tier:icon,ore,extra:tier>0?1:0,guard,force,grace,base:26+tier*26+j*4,unlock:tier
})));
const RECIPE=Object.fromEntries(RECIPES.map(r=>[r.id,r]));
const CUSTOMERS=['fox','owl','deer','bear','otter','raccoon','panda','cat','rabbit'];
const NAMES=['阿灯','霜羽','青枝','岩松','小舟','秋豆','绒尾','星爪','芽铃'];
const CONTRACTS=RECIPES.map((r,i)=>({id:'order-'+i,recipe:r.id,tier:r.tier,customer:CUSTOMERS[(i*5+r.tier)%CUSTOMERS.length],name:NAMES[(i*5+r.tier)%NAMES.length],quality:48+Math.floor(i%6/2)*6+r.tier*5,stat:['force','guard','grace'][i%3],threshold:17+r.tier*9,pay:r.base*2+32,rep:2+r.tier}));
const CONTRACT=Object.fromEntries(CONTRACTS.map(x=>[x.id,x]));
const RUNES=[['sun','日纹',2,0,0],['moon','月纹',0,3,0],['leaf','叶纹',0,0,3],['star','星纹',1,1,1]];
const HILTS=[['oak','橡木',0,4,0],['gold','金缕',3,0,1],['silk','丝卷',0,1,4]];
const TRAITS=[['steady','沉稳',0,4,0],['radiant','辉耀',5,0,0],['elegant','轻盈',0,0,5],['balanced','均衡',2,2,2]];
const statName={force:'辉力',guard:'稳固',grace:'灵韵'};
const tierOf=x=>x>=54?3:x>=30?2:x>=12?1:0;
function cleanItem(x){
 let r=x&&Object.hasOwn(RECIPE,x.recipe)&&RECIPE[x.recipe];if(!r||!Number.isInteger(x.id)||x.id<=0)return null;
 let scores=range(6).map(i=>int(x.scores?.[i],100)),hilt=int(x.hilt,2),rune=int(x.rune,3),quality=Math.round(scores.reduce((a,b)=>a+b,0)/6);
 let trait=int(x.trait,3),k=TRAITS[trait],h=HILTS[hilt],u=RUNES[rune],b=Math.floor(quality*.48)+r.tier*10;
 return {id:x.id,recipe:r.id,scores,quality,hilt,rune,trait,force:b+r.force+h[2]+u[2]+k[2],guard:b+r.guard+h[3]+u[3]+k[3],grace:b+r.grace+h[4]+u[4]+k[4],value:Math.round(r.base*(.48+quality/79)+r.tier*4),tested:int(x.tested,3)}
}
const RELICS=[
 {id:'hammer',name:'余音槌',art:'pact-hammer',desc:'每次强化的增值率 +8%',luck:0,gain:8},
 {id:'shield',name:'护纹镜',art:'pact-shield',desc:'每场碎裂概率降低 5 个百分点',luck:5,gain:0},
 {id:'merchant',name:'商路算盘',art:'pact-merchant',desc:'集市变现额外 +18%',market:18},
 {id:'phoenix',name:'回火羽',art:'pact-phoenix',desc:'每轮首件碎裂时保留低阶残件',rescue:1},
 {id:'vault',name:'炉心钥',art:'pact-vault',desc:'每轮补给多 1 件晶胚',stock:1},
 {id:'leaf',name:'幸运叶',art:'pact-leaf',desc:'强化成功概率 +6 个百分点',luck:6},
 {id:'hourglass',name:'双沙漏',art:'pact-hourglass',desc:'每次轮末贡额减 8',tax:8},
 {id:'prism',name:'聚光棱镜',art:'pact-prism',desc:'强化大成功额外价值 +12',crit:12},
 {id:'scale',name:'守印龙鳞',art:'pact-scale',desc:'最后试炼护盾 +1，强化增值 +4%',gain:4,armor:1}
];
const RELIC=Object.fromEntries(RELICS.map(r=>[r.id,r]));
const PACT_DAYS=12,PACT_CAP=6;
// Daily patron quotes are derived from the exact saved day/seed; opening the panel never re-rolls them.
const PATRONS=[
 {name:'铜商阿栎',art:'patron-fox',title:'铜商的批货',currency:'tribute',minLevel:1,stress:100,premium:.20},
 {name:'月镜霜羽',art:'patron-owl',title:'月镜的无瑕铭器',currency:'coins',minLevel:1,stress:22,premium:.28},
 {name:'青枝工匠',art:'patron-deer',title:'林坊的特种晶器',currency:'tribute',minLevel:1,stress:48,premium:.30,kind:true},
 {name:'星门信使',art:'patron-dragon',title:'星门的高阶贡器',currency:'coins',minLevel:2,stress:70,premium:.34}
];const KIND_NAMES=['曙铜','月银','青森','星陨'];
const PACT_MODES={casual:{name:'旅人契',quota:.88,risk:-5},normal:{name:'工匠契',quota:1,risk:0},expert:{name:'星龙契',quota:1.22,risk:7}};
const CONDITIONS=[{name:'星火平稳',desc:'无额外规则'},{name:'炽潮',desc:'强化碎裂风险 +8 个百分点，成功增值率 +6%',risk:8,gain:6},{name:'旅集',desc:'集市变现增加 22%',market:22},{name:'月税',desc:'贡品额度 +12，但多一次操作',quota:12,moves:1},{name:'晴炉',desc:'强化碎裂风险 −5 个百分点',risk:-5}];
function condition(a){return a.day===1?CONDITIONS[0]:CONDITIONS[hash(a.seed+':weather:'+a.day)%CONDITIONS.length]}
function basePact(){return {serial:0,attempts:0,wins:0,best:0,bestDay:0,discover:{},bestModes:{casual:0,normal:0,expert:0},active:null}}
function cleanPact(x){
 let p=basePact();p.serial=int(x?.serial,1e8);p.attempts=int(x?.attempts);p.wins=Math.min(p.attempts,int(x?.wins));p.best=int(x?.best);p.bestDay=int(x?.bestDay,PACT_DAYS+1);for(let k of Object.keys(PACT_MODES))p.bestModes[k]=int(x?.bestModes?.[k]);
 for(let k of Object.keys(RELIC))if(x?.discover?.[k])p.discover[k]=true;
 let a=x?.active;if(!a||a.serial!==p.serial||!Number.isInteger(a.day)||a.day<1||a.day>PACT_DAYS+1)return p;
 let items=[],seen=new Set;for(let b of Array.isArray(a.items)?a.items.slice(0,PACT_CAP):[]){if(!Number.isInteger(b?.id)||b.id<1||seen.has(b.id))continue;seen.add(b.id);items.push({id:b.id,kind:int(b.kind,3),level:int(b.level,10),value:Math.max(1,int(b.value,5000)),stress:int(b.stress,100),protected:!!b.protected})}
 let relics=[...new Set((Array.isArray(a.relics)?a.relics:[]).filter(v=>typeof v==='string'&&Object.hasOwn(RELIC,v)))].slice(0,5),choices=[...new Set((Array.isArray(a.choices)?a.choices:[]).filter(v=>typeof v==='string'&&Object.hasOwn(RELIC,v)&&!relics.includes(v)))].slice(0,3);
 let phase=['work','choice','trial'].includes(a.phase)?a.phase:'work';if(a.day===PACT_DAYS+1)phase='trial';else if(phase==='trial')phase='work';if(phase==='choice'&&!choices.length)phase='work';
 p.active={serial:p.serial,mode:Object.hasOwn(PACT_MODES,a.mode)?a.mode:'normal',seed:Number.isInteger(a.seed)?a.seed>>>0:hash('pact:'+p.serial),roll:int(a.roll,100000),day:a.day,phase,items,relics,choices,coins:int(a.coins,100000),moves:int(a.moves,12),lives:int(a.lives,2),tribute:int(a.tribute,1e6),broken:int(a.broken),rescued:!!a.rescued,next:Math.max(1,...items.map(b=>b.id+1),int(a.next,1e8)),bestItem:int(a.bestItem,5000),trialScore:int(a.trialScore,100),patronDone:a.patronDone===true,patronOrders:int(a.patronOrders,12),fusions:int(a.fusions,84)};
 return p
}
function normalize(raw){
 let x=raw&&typeof raw==='object'?raw:{},r={version:1,coins:raw?int(x.coins):180,rep:int(x.rep,1e6),ores:range(4).map(i=>raw?int(x.ores?.[i],999):i===0?12:0),gems:raw?int(x.gems,999):4,created:int(x.created),serial:int(x.serial,1e8),collection:{},orders:{},inventory:[],trials:{},active:null,pact:cleanPact(x.pact),mineSerial:int(x.mineSerial,1e8)};
 let seen=new Set;
 for(let y of Array.isArray(x.inventory)?x.inventory.slice(0,60):[]){let v=cleanItem(y);if(v&&!seen.has(v.id)){seen.add(v.id);r.inventory.push(v)}}
 r.serial=Math.max(r.serial,...r.inventory.map(v=>v.id));
 for(let t of RECIPES){let v=x.collection?.[t.id];if(v&&int(v.count)>0)r.collection[t.id]={count:int(v.count),best:int(v.best,100)};let q=x.trials?.[t.id];if(q)r.trials[t.id]={stars:int(q.stars,3),best:int(q.best,100)}}
 for(let t of CONTRACTS)if(x.orders?.[t.id]===true)r.orders[t.id]=true;
 let a=x.active;if(a&&Object.hasOwn(RECIPE,a.recipe)&&a.id===r.serial&&a.id>0&&!seen.has(a.id)&&Array.isArray(a.scores)&&a.scores.length<=5){
  r.active={id:a.id,recipe:a.recipe,seed:(a.seed>>>0)||hash(a.recipe+':'+a.id),hilt:int(a.hilt,2),rune:int(a.rune,3),scores:a.scores.map(x=>int(x,100))};
 }
 return r
}
// The original catalogue already has a numeric 'forge' score. Keep the atelier separate.
function migrate(r){if(r&&typeof r==='object'&&!Array.isArray(r)&&r.forge&&typeof r.forge==='object'&&r.forge.version===1&&Array.isArray(r.forge.ores)){if(!r.starforge)r.starforge=r.forge;r.forge=Math.max(0,...Object.values(r.stats?.forge?.bestModes||{}).map(v=>int(v)));}return r}
function init(r){migrate(r);r.starforge=normalize(r.starforge);return r}
const rank=r=>tierOf(r.rep),room=r=>r.inventory.length<60;
function cost(recipe,rune=0){let a=range(4).map(()=>0);a[recipe.tier]=recipe.ore;if(recipe.extra)a[recipe.tier-1]=recipe.extra;return {ores:a,gems:rune===3?1:0}}
function canStart(r,id,rune=0){let a=RECIPE[id];if(!a||a.tier>rank(r)||r.active||!room(r))return false;let c=cost(a,rune);return c.ores.every((n,i)=>r.ores[i]>=n)&&r.gems>=c.gems}
function beginCraft(r,id,hilt,rune){if(!Number.isInteger(hilt)||hilt<0||hilt>2||!Number.isInteger(rune)||rune<0||rune>3||!canStart(r,id,rune))return null;let c=cost(RECIPE[id],rune);c.ores.forEach((n,i)=>r.ores[i]-=n);r.gems-=c.gems;r.serial++;let a={id:r.serial,recipe:id,hilt,rune,seed:hash('star-atelier:'+r.serial+':'+id),scores:[]};r.active=a;return a}
function abandonCraft(r){if(!r.active)return false;let a=RECIPE[r.active.recipe];r.ores[a.tier]=Math.min(999,r.ores[a.tier]+1);r.active=null;return true}
function stageToken(r){let a=r.active;if(!a)return null;return {id:a.id,index:a.scores.length,recipe:a.recipe,seed:hash(a.seed+':'+a.scores.length),tier:RECIPE[a.recipe].tier,used:false}}
function applyStage(r,t,score){let a=r.active;if(!t||t.used||!a||a.id!==t.id||a.recipe!==t.recipe||a.scores.length!==t.index||t.seed!==hash(a.seed+':'+a.scores.length)||!Number.isFinite(score))return null;t.used=true;a.scores.push(int(score,100));if(a.scores.length<6)return {done:false,index:a.scores.length,score:a.scores.at(-1)};
 let v=cleanItem({...a,trait:hash(a.seed+':'+a.scores.join(','))%4});r.inventory.push(v);r.created++;let old=r.collection[v.recipe]||{count:0,best:0};old.count++;old.best=Math.max(old.best,v.quality);r.collection[v.recipe]=old;r.active=null;return {done:true,item:v}}
function buy(r,ore,n=1){if(!Number.isInteger(ore)||ore<0||ore>4||!Number.isInteger(n)||n<1||n>10||ore<4&&ore>rank(r))return false;let c=(ore===4?20:4+ore*4)*n;if(r.coins<c)return false;if(ore===4){if(r.gems+n>999)return false;r.gems+=n}else{if(r.ores[ore]+n>999)return false;r.ores[ore]+=n}r.coins-=c;return true}
function findItem(r,id){return r.inventory.find(v=>v.id===id)}
function takeItem(r,id){let j=r.inventory.findIndex(v=>v.id===id);return j<0?null:r.inventory.splice(j,1)[0]}
function sell(r,id){let v=takeItem(r,id);if(!v)return 0;r.coins+=v.value;return v.value}
function salvage(r,id){let v=takeItem(r,id);if(!v)return 0;let a=RECIPE[v.recipe],n=Math.max(1,Math.floor(a.ore/2));r.ores[a.tier]=Math.min(999,r.ores[a.tier]+n);return n}
function qualifies(c,v){return !!c&&!!v&&v.recipe===c.recipe&&v.quality>=c.quality&&v[c.stat]>=c.threshold}
function deliver(r,order,id){let c=CONTRACT[order],v=findItem(r,id);if(!c||r.orders[order]||c.tier>rank(r)||!qualifies(c,v))return null;takeItem(r,id);r.orders[order]=true;r.rep+=c.rep;r.coins+=c.pay;return {pay:c.pay,rep:c.rep}}
function beginMine(r,tier=0){if(!Number.isInteger(tier)||tier<0||tier>rank(r))return null;r.mineSerial++;return {mode:'mine',id:r.mineSerial,tier,seed:hash('mine:'+r.mineSerial+':'+tier),used:false}}
function settleMine(r,t,score){if(!t||t.used||t.mode!=='mine'||r.mineSerial!==t.id||t.tier>rank(r))return null;t.used=true;let n=3+Math.floor(int(score,100)/20),gem=score>=85?1:0;r.ores[t.tier]=Math.min(999,r.ores[t.tier]+n);r.gems=Math.min(999,r.gems+gem);return {ore:n,gem}}
function beginTrial(r,id){let v=findItem(r,id);if(!v)return null;r.mineSerial++;return {mode:'test',id:r.mineSerial,item:id,tier:RECIPE[v.recipe].tier,seed:hash('trial:'+r.mineSerial+':'+v.recipe),force:v.force,guard:v.guard,grace:v.grace,used:false}}
function settleTrial(r,t,score){let v=t&&findItem(r,t.item);if(!v||t.used||t.mode!=='test'||t.id!==r.mineSerial)return null;t.used=true;let n=int(score,100),stars=n>=90?3:n>=70?2:n>=50?1:0,old=r.trials[v.recipe]||{stars:0,best:0},inc=Math.max(0,stars-old.stars);v.tested=Math.max(v.tested,stars);r.trials[v.recipe]={stars:Math.max(stars,old.stars),best:Math.max(n,old.best)};let coins=inc*(18+RECIPE[v.recipe].tier*9);r.coins+=coins;return {stars,coins}}
function relicSum(a,key){return a.relics.reduce((n,id)=>n+(RELIC[id][key]||0),0)}
function quota(a){return Math.max(20,Math.round((34+a.day*16+Math.floor(a.day*a.day/4))*(PACT_MODES[a.mode]?.quota||1))+ (condition(a).quota||0)-relicSum(a,'tax'))}
function pRoll(a,salt=''){return rng(hash(a.seed+':'+a.roll+++':'+salt))()}
function pBlank(a){let kind=Math.floor(pRoll(a,'blank')*4);return {id:a.next++,kind,level:0,value:18+a.day*3+kind*2,stress:0,protected:false}}
function supply(a){let n=Math.min(PACT_CAP-a.items.length,2+relicSum(a,'stock'));for(let j=0;j<n;j++)a.items.push(pBlank(a));a.moves=5+(a.day>=5?1:0)+(a.day>=9?1:0)+(condition(a).moves||0);a.rescued=false}
function beginPact(r,seed,mode='normal'){if(r.pact.active||!Object.hasOwn(PACT_MODES,mode))return null;let p=r.pact;p.serial++;p.attempts++;let a={serial:p.serial,mode,seed:seed===undefined?hash('star-dragon:'+p.serial):seed>>>0,roll:0,day:1,phase:'work',items:[],relics:[],choices:[],coins:24,moves:0,lives:2,tribute:0,broken:0,rescued:false,next:1,bestItem:0,trialScore:0,patronDone:false,patronOrders:0,fusions:0};p.active=a;supply(a);a.items.push(pBlank(a));return a}
function chances(a,b){let risk=clamp(6+b.stress*.48+b.level*2.5+(PACT_MODES[a.mode]?.risk||0)+(condition(a).risk||0)-relicSum(a,'luck')-(b.protected?14:0),2,72),crit=clamp(15+relicSum(a,'luck')*.45-b.stress*.09,7,28),weak=14;return {break:Math.round(risk),crit:Math.min(Math.round(crit),100-Math.round(risk)-weak),weak,normal:Math.max(0,100-Math.round(risk)-Math.round(crit)-weak)}}
function pHit(r,id,kind='bold'){
 let a=r.pact.active,b=a?.items.find(v=>v.id===id);if(!a||a.phase!=='work'||!b||a.moves<=0||!['bold','care'].includes(kind)||b.level>=10)return null;
 a.moves--;if(kind==='care'){b.stress=Math.max(0,b.stress-18);b.value=Math.min(5000,b.value+2+Math.floor(a.day/4));return {type:'care',value:b.value,stress:b.stress}}
 let c=chances(a,b),v=pRoll(a,'strike')*100,old=b.value;b.protected=false;
 if(v<c.break){a.broken++;if(relicSum(a,'rescue')&&!a.rescued){a.rescued=true;b.level=Math.max(0,b.level-1);b.value=Math.max(8,Math.floor(b.value*.38));b.stress=15;return {type:'rescued',value:b.value}}a.items.splice(a.items.indexOf(b),1);return {type:'broken',value:0}}
 let crit=v<c.break+c.crit,weak=!crit&&v<c.break+c.crit+c.weak,mult=crit?1.65:weak?1.09:1.30;b.level++;b.stress=clamp(b.stress+(crit?21:weak?8:16),0,100);b.value=Math.min(5000,Math.round(old*(mult+(relicSum(a,'gain')+(condition(a).gain||0))/100)+3+(crit?relicSum(a,'crit'):0)));a.bestItem=Math.max(a.bestItem,b.value);return {type:crit?'crit':weak?'weak':'normal',value:b.value,stress:b.stress,delta:b.value-old}
}
function pBrace(r,id){let a=r.pact.active,b=a?.items.find(v=>v.id===id);if(!a||a.phase!=='work'||!b||a.moves<1||b.protected||a.coins<8)return false;a.moves--;a.coins-=8;b.protected=true;b.stress=Math.max(0,b.stress-10);return true}
function pMarketValue(a,b){return Math.floor(b.value*(.86+(relicSum(a,'market')+(condition(a).market||0))/100))}
function patron(a){if(!a||a.day<2||a.day>PACT_DAYS)return null;let v=PATRONS[(a.day-2+hash(a.seed+':patron')%4)%4],kind=v.kind?hash(a.seed+':kind:'+a.day)%4:null,level=v.minLevel+(v===PATRONS[3]&&a.day>=8?1:0),minValue=18+a.day*3+(a.mode==='expert'?7:a.mode==='normal'?3:0);return {...v,kind,level,minValue,desc:'强化 ≥ '+level+' · 估价 ≥ '+minValue+(v.stress<100?' · 应力 ≤ '+v.stress:'')+(kind!==null?' · '+KIND_NAMES[kind]:'')}}
function pOrderQuote(a,b){let p=patron(a);if(!p||!b||a.phase!=='work'||a.patronDone||!a.items.includes(b)||b.level<p.level||b.value<p.minValue||b.stress>p.stress||p.kind!==null&&b.kind!==p.kind)return null;let regular=p.currency==='coins'?pMarketValue(a,b):b.value,bonus=Math.max(4,Math.floor(b.value*p.premium));return {currency:p.currency,amount:regular+bonus,bonus}}
function pOrder(r,id){let a=r.pact.active,b=a?.items.find(x=>x.id===id),q=pOrderQuote(a,b);if(!q)return null;a.items.splice(a.items.indexOf(b),1);a[q.currency]+=q.amount;a.patronDone=true;a.patronOrders++;return q}
function pFuseQuote(a,id,donorId){if(!a||a.phase!=='work'||a.day<4||a.moves<1||a.coins<6)return null;let b=a.items.find(v=>v.id===id);if(!b||b.level<1||b.level>=10)return null;let candidates=a.items.filter(v=>v.id!==id&&v.kind===b.kind&&v.level>=1&&v.level<10).sort((x,y)=>x.value-y.value||x.id-y.id),d=donorId===undefined?candidates[0]:candidates.find(v=>v.id===donorId);if(!d)return null;
 return {donor:d.id,level:Math.max(b.level,d.level)+1,kind:b.kind,value:Math.min(5000,Math.max(b.value,Math.floor((b.value+d.value)*.90))),stress:Math.min(100,Math.ceil(b.stress*.7+d.stress*.3+12)),cost:6}}
function pFuse(r,id,donor){let a=r.pact.active,q=pFuseQuote(a,id,donor);if(!q||!Number.isInteger(donor))return null;let b=a.items.find(x=>x.id===id);a.items=a.items.filter(x=>x.id!==donor);a.moves--;a.coins-=q.cost;b.level=q.level;b.value=q.value;b.stress=q.stress;b.protected=false;a.fusions++;a.bestItem=Math.max(a.bestItem,b.value);return q}
function pCash(r,id,mode){let a=r.pact.active,b=a?.items.find(v=>v.id===id);if(!a||a.phase!=='work'||!b||!['market','tribute'].includes(mode))return 0;a.items.splice(a.items.indexOf(b),1);let n=mode==='market'?pMarketValue(a,b):b.value;if(mode==='market')a.coins+=n;else a.tribute+=n;return n}
function pBuy(r){let a=r.pact.active;if(!a||a.phase!=='work'||a.items.length>=PACT_CAP||a.moves<=0)return false;let c=17+a.day*4;if(a.coins<c)return false;a.coins-=c;a.moves--;a.items.push(pBlank(a));return true}
function pPay(r,n){let a=r.pact.active;if(!a||a.phase!=='work'||!Number.isInteger(n)||n<1||a.coins<n)return false;a.coins-=n;a.tribute+=n;return true}
function relicChoices(a){let pool=RELICS.map(x=>x.id).filter(x=>!a.relics.includes(x));return range(Math.min(3,pool.length)).map(()=>pool.splice(Math.floor(pRoll(a,'relic')*pool.length),1)[0])}
function endPact(r,ok,trial=0){let p=r.pact,a=p.active;if(!a)return null;let score=a.day*1000+a.bestItem*2+a.coins+trial*20+a.lives*100-a.broken*15;if(ok){p.wins++;r.coins+=150+trial*2;r.rep+=4}p.best=Math.max(p.best,score);p.bestModes[a.mode]=Math.max(p.bestModes[a.mode]||0,score);p.bestDay=Math.max(p.bestDay,Math.min(PACT_DAYS+1,a.day));p.active=null;return {finished:true,ok,day:a.day,score,best:p.best,trial,broken:a.broken,patronOrders:a.patronOrders,fusions:a.fusions}}
function pEndDay(r){let a=r.pact.active;if(!a||a.phase!=='work')return null;let q=quota(a),ok=a.tribute>=q,short=Math.max(0,q-a.tribute);if(ok)a.coins+=Math.min(18,Math.floor((a.tribute-q)/4))+8;else{a.lives--;if(a.lives<=0)return endPact(r,false)}
 a.day++;a.tribute=0;a.patronDone=false;if(a.day===PACT_DAYS+1){a.phase='trial';a.moves=0;return {trial:true,ok,short,lives:a.lives}}
 supply(a);if([3,5,7,9,11].includes(a.day)&&a.relics.length<5){a.choices=relicChoices(a);if(a.choices.length)a.phase='choice'}
 return {day:a.day,ok,short,lives:a.lives,choice:a.phase==='choice'}}
function pChoose(r,id){let p=r.pact,a=p.active;if(!a||a.phase!=='choice'||!a.choices.includes(id)||a.relics.includes(id)||!RELIC[id])return false;a.relics.push(id);p.discover[id]=true;a.choices=[];a.phase='work';return true}
function pTrial(r,id){let a=r.pact.active,b=a?.items.find(v=>v.id===id);if(!a||a.phase!=='trial'||!b)return null;return {mode:'pact-test',serial:a.serial,item:b.id,seed:hash(a.seed+':guardian:'+b.id),tier:3,force:18+b.level*4+Math.floor(b.value/18),guard:20+b.level*2+relicSum(a,'armor')*18,grace:18+b.kind*5,used:false}}
function pSettle(r,t,score){let a=r.pact.active;if(!a||a.phase!=='trial'||!t||t.used||a.serial!==t.serial||!a.items.some(b=>b.id===t.item))return null;t.used=true;return endPact(r,score>=62,int(score,100))}
g.StarForge={clamp,int,hash,rng,pick,range,ORES,ALLOYS,COLORS,DISTRICTS,STATIONS,RECIPES,RECIPE,CONTRACTS,CONTRACT,CUSTOMERS,NAMES,HILTS,RUNES,TRAITS,statName,RELICS,RELIC,PACT_DAYS,PACT_CAP,PACT_MODES,CONDITIONS,condition,PATRONS,KIND_NAMES,patron,pOrderQuote,pOrder,pFuseQuote,pFuse,normalize,migrate,init,rank,cost,canStart,beginCraft,abandonCraft,stageToken,applyStage,buy,findItem,sell,salvage,qualifies,deliver,beginMine,settleMine,beginTrial,settleTrial,cleanItem,quota,chances,pHit,pBrace,pMarketValue,pCash,pBuy,pPay,pEndDay,pChoose,pTrial,pSettle,beginPact,endPact,relicSum};
})(typeof window!=='undefined'?window:globalThis);

/* 9.0 · four resource strategy worlds with finite, verifiable objectives. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,dist}=g.Frontier;
const {D,K,seq,shuffle,adjacent,graph,tree,pane,label,gridPos,cellAt}=g.Horizon;
function mst(edges,costs,n){let p=seq(n),f=x=>{while(p[x]!==x)x=p[x];return x},out=[];for(let j of seq(edges.length).sort((a,b)=>costs[a]-costs[b])){let [a,b]=edges[j],x=f(a),y=f(b);if(x!==y){p[x]=y;out.push(j)}}return out}
class Gridpower extends Game{
 constructor(api){super(api,'gridpower');this.loadSprites('grid-crystal','village-home');this.boot()}
 setup(i){this.w=[3,3,3,3,4,4][i];this.h=i<2?2:3;this.n=this.w*this.h;this.edges=graph(this.w,this.h);this.cost=this.edges.map(()=>2+Math.floor(this.random()*7)+this.diff);
  this.generators=i>=3?[0,this.n-1]:[0];this.demand=seq(this.n).map(j=>this.generators.includes(j)?0:1+Math.floor(this.random()*4));this.isolate=i>=4;this.closed=new Set();this.priority=new Map();
  let zone=seq(this.n).map(j=>this.generators.length===1?0:j%this.w<Math.ceil(this.w/2)?0:1),candidate=this.edges.map((e,j)=>zone[e[0]]===zone[e[1]]?j:-1).filter(j=>j>=0);let local=mst(candidate.map(j=>this.edges[j]),candidate.map(j=>this.cost[j]),this.n);this.solution=local.map(j=>candidate[j]);
  this.supply=seq(this.n).map(j=>{let z=this.generators.indexOf(j);return z<0?0:this.demand.reduce((a,d,k)=>a+(zone[k]===z?d:0),0)+(i>=4?[2,1,0][this.diff]:2)});
  if(i>=2)for(let j of shuffle(seq(this.edges.length).filter(j=>!this.solution.includes(j)),this.random).slice(0,[0,0,2,2,3,4][i]))this.closed.add(j);
  if(i>=5)for(let z=0;z<2;z++){let cells=shuffle(seq(this.n).filter(j=>this.demand[j]&&zone[j]===z),this.random);for(let j of cells.slice(0,2))this.priority.set(j,this.generators[z])}
  this.minCost=this.solution.reduce((a,j)=>a+this.cost[j],0);this.budget=this.minCost+[12,6,2][this.diff];this.selected=new Set();this.cursor=seq(this.edges.length).find(j=>!this.closed.has(j));this.moves=0;this.help=i>=5?'红叉线路禁建，两电站不能并网。A/B 优先住宅必须接指定电站。':i>=4?'两电站独立供电，不可并网；每个供电区需求不超过容量。':i>=2?'红叉线路已关闭，预算内连通所有供电区域。':'点线路开关 · 预算内连通供电区域 · 每区域发电量 ≥ 用电量';
 }
 pos(n){return {x:61+n%this.w*358/(this.w-1),y:190+Math.floor(n/this.w)*318/(this.h-1)}}
 get spent(){return [...this.selected].reduce((a,j)=>a+this.cost[j],0)}
 state(){let p=seq(this.n),find=x=>{while(p[x]!==x)x=p[x];return x};for(let j of this.selected){let [a,b]=this.edges[j],x=find(a),y=find(b);p[x]=y}let comp={};for(let j=0;j<this.n;j++){let root=find(j),v=comp[root]||(comp[root]={d:0,s:0,gens:[]});v.d+=this.demand[j];v.s+=this.supply[j];if(this.generators.includes(j))v.gens.push(j)}let powered=seq(this.n).map(j=>{let v=comp[find(j)];return v.s>0&&v.s>=v.d&&(!this.isolate||v.gens.length===1)&&(!this.priority.has(j)||v.gens.includes(this.priority.get(j)))});return {powered,homes:powered.filter((v,j)=>v&&this.demand[j]>0).length,homesNeed:this.n-this.generators.length,comp}}
 toggle(j){if(j<0||j>=this.edges.length)return;this.cursor=j;if(this.closed.has(j)){this.feedback('此线路已关闭，无法建设');return}if(this.selected.has(j))this.selected.delete(j);else if(this.spent+this.cost[j]<=this.budget)this.selected.add(j);else{this.feedback('资金不足，可拆除已有线路','hit');return}this.moves++;this.api.sfx?.('move')}
 submit(){let s=this.state(),ok=s.homes===s.homesNeed;this.finish(ok,s.homes/s.homesNeed,(this.budget-this.spent)*35+500,[['供电住宅',s.homes+'/'+s.homesNeed],['剩余预算',this.budget-this.spent]],'还有住宅未满足容量、独立供电或专属电站要求')}
 controls(){return btn('next','下一线路')+btn('toggle','建设 / 拆除',false,this.closed.has(this.cursor))+btn('submit','提交电网',true)}
 command(a){if(a==='next')this.cursor=(this.cursor+1)%this.edges.length;else if(a==='toggle')this.toggle(this.cursor);else if(a==='submit')this.submit()}
 touch(t,x,y){if(t!=='down')return;let nearest=this.edges.map(([a,b],j)=>{let p=this.pos(a),q=this.pos(b);return {j,d:dist({x,y},{x:(p.x+q.x)/2,y:(p.y+q.y)/2})}}).sort((a,b)=>a.d-b.d)[0];if(nearest.d<32)this.toggle(nearest.j);else if(y>546&&y<594)this.submit()}
 input(k,d){if(!d)return;if(k==='ArrowRight'||k==='ArrowDown')this.command('next');else if(k==='ArrowLeft'||k==='ArrowUp')this.cursor=(this.cursor+this.edges.length-1)%this.edges.length;else if(k===' ')this.command('toggle');else if(k==='Enter')this.submit()}
 stats(){let s=this.state();return [stat('供电',s.homes+'/'+s.homesNeed,s.homes/s.homesNeed,this.accent),stat('预算',this.budget-this.spent),stat('线路',this.selected.size)]}
 paint(c){pane(c,this.accent);let s=this.state();label(c,'已供电 '+s.homes+'/'+s.homesNeed,'预算 '+(this.budget-this.spent),this.accent);
  for(let [j,[a,b]] of this.edges.entries()){let p=this.pos(a),q=this.pos(b),sel=this.selected.has(j),cur=j===this.cursor,m={x:(p.x+q.x)/2,y:(p.y+q.y)/2};line(c,p.x,p.y,q.x,q.y,sel?'#81fac4':cur?'#f5dc9e':'#67748a',sel?6:cur?3:1.5);rect(c,m.x-17,m.y-14,34,28,7,sel?'#216b60':'#29374b',cur?'#fff3b5':'#8eab8c');txt(c,this.closed.has(j)?'×':this.cost[j],m.x,m.y,15,this.closed.has(j)?'#ffacaf':sel?'#ddffcf':'#eff5f1','center',800)}
  for(let j=0;j<this.n;j++){let p=this.pos(j),gen=this.supply[j]>0,on=s.powered[j];dot(c,p.x,p.y,29,gen?'#26594e':on?'#365b4c':'#283647',on?'#b3ffc1':'#7490a0',2);this.sprite(c,gen?'grid-crystal':'village-home',p.x,p.y-4,44,44);txt(c,(gen?'+':'-')+(gen?this.supply[j]:this.demand[j]),p.x,p.y+22,13,'#e7f6d7','center',800);if(gen||this.priority.has(j)){let v=gen?j:this.priority.get(j),name=v===this.generators[0]?'A':'B';dot(c,p.x+23,p.y-20,10,gen?'#e8c776':'#6a526f');txt(c,name,p.x+23,p.y-20,12,gen?'#273d39':'#fff2bf','center',800)}}
  rect(c,28,548,424,43,10,'#284754','#87c7b0');txt(c,this.isolate?'提交 · 双电站独立服务':'提交电网 · 点亮所有居民',240,569,17,'#d3fbe2','center')
 }
}
const WEATHER=['晴朗','微雪','暴风'],PACE=['稳行','疾行','扎营','搜集'];
function caravanTransition(day,food,energy,action,capFood,capEnergy,frost=0,frostLimit=Infinity){
 let weather=day.weather,cost=[2,3+weather,1,1][action],delta=[-2-weather,-4-weather,5,1][action],gain=[3,5,0,0][action]-((action<2)?weather:0);
 if(action===3)cost-=day.forage;if(food-cost<0||energy+delta<0)return null;
 let cold=Math.max(0,frost+(action<2?weather:action===2?-3:-1));if(cold>frostLimit)return null;return {food:clamp(food-cost,0,capFood),energy:clamp(energy+delta,0,capEnergy),dist:Math.max(0,gain),frost:cold}
}
function caravanBest(days,capFood,capEnergy,food,energy,frostLimit=Infinity,reserveFood=0,reserveEnergy=0){const memo=new Map();function dp(i,f,e,c){if(i===days.length)return {dist:f>=reserveFood&&e>=reserveEnergy?0:-10000,path:[],food:f,energy:e};let key=[i,f,e,c].join(',');if(memo.has(key))return memo.get(key);let best={dist:-10000,path:[],food:0,energy:0};for(let a of seq(4)){let z=caravanTransition(days[i],f,e,a,capFood,capEnergy,c,frostLimit);if(!z)continue;let next=dp(i+1,z.food,z.energy,Number.isFinite(frostLimit)?z.frost:0),v=z.dist+next.dist;if(next.dist>=0&&(v>best.dist||v===best.dist&&next.food+next.energy>best.food+best.energy))best={dist:v,path:[a,...next.path],food:next.food,energy:next.energy}}memo.set(key,best);return best}return dp(0,food,energy,0)}

class Convoy extends Game{
 constructor(api){super(api,'convoy');this.loadSprites('caravan-wagon','snow-reindeer');this.boot()}
 setup(i){this.limit=6+i;this.capFood=18+Math.floor(i/2);this.capEnergy=13;this.food=this.capFood-[0,1,2][this.diff];this.energy=12-this.diff;this.days=seq(this.limit).map(j=>({weather:j===0?0:Math.floor(this.random()*3),forage:3+Math.floor(this.random()*3)}));this.frostLimit=i>=2?[7,6,5][this.diff]:Infinity;this.frost=0;this.reserveFood=i>=5?2+this.diff:0;this.reserveEnergy=i>=5?2+this.diff:0;
  this.best=caravanBest(this.days,this.capFood,this.capEnergy,this.food,this.energy,this.frostLimit,this.reserveFood,this.reserveEnergy);
  this.need=Math.max(1,Math.floor(this.best.dist*[.75,.86,.96][this.diff]));this.dist=0;this.day=0;this.forecastOffset=0;this.waypoints=[];let f=this.food,e=this.energy,c=0,d=0,dates=i>=4?[Math.floor(this.limit/3),Math.floor(this.limit*2/3)]:i>=3?[Math.floor(this.limit/2)]:[];
  for(let j=0;j<this.best.path.length;j++){let z=caravanTransition(this.days[j],f,e,this.best.path[j],this.capFood,this.capEnergy,c,this.frostLimit);f=z.food;e=z.energy;c=z.frost;d+=z.dist;if(dates.includes(j+1)&&d>0)this.waypoints.push({day:j+1,dist:Math.max(1,d-(2-this.diff))})}
  this.help=i>=5?'暴风累积寒冷，扎营回暖；按期抵达路标，终点保留粮和体力。':i>=3?'寒冷上限 · 扎营回暖 · 期限前抵达沿途路标。':i>=2?'雪天赶路积累寒冷，扎营减少寒冷；观察行动预报。':'行动前查看天气与资源变化 · 保持口粮、体力非负 · 最后一天距离达标';
 }
 get data(){return this.days[this.day]}
 preview(a){return this.data&&caravanTransition(this.data,this.food,this.energy,a,this.capFood,this.capEnergy,this.frost,this.frostLimit)}
 execute(a){if(!this.data)return;let z=this.preview(a);if(!z){this.feedback('这项行动的资源不足','hit');return}this.food=z.food;this.energy=z.energy;this.frost=z.frost;this.dist+=z.dist;this.day++;this.forecastOffset=0;this.api.sfx?.('move');let missed=this.waypoints.find(q=>q.day===this.day&&this.dist<q.dist);if(missed){this.finish(false,this.dist/this.need,0,[['路标',this.dist+'/'+missed.dist]],'未能按期抵达路标');return}if(this.day>=this.limit){let ok=this.dist>=this.need&&this.food>=this.reserveFood&&this.energy>=this.reserveEnergy;this.finish(ok,this.dist/this.need,300+this.food*14+this.energy*20,[['路程',this.dist+'/'+this.need],['口粮',this.food],['体力',this.energy]],'行程结束前未抵达目的地')}}
 controls(){return PACE.map((x,j)=>btn('p'+j,x,j===0,!this.preview(j))).join('')+btn('forecast','预报 '+(this.forecastOffset?'+'+this.forecastOffset:'今'),false,this.day+3>=this.limit)}
 command(a){if(/^p[0-3]$/.test(a))this.execute(+a[1]);else if(a==='forecast')this.forecastOffset=this.day+this.forecastOffset+3<this.limit?this.forecastOffset+3:0}
 touch(t,x,y){if(t!=='down'||y<405||y>=565)return;let j=Math.floor((x-28)/214)+2*Math.floor((y-405)/80);if(j>=0&&j<4)this.execute(j)}
 input(k,d){if(d&&/^[1-4]$/.test(k))this.execute(+k-1)}
 stats(){return [stat('路程',this.dist+'/'+this.need,this.dist/this.need,this.accent),stat('口粮',this.food,this.food/this.capFood,'#f1d09c'),stat('体力',this.energy,this.energy/this.capEnergy,'#a5f1bf'),stat('天数',Math.min(this.day+1,this.limit)+'/'+this.limit),...(Number.isFinite(this.frostLimit)?[stat('寒冷',this.frost+'/'+this.frostLimit)]:[])]}
 paint(c){pane(c,this.accent);label(c,'霜原第 '+Math.min(this.day+1,this.limit)+' 天','路程 '+this.dist+'/'+this.need,this.accent);bar(c,29,137,422,9,this.dist/this.need,this.accent);
  let data=this.data;rect(c,27,159,426,159,16,'#253d56d8','#9dbbdc');this.sprite(c,'caravan-wagon',120,239,158,128);this.sprite(c,'snow-reindeer',245,235,100,122);txt(c,data?WEATHER[data.weather]:'旅程结束',351,195,20,'#e8f8ff','center');txt(c,'口粮 '+this.food,351,233,17,'#f6dba8','center');txt(c,'体力 '+this.energy,351,264,17,'#b4f4d0','center');if(Number.isFinite(this.frostLimit))txt(c,'寒冷 '+this.frost+'/'+this.frostLimit,351,290,15,'#b9deff','center');
  let w=this.waypoints.find(q=>q.day>this.day);txt(c,w?'第 '+w.day+' 天前 '+w.dist+' 路程':this.reserveFood?'终点粮≥'+this.reserveFood+' 力≥'+this.reserveEnergy:'未来三天',30,342,15,'#d2e6ff');for(let j=0;j<3;j++){let k=this.day+this.forecastOffset+j,d=this.days[k];if(!d)continue;rect(c,29+j*143,354,137,40,8,'#304761','#7c9bb9');txt(c,(k+1)+'日 · '+WEATHER[d.weather],97+j*143,366,13,'#f4f7ff','center');txt(c,'搜集 +'+d.forage,97+j*143,382,11,'#d2ebc2','center')}
  for(let a=0;a<4;a++){let x=28+a%2*214,y=405+Math.floor(a/2)*80,z=this.preview(a);rect(c,x,y,207,72,10,z?'#31495c':'#303d46',z?'#b0d3e5':'#666e77');txt(c,PACE[a],x+13,y+20,19,z?'#ecf6ff':'#8f9da7');txt(c,z?'行 '+z.dist+' · 粮 '+(z.food-this.food>=0?'+':'')+(z.food-this.food)+' · 力 '+(z.energy-this.energy>=0?'+':'')+(z.energy-this.energy)+(Number.isFinite(this.frostLimit)?' · 寒 '+(z.frost-this.frost):''):'资源或寒冷限制',x+13,y+50,12,'#bed4e5')}
 }
}
const SECT=['北天','东天','西天'],BODY=['晨星','流星雨','彗尾','极光','月环','星云','双星','小行星','暗星','尘带','红巨星'];
function obsCost(t,sector){return t.cost+(sector>=0&&sector!==t.sector?1:0)}
function obsQualified(events,mask,rules){let sectors=new Set(),long=false;for(let [j,t] of events.entries())if(mask&(1<<j)){sectors.add(t.sector);if((t.duration||1)>1)long=true}return sectors.size>=(rules.sectorGoal||0)&&(!rules.longRequired||long)}
function observatoryBest(events,limit,start,energy,mask=0,sector=-1,rules={}){
 let memo=new Map();function dp(t,e,m,s){if(t>=limit||e<=0)return {score:obsQualified(events,m,rules)?0:-10000,path:[]};let key=[t,e,m,s].join(',');if(memo.has(key))return memo.get(key);
 let v=dp(t+1,e,m,s),best={score:v.score,path:[-1,...v.path]};for(let j=0;j<events.length;j++){let x=events[j],cost=obsCost(x,s);let duration=x.duration||1;if(m&(1<<j)||t<x.start||t+duration-1>x.end||t+duration>limit||cost>e)continue;let q=dp(t+duration,e-cost,m|(1<<j),x.sector);if(q.score>=0&&x.value+q.score>best.score)best={score:x.value+q.score,path:[j,...q.path]}}memo.set(key,best);return best}return dp(start,energy,mask,sector)
}
class Observatory extends Game{
 constructor(api){super(api,'observatory');this.loadSprites('star-telescope','glowing-comet');this.boot()}
 setup(i){this.limit=7+i;this.energy=12+i-[0,1,2][this.diff];this.startEnergy=this.energy;this.events=seq(6+i).map(j=>{let start=Math.floor(j*this.limit/(6+i)*.85);return {name:BODY[j],start,end:Math.min(this.limit-1,start+1+Math.floor(this.random()*4)),sector:j<3?j:Math.floor(this.random()*3),cost:1+Math.floor(this.random()*3),value:3+Math.floor(this.random()*7),duration:i>=2&&(j%3===(i%3))?2:1}});for(let t of this.events)if(t.duration===2){t.end=Math.min(this.limit-1,Math.max(t.end,t.start+1));t.value+=3}
  this.rules={sectorGoal:i>=4?3:i>=3?2:0,longRequired:i>=5};this.best=observatoryBest(this.events,this.limit,0,this.energy,0,-1,this.rules);
  // Ensure required observations are available on every seed, with a public longer early window if needed.
  if(this.best.score<0){for(let j=0;j<3;j++){let t=this.events[j];t.start=0;t.end=Math.min(5,this.limit-1);t.cost=1}this.events[0].duration=2;this.best=observatoryBest(this.events,this.limit,0,this.energy,0,-1,this.rules)}
  this.need=Math.ceil(this.best.score*[.74,.86,.96][this.diff]);this.turn=0;this.mask=0;this.sector=-1;this.points=0;this.sel=0;this.offset=0;this.help=i>=5?'长曝须占连续2时段 · 三星区均须观测 · 至少一次长曝。':i>=3?'长曝占连续2时段 · 需覆盖指定数量的不同星区。':i>=2?'长曝占连续2时段，必须在观测窗口内完成。':'观测窗口内选择目标 · 换星区额外耗费电量 · 每回合观测或等待';
 }
 visible(j){let t=this.events[j];return !(this.mask&(1<<j))&&this.turn>=t.start&&this.turn+(t.duration||1)-1<=t.end&&this.turn+(t.duration||1)<=this.limit}
 cost(j){return obsCost(this.events[j],this.sector)}
 act(j){if(this.done)return;if(j>=0){if(!this.visible(j)||this.cost(j)>this.energy){this.feedback('天体不在窗口或能量不足','hit');return}let t=this.events[j];this.energy-=this.cost(j);this.mask|=1<<j;this.points+=t.value;this.sector=t.sector;this.burst(240,194,this.accent,16);this.api.sfx?.('collect')}this.turn+=j>=0?(this.events[j].duration||1):1;if(this.turn>=this.limit||this.energy===0){this.finish(this.points>=this.need&&obsQualified(this.events,this.mask,this.rules),this.points/this.need,300+this.points*12+this.energy*20,[['科学值',this.points+'/'+this.need],['剩余电量',this.energy]],'观测期结束，科学值或星区/长曝配额不足')}}
 controls(){return btn('prev','‹ 目标')+btn('observe','观测',true,!this.visible(this.sel)||this.cost(this.sel)>this.energy)+btn('next','目标 ›')+btn('wait','等待')}
 command(a){if(a==='next'||a==='prev'){this.sel=(this.sel+this.events.length+(a==='next'?1:-1))%this.events.length;this.offset=clamp(this.sel-2,0,Math.max(0,this.events.length-4))}else if(a==='observe')this.act(this.sel);else if(a==='wait')this.act(-1)}
 touch(t,x,y){if(t!=='down')return;if(y>=295&&y<535){let j=this.offset+Math.floor((y-295)/60);if(j<this.events.length){this.sel=j;this.feedback('已选 '+this.events[j].name)}}else if(y>=550&&y<595)this.command(x<260?'observe':'wait')}
 input(k,d){if(!d)return;if(k==='ArrowDown'||k==='ArrowRight')this.command('next');else if(k==='ArrowUp'||k==='ArrowLeft')this.command('prev');else if(k==='Enter'||k===' ')this.command('observe');else if(k==='w')this.command('wait')}
 stats(){return [stat('科学值',this.points+'/'+this.need,this.points/this.need,this.accent),stat('能量',this.energy,this.energy/this.startEnergy,'#c2f4d6'),stat('时段',Math.min(this.turn+1,this.limit)+'/'+this.limit),...(this.rules.sectorGoal?[stat('星区',new Set(this.events.filter((_,j)=>this.mask&(1<<j)).map(t=>t.sector)).size+'/'+this.rules.sectorGoal)]:[])]}
 paint(c){pane(c,this.accent);label(c,'观测值 '+this.points+'/'+this.need,'电量 '+this.energy,this.accent);bar(c,29,136,422,8,this.points/this.need,this.accent);
  rect(c,28,157,424,112,14,'#252d58','#a4a9e7');this.sprite(c,'star-telescope',108,216,122,105);this.sprite(c,'glowing-comet',245,201,102,82);txt(c,'星区',350,186,13,'#b4cee5','center');txt(c,this.sector<0?'未定位':SECT[this.sector],350,212,22,'#fff0c5','center');txt(c,this.rules.sectorGoal?'覆盖 '+new Set(this.events.filter((_,j)=>this.mask&(1<<j)).map(t=>t.sector)).size+'/'+this.rules.sectorGoal+(this.rules.longRequired?' · 长曝 '+(this.events.some((t,j)=>t.duration===2&&(this.mask&(1<<j)))?'✓':'未'):''):'时段 '+Math.min(this.turn+1,this.limit)+' / '+this.limit,350,241,13,'#dfe8fd','center');
  txt(c,'天体 · 窗口 · 电量 / 价值',32,282,14,'#bacdf3');txt(c,(this.offset+1)+'–'+Math.min(this.offset+4,this.events.length)+'/'+this.events.length,448,282,13,'#bacdf3','right');
  for(let a=0;a<4;a++){let j=this.offset+a,t=this.events[j];if(!t)continue;let y=295+a*60,on=this.visible(j),done=this.mask&(1<<j);rect(c,28,y,424,54,9,this.sel===j?'#48547b':done?'#293942':on?'#2d4857':'#26364a',this.sel===j?'#ffe7b4':on?'#a8d7b9':'#6b7a92',this.sel===j?2:1);txt(c,t.name,39,y+17,16,done?'#8faaa1':'#e5f2ff');txt(c,SECT[t.sector]+' · '+(t.start+1)+'–'+(t.end+1)+' · '+(t.duration===2?'长曝2':'1时段'),39,y+39,12,'#afd0e8');txt(c,done?'已观测':on?'可观测':this.turn<t.start?'未升起':'已落下',450,y+16,13,on?'#b5f5cb':'#c2c9d8','right');txt(c,'⚡ '+this.cost(j)+'    +'+t.value,450,y+38,14,'#f6e0ab','right')}
  rect(c,28,549,220,45,10,'#50698c','#a9b6de');txt(c,'观测选中天体',138,571,16,'#f1f5ff','center');rect(c,256,549,196,45,10,'#293e58','#7f9cc1');txt(c,'等待下一时段',354,571,15,'#d9e6fb','center')
 }
}
const TERRAIN=['草甸','树冠','溪水'],ANIMAL=['森鹿','灵鸟','水灵'],TONES=['#89c79a','#579e83','#77badf'],SPRITES=['habitat-deer','habitat-bird','habitat-otter'];
function habitatScore(board,terrain,n){let score=0;for(let p=0;p<board.length;p++){let a=board[p];if(a<0)continue;score+=a===terrain[p]?4:1;for(let d of [2,3]){let j=adjacent(p,d,n);if(j>=0&&board[j]>=0&&board[j]!==a)score++}}return score}
class Habitat extends Game{
 constructor(api){super(api,'habitat');this.loadSprites(...SPRITES);this.boot()}
 setup(i){this.w=i<3?4:5;this.terrain=shuffle(seq(this.w*this.w).map(j=>j%3),this.random);this.roster=[0,0,0];this.solution=Array(this.terrain.length).fill(-1);let order=shuffle(seq(this.terrain.length),this.random),count=[7,9,11,13,16,20][i];this.protected=new Set(i>=2?order.slice(-[0,0,1,2,3,3][i]):[]);let cells=order.filter(j=>!this.protected.has(j)).slice(0,count);this.migration=new Map();
  if(i>=3)for(let p of cells.slice(0,i-1))this.migration.set(p,(this.terrain[p]+1+Math.floor(this.random()*2))%3);
  for(let j of cells){let a=this.migration.has(j)?this.migration.get(j):this.terrain[j];this.solution[j]=a;this.roster[a]++}
  this.companionGoal=i>=4?this.companions(this.solution).map(v=>Math.max(0,v-(2-this.diff))):[0,0,0];
  let best=habitatScore(this.solution,this.terrain,this.w);this.need=Math.ceil(best*[.74,.86,.97][this.diff]);this.board=Array(this.terrain.length).fill(-1);this.sel=0;this.cursor=0;this.moves=0;this.help=i>=4?'保护地留空，旗格指定动物；每类异种相邻动物达到共生配额。':i>=3?'保护区留空；旗格须布置指定动物，不一定匹配原地形。':i>=2?'保护区留空；地形匹配与异种相邻获得和谐值。':'选择动物后点空地 · 地形匹配 +4，异种相邻 +1 · 全部动物布置后提交';
 }
 companions(board=this.board){let count=[0,0,0];for(let p of seq(board.length)){let a=board[p];if(a>=0&&seq(4).some(d=>{let q=adjacent(p,d,this.w);return q>=0&&board[q]>=0&&board[q]!==a}))count[a]++}return count}
 get counts(){let n=[0,0,0];for(let a of this.board)if(a>=0)n[a]++;return n}
 get placed(){return this.board.filter(a=>a>=0).length}
 get total(){return this.roster.reduce((a,b)=>a+b,0)}
 get scoreNow(){return habitatScore(this.board,this.terrain,this.w)}
 place(j){if(j<0||j>=this.board.length)return;this.cursor=j;if(this.protected.has(j)){this.feedback('保护区必须留空');return}if(this.board[j]>=0){this.sel=this.board[j];this.board[j]=-1;this.moves++;return}if(this.counts[this.sel]>=this.roster[this.sel]){this.feedback('这种动物已经全部布置');return}this.board[j]=this.sel;this.moves++;this.api.sfx?.('move')}
 submit(){let ok=this.placed===this.total&&this.scoreNow>=this.need&&[...this.migration].every(([p,a])=>this.board[p]===a)&&this.companions().every((v,j)=>v>=this.companionGoal[j]);this.finish(ok,Math.min(this.scoreNow/this.need,this.placed/this.total),this.scoreNow*9+200,[['和谐值',this.scoreNow+'/'+this.need],['已布置',this.placed+'/'+this.total]],'请达成和谐值、迁徙旗格与共生配额')}
 controls(){return ANIMAL.map((x,j)=>btn('a'+j,x+' '+(this.roster[j]-this.counts[j]),this.sel===j)).join('')+btn('submit','提交',true)}
 command(a){if(/^a[0-2]$/.test(a))this.sel=+a[1];else if(a==='submit')this.submit();else if(a==='place')this.place(this.cursor)}
 get size(){return 390/this.w}
 pos(n){return gridPos(n,this.w,45,161,this.size)}
 touch(t,x,y){if(t!=='down')return;let n=cellAt(x,y,this.w,this.w,45,161,this.size);if(n>=0)this.place(n);else if(y>=558&&y<599&&x>=30&&x<450)this.sel=Math.floor((x-30)/140)}
 input(k,d){if(!d)return;if(K.includes(k))this.cursor=g.Horizon.keyMove(this.cursor,k,this.w);else if(k==='Enter'||k===' ')this.place(this.cursor);else if(/^[1-3]$/.test(k))this.sel=+k-1}
 stats(){return [stat('和谐值',this.scoreNow+'/'+this.need,this.scoreNow/this.need,this.accent),stat('动物',this.placed+'/'+this.total),stat('选中',ANIMAL[this.sel]),...(this.level>=4?[stat('共生',this.companions().map((v,j)=>v+'/'+this.companionGoal[j]).join(' · '))]:[])]}
 paint(c){pane(c,this.accent);label(c,'和谐 '+this.scoreNow+'/'+this.need,'布置 '+this.placed+'/'+this.total,this.accent);bar(c,28,136,424,8,this.scoreNow/this.need,this.accent);let s=this.size;
  for(let j=0;j<this.board.length;j++){let p=this.pos(j),a=this.board[j],terr=this.terrain[j],on=a===terr;rect(c,p.x-s/2+2,p.y-s/2+2,s-4,s-4,8,TONES[terr]+'73',this.cursor===j?'#ffffbd':on?'#d0ffb6':'#7aa7a0',this.cursor===j?2:1);txt(c,TERRAIN[terr],p.x,p.y+s*.32,Math.min(13,s*.2),'#efffdc','center');if(a>=0){this.sprite(c,SPRITES[a],p.x,p.y-s*.08,s*.88,s*.78);if(!on)dot(c,p.x+s*.3,p.y-s*.29,5,'#ffe0a4')}if(this.protected.has(j)){rect(c,p.x-s*.38,p.y-15,s*.76,30,5,'#253e45','#afdbac');txt(c,'保护',p.x,p.y,13,'#d8f2bf','center')}if(this.migration.has(j)){let v=this.migration.get(j);rect(c,p.x-s*.45,p.y-s*.45,s*.9,17,4,'#554261','#f2d78d');txt(c,'旗 '+ANIMAL[v],p.x,p.y-s*.45+8,11,'#ffe5a7','center')}}
  for(let j=0;j<3;j++){let x=30+j*140;rect(c,x,558,135,40,9,this.sel===j?'#4e705e':'#284d4f',this.sel===j?'#f9edb0':'#8fbca0');this.sprite(c,SPRITES[j],x+23,578,37,37);txt(c,ANIMAL[j]+' '+(this.roster[j]-this.counts[j]),x+78,this.level>=4?570:578,15,'#e6fadd','center');if(this.level>=4)txt(c,'共生 '+this.companions()[j]+'/'+this.companionGoal[j],x+78,588,12,'#ffe1a8','center')}
 }
}
Object.assign(g.Horizon,{mst,caravanTransition,caravanBest,obsCost,observatoryBest,habitatScore});
Object.assign(g.ArcadeNew,{gridpower:Gridpower,convoy:Convoy,observatory:Observatory,habitat:Habitat});
})(window);

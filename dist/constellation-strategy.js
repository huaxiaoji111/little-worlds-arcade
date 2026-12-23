/* Four original, finite-horizon resource/scheduling strategy worlds. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,glyph}=g.Frontier;
const TONES=['#e8bd87','#a2e3c1','#a7c9ff','#cbb1ed'],ROOM=['晨曦','花庭','星窗','月阁'],GUEST=['晨羽旅客','森野旅客','观星旅客','月猫旅客'];
const needInn=[8,10,12,14,16,18];
class Inn extends Game{
 constructor(api){super(api,'inn');this.loadSprites('innkeeper','traveler','room-key');this.boot()}
 setup(i){
  this.need=needInn[i];this.total=this.need+2;this.turn=0;this.rooms=Array.from({length:4+(i>=2?1:0)+(i>=4?1:0)},(_,j)=>({type:j%4,until:0,guest:null,quiet:j%2===1,dirty:false}));
  this.cleaning=i>=2;this.cleanAP=0;this.cleanTokens=0;this.guests=[];this.guestPlan=[];let plan=this.rooms.map(a=>({...a}));for(let t=0;t<this.total;t++){let free=plan.map((a,j)=>a.until<=t?j:-1).filter(n=>n>=0);let picked=free[Math.floor(this.random()*free.length)];if(picked===undefined)throw Error('inn generation: no room');let stay=1+Math.floor(this.random()*[2,3,Math.min(4,plan.length)][this.diff]);let type=plan[picked].type,fee=8+stay*3+i,vip=i>=3&&t%3===1,quiet=i>=4&&t%3===2&&plan[picked].quiet;this.guests.push({id:t,type,stay,fee,vip,quiet,trait:ROOM[type],name:GUEST[type]});if(plan[picked].dirty)this.cleanTokens++;plan[picked].dirty=true;this.guestPlan.push(picked);plan[picked].until=t+stay}
  this.cleanTokens+=this.cleaning?[8,4,2][this.diff]+(i<4?6:0):0;this.cleanAP=this.diff===0?2:1;this.served=0;this.happy=0;this.gold=0;this.rating=0;this.rejected=0;this.sel=0;this.help=i>=4?'退房后需清洁 · 安静房限制 · 贵宾必须匹配偏好 · 观察下一位旅客':i>=3?'退房后需清洁 · 贵宾必须匹配偏好 · 每班清洁次数有限':i>=2?'退房后需清洁 · 先点脏房清洁，再点入住 · 每班清洁次数有限':'按旅客偏好安排空客房 · 每次安排或婉拒都会推进班次 · 观察退房时间';
 }
 get guest(){return this.guests[this.turn]}
 vacant(r){return r.until<=this.turn}
 open(r){return this.vacant(r)&&(!this.cleaning||!r.dirty)}
 clean(j){let r=this.rooms[j];if(!this.cleaning||!this.vacant(r)||!r.dirty||this.cleanAP<=0||this.cleanTokens<=0)return false;r.dirty=false;this.cleanAP--;this.cleanTokens--;this.feedback('清洁完成 · 剩余清洁 '+this.cleanTokens,'bank');return true}
 settle(room){
  let guest=this.guest;if(!guest)return;if(room===null){this.rejected++;this.rating=Math.max(0,this.rating-1);this.feedback('已婉拒旅客','move')}
  else{let r=this.rooms[room];if(!r||!this.open(r)){this.feedback(this.vacant(r)?'客房尚待清洁':'该房间仍有住客','hit');return}
   let match=r.type===guest.type;if(guest.vip&&!match||guest.quiet&&!r.quiet){this.feedback(guest.vip&&!match?'贵宾必须入住偏好房':'此旅客需要安静客房','hit');return}r.dirty=this.cleaning;r.until=this.turn+guest.stay;r.guest=guest.name;this.served++;this.happy+=+match;this.gold+=guest.fee+(match?4:0);this.rating+=match?3:1;this.burst(this.roomPos(room).x,this.roomPos(room).y,match?'#ffdf98':'#a5cfe5',10);this.feedback(match?'偏好匹配 · 好评 +3':'成功入住 · 普通评价 +1',match?'collect':'move')
  }
  this.turn++;this.cleanAP=this.diff===0?2:1;this.check();
 }
 get ratingGoal(){return Math.ceil(this.need*[1.6,2.2,2.9][this.diff])}
 check(){if(this.served>=this.need&&this.rating>=this.ratingGoal){this.finish(true,1,(this.gold+this.happy*18+(this.total-this.turn)*50),[['入住',this.served],['好评',this.happy],['营收',this.gold],['信誉',this.rating]])}
 else if(this.turn>=this.total||this.served+this.total-this.turn<this.need){this.finish(false,Math.min(this.served/this.need,this.rating/this.ratingGoal),0,[['入住',this.served],['信誉',this.rating]],'班次结束，入住或信誉目标未达成')}}
 roomPos(n){return{x:91+n%3*149,y:365+Math.floor(n/3)*106}}
 controls(){return btn('prev','‹ 客房')+btn('assign','安排选中房',true,!this.open(this.rooms[this.sel]))+btn('next','客房 ›')+btn('reject','婉拒')+(this.cleaning?btn('clean','清洁 '+this.cleanTokens,false,!this.vacant(this.rooms[this.sel])||!this.rooms[this.sel].dirty||!this.cleanAP||!this.cleanTokens):'')}
 command(a){if(a==='prev')this.sel=(this.sel+this.rooms.length-1)%this.rooms.length;else if(a==='next')this.sel=(this.sel+1)%this.rooms.length;else if(a==='assign')this.settle(this.sel);else if(a==='reject')this.settle(null);else if(a==='clean')this.clean(this.sel)}
 input(k,d){if(!d)return;if(/^[1-6]$/.test(k)&&+k<=this.rooms.length){this.sel=+k-1;if(!this.clean(this.sel))this.settle(this.sel)}else if(k==='ArrowLeft')this.command('prev');else if(k==='ArrowRight')this.command('next');else if(k===' '||k==='Enter')this.command('assign');else if(k==='x')this.command('reject')}
 touch(t,x,y){if(t!=='down')return;let i=this.rooms.findIndex((_,j)=>{let p=this.roomPos(j);return Math.abs(x-p.x)<68&&Math.abs(y-p.y)<50});if(i>=0){this.sel=i;if(!this.clean(i))this.settle(i)}else if(y>=548&&y<=600)this.settle(null)}
 stats(){return [stat('入住',this.served+'/'+this.need,this.served/this.need,this.accent),stat('信誉',this.rating+'/'+this.ratingGoal,this.rating/this.ratingGoal,'#a8e0c5'),stat('班次',Math.min(this.turn+1,this.total)+'/'+this.total),stat(this.cleaning?'清洁':'营收',this.cleaning?this.cleanTokens:this.gold)]}
 paint(c){rect(c,16,90,448,510,19,'#2a233392','#d8c29d66');txt(c,'旅馆班次 '+Math.min(this.turn+1,this.total)+' / '+this.total,27,113,16,this.accent);txt(c,'入住 '+this.served+'/'+this.need,450,113,16,'#f1e3d2','right');let q=this.guest;
  rect(c,25,138,430,161,15,'#192b3de8','#d5b78e');if(q){this.sprite(c,'innkeeper',78,214,98,120);this.sprite(c,'traveler',175,213,96,112);txt(c,q.name,239,162,18,'#f8e3c9');txt(c,'偏好 '+ROOM[q.type]+'房',239,195,18,TONES[q.type]);txt(c,'住期 '+q.stay+' 班 · '+q.fee+' 金币',239,229,15,'#d8e5eb');txt(c,(q.vip?'贵宾：必须匹配':q.quiet?'安静客房要求':'匹配偏好获得额外信誉'),239,257,12,'#bcd2dc');if(this.guests[this.turn+1])txt(c,'下一位：'+ROOM[this.guests[this.turn+1].type]+' · '+this.guests[this.turn+1].stay+' 班',239,280,12,'#e2c79e')}
  this.rooms.forEach((r,j)=>{let {x,y}=this.roomPos(j),free=this.open(r);rect(c,x-67,y-48,134,96,10,free?'#223b42ef':'#2b2d3fea',j===this.sel?'#fff0ac':free?TONES[r.type]:'#7a7c91',j===this.sel?2.5:1.2);if(free)this.sprite(c,'room-key',x-40,y-1,37,37);else dot(c,x-40,y-1,14,'#405065','#97a3b4');txt(c,(j+1)+' '+ROOM[r.type]+'房'+(r.quiet&&this.level>=4?' 静':''),x+9,y-15,13,TONES[r.type],'center');txt(c,free?'可入住':this.vacant(r)?'待清洁':(r.until-this.turn)+' 班后退房',x+9,y+12,12,free?'#b4efc9':'#bdc5d1','center')})
  rect(c,24,549,432,48,12,'#423844de','#c69c9c');txt(c,'婉拒当前旅客 · 信誉 -1',240,573,16,'#f8d6d7','center')
 }
}
// Three independent irrigation demands per day; completing the whole field yields its harvest value.
// A finite DP is used to calculate a provably attainable target, not to make player moves.
function irrigationMax(days,cap,stock,minReserve=2){
  const memo=new Map();function f(day,water){if(day===days.length)return water>=minReserve?0:-1e6;let k=day+':'+water;if(memo.has(k))return memo.get(k);
   const d=days[day],a=Math.min(cap,water+d.rain);let best=-1e6;for(let mask=0;mask<8;mask++){let cost=0,value=0;for(let i=0;i<3;i++)if(mask>>i&1){cost+=d.needs[i];value+=d.values[i]}if(cost<=a)best=Math.max(best,value+f(day+1,a-cost))}memo.set(k,best);return best}
  return f(0,stock)
}
function irrigationPlan(days,cap,water,reserve,quota){let memo=new Map();function solve(d,w,q){if(d===days.length)return {value:w>=reserve&&q.every(x=>x<=0)?0:-1e6,path:[]};let key=[d,w,...q].join(',');if(memo.has(key))return memo.get(key);let best={value:-1e6,path:[]},day=days[d];for(let m=0;m<8;m++){let cost=0,v=0,need=q.slice();for(let k=0;k<3;k++)if(m>>k&1){cost+=day.needs[k];v+=day.values[k];need[k]=Math.max(0,need[k]-1)}if(cost>w)continue;let r=solve(d+1,Math.min(cap,w-cost+(days[d+1]?.rain||0)),need);if(r.value+v>best.value)best={value:r.value+v,path:[m,...r.path]}}memo.set(key,best);return best}return solve(0,water,quota)}
class Aqueduct extends Game{
 constructor(api){super(api,'aqueduct');this.loadSprites('jade-valve','water-drop');this.boot()}
 setup(i){this.limit=5+i;this.cap=[22,20,18][this.diff]+Math.floor(i/2);this.reserve=3;this.initWater=8;this.days=Array.from({length:this.limit},(_,j)=>({rain:j%3===1?4+Math.floor(this.random()*3):10+Math.floor(this.random()*7),needs:Array.from({length:3},()=>3+Math.floor(this.random()*(3+Math.floor(i/3)))),values:Array.from({length:3},()=>2+Math.floor(this.random()*4))}));
  this.quota=[0,0,0].map(()=>i>=4?2:i>=2?1:0);this.plan=irrigationPlan(this.days,this.cap,Math.min(this.cap,this.initWater+this.days[0].rain),this.reserve,this.quota);this.maximum=this.plan.value;this.goalYield=Math.max(1,Math.ceil(this.maximum*[.79,.88,.96][this.diff]));this.day=0;this.water=Math.min(this.cap,this.initWater+this.days[0].rain);this.selected=[false,false,false];this.yield=0;this.crop=[0,0,0];this.help='选择需灌溉的整片田 · 提交日计划 · 次日降雨入库，保留至少 3 水量'+(i>=2?'；每种田至少收 '+this.quota[0]+' 次':'');
 }
 get data(){return this.days[this.day]}
 get spend(){return this.selected.reduce((n,v,j)=>n+(v?(this.data?.needs[j]||0):0),0)}
 toggle(i){if(i<0||i>2)return;if(this.selected[i])this.selected[i]=false;else if(this.spend+this.data.needs[i]<=this.water)this.selected[i]=true;else{this.feedback('可用水量不足','hit');return}this.api.sfx?.('move')}
 advance(){if(!this.data)return;let d=this.data,spent=this.spend;for(let i=0;i<3;i++)if(this.selected[i]){this.yield+=d.values[i];this.crop[i]++;this.burst(93+i*147,356,'#aae6c8',10)}this.water-=spent;this.day++;this.selected=[false,false,false];this.feedback('收获累计 '+this.yield+' · 剩余水量 '+this.water,'collect');
  if(this.day>=this.limit){let ok=this.yield>=this.goalYield&&this.water>=this.reserve&&this.crop.every((v,j)=>v>=this.quota[j]);this.finish(ok,Math.min(this.yield/this.goalYield,this.water/this.reserve),this.yield*12+this.water*20,[['收获',this.yield],['目标',this.goalYield],['水库储备',this.water]],'收获或最终水库储备不足');return}
  let rain=this.data.rain;this.water=Math.min(this.cap,this.water+rain)
 }
 controls(){return ['晨露田','青芽田','星果田'].map((n,i)=>btn('p'+i,(this.selected[i]?'✓ ':'')+n,this.selected[i])).join('')+btn('advance','提交日计划',true)}
 command(a){if(/^p[0-2]$/.test(a))this.toggle(+a[1]);if(a==='advance')this.advance()}
 input(k,d){if(!d)return;if(/^[1-3]$/.test(k))this.toggle(+k-1);else if(k==='Enter'||k===' ')this.advance()}
 touch(t,x,y){if(t!=='down')return;if(y>=259&&y<=477&&x>=20&&x<461)this.toggle(Math.floor((x-20)/147));else if(y>=538&&y<=596)this.advance()}
 stats(){return [stat('水库',this.water+'/'+this.cap,this.water/this.cap,this.accent),stat('收获',this.yield+'/'+this.goalYield,this.yield/this.goalYield,'#c1ecad'),stat('日程',Math.min(this.day+1,this.limit)+'/'+this.limit),stat('计划',this.spend)]}
 paint(c){rect(c,15,90,450,510,20,'#163e3c9c','#a2edde69');txt(c,'日程 '+Math.min(this.day+1,this.limit)+' / '+this.limit,27,113,16,this.accent);txt(c,'收获 '+this.yield+'/'+this.goalYield,450,113,16,'#edffce','right');rect(c,25,136,430,102,13,'#172d41e8','#9dddcf');this.sprite(c,'jade-valve',62,182,65,65);this.sprite(c,'water-drop',123,176,40,55);txt(c,'储水 '+this.water+' · 计划 '+this.spend,157,159,19,'#c8fafa');bar(c,157,180,279,13,(this.water-this.spend)/this.cap,this.accent);txt(c,'明日降雨 '+(this.days[this.day+1]?.rain??'结束')+' · 最终备水 '+this.reserve,157,214,13,'#b9d9df');
  const names=['晨露田','青芽田','星果田'];let d=this.data;for(let j=0;j<3;j++){let x=20+j*147,sel=this.selected[j];rect(c,x+3,258,141,217,12,sel?'#355b50e8':'#172d37e8',sel?'#d0f3b1':'#91c6bf',sel?2.6:1.1);txt(c,names[j]+(this.quota[j]?' '+this.crop[j]+'/'+this.quota[j]:''),x+73,280,14,TONES[j],'center');for(let k=0;k<Math.min(9,this.crop[j]+3);k++){let a=x+28+(k%3)*45,b=326+Math.floor(k/3)*30;line(c,a,b+12,a,b-5,'#8ac5a3',2);dot(c,a-5,b-3,6,'#9ddbaa');dot(c,a+5,b-5,6,TONES[j])}txt(c,'需水 '+(d?.needs[j]??'-'),x+73,407,17,'#aef1eb','center');txt(c,'收获 +'+(d?.values[j]??0),x+73,435,15,'#e5f4b6','center');txt(c,sel?'已安排':'点击灌溉',x+73,459,12,sel?'#c6f5ad':'#b7d9e8','center')}
  txt(c,'可用 '+(this.water-this.spend)+' 水 · 少灌一日可能换来更高价值收获',240,508,13,'#dcf0dc','center');rect(c,20,539,440,56,13,this.accent);txt(c,'提交日计划',240,567,19,'#12383d','center',800)
 }
}
const TYPES=['星矿','古械','森灵','月艺'],ITEMS=['星紫晶','机关鸟','青叶古印','琉璃月瓶'];
class Museum extends Game{
 constructor(api){super(api,'museum');this.loadSprites('museum-gem','museum-bird','room-key','star-node','trade-coins');this.boot()}
 setup(i){this.need=5+i;this.limit=this.need+2;this.turn=0;this.cash=this.need*[7,6,5][this.diff]+5;this.startCash=this.cash;this.rating=0;this.relics=[];this.halls=[{type:i%4,slots:Math.ceil((this.need+1)/2),items:[]},{type:(i+1)%4,slots:Math.ceil((this.need+1)/2),items:[]}];this.goalRating=this.need*([6,7,8][this.diff]);this.eraRules=i>=2;this.hallRules=i>=3;this.rareGoal=i>=5?3:i>=2?1:0;this.offers=Array.from({length:this.limit},(_,j)=>{let ideal=this.halls[j%2].type;return [{type:ideal,cost:4,base:6,id:j*3,era:0},{type:(ideal+1+Math.floor(this.random()*3))%4,cost:3,base:4+Math.floor(this.random()*2),id:j*3+1,era:1},{type:this.halls[(j+1)%2].type,cost:7+(i>=4&&j%3===0?2:0),base:7+Math.floor(this.random()*2),id:j*3+2,era:2,restored:i>=4&&j%3===0}].sort((a,b)=>((a.id*13+j)%7)-((b.id*13+j)%7))});this.sel=0;this.hall=0;this.help=i>=3?'每厅需古代与远古时代各一件 · 远古藏品额度 · 同主题、时代多样性加分':i>=2?'展览需古代与远古各一件 · 兼顾预算、时代与主题':'先选择藏品，再选择展厅入藏 · 同主题加分，相邻主题呼应再加分'}
 get choices(){return this.offers[this.turn]||[]}
 eraMask(h){return h.items.reduce((m,a)=>m|1<<a.era,0)}
 diversity(){let rare=this.relics.filter(a=>a.era===2).length,global=this.relics.reduce((m,a)=>m|1<<a.era,0);return !this.eraRules||(global&6)===6&&rare>=this.rareGoal&&(!this.hallRules||this.halls.every(h=>(this.eraMask(h)&6)===6))}
 synergy(card,h){let prev=h.items.at(-1);return card.base+(card.type===h.type?3:0)+(prev&&prev.type===card.type?2:0)+(this.eraRules&&!h.items.some(a=>a.era===card.era)?2:0)}
 get affordable(){return this.choices[this.sel]?.cost<=this.cash&&this.halls[this.hall].items.length<this.halls[this.hall].slots}
 place(hi){let h=this.halls[hi],card=this.choices[this.sel];if(!card||!h||h.items.length>=h.slots||card.cost>this.cash){this.feedback('展厅空间或预算不足','hit');return}let v=this.synergy(card,h);this.cash-=card.cost;this.rating+=v;h.items.push(card);this.relics.push(card);this.turn++;this.sel=0;this.burst(125+hi*230,441,TONES[card.type],16);this.feedback('展品入藏 · 评价 +'+v,'collect');this.check()}
 skip(){this.turn++;this.sel=0;this.feedback('等待下一批拍品');this.check()}
 check(){if(this.relics.length>=this.need&&this.rating>=this.goalRating&&this.diversity())this.finish(true,1,this.rating*7+this.cash*15,[['展品',this.relics.length],['展览评价',this.rating],['资金',this.cash]]);else if(this.turn>=this.limit||this.relics.length+this.limit-this.turn<this.need||this.halls.every(h=>h.items.length>=h.slots)||this.cash<3)this.finish(false,Math.min(this.relics.length/this.need,this.rating/this.goalRating),0,[['展品',this.relics.length],['评价',this.rating]],'展览期限或预算用尽')}
 controls(){return btn('select','选择下一藏品')+btn('hall0','入藏左厅',this.hall===0)+btn('hall1','入藏右厅',this.hall===1)+btn('skip','略过拍品')}
 command(a){if(a==='select')this.sel=(this.sel+1)%3;else if(a==='hall0'||a==='hall1'){this.hall=+a.at(-1);this.place(this.hall)}else if(a==='skip')this.skip()}
 touch(t,x,y){if(t!=='down')return;if(y>=166&&y<=358&&x>=20&&x<461){this.sel=Math.floor((x-20)/147);this.api.sfx?.('move')}else if(y>=383&&y<=548){this.hall=x<240?0:1;this.place(this.hall)}else if(y>=554&&y<=596)this.skip()}
 input(k,d){if(!d)return;if(/^[1-3]$/.test(k))this.sel=+k-1;else if(k==='ArrowLeft')this.hall=0;else if(k==='ArrowRight')this.hall=1;else if(k===' '||k==='Enter')this.place(this.hall);else if(k==='x')this.skip()}
 stats(){return [stat('展品',this.relics.length+'/'+this.need,this.relics.length/this.need,this.accent),stat('评价',this.rating+'/'+this.goalRating,this.rating/this.goalRating,'#b0e8c1'),stat('资金',this.cash),stat('拍品批次',Math.min(this.turn+1,this.limit)+'/'+this.limit)]}
 item(c,item,x,y,w,h){let id=['museum-gem','museum-bird','room-key','star-node'][item.type];if(!this.sprite(c,id,x,y,w,h))glyph(c,item.type,x,y,22,TONES[item.type])}
 paint(c){rect(c,15,90,450,510,20,'#241e399d','#c8b9e66a');this.sprite(c,'trade-coins',47,114,35,35);txt(c,'资金 '+this.cash,66,114,16,'#ffdf9c');txt(c,'评价 '+this.rating+'/'+this.goalRating,450,114,17,this.accent,'right');txt(c,'拍品 '+Math.min(this.turn+1,this.limit)+' / '+this.limit+(this.eraRules?' · 远古 '+this.relics.filter(a=>a.era===2).length+'/'+this.rareGoal:' · 选择展品'),26,144,14,'#d9d7ed');
  this.choices.forEach((a,j)=>{let x=20+j*147;rect(c,x+3,166,141,191,11,j===this.sel?'#584b71eb':'#202c3def',j===this.sel?'#f9dfa5':'#9a99c0',j===this.sel?2.7:1);this.item(c,a,x+73,217,82,83);txt(c,ITEMS[a.type],x+73,268,15,TONES[a.type],'center');txt(c,TYPES[a.type]+' · '+a.cost+' 金币',x+73,297,12,this.cash>=a.cost?'#eed5a8':'#ff9896','center');txt(c,this.eraRules?['近代','古代','远古'][a.era]+(a.restored?' 修复':'')+' · '+a.base:'基础评价 '+a.base,x+73,328,12,'#e1e4f1','center')});
  this.halls.forEach((h,j)=>{let x=23+j*220;rect(c,x,383,214,166,13,'#182e3de8',j===this.hall?'#f2e1bb':TONES[h.type],j===this.hall?2:1);txt(c,(j?'右厅':'左厅')+' · '+TYPES[h.type],x+107,402,15,TONES[h.type],'center');for(let k=0;k<h.slots;k++){let xx=x+23+k*34,yy=452;dot(c,xx,yy,15,'#384858','#71829a');if(h.items[k])this.item(c,h.items[k],xx,yy,31,35)}let v=this.choices[this.sel];txt(c,h.items.length+'/'+h.slots+'  入藏 '+(v?'+'+this.synergy(v,h):'—'),x+107,510,13,'#e6d9ec','center');if(this.eraRules)txt(c,'古 '+((this.eraMask(h)&2)?'✓':'·')+' 远 '+((this.eraMask(h)&4)?'✓':'·'),x+107,535,12,'#f8daad','center')});
  rect(c,24,555,432,40,9,'#493b54d5','#b69bbc');txt(c,'略过本轮拍品',240,575,15,'#e9daed','center')
 }
}
const GOODS=['月盐','珊瑚绢','晶果'],GC=['#b7e4f8','#f3a7bb','#f1c788'];
class Market extends Game {
 constructor(api){super(api,'market');this.loadSprites('merchant','trade-coins','water-drop','loom-shuttle','museum-gem');this.boot()}
 setup(i){this.limit=8+i*2;this.cash=80;this.startCash=this.cash;this.goalProfit=35+i*15;this.cap=7+(this.diff===0?2:0);this.maxAP=this.diff===0?5:4;this.ap=this.maxAP;this.day=0;this.inv=[0,0,0];this.lots=[[],[],[]];this.contracts=[];this.contractDone=new Set();this.spoiled=0;this.carryPaid=0;this.orders=0;this.fees=this.diff===2?1:0;
  // Price waves have different phases and amplitudes. Tomorrow's values are part of the UI.
  this.prices=Array.from({length:this.limit},(_,j)=>Array.from({length:3},(_,k)=>{let wave=(j+k*2+i)%6, v=[4,6,15,20,12,7][wave]+k*2+(i>=3?2:0);return v+Math.floor(this.random()*3)}));if(i>=2)for(let d=3;d<this.limit-1;d+=i>=4?4:5){let k=[0,1,2].sort((a,b)=>this.prices[d-1][a]-this.prices[d-1][b])[0];this.contracts.push({day:d,k,qty:i>=5?3:i>=4?2:1,pay:this.prices[d][k]+10+i})}this.sel=0;this.help=i>=4?'按期交商单 · 晶果两天后腐坏 · 超额库存需仓租 · 盈利也要达标':i>=3?'按期交商单 · 晶果两天后腐坏 · 看价格预报':'低买高卖 · 后期必须按期完成商单 · 最后一日自动清仓';
 }
 get contract(){return this.contracts.find(c=>!this.contractDone.has(c.day)&&c.day>=this.day)}
 fulfill(){let c=this.contract;if(!c||c.day!==this.day||this.lots[c.k].filter(d=>d<this.day).length<c.qty||!this.ap){this.feedback('商单要求到期日、前一日备货及行动点');return}this.inv[c.k]-=c.qty;this.lots[c.k].splice(0,c.qty);this.cash+=c.qty*c.pay;this.ap--;this.contractDone.add(c.day);this.feedback('商单交付 · '+c.qty*c.pay+' 金币','bank')}
 get price(){return this.prices[this.day]||this.prices.at(-1)}
 get total(){return this.inv.reduce((a,b)=>a+b,0)}
 get wealth(){return this.cash+this.inv.reduce((a,b,j)=>a+b*Math.max(0,this.price[j]-this.fees),0)}
 trade(k,sign){if(k<0||k>2||this.ap<=0)return;let p=this.price[k];if(sign>0){if(this.total>=this.cap||this.cash<p){this.feedback('库存或资金不足','hit');return}this.cash-=p;this.inv[k]++;this.lots[k].push(this.day)}else{if(!this.inv[k])return;this.inv[k]--;this.lots[k].shift();this.cash+=p-this.fees}this.ap--;this.orders++;this.sel=k;this.feedback((sign>0?'买入 ':'卖出 ')+GOODS[k],'bank')}
 advance(){let c=this.contract;if(c&&c.day===this.day&&!this.contractDone.has(c.day)){this.finish(false,Math.min(1,this.contractDone.size/this.contracts.length),0,[['商单',this.contractDone.size+'/'+this.contracts.length]],'商单逾期 · 交付计划失败');return}if(this.day===this.limit-1){let final=this.wealth;let profit=final-this.startCash;this.inv=[0,0,0];this.cash=final;this.finish(profit>=this.goalProfit&&this.contractDone.size===this.contracts.length,Math.max(0,profit)/this.goalProfit,Math.max(0,profit)*4+(this.limit-this.day)*10,[['最终资金',final],['利润',profit],['交易笔数',this.orders]],'贸易期结束，利润尚未达标');return}if(this.level>=4){let rent=Math.max(0,this.total-3);this.cash=Math.max(0,this.cash-rent);this.carryPaid+=rent}this.day++;if(this.level>=3){let count=this.lots[2].filter(day=>this.day-day>=2).length;this.lots[2]=this.lots[2].filter(day=>this.day-day<2);this.inv[2]-=count;this.spoiled+=count}this.ap=this.maxAP;this.feedback('新一日开市','move')}
 controls(){return btn('choose','品类 '+(this.sel+1))+btn('buy','买入',true,this.ap===0||this.total>=this.cap||this.cash<this.price[this.sel])+btn('sell','卖出',false,this.ap===0||!this.inv[this.sel])+(this.contracts.length?btn('contract','交商单',true,!this.contract||this.contract.day!==this.day||this.lots[this.contract.k].filter(d=>d<this.day).length<this.contract.qty||!this.ap):'')+btn('advance',this.day===this.limit-1?'结算盈利':'下一日')}
 command(a){if(a==='choose')this.sel=(this.sel+1)%3;else if(a==='buy')this.trade(this.sel,1);else if(a==='sell')this.trade(this.sel,-1);else if(a==='advance')this.advance();else if(a==='contract')this.fulfill()}
 touch(t,x,y){if(t!=='down')return;if(y>=199&&y<=504&&x>=20&&x<460){let j=Math.floor((x-20)/147);this.sel=j;if(y>=382&&y<440)this.trade(j,1);else if(y>=445&&y<=504)this.trade(j,-1)}else if(y>=537&&y<=599)this.advance()}
 input(k,d){if(!d)return;if(/^[1-3]$/.test(k))this.sel=+k-1;else if(k==='ArrowUp'||k==='b')this.trade(this.sel,1);else if(k==='ArrowDown'||k==='s')this.trade(this.sel,-1);else if(k==='Enter'||k===' ')this.advance()}
 stats(){return [stat('资金',this.cash),stat('净值',this.wealth),stat('利润',this.wealth-this.startCash+'/'+this.goalProfit,(this.wealth-this.startCash)/this.goalProfit,this.accent),stat('日程',this.day+1+'/'+this.limit),stat(this.contracts.length?'商单':'交易',this.contracts.length?this.contractDone.size+'/'+this.contracts.length:this.ap+'/'+this.maxAP)]}
 paint(c){rect(c,15,90,450,510,19,'#2e253294','#deb6a977');this.sprite(c,'merchant',61,153,80,93);this.sprite(c,'trade-coins',128,135,45,40);txt(c,'现金 '+this.cash,155,117,20,'#f9dda3');txt(c,'净值 '+this.wealth,155,148,16,'#dbeedc');txt(c,'利润目标 +'+this.goalProfit,450,118,15,this.accent,'right');txt(c,'库存 '+this.total+'/'+this.cap+' · '+this.ap+' 次交易',450,167,14,'#d2e4e6','right');
  for(let j=0;j<3;j++){let x=20+j*147,p=this.price[j],next=this.prices[this.day+1]?.[j];rect(c,x+3,199,141,305,12,'#202d3deb',j===this.sel?'#ffddaa':'#8a9bb3',j===this.sel?2:1);this.sprite(c,['water-drop','loom-shuttle','museum-gem'][j],x+73,247,75,75);txt(c,GOODS[j],x+73,293,15,GC[j],'center');txt(c,'现价 '+p,x+73,317,18,'#ffdfae','center');txt(c,next===undefined?'今日清仓':'明日 '+next+(next>p?' ↑':next<p?' ↓':' —'),x+73,339,13,next>p?'#a8efc7':next<p?'#f4b6aa':'#d9e2eb','center');let later=this.prices[this.day+2]?.[j];txt(c,later===undefined?'—':'后日 '+later,x+73,358,12,'#c8d5e8','center');
   txt(c,'库存 '+this.inv[j]+(j===2&&this.level>=3?' · 两日保鲜':''),x+73,374,11,'#e0e7ec','center');for(const [y,label,col] of [[387,'买入 '+p,'#3e6a59'],[449,'卖出 '+(p-this.fees),'#525075']]){rect(c,x+10,y,127,48,9,col,'#a4b9b2');txt(c,label,x+73,y+24,15,'#f4f3e9','center')}}
  if(this.contract){let q=this.contract;rect(c,21,508,438,27,7,'#242a43');txt(c,'第 '+(q.day+1)+' 日交单 · 提前备 '+GOODS[q.k]+' ×'+q.qty+' · 单价 '+q.pay,240,521,14,'#ffe8a4','center')}rect(c,21,540,438,55,12,this.accent);txt(c,(this.day===this.limit-1?'结算利润':'下一日')+' · '+(this.day+1)+' / '+this.limit,240,568,17,'#3b2539','center',800)
 }
}
Object.assign(g.ArcadeNew,{inn:Inn,aqueduct:Aqueduct,museum:Museum,market:Market});g.ConstellationStrategy={irrigationMax};
})(typeof window==='undefined'?globalThis:window);

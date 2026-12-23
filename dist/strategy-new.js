/* Little Worlds Ultimate • original offline bakery & woodland expeditions */
(function(g){
'use strict';
const W=480,H=680,TAU=Math.PI*2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function rr(c,x,y,w,h,r,fill,stroke=null,line=1){const s=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+s,y);c.arcTo(x+w,y,x+w,y+h,s);c.arcTo(x+w,y+h,x,y+h,s);c.arcTo(x,y+h,x,y,s);c.arcTo(x,y,x+w,y,s);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}}
function ell(c,x,y,a,b,fill,stroke=null,line=1){c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}}
function line(c,x,y,a,b,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function T(c,s,x,y,size=17,col='#fff',weight=600,align='left'){c.font=(Math.round(Number(weight)/100)*100||600)+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)}
function gradient(c,x,y,a,b,stops){const gr=c.createLinearGradient(x,y,a,b);stops.forEach(([n,col])=>gr.addColorStop(n,col));return gr}
function shadow(c,fn,col,blur=12){c.save();c.shadowColor=col;c.shadowBlur=blur;fn();c.restore()}
function rectHit(p,x,y,w,h){return p[0]>=x&&p[0]<=x+w&&p[1]>=y&&p[1]<=y+h}
function bar(c,x,y,w,h,v,col,bg='#ffffff15'){rr(c,x,y,w,h,h/2,bg);if(v>0)rr(c,x,y,w*clamp(v,0,1),h,h/2,col)}
function art(c,img,alpha=.16){if(img&&img.complete&&img.naturalWidth>0){const s=Math.max(W/img.naturalWidth,H/img.naturalHeight);c.save();c.globalAlpha=alpha;c.drawImage(img,(W-img.naturalWidth*s)/2,(H-img.naturalHeight*s)/2,img.naturalWidth*s,img.naturalHeight*s);c.restore()}}
function image(name){if(typeof Image==='undefined')return null;const i=new Image();i.src=(g.ARCADE_IMAGES&&g.ARCADE_IMAGES[name])||name+'.webp';return i}
const pick=a=>a[Math.floor(Math.random()*a.length)];
const diff=api=>['casual','expert'].includes(api&&api.difficulty)?api.difficulty:'normal';
const BAKERY_DIFFICULTY={
 casual:{time:115,patience:43,complexAt:36,bake:.90,golden:3.2,burn:9,fresh:16,rate:.22},
 normal:{time:100,patience:36,complexAt:25,bake:1,golden:2.15,burn:7,fresh:12,rate:.34},
 expert:{time:90,patience:29,complexAt:12,bake:1.08,golden:1.4,burn:5.5,fresh:8,rate:.48}
};
const CUSTOMER={
 regular:{label:'普通',color:'#e5b9c5'},rush:{label:'赶时间',color:'#ffcf91'},
 picky:{label:'火候达人',color:'#bce7bd'},vip:{label:'贵宾 ×1.5',color:'#ffe49b'},group:{label:'团购 ×2',color:'#bbd9ff'},critic:{label:'美食评鉴',color:'#d8bdf9'}
};
const add=(fn)=>{try{fn()}catch(e){}};
class Confetti{
 constructor(){this.p=[]}
 burst(x,y,col,n=12){for(let i=0;i<n;i++)this.p.push({x,y,vx:(Math.random()-.5)*140,vy:-30-Math.random()*85,a:Math.random()*TAU,life:.5+Math.random()*.38,col});if(this.p.length>100)this.p.splice(0,this.p.length-100)}
 update(dt){for(const p of this.p){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=130*dt;p.life-=dt;p.a+=dt*6}this.p=this.p.filter(p=>p.life>0)}
 draw(c){for(const p of this.p){c.save();c.globalAlpha=clamp(p.life*2,0,1);c.translate(p.x,p.y);c.rotate(p.a);rr(c,-3,-3,6,6,2,p.col);c.restore()}}
}
const ING=[
 {name:'小麦',short:'麦',color:'#f2be73',v:'#ab713b'},
 {name:'红豆',short:'豆',color:'#e594a0',v:'#98505b'},
 {name:'草莓',short:'莓',color:'#ff8d89',v:'#aa3d57'},
 {name:'蜂蜜',short:'蜜',color:'#ffce67',v:'#a96624'},
 {name:'奶油',short:'奶',color:'#faf1d6',v:'#cabd9b'},
 {name:'巧克力',short:'巧',color:'#c98b72',v:'#7f5046'},
 {name:'抹茶',short:'茶',color:'#b5d294',v:'#769864'}
];
const RECIPES=[
 {name:'红豆月兔',ing:[0,1],kind:'bunny',color:'#edb8ae',time:2.8},
 {name:'草莓云朵',ing:[0,2],kind:'cloud',color:'#efa1b4',time:2.6},
 {name:'金蜜吐司',ing:[0,3],kind:'toast',color:'#f6ce90',time:2.7},
 {name:'奶油星星',ing:[0,4],kind:'star',color:'#fbdda4',time:2.8},
 {name:'草莓奶油卷',ing:[0,2,4],kind:'roll',color:'#ffc1ca',time:3.3},
 {name:'蜂蜜红豆饼',ing:[0,1,3],kind:'pie',color:'#f5b980',time:3.4},
 {name:'奶油蜜糖塔',ing:[0,3,4],kind:'pie',color:'#fbe4a6',time:3.2},
 {name:'奶油红豆堡',ing:[0,1,4],kind:'bunny',color:'#f0c6b7',time:3.3},
 {name:'蜜莓花篮',ing:[0,2,3],kind:'roll',color:'#fcc4a4',time:3.5},
 {name:'可可小熊',ing:[0,5],kind:'bunny',color:'#bc8b76',time:2.8},
 {name:'抹茶星饼',ing:[0,6],kind:'star',color:'#c0d89b',time:2.7},
 {name:'莓莓可可卷',ing:[0,2,5],kind:'roll',color:'#c9989d',time:3.3},
 {name:'红豆抹茶包',ing:[0,1,6],kind:'bunny',color:'#b1c9a0',time:3.3},
 {name:'巧克力红豆塔',ing:[0,1,5],kind:'pie',color:'#b58b7f',time:3.4},
 {name:'抹茶草莓卷',ing:[0,2,6],kind:'roll',color:'#a7cc99',time:3.5},
 {name:'金蜜巧克力饼',ing:[0,3,5],kind:'pie',color:'#ba936a',time:3.4},
 {name:'蜂蜜抹茶塔',ing:[0,3,6],kind:'pie',color:'#d1d4a0',time:3.2},
 {name:'可可奶油卷',ing:[0,4,5],kind:'roll',color:'#cfa58e',time:3.4},
 {name:'抹茶奶油星',ing:[0,4,6],kind:'star',color:'#d8e6b4',time:3.3},
 {name:'双味茶可可',ing:[0,5,6],kind:'toast',color:'#bea99d',time:3.6},
 {name:'草莓红豆塔',ing:[0,1,2],kind:'pie',color:'#f4abb9',time:3.4}
];
function drawIngredient(c,k,x,y,s=1){let pal=ING[k];c.save();c.translate(x,y);c.scale(s,s);
 if(k===0){rr(c,-16,-19,32,37,7,'#e3ac70','#8c552d',1.5);rr(c,-17,-17,34,10,4,'#d78a51');rr(c,-12,-4,24,15,5,'#f8e7bb');line(c,-3,-1,-3,7,'#966036',1.6);for(let j=0;j<3;j++){ell(c,-6-j*.8,2+j*1.8,3.7,2,'#b48441');ell(c,.5+j*.8,2+j*1.8,3.7,2,'#b48441')}}
 if(k===1){for(let i=0;i<4;i++){c.save();c.translate(-11+i*7,3-(i%2)*12);c.rotate(i*.4-.5);ell(c,0,0,7,11,'#9b4358','#6e2d43',1);ell(c,-2,-3,2.4,5,'#e595a1');c.restore()}}
 if(k===2){c.beginPath();c.moveTo(0,21);c.bezierCurveTo(-20,8,-23,-7,-13,-14);c.bezierCurveTo(-7,-20,-1,-16,0,-12);c.bezierCurveTo(7,-21,21,-14,19,-2);c.bezierCurveTo(18,8,8,20,0,21);c.fillStyle='#e85465';c.fill();c.strokeStyle='#9c3651';c.lineWidth=1.5;c.stroke();for(let i=0;i<5;i++){ell(c,-10+i*5,3+Math.sin(i*2)*8,1.2,2.1,'#fff3b0')}c.fillStyle='#6d9b67';c.beginPath();c.moveTo(0,-10);c.lineTo(-12,-17);c.lineTo(-3,-17);c.lineTo(1,-23);c.lineTo(5,-16);c.lineTo(13,-20);c.lineTo(9,-10);c.closePath();c.fill()}
 if(k===3){rr(c,-15,-15,30,33,9,'#e7a844','#9d602e',1.5);rr(c,-14,-20,28,8,3,'#78533f');rr(c,-10,-10,20,18,5,'#f9d89b');T(c,'蜜',0,-1,13,'#7f4f24',800,'center');ell(c,0,12,7,2,'#e28c2c')}
 if(k===4){rr(c,-15,-5,30,24,4,'#fff0ca','#bba988',1.5);c.beginPath();c.moveTo(-14,-5);c.quadraticCurveTo(-5,-19,4,-12);c.quadraticCurveTo(11,-23,14,-5);c.closePath();c.fillStyle='#fff9ed';c.fill();line(c,-9,5,9,5,'#e6cfa5',1.2);line(c,-9,10,9,10,'#e6cfa5',1.2)}
 if(k===5){rr(c,-17,-19,34,38,4,'#6f453b','#492c2a',2);for(let j=0;j<6;j++){let x=-13+(j%2)*14,y=-15+Math.floor(j/2)*11;rr(c,x,y,11,9,2,'#a97661','#56372f',.7)}}
 if(k===6){ell(c,0,9,19,10,'#b5c888','#6a9360',1.3);ell(c,0,4,16,8,'#7da356');for(let j=0;j<6;j++){c.save();c.translate(Math.sin(j*2)*12,-5+Math.cos(j)*4);c.rotate(j*.7);ell(c,0,0,3,11,'#b0ce86','#688b4a',1);c.restore()}rr(c,-19,-5,38,23,9,'#67946a','#b9d6a7',1.5);T(c,'茶',0,7,13,'#edf6cb',850,'center')}
 c.restore();
}
function drawAnimal(c,k,x,y,s=1){const colors=['#eecdb5','#c9c5de','#d8a780','#f3d9c0','#a6c0b2'],col=colors[k%colors.length];c.save();c.translate(x,y);c.scale(s,s);
 if(k%3===0){ell(c,-13,-19,7,21,col,'#5a463d',1.5);ell(c,13,-19,7,21,col,'#5a463d',1.5);ell(c,-13,-19,3.2,13,'#d78d98');ell(c,13,-19,3.2,13,'#d78d98')}
 else if(k%3===1){ell(c,-19,-16,10,10,col,'#5a463d',1.5);ell(c,19,-16,10,10,col,'#5a463d',1.5);ell(c,-19,-16,5,5,'#d98c8c');ell(c,19,-16,5,5,'#d98c8c')}
 else{c.fillStyle=col;c.strokeStyle='#695147';c.lineWidth=1.7;c.beginPath();c.moveTo(-22,-10);c.lineTo(-22,-37);c.lineTo(-3,-23);c.lineTo(8,-23);c.lineTo(23,-37);c.lineTo(23,-9);c.closePath();c.fill();c.stroke()}
 ell(c,0,3,29,24,col,'#5a463d',1.5);ell(c,0,11,14,9,'#fff5df');ell(c,-11,0,2.8,4,'#402f32');ell(c,11,0,2.8,4,'#402f32');ell(c,-19,9,5.5,2.8,'#e99999');ell(c,19,9,5.5,2.8,'#e99999');ell(c,0,7,3,2.4,'#a46861');line(c,-3,12,0,10,'#7d4a45',1.5);line(c,0,10,3,12,'#7d4a45',1.5);c.restore();
}
function bread(c,r,x,y,s=1,burnt=false){c.save();c.translate(x,y);c.scale(s,s);let dark=burnt?'#46302c':'#a96034',light=burnt?'#6f4640':r.color,mid=burnt?'#8d5c47':'#e8b16b';
 ell(c,0,28,43,10,'#100d12a0');
 if(r.kind==='bunny'){ell(c,-15,-17,9,28,mid,dark,2);ell(c,15,-17,9,28,mid,dark,2);ell(c,-15,-17,4,15,light);ell(c,15,-17,4,15,light);ell(c,0,6,34,26,mid,dark,2);ell(c,0,2,29,21,light);ell(c,-10,4,2.8,3.2,dark);ell(c,10,4,2.8,3.2,dark);ell(c,0,13,3,2,'#da7c7b')}
 else if(r.kind==='star'){c.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,rad=i%2?18:35;c[i?'lineTo':'moveTo'](Math.cos(a)*rad,Math.sin(a)*rad)}c.closePath();c.fillStyle=mid;c.fill();c.lineWidth=2;c.strokeStyle=dark;c.stroke();rr(c,-15,-4,30,8,4,'#fff2d3')}
 else if(r.kind==='toast'){rr(c,-29,-24,58,50,13,mid,dark,2);rr(c,-23,-18,46,38,9,light);rr(c,-12,-6,24,14,4,'#ffedbe');line(c,-25,-12,-12,-15,'#fff0ba',2)}
 else if(r.kind==='roll'){rr(c,-31,-23,62,44,19,mid,dark,2);ell(c,18,0,22,20,light,dark,1.5);c.beginPath();for(let i=0;i<=36;i++){let a=i/36*TAU*1.42,rad=i/36*15;c[i?'lineTo':'moveTo'](18+rad*Math.cos(a),rad*Math.sin(a))}c.lineWidth=2.2;c.strokeStyle=dark;c.stroke()}
 else {ell(c,0,6,37,22,mid,dark,2);for(let i=0;i<3;i++)ell(c,-20+i*20,-6+(i%2)*-12,17,17,light,dark,1.2);ell(c,0,-10,8,6,'#fff0c0')}
 c.restore();
}
const BAKERY_SCENES=[
 {name:'晨光开张',time:115,patience:1.13,recipeStart:4,recipeLimit:14,rate:.18,level:1},
 {name:'赶集时分',time:125,patience:.84,recipeStart:9,recipeLimit:19,rate:.56,focus:'rush',level:1},
 {name:'百味工坊',time:135,patience:1.08,recipeStart:21,recipeLimit:21,rate:.36,focus:'group',level:2},
 {name:'黄金火候',time:125,patience:.95,recipeStart:11,recipeLimit:21,rate:.56,focus:'picky',goldBonus:55,level:1},
 {name:'贵宾巡礼',time:145,patience:.93,recipeStart:14,recipeLimit:21,rate:.72,focus:'vip',level:2},
 {name:'星夜庆典',time:165,patience:.83,recipeStart:13,recipeLimit:21,rate:.78,focus:'festival',level:2,double:true}
];
// Campaign clearance requires completed customers, not just farming easy points.
const BAKERY_TARGETS=[
 {orders:12},{orders:16},{orders:18,recipes:9},{orders:18,golden:12},{orders:20,special:4},{orders:24,golden:12}
];
const BAKERY_FREE={name:'月兔面包房',time:145,patience:1,recipeStart:6,recipeLimit:21,rate:.43,level:1};
const BAKERY_PHASES=[
 {name:'晨光开业',note:'订单简单 · 积累月章',c:'#f1cc98'},
 {name:'午后市集',note:'赶集与团购 · 营业额加成',c:'#b8e5b7'},
 {name:'星夜庆典',note:'贵宾来访 · 评鉴奖励',c:'#dfa9ee'}
];
class Bakery{
 constructor(api){
  this.api=api;this.difficulty=diff(api);this.stage=clamp(Math.floor(api?.scenario?.stage||0),0,6);this.scene=this.stage?BAKERY_SCENES[this.stage-1]:BAKERY_FREE;
  this.rules={...BAKERY_DIFFICULTY[this.difficulty]};this.rules.time=Math.round(this.scene.time*(this.difficulty==='casual'?1.15:this.difficulty==='expert'?.9:1));this.rules.patience*=this.scene.patience;
  this.time=this.rules.time;this.score=0;this.served=0;this.completedOrders=0;this.missed=0;this.combo=0;this.best=0;this.waste=0;this.gold=0;this.vip=0;this.groups=0;this.critics=0;this.stars=this.scene.double?5:0;
  this.level=this.scene.level;this.service=0;this.display=0;this.double=!!this.scene.double;this.ovens=[null,null];this.active=0;this.tray=[];this.orders=[null,null];this.spawn=[0,0];this.t=0;this.done=false;this.art=image(this.stage>=3?'scene-bakery-moon':'bakery');this.proof=null;this.proofsUsed=0;this.proofsSpoiled=0;this.fx=new Confetti();this.flash=0;this.orderId=0;this.panel=false;this.phase=0;this.distinct=new Set();this.bonus=0;
  this.spawnOrder(0);this.spawnOrder(1);this.tip='按照订单 · 选料、烘烤、取出、交付';
 }
 get oven(){return this.ovens[this.active]}set oven(v){this.ovens[this.active]=v}
 upgradeCost(type='oven'){if(type==='oven')return this.level>=6?0:this.level*3;if(type==='double')return this.double?0:7;if(type==='service')return this.service>=3?0:4+2*this.service;if(type==='display')return this.display>=3?0:4+2*this.display;return 0}
 upgrade(type='oven'){if(this.done)return;let cost=this.upgradeCost(type);if(!cost){this.api.toast('该设施已升满');return}if(this.stars<cost){this.api.toast('还需要 '+(cost-this.stars)+' 枚月章');return}
  this.stars-=cost;let name;
  if(type==='oven'){this.level++;name='烤炉 Lv.'+this.level}
  else if(type==='double'){this.double=true;name='双炉工位'}
  else if(type==='service'){this.service++;for(let o of this.orders)if(o){o.left+=3;o.max+=3}name='餐厅 Lv.'+(this.service+1)}
  else{this.display++;name='保温柜 Lv.'+(this.display+1)}
  this.tip=name+' 完成！';this.fx.burst(240,254,'#ffd981',24);this.api.sfx('win');this.api.toast(this.tip);
 }
 burnWindow(){return this.rules.burn+(this.level-1)*1.0}
 goldWindow(oven=this.oven){return this.rules.golden+(this.level-1)*.25+(oven?.proofed?1.4:0)}
 freshWindow(){return this.rules.fresh+this.display*6}
 spawnOrder(i){
  let phase=this.phase,n=clamp(this.scene.recipeStart+phase*(this.stage===3?0:5)+Math.floor(this.t/24),4,this.scene.recipeLimit),kind='regular',id=this.orderId++;
  const rate=clamp(this.scene.rate+(phase*.10)+(this.difficulty==='expert'?.10:this.difficulty==='casual'?-0.06:0),.08,.90);
  if(id>=2&&Math.random()<rate){if(this.scene.focus&&this.scene.focus!=='festival'&&Math.random()<.58)kind=this.scene.focus;else kind=pick(phase===0?['rush','picky','group']:phase===1?['rush','group','vip','picky']:['vip','critic','group','rush'])}
  let choices=kind==='vip'||kind==='critic'?RECIPES.slice(4,n):RECIPES.slice(0,n);if(!choices.length)choices=RECIPES.slice(0,n);let r=pick(choices);
  if(i===1&&this.orders[0]&&r===this.orders[0].recipe)r=choices[(choices.indexOf(r)+1)%choices.length]||RECIPES[0];
  let max=clamp(this.rules.patience-this.t*.05+(r.ing.length-2)*4+this.service*6,this.difficulty==='expert'?18:23,70);if(kind==='rush')max*=.72;if(kind==='vip'||kind==='critic')max*=.93;if(kind==='group')max*=1.35;
  this.orders[i]={recipe:r,left:max,max,kind,animal:id%5,enter:0,leftQty:kind==='group'?2:1,totalQty:kind==='group'?2:1};this.spawn[i]=0
 }
 hud(){return [{label:'营业时间',value:Math.ceil(Math.max(0,this.time))+'s',pct:this.time/this.rules.time,color:'#f7c28c'},{label:'营业额',value:this.score+'',color:'#ffe3a4'},{label:'连击',value:'×'+this.combo,color:'#ffb8ce'},{label:'月章 / 烤炉',value:this.stars+' · Lv.'+this.level,color:'#a9e7bc'}]}
 control(){return '<button class="ctrl good" data-action="bake">主炉</button>'+(this.double?'<button class="ctrl good" data-action="bake2">副炉</button>':'')+'<button class="ctrl" data-action="clear">清空</button><button class="ctrl'+(this.stars>=3?' good':'')+'" data-action="shop">'+(this.panel?'关闭工坊':'升级工坊 ✦'+this.stars)+'</button>'+(this.proofEnabled()?'<button class="ctrl" data-action="proof"'+(this.proof||!this.recipe()?' disabled':'')+'>'+(this.proof?(this.proof.age>=this.proof.need?'预酵就绪':'预酵 '+Math.ceil(this.proof.need-this.proof.age)+'s'):'预酵面团')+'</button>':'')}
 action(a){if(this.done)return;if(a==='shop'){this.panel=!this.panel;this.api.sfx('move');return}if(this.panel)return;if(a==='proof'){this.prepareProof();return}if(a==='bake')this.bake(0);if(a==='bake2'&&this.double)this.bake(1);if(a==='upgrade')this.upgrade();if(a==='clear'){this.tray=[];this.tip='已清空，重新搭配配料';this.api.sfx('move')}}
 select(k){if(this.done||this.panel||!ING[k])return;if(this.tray.includes(k)){this.tray=this.tray.filter(x=>x!==k);this.api.sfx('move')}else if(this.tray.length<3){this.tray.push(k);this.api.sfx('collect')}else{this.api.toast('配料最多三种');return}this.tip=this.recipe()?'配方正确！点击任意空烤炉':'查看订单上的配料提示'}
 recipe(){const a=this.tray.slice().sort((a,b)=>a-b);return RECIPES.find(r=>r.ing.length===a.length&&r.ing.every((v,i)=>v===a[i]))}
 proofEnabled(){return this.stage>=3||(!this.stage&&this.phase>=1)}
 prepareProof(){if(this.done||this.panel||!this.proofEnabled()||this.proof)return false;const r=this.recipe();if(!r)return false;this.proof={recipe:r,age:0,need:this.difficulty==='casual'?2.6:this.difficulty==='expert'?3.4:3.0,life:this.difficulty==='expert'?10:14};this.tray=[];this.tip='预酵 '+r.name+' · 可与烤炉并行';this.api.sfx('move');return true}
 bake(i=this.active){if(this.panel||this.done||i===1&&!this.double)return;this.active=i;let o=this.oven;
  if(o){if(o.state==='done'){o.quality=o.time<=this.goldWindow(o)?'gold':'warm';o.state='ready';o.time=0;this.tip=o.quality==='gold'?'金黄出炉！赶快交付':'出炉！点相同订单交付';this.api.sfx(o.quality==='gold'?'win':'bank');this.fx.burst(this.double?(i?350:130):240,320,'#ffd58b',20)}
   else if(o.state==='burnt'){this.oven=null;this.tip='烤炉清洁完成';this.api.sfx('move')}
   else if(o.state==='ready'){if(this.orders.some(v=>v&&v.recipe===o.recipe)){this.api.toast('点订单交付这份面包')}else{this.oven=null;this.tip='清理无人点单的面包';this.api.sfx('move')}}else this.api.toast('正在烘烤，留意金黄窗口');return}
  let proofed=!this.tray.length&&this.proof?.age>=this.proof?.need;let r=proofed?this.proof.recipe:this.recipe();if(!r){this.api.toast('按订单搭配小麦和配料');return}if(!this.orders.some(o=>o&&o.recipe===r))this.api.toast('当前没有客人点这款点心');
  const duration=r.time*this.rules.bake*(1-Math.min(this.combo,8)*.0375)*(1-(this.level-1)*.065)*(proofed?.65:1);if(proofed){this.proof=null;this.proofsUsed++}
  this.oven={recipe:r,time:0,duration,state:'baking',proofed};this.tray=[];this.tip='烤炉工作中，可准备下一份配料';this.api.sfx('start')
 }
 serve(i){if(this.panel||this.done||!this.orders[i])return;const o=this.orders[i],matches=this.ovens.map((v,j)=>({v,j})).filter(x=>x.v&&x.v.state==='ready'&&x.v.recipe===o.recipe);if(!matches.length){this.api.toast(this.ovens.some(v=>v&&v.state==='done'&&v.recipe===o.recipe)?'先点烤炉取出面包':'先制作 '+o.recipe.name);return}
  const isGold=v=>v.quality==='gold'&&v.time<=this.freshWindow();matches.sort((a,b)=>(Number(isGold(b.v))-Number(isGold(a.v)))||b.v.time-a.v.time);const {v,j}=matches[0];this.combo++;this.best=Math.max(this.combo,this.best);this.served++;this.distinct.add(o.recipe.name);
  const golden=v.quality==='gold'&&v.time<=this.freshWindow();let gain=60+Math.round(o.left/o.max*40)+Math.min(this.combo-1,9)*12+this.phase*8;
  if(golden){gain+=25+(this.scene.goldBonus||0);this.gold++;this.stars+=2}else this.stars++;
  if(o.kind==='rush'&&o.left/o.max>.5)gain+=35;
  if(o.kind==='picky'&&golden)gain+=45;
  if(o.kind==='critic'){if(golden){gain+=80;this.critics++;this.stars+=2}else gain-=20}
  if(o.kind==='vip'){gain=Math.round(gain*1.5);this.vip++;this.stars++}
  o.leftQty--;if(o.leftQty===0){this.completedOrders++;if(o.kind==='group'){gain+=80;this.groups++;this.stars+=2}this.orders[i]=null;this.spawn[i]=.72}else {o.left=Math.min(o.max,o.left+9);this.api.toast('团购还需一份 · 已延长耐心')}
  this.score+=gain;this.ovens[j]=null;this.flash=.9;
  if(this.distinct.size%5===0&&this.distinct.size>this.bonus){this.bonus=this.distinct.size;this.score+=80;this.stars+=2;this.api.toast('配方图鉴 '+this.distinct.size+' 种 · +80金币 +2月章')}
  this.tip='+'+gain+' 金币 · '+(golden?'完美火候！月章 +2':this.combo>=3?'熟练烘焙，烤炉加速':'继续制作下一份订单');
  this.fx.burst(120+i*235,117,golden?'#fff0a7':'#ffd58a',20);this.api.sfx(golden||this.combo%4===0?'win':'bank')
 }
 pointer(type,x,y){if(type!=='down'||this.done)return;const p=[x,y];
  if(this.panel){if(rectHit(p,368,101,60,40)||rectHit(p,80,555,320,55)){this.panel=false;return}const keys=['oven','double','service','display'];for(let i=0;i<4;i++)if(rectHit(p,42,172+i*94,396,80)){this.upgrade(keys[i]);return}return}
  if(rectHit(p,301,7,170,34)){this.panel=true;return}for(let i=0;i<2;i++)if(rectHit(p,12+i*235,49,221,159)){this.serve(i);return}
  if(rectHit(p,18,221,444,194)){this.bake(this.double&&x>=240?1:0);return}
  for(let k=0;k<7;k++)if(rectHit(p,10+k*66,462,62,106)){this.select(k);return}
  if(rectHit(p,14,584,452,55))this.action('clear')
 }
 key(k,down){if(!down||this.done)return;if(this.panel){if(k==='Escape'||k.toLowerCase()==='u')this.panel=false;else if('1234'.includes(k)&&k.length===1)this.upgrade(['oven','double','service','display'][+k-1]);return}if('1234567'.includes(k)&&k.length===1)this.select(+k-1);else if(k===' '||k==='Enter')this.bake(0);else if(k.toLowerCase()==='r'&&this.double)this.bake(1);else if(k.toLowerCase()==='q'||k==='ArrowLeft')this.serve(0);else if(k.toLowerCase()==='e'||k==='ArrowRight')this.serve(1);else if(k==='Backspace'||k==='Delete')this.action('clear');else if(k.toLowerCase()==='p')this.action('proof');else if(k.toLowerCase()==='u')this.panel=true}
 update(dt){if(this.done)return;this.fx.update(dt);if(this.panel)return;this.t+=dt;this.time=Math.max(0,this.time-dt);this.flash=Math.max(0,this.flash-dt);if(this.proof){this.proof.age+=dt;if(this.proof.age>this.proof.need+this.proof.life){this.proof=null;this.proofsSpoiled++;this.waste++;this.tip='预酵已过头 · 废弃面团'}}let phase=Math.min(2,Math.floor(this.t/(this.rules.time/3)));if(phase!==this.phase){this.phase=phase;if(this.proofEnabled()&&!this.stage)this.art=image('scene-bakery-moon');this.stars+=2;this.tip=BAKERY_PHASES[phase].name+' · 月章 +2';this.api.toast(this.tip);this.api.sfx('win')}
  for(let i=0;i<2;i++){const o=this.orders[i];if(o){o.left-=dt;o.enter=Math.min(1,o.enter+dt*3);if(o.left<=0){this.missed++;this.combo=0;this.orders[i]=null;this.spawn[i]=.85;this.tip='订单超时，连击中断';this.api.sfx('hit')}}else if((this.spawn[i]-=dt)<=0)this.spawnOrder(i)}
  for(let o of this.ovens){if(!o)continue;o.time+=dt;if(o.state==='baking'&&o.time>=o.duration){o.state='done';o.time=0;this.api.sfx('win');this.tip='叮～！金黄窗口，马上取出！'}else if(o.state==='done'&&o.time>=this.burnWindow()){o.state='burnt';o.time=0;this.waste++;this.combo=0;this.tip='面包烤糊了，点击烤炉清理';this.api.sfx('hit')}}
  if(this.time<=0){this.done=true;const objective=this.challenge();this.api.end(this.score,this.served>=18?'月光名店开张！':'今日营业结束',this.served>=18?'面包房与三场市集一起度过了热闹的一天。':'调配双炉与设施来提高下一天的营业额。',[['出炉交付',this.served],['完整订单',this.completedOrders],['完美烘焙',this.gold],['最高连击',this.best],['配方图鉴',this.distinct.size+'/21'],['贵宾 / 团购',this.vip+' / '+this.groups],['美食评鉴',this.critics],['设施',this.level+'级 · '+(this.double?'双炉':'单炉')],['超时 / 烤糊',this.missed+' / '+this.waste],['预酵 / 过酵',this.proofsUsed+' / '+this.proofsSpoiled]],{campaignQualified:objective.ok,reason:objective.reason})}
 }
 challenge(){const goal=BAKERY_TARGETS[this.stage-1];if(!goal)return {ok:true,reason:''};const remaining=[];
  if(this.completedOrders<goal.orders)remaining.push('完整订单 '+this.completedOrders+'/'+goal.orders);
  if(goal.recipes&&this.distinct.size<goal.recipes)remaining.push('不同配方 '+this.distinct.size+'/'+goal.recipes);
  if(goal.golden&&this.gold<goal.golden)remaining.push('完美烘焙 '+this.gold+'/'+goal.golden);
  if(goal.special&&this.vip+this.groups<goal.special)remaining.push('贵宾／团购 '+(this.vip+this.groups)+'/'+goal.special);
  if(this.completedOrders*2<this.missed*3)remaining.push('完整订单率须≥60%');
  return {ok:remaining.length===0,reason:remaining.length?'尚未满足：'+remaining.join(' · '):''}}
 challengeText(){const goal=BAKERY_TARGETS[this.stage-1];if(!goal)return '1–7选料 · 空格/R烤炉 · Q/E交单 · U升级';let text='完整订单 '+this.completedOrders+'/'+goal.orders;
  if(goal.recipes)text+=' · 配方 '+this.distinct.size+'/'+goal.recipes;if(goal.golden)text+=' · 金黄 '+this.gold+'/'+goal.golden;if(goal.special)text+=' · 贵宾/团购 '+(this.vip+this.groups)+'/'+goal.special;
  return text+' · 完成率≥60%'}
 drawOven(c,i,x,y,w,h){
  const o=this.ovens[i],active=o&&o.state!=='burnt',name=this.double?(i?'副炉':'主炉'):'月光烤炉';rr(c,x,y,w,h,17,'#36232d','#b38a75',1.6);rr(c,x+8,y+8,w-16,h-16,13,'#865849','#d9ab87',1.4);
  rr(c,x+14,y+18,w-28,25,7,'#50343a');ell(c,x+23,y+30,4,4,active?'#ffce89':'#af8377');T(c,name+' Lv.'+this.level,x+32,y+30,14,'#fce3c7',800);if(!this.double)T(c,'精确火候 · 点按烤炉',x+w-22,y+30,12,'#e1c1b9',650,'right');
  rr(c,x+15,y+52,w-30,h-89,10,'#351e26','#e3b186',1.4);rr(c,x+21,y+58,w-42,h-101,7,gradient(c,x,y+58,x,y+h,[[0,active?'#9c4836':'#4b303a'],[.6,active?'#ce7447':'#69464a'],[1,active?'#ffbc72':'#3b282b']]));
  if(!o){bread(c,RECIPES[0],x+w/2,y+102,this.double?.60:.71);rr(c,x+24,y+112,w-48,24,9,'#26181cbf');T(c,'点击烘烤',x+w/2,y+124,14,'#ffe4bd',800,'center')}
  else{bread(c,o.recipe,x+w/2,y+95,this.double?.64:.84,o.state==='burnt');let golden=o.state==='done'&&o.time<=this.goldWindow(o)||o.state==='ready'&&o.quality==='gold'&&o.time<=this.freshWindow();let state=o.state==='baking'?'烘烤 '+Math.ceil(o.duration-o.time)+'s':o.state==='done'?(golden?'金黄 '+(this.goldWindow(o)-o.time).toFixed(1)+'s':'取出 '+Math.ceil(this.burnWindow()-o.time)+'s'):o.state==='ready'?(this.orders.some(v=>v&&v.recipe===o.recipe)?golden?'完美！点订单':'点订单交付':'无人点单 · 清理'):'烤糊 · 清理';
   rr(c,x+13,y+h-43,w-26,24,8,'#271822de');T(c,state,x+w/2,y+h-31,13,o.state==='burnt'?'#ff9c8b':golden?'#fff2ad':o.state==='ready'?'#bceab6':'#ffe3ac',800,'center');let f=o.state==='baking'?o.time/o.duration:o.state==='done'?1-o.time/this.burnWindow():o.state==='ready'&&o.quality==='gold'?1-o.time/this.freshWindow():0;bar(c,x+14,y+h-11,w-28,6,f,golden?'#fff0a2':o.state==='done'?'#ff9d89':'#ffdc91')}
 }
 draw(c){
  c.fillStyle=gradient(c,0,0,0,H,[[0,'#41233a'],[.5,'#513145'],[1,'#221b2e']]);c.fillRect(0,0,W,H);art(c,this.art,.18);const phase=BAKERY_PHASES[this.phase];
  rr(c,9,8,462,31,15,'#f2b07b17','#e8b39e24');T(c,phase.name+' · '+this.served+'单',22,23,15,phase.c,800);rr(c,301,9,161,29,12,this.stars>=3?'#e4b377':'#805e54','#b28c7b');T(c,'工坊升级 ✦ '+this.stars,381,23,13,this.stars>=3?'#49372e':'#fff0c3',800,'center');
  for(let i=0;i<2;i++){let x=12+i*235,y=49,o=this.orders[i];rr(c,x,y,221,159,18,'#251924e8','#d5a0a05f',1.5);if(!o){T(c,'客人正在赶来…',x+110,y+78,15,'#d4abbf',600,'center');continue}
   let pct=o.left/o.max,urgent=pct<.25;rr(c,x+9,y+9,203,141,13,gradient(c,x,y,x,y+159,[[0,'#654151'],[1,'#422739']]));
   T(c,'订单 '+(i+1)+(o.totalQty>1?' · '+(o.totalQty-o.leftQty)+'/'+o.totalQty:''),x+18,y+21,12,'#e5b9c5',700);T(c,CUSTOMER[o.kind].label,x+203,y+21,12,CUSTOMER[o.kind].color,750,'right');T(c,o.recipe.name,x+14,y+46,17,'#fff0d8',800);
   drawAnimal(c,o.animal,x+178,y+70,.59);for(let j=0;j<o.recipe.ing.length;j++){const k=o.recipe.ing[j];rr(c,x+15+j*40,y+76,36,34,8,'#16131c45','#fff0d51e');drawIngredient(c,k,x+33+j*40,y+93,.58)}
   if(this.ovens.some(v=>v&&v.state==='ready'&&v.recipe===o.recipe))shadow(c,()=>rr(c,x+4,y+4,213,151,16,null,'#fff0a7',2),'#ffddb0',8);
   bar(c,x+16,y+118,189,8,pct,urgent?'#ff8589':'#b3e2b1','#1710196b');T(c,urgent?'快超时！':Math.ceil(o.left)+'秒内',x+16,y+140,13,urgent?'#ff9d9d':'#e6c7c9');T(c,'点击交付',x+205,y+140,13,'#f2cd91',700,'right')
  }
  if(this.double){this.drawOven(c,0,18,219,218,199);this.drawOven(c,1,244,219,218,199)}else this.drawOven(c,0,18,219,444,199);
  T(c,this.tip.length>31?this.tip.slice(0,30)+'…':this.tip,240,430,13,this.flash?'#ffe3a2':'#e6baca',650,'center');
  T(c,'七种配料 · '+this.distinct.size+'/21配方',16,449,14,'#e5c5b4',800);T(c,'点选 / 取消 · 最多三种',464,449,12,'#d0a9af',550,'right');
  for(let i=0;i<7;i++){let x=10+i*66,sel=this.tray.includes(i),pal=ING[i];rr(c,x,463,62,104,13,sel?'#77544d':'#372738',sel?'#ffd895':'#966e78',sel?2.3:1);ell(c,x+31,497,23,23,sel?'#d29e6769':'#533b4d');drawIngredient(c,i,x+31,498,.75);T(c,pal.name,x+31,541,pal.name.length>2?12:14,sel?'#ffdf97':'#f0d6c4',800,'center');if(sel){ell(c,x+52,474,8,8,'#ffd58c');T(c,'✓',x+52,474,11,'#754d3c',800,'center')}}
  rr(c,14,584,452,55,16,'#201822c0','#9062737c');T(c,this.proof?(this.proof.age>=this.proof.need?'预酵就绪 · '+Math.ceil(this.proof.need+this.proof.life-this.proof.age)+'秒':'预酵 '+Math.ceil(this.proof.need-this.proof.age)+'秒'):'本次配料',29,600,13,this.proof?'#ffe5a9':'#d7aeb9',700);let r=this.recipe();T(c,r?r.name:this.tray.length?'搭配中…':this.proof?.age>=this.proof?.need?this.proof.recipe.name:'选择配料',29,621,14,r?'#ffd990':'#ac97a6',700);
  for(let i=0;i<3;i++){rr(c,184+61*i,593,50,40,9,this.tray[i]!==undefined?'#61474b':'#ffffff09','#e5cfb438');if(this.tray[i]!==undefined)drawIngredient(c,this.tray[i],209+61*i,613,.75);else T(c,'+',209+61*i,613,20,'#b89ba259',500,'center')}T(c,'清空',434,612,14,'#dab7b5',650,'right');
  T(c,this.challengeText(),240,660,12,'#cfacb8',650,'center');this.fx.draw(c);
  if(this.panel){c.fillStyle='#160f1ce6';c.fillRect(0,0,W,H);rr(c,28,88,424,526,22,gradient(c,0,88,0,614,[[0,'#694552'],[1,'#392a40']]),'#d5a382');T(c,'月兔工坊 · 设施升级',51,117,24,'#ffe3b0',850);rr(c,368,101,60,40,11,'#9d6e68');T(c,'×',398,121,26,'#ffe7dc',800,'center');T(c,'持有 '+this.stars+' 月章 · 营业时间暂停',51,150,14,'#f0cfdd',650);
   const entries=[['oven','烤炉 Lv.'+this.level,'最高6级 · 烘烤提速与火候窗口'],['double','解锁双炉工位','同时烤两份面包，团购更轻松'],['service','餐厅 Lv.'+(this.service+1),'每级给未来订单 +6 秒耐心'],['display','保温柜 Lv.'+(this.display+1),'每级金黄面包保温 +6 秒']];
   entries.forEach(([k,name,desc],i)=>{let y=172+i*94,price=this.upgradeCost(k),ok=price&&this.stars>=price;rr(c,42,y,396,80,13,ok?'#6a534c':'#4e3c50',ok?'#ffdf9b':'#9b788e');T(c,name,57,y+22,19,ok?'#ffe3aa':'#e3ceda',800);T(c,desc,57,y+53,13,'#e0c4d3',600);T(c,price?(ok?'✦ '+price:'需 '+price):'完成',421,y+22,15,ok?'#ffe0a0':'#b8a4b3',800,'right')});
   rr(c,80,555,320,47,13,'#ebbb85');T(c,'继续营业',240,578,19,'#50332d',850,'center')
  }
 }
}
const WEATHER=[
 {id:'sun',name:'晴朗',icon:'☀',night:'夜晚温暖，不额外扣体力',color:'#e5d4a2'},
 {id:'mist',name:'薄雾',icon:'≋',night:'夜晚湿凉，不额外扣体力',color:'#bddbcb'},
 {id:'rain',name:'小雨',icon:'☂',night:'没有帐篷或火堆，夜晚体力-1',color:'#9ecfdd'},
 {id:'cold',name:'寒夜',icon:'❄',night:'无火堆将扣体力',color:'#b9c9e8'},
 {id:'storm',name:'雷雨',icon:'ϟ',night:'帐篷减免雷雨伤害',color:'#aad0e8'},
 {id:'dry',name:'旱风',icon:'☀',night:'夜晚额外消耗1水',color:'#f1c48c'}
];
const ROUTES=[
 {id:'forest',name:'银松林',color:'#a0d5ad',desc:'拾柴与野果'},
 {id:'stream',name:'月牙溪',color:'#8bd8e2',desc:'寻找清泉'},
 {id:'meadow',name:'星莓草甸',color:'#f1b3bd',desc:'采集可食浆果'},
 {id:'ridge',name:'萤火山脊',color:'#ffda8e',desc:'寻回遗失灯芯'}
];
const CAMP_DIFFICULTY={
 casual:{food:9,water:10,wood:4,nightFood:1,nightWater:1,weatherExtra:0},
 normal:{food:7,water:8,wood:3,nightFood:1,nightWater:2,weatherExtra:0},
 expert:{food:6,water:7,wood:3,nightFood:2,nightWater:2,weatherExtra:1}
};
const CAMP_SCENES=[
 {name:'银松初旅',days:8,target:4,start:{food:1,water:1},weather:['sun','mist','rain','sun','cold'],regions:[0,0,1,2]},
 {name:'雨雾湿原',days:10,target:5,start:{wood:2},weather:['mist','rain','rain','storm','sun','rain'],regions:[1,1,0,2]},
 {name:'山脊寻光',days:10,target:6,start:{water:2},weather:['sun','mist','cold','dry','mist'],regions:[2,2,0,3],ridgeBoost:true},
 {name:'极寒长夜',days:10,target:5,start:{wood:2,food:2},weather:['cold','cold','mist','rain','cold'],regions:[3,3,2,0],coldBoost:true},
 {name:'荒野长行',days:12,target:6,start:{food:2,water:2},weather:['sun','mist','rain','storm','dry','cold'],regions:[0,1,2,3]},
 {name:'月影远征',days:14,target:8,start:{food:2,water:2,wood:1},weather:['mist','cold','rain','storm','dry','sun'],regions:[0,1,2,3],final:true}
];
const CAMP_FREE={name:'幽谷露营',days:12,target:6,start:{food:1,water:1},weather:['sun','mist','rain','cold','storm','dry'],regions:[0,1,2,3]};
const BIOMES=[
 {name:'银松幽谷',desc:'林间柴薪丰富',col:'#9bd1a7',routes:['银松林','月牙溪','星莓草甸','萤火山脊'],bonus:{forest:{wood:1}}},
 {name:'萤雾湿原',desc:'清泉与鱼获丰沛',col:'#98dee3',routes:['雾杉滩','浮芦溪','雨莓坡','雾中遗迹'],bonus:{stream:{water:2},meadow:{food:1}}},
 {name:'云阶山峰',desc:'遗迹密布 · 灯芯地图',col:'#f0d99b',routes:['风松林','岩间泉','高山莓地','星辉遗台'],bonus:{ridge:{wood:1},forest:{wood:1}}},
 {name:'霜星北境',desc:'昼夜险峻 · 注意防寒',col:'#b4c7ee',routes:['霜木原','冰泉谷','冻果花坡','雪冠灯塔'],bonus:{meadow:{food:2},ridge:{wood:1}}}
];
const ENCOUNTERS=[
 {id:'fox',title:'月狐行商',icon:'✦',desc:'一只小狐狸推着满载货物的推车。它只接受以物易物。',options:[{label:'用食物换柴薪',change:{food:-2,wood:4}},{label:'用木材换饮水',change:{wood:-2,water:5}}]},
 {id:'spring',title:'林间温泉',icon:'♨',desc:'雾气蒸腾的清泉可以治疗疲劳。也可以停下采集周围的草药。',options:[{label:'添柴浸泡暖泉',change:{wood:-1,health:4}},{label:'换取野果和草药',change:{water:-2,food:4,health:1}}]},
 {id:'ruin',title:'遗失的微光',icon:'✧',desc:'月光照亮一处古老石台，石缝下有微弱的萤火闪烁。',options:[{label:'穿过碎石寻找灯芯',change:{water:-2,seeds:1}},{label:'沿安全小路收集木材',change:{food:-1,wood:3}}]},
 {id:'basket',title:'旅人的馈赠',icon:'◇',desc:'旧路牌旁放着一只交换篮，留下自己的物资就可以补充所需。',options:[{label:'留下柴薪换食物',change:{wood:-1,food:4}},{label:'留下干粮换水',change:{food:-1,water:4}}]},
 {id:'owl',title:'夜鸮的藏宝图',icon:'☽',desc:'夜鸮把一角地图放在你的脚边，指向近处的资源点。',options:[{label:'翻过丘陵取补给',change:{health:-1,food:2,water:3}},{label:'解下木匣寻找灯芯',change:{wood:-3,seeds:1}}]},
 {id:'bee',title:'琥珀蜂巢',icon:'◇',desc:'古树上挂着金色蜂巢，蜂群尚未苏醒。',options:[{label:'用烟熏驱散蜂群',change:{wood:-2,food:6}},{label:'绕道寻找野花露水',change:{health:-1,water:4}}]},
 {id:'bridge',title:'星河吊桥',icon:'⌁',desc:'摇晃的旧吊桥对岸，有旅人留下的灯芯与补给。',options:[{label:'用木材修复吊桥',change:{wood:-3,seeds:1,food:2}},{label:'沿下游浅滩绕行',change:{water:-1,food:3,wood:2}}]},
 {id:'inn',title:'森林驿站',icon:'♧',desc:'荒野驿站的守林人愿意帮助你准备过夜。',options:[{label:'用木材换暖汤',change:{wood:-2,health:3,food:2}},{label:'用干粮换清泉',change:{food:-2,water:6}}]},
 {id:'meteor',title:'星辉陨落',icon:'✧',desc:'流星落进草甸，晶石在地面闪着微光。',options:[{label:'深入陨坑寻宝',change:{health:-2,seeds:1,wood:2}},{label:'沿河寻找补给',change:{food:-1,water:3,wood:2}}]},
 {id:'deer',title:'白鹿同行',icon:'♘',desc:'银白色小鹿带来两条隐藏小道的信息。',options:[{label:'跟随鹿群寻找果园',change:{water:-1,food:5}},{label:'前往隐蔽泉眼',change:{food:-1,water:5,health:1}}]},
 {id:'fisher',title:'月光渔夫',icon:'♒',desc:'溪流旁的渔夫正整理物资，欢迎交换。',options:[{label:'拿柴薪换干鱼',change:{wood:-2,food:5}},{label:'一起清理泉眼',change:{health:-1,water:5,wood:1}}]},
 {id:'squirrel',title:'松鼠的秘密仓库',icon:'❖',desc:'松鼠掀起树根下的小门，收藏着过冬物资。',options:[{label:'换取坚果和干柴',change:{water:-2,food:4,wood:2}},{label:'换取闪亮灯芯',change:{food:-3,seeds:1}}]}

];
function branch(c,x,y,s,col){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=col;c.beginPath();c.moveTo(0,-38);c.lineTo(-17,-10);c.lineTo(-10,-10);c.lineTo(-23,11);c.lineTo(-9,11);c.lineTo(-27,32);c.lineTo(27,32);c.lineTo(9,11);c.lineTo(23,11);c.lineTo(10,-10);c.lineTo(17,-10);c.closePath();c.fill();rr(c,-4,31,8,13,1,'#382d32');c.restore()}
function lantern(c,x,y,on,s=1){c.save();c.translate(x,y);c.scale(s,s);let col=on?'#ffd99a':'#5d7977';if(on)shadow(c,()=>ell(c,0,0,11,13,'#fcca756a'),'#ffdca0',15);rr(c,-8,-9,16,20,4,on?'#d6a761':'#325755',col,1.2);rr(c,-4,-5,8,12,2,on?'#ffffc7':'#243f44');line(c,-9,-9,9,-9,col,2);line(c,-7,12,7,12,col,2);c.beginPath();c.arc(0,-10,4,Math.PI,0);c.strokeStyle=col;c.lineWidth=1.5;c.stroke();c.restore()}
function campIcon(c,id,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);if(id==='forest'){branch(c,-7,0,.6,'#75ac84');branch(c,10,-5,.46,'#b1ce9f')}
 else if(id==='stream'){c.strokeStyle='#80d6e1';c.lineWidth=5;c.lineCap='round';for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(-20,j*11);c.bezierCurveTo(-10,j*11-7,6,j*11+6,20,j*11-1);c.stroke()}}
 else if(id==='meadow'){for(let j=0;j<5;j++){let a=TAU*j/5;line(c,0,16,15*Math.cos(a),-3+15*Math.sin(a),'#8eae72',3);ell(c,15*Math.cos(a),-3+15*Math.sin(a),6.5,6.5,'#e4a2b8','#b57594',1)}ell(c,0,-3,6,6,'#ffe8ab')}
 else if(id==='ridge'){c.fillStyle='#75999c';c.beginPath();c.moveTo(-23,15);c.lineTo(-4,-19);c.lineTo(11,3);c.lineTo(20,-6);c.lineTo(29,15);c.closePath();c.fill();c.fillStyle='#d0e5df';c.beginPath();c.moveTo(-13,-3);c.lineTo(-4,-19);c.lineTo(4,-7);c.lineTo(-1,-10);c.lineTo(-7,-3);c.fill();lantern(c,17,-15,true,.6)}
 else if(id==='shelter'){c.fillStyle='#e2ae79';c.beginPath();c.moveTo(-21,16);c.lineTo(-4,-23);c.lineTo(22,16);c.closePath();c.fill();c.strokeStyle='#ab8062';c.lineWidth=1.5;c.stroke();c.fillStyle='#614a49';c.beginPath();c.moveTo(-4,-6);c.lineTo(-13,16);c.lineTo(9,16);c.closePath();c.fill();line(c,-23,16,23,16,'#c4a988',2)}
 else if(id==='fire'){line(c,-17,14,13,21,'#b78b58',5);line(c,-14,21,15,14,'#d1a06b',5);c.beginPath();c.moveTo(-17,10);c.bezierCurveTo(-27,-6,-6,-8,-10,-23);c.bezierCurveTo(7,-20,6,-8,10,-11);c.bezierCurveTo(24,4,18,16,0,17);c.fillStyle='#f99f65';c.fill();c.beginPath();c.moveTo(-8,12);c.quadraticCurveTo(-12,0,4,-10);c.quadraticCurveTo(19,11,2,15);c.fillStyle='#fff1ab';c.fill()}
 else if(id==='dew'){c.fillStyle='#8ab7bc';c.beginPath();c.moveTo(-23,-17);c.quadraticCurveTo(0,-3,23,-17);c.lineTo(9,13);c.lineTo(-9,13);c.closePath();c.fill();rr(c,-11,11,22,15,4,'#567d89','#b6e5e9',1.4);line(c,-28,-17,28,-17,'#d2e5db',2);for(let j=0;j<3;j++)ell(c,-10+j*10,-11+j%2*5,2.6,4.9,'#a9e5ef')}
 else if(id==='rest'){c.save();c.rotate(-.16);rr(c,-20,-8,40,25,8,'#789b87','#cee4b4',1.5);rr(c,-13,-7,15,19,5,'#e4d6ac');rr(c,4,-5,15,20,5,'#507a73');c.restore();T(c,'z',13,-15,18,'#d5edd0',800,'center')}
 c.restore()}
class Camp{
 constructor(api){this.api=api;this.difficulty=diff(api);this.stage=clamp(Math.floor(api?.scenario?.stage||0),0,6);this.scene=this.stage?CAMP_SCENES[this.stage-1]:CAMP_FREE;this.rules={...CAMP_DIFFICULTY[this.difficulty]};this.day=1;this.health=10;this.food=this.rules.food;this.water=this.rules.water;this.wood=this.rules.wood;this.seeds=0;this.maxDay=this.scene.days;this.target=this.scene.target;this.actions=2;this.shelter=false;this.shelterLevel=0;this.dew=false;this.dewLevel=0;this.fire=false;this.pack=0;this.garden=0;this.scout=0;this.workOpen=false;this.visited=new Set();this.discovered=new Set();this.routeCount=0;this.done=false;this.report=null;this.eventOpen=false;this.eventsUsed=0;this.eventDays={};this.eventResolved=new Set();this.t=0;this.art=image(this.stage>=3?'scene-camp-aurora':'camp');this.rations=0;this.rationsMade=0;this.rationsUsed=0;this.fx=new Confetti();this.message='先储备食水，再踏上萤火山脊。';this.log=[];this.daysSurvived=0;this.weatherList=[WEATHER[0]];this.spend(this.scene.start);for(let i=1;i<this.maxDay;i++){let choices=this.scene.weather.map(x=>WEATHER.find(w=>w.id===x));if(i>=2&&['cold','storm'].includes(this.weatherList[i-1].id)&&['cold','storm'].includes(this.weatherList[i-2].id))choices=choices.filter(w=>!['cold','storm'].includes(w.id));if(!choices.length)choices=WEATHER.slice(0,3);this.weatherList.push(pick(choices))}
 this.bonuses=Array.from({length:this.maxDay},()=>pick(['forest','stream','meadow','ridge']));this.bonuses[0]='forest';let evs=ENCOUNTERS.slice();let eventDays=[];for(let d=2;d<this.maxDay;d+=2)eventDays.push(d);if(this.maxDay>8)eventDays.push(this.maxDay-1);for(const d of [...new Set(eventDays)]){let ev=pick(evs);this.eventDays[d]=ev;evs=evs.filter(e=>e!==ev)}if(this.stage===3){this.bonuses[1]='ridge';this.bonuses[4]='ridge'}this.maxActions=this.dailyActions();
 }
 biome(){return BIOMES[this.scene.regions[Math.min(3,Math.floor((this.day-1)*4/this.maxDay))]]}
 dailyActions(){return 2+(this.scout>0&&(this.scout===2||this.day%2===0)?1:0)}
 cap(){return 12+this.pack*4}
 costs(){return {food:this.rules.nightFood,water:this.rules.nightWater+(this.weather().id==='dry'?1:0)}}
 upgradeItems(){return [
  {id:'pack',name:'探险背包 Lv.'+(this.pack+1),desc:'资源容量 +4（当前 '+this.cap()+'）',max:this.pack>=2,cost:{wood:-(3+this.pack)}},
  {id:'garden',name:'营地果圃 Lv.'+(this.garden+1),desc:'每晚先收获 '+(this.garden+1)+' 食物',max:this.garden>=2,cost:{wood:-(3+this.garden),water:-2}},
  {id:'scout',name:'星路指南 Lv.'+(this.scout+1),desc:this.scout===0?'偶数日额外行动一次':'每日额外行动一次',max:this.scout>=2,cost:{wood:-(4+this.scout),food:-1}},
  {id:'dewUp',name:'集露器 Lv.'+(this.dewLevel+1),desc:this.dewLevel?'升级后每夜总计 +'+(this.dewLevel+1)+' 水':'建成后每夜饮水 +1',max:this.dewLevel>=2,cost:{wood:-(3+this.dewLevel)}}
 ]}
 upgrade(i){if(!this.workOpen||this.done||this.report||this.actions<=0)return;let u=this.upgradeItems()[i];if(!u||u.max||!this.afford(u.cost)||this.visited.has(u.id==='dewUp'?'dew':u.id)){this.api.toast('设施资源不足或今日已建设');return}
  this.spend(u.cost);if(u.id==='dewUp'){this.dewLevel++;this.dew=true}else this[u.id]++;this.visited.add(u.id==='dewUp'?'dew':u.id);this.actions--;this.message=u.name+' · 升级完成';this.log.push(this.message);this.fx.burst(240,122,'#ffdfa3',22);this.api.sfx('win');this.workOpen=false;if(this.actions<=0)this.night(true)
 }

 weather(){return this.weatherList[this.day-1]}
 encounter(){return this.eventResolved.has(this.day)?null:this.eventDays[this.day]||null}
 openEvent(){if(this.done||this.report||this.workOpen)return;if(!this.encounter()){this.api.toast('今日没有可处理的奇遇');return}this.eventOpen=true;this.api.sfx('move')}
 afford(obj){return !Object.keys(obj).some(k=>obj[k]<0&&(this[k]||0)+obj[k]<(k==='health'?1:0))}
 eventChoice(i){const ev=this.encounter();if(!this.eventOpen||!ev)return;if(i<0){this.eventResolved.add(this.day);this.eventOpen=false;this.message='向旅人道别，继续自己的旅程';this.api.sfx('move');if(!this.actions)this.night(true);return}
 const choice=ev.options[i];if(!choice)return;if(!this.afford(choice.change)){this.api.toast('现有物资不足，选择其他方案');return}
 if(choice.change.seeds&&this.seeds>=this.target){this.api.toast('灯芯已经找齐，选择其他方案');return}
 const delta=this.spend(choice.change);this.eventResolved.add(this.day);this.eventOpen=false;this.eventsUsed++;this.message=choice.label+'：'+this.gainText(delta);this.log.push('奇遇 '+ev.title+' · '+this.message);this.fx.burst(240,118,'#f6db9c',24);this.api.sfx('bank');this.api.toast('奇遇完成 · '+(this.gainText(delta)||'物资已满'));if(!this.actions)this.night(true)
 }
 nightHint(){let w=this.weather().id;if(this.fire)return '火堆保暖 · 无寒冷伤害';if(w==='storm'){let d=Math.max(0,2+this.rules.weatherExtra-this.shelterLevel);return d?'雷雨 -'+d+'体 · 暖篷减免伤害':'暖篷抵挡雷雨'}if(w==='rain')return this.shelterLevel?'帐篷挡雨 · 无淋雨伤害':'淋雨 -'+(1+this.rules.weatherExtra)+'体';if(w==='cold'){let d=Math.max(0,2+this.rules.weatherExtra+(this.scene.coldBoost?1:0)-this.shelterLevel);return d?'寒夜 -'+d+'体 · 可点火':'暖篷挡风 · 无寒害'}if(w==='dry')return '旱风 · 夜间额外消耗1水';return '天气平稳 · 无寒冷伤害'}
 hud(){return [{label:'旅程',value:this.day+'/'+this.maxDay+'天',pct:(this.day-1)/this.maxDay,color:'#ffe2a3'},{label:'体力',value:this.health+'/10',pct:this.health/10,color:'#b5df9b'},{label:'食物',value:this.food+'',color:'#ffc89b'},{label:'饮水',value:this.water+'',color:'#9fdfed'}]}
 control(){return '<button class="ctrl good" data-action="night">'+(this.report?'迎接下一天':'结束今日')+'</button><button class="ctrl'+(this.encounter()&&!this.report?' good':'')+'" data-action="event">'+(this.encounter()&&!this.report?'✦ 奇遇':'暂无奇遇')+'</button><button class="ctrl" data-action="work">'+(this.workOpen?'关闭营地':'营地工坊')+'</button><button class="ctrl" data-action="tip">目标</button>'+(this.rationEnabled()?'<button class="ctrl" data-action="ration"'+(!this.canRation()?' disabled':'')+'>干粮 '+this.rations+'/3</button>':'')}
 rationEnabled(){return this.stage?this.stage>=3:this.day>=4}
 canRation(){return this.rationEnabled()&&!this.done&&!this.report&&!this.eventOpen&&!this.workOpen&&this.actions>0&&!this.visited.has('ration')&&this.rations<3&&this.food>=2&&this.wood>=1}
 prepareRation(){if(!this.canRation())return false;this.food-=2;this.wood--;this.rations++;this.rationsMade++;this.actions--;this.visited.add('ration');this.message='干粮已备 · 缺食时自动消耗';this.api.sfx('collect');if(this.actions<=0)this.night(true);return true}
 routeGain(id){let w=this.weather().id,bonus=this.bonuses[this.day-1]===id,base;
  switch(id){
   case 'forest':base={wood:3,food:1+(bonus?1:0),health:w==='cold'?-1:0};break;
   case 'stream':base={water:Math.max(3,5+(bonus?1:0)-(w==='dry'?2:0)),food:w==='sun'?1:0};break;
   case 'meadow':base={food:(w==='rain'||w==='storm'?3:4)+(bonus?1:0),water:1};break;
   case 'ridge':let seeds=this.seeds<this.target?(this.scene.ridgeBoost&&bonus||this.scout===2&&bonus?2:1):0;base={seeds:Math.min(seeds,this.target-this.seeds),wood:this.seeds>=this.target?2:0,water:bonus?0:-1,health:w==='cold'||w==='rain'||w==='storm'?-1:0};break;
   default:return {}
  }let extra=this.biome().bonus[id]||{};for(const key of Object.keys(extra))base[key]=(base[key]||0)+extra[key];return base
 }
 effective(obj){const delta={};for(const [k,max] of Object.entries({food:this.cap(),water:this.cap(),wood:this.cap(),health:10,seeds:this.target})){delta[k]=clamp(this[k]+(obj[k]||0),0,max)-this[k]}return delta}
 spend(obj){const delta=this.effective(obj);for(const k of Object.keys(delta))this[k]+=delta[k];return delta}

 act(id){if(this.done||this.report||this.eventOpen||this.workOpen||this.actions<=0)return;if(this.visited.has(id)){this.api.toast('今天已选择过这里');return}
 let changes={},msg='';
 if(ROUTES.some(r=>r.id===id)){changes=this.routeGain(id);if(changes.water<0&&this.water===0){this.api.toast('山脊需要饮水，请先前往月牙溪');return}msg=this.biome().routes[ROUTES.findIndex(r=>r.id===id)]+'：'+(this.gainText(this.effective(changes))||'补给已满');this.routeCount++}
 else if(id==='shelter'){if(this.shelterLevel>=3){this.api.toast('暖篷已升级完成，整趟旅程有效');return}let cost=this.shelterLevel?this.shelterLevel+2:4;if(this.wood<cost){this.api.toast('需要 '+cost+' 木材');return}changes={wood:-cost,health:1};this.shelter=true;this.shelterLevel++;msg=this.shelterLevel===1?'搭好帐篷：抵御小雨、缓解寒夜':'升级暖篷：额外减免1点寒夜伤害'}
 else if(id==='dew'){if(this.dew){this.api.toast('集露器已完成，每夜补水1份');return}if(this.wood<3){this.api.toast('需要 3 木材');return}changes={wood:-3};this.dew=true;this.dewLevel=1;msg='完成集露器：从今往后夜间消耗前补水1份'}
 else if(id==='fire'){if(this.fire){this.api.toast('今日火堆已经点燃');return}if(this.wood<2){this.api.toast('需要 2 木材');return}changes={wood:-2,health:1};this.fire=true;msg='火焰驱散寒意，今晚不会额外扣体力'}
 else if(id==='rest'){if(this.health===10){this.api.toast('体力已满，无需休整');return}if(this.food<1||this.water<1){this.api.toast('休整需要食物和饮水各1份');return}changes={food:-1,water:-1,health:3};msg='补给休整，恢复3点体力'}
 else return;
 this.spend(changes);this.actions--;this.visited.add(id);this.message=msg;this.log.push(msg);this.api.sfx(id==='ridge'?'bank':id==='shelter'||id==='dew'?'win':'collect');
 if(id==='ridge'&&changes.seeds>0){this.fx.burst(330,129,'#ffe1a1',20);this.api.toast('找到萤火灯芯 '+this.seeds+'/'+this.target)}
 if(this.health<=0){this.finish(false);return}if(this.actions<=0)this.night(true);
 }
 gainText(ch){const labels={wood:'木',food:'食',water:'水',health:'体',seeds:'灯芯'};return Object.keys(labels).filter(k=>ch[k]).map(k=>labels[k]+(ch[k]>0?'+':'')+ch[k]).join('  ')}
 action(name){if(this.done)return;if(name==='ration'){this.prepareRation();return}if(name==='tip'){const co=this.costs();this.api.toast('生存'+this.maxDay+'天、收集'+this.target+'盏灯芯；今晚食'+co.food+'、水'+co.water+'。'+this.biome().desc);return}if(name==='work'){if(this.done||this.report||this.eventOpen)return;this.workOpen=!this.workOpen;return}if(name==='event'){this.openEvent();return}if(name==='night'){if(this.eventOpen||this.workOpen){this.api.toast('请先关闭当前面板');return}if(this.report)this.nextDay();else this.night();return}this.act(name)}
 night(auto=false){if(this.done||this.report||this.eventOpen||this.workOpen)return;if(auto&&this.encounter()){this.message='还有奇遇未处理 · 或点结束今日跳过';return}const w=this.weather().id,co=this.costs();let damage=0,reasons=[],f=this.food,wa=this.water,dew=0,garden=0;
 if(this.dewLevel){dew=Math.min(this.dewLevel,this.cap()-this.water);this.water+=dew;if(dew)reasons.push('集露器 +'+dew+' 水')}
 if(this.garden){garden=Math.min(this.garden,this.cap()-this.food);this.food+=garden;if(garden)reasons.push('果圃 +'+garden+' 食')}
 if(this.food<co.food&&this.rations>0){let gain=Math.min(2,co.food-this.food);this.rations--;this.rationsUsed++;this.food+=gain;reasons.push('干粮 +'+gain+' 食')}if(this.food<co.food){damage+=2;reasons.push('缺食 -2体力')}
 if(this.water<co.water){damage+=2;reasons.push('缺水 -2体力')}
 this.food=Math.max(0,this.food-co.food);this.water=Math.max(0,this.water-co.water);
 if(!this.fire&&w==='rain'&&!this.shelter){let d=1+this.rules.weatherExtra;damage+=d;reasons.push('淋雨 -'+d+'体力')}
 if(!this.fire&&(w==='cold'||w==='storm')){const d=Math.max(0,2+this.rules.weatherExtra+(w==='cold'&&this.scene.coldBoost?1:0)-this.shelterLevel);damage+=d;if(d)reasons.push((w==='cold'?'寒夜':'雷雨')+' -'+d+'体力')}
 this.health=Math.max(0,this.health-damage);if(this.fire)reasons.push('篝火保暖');else if(this.shelter&&['rain','cold','storm'].includes(w))reasons.push('暖篷挡风');
 if(this.health===0){this.finish(false);return}this.daysSurvived=this.day;this.discovered.add(this.biome().name);
 if(this.day===this.maxDay){this.finish(this.seeds>=this.target);return}
 this.report={day:this.day,food:f+garden-this.food,water:Math.max(0,wa+dew-this.water),damage,reasons,health:this.health};this.actions=0;this.api.sfx(damage?'hit':'bank')
 }
 nextDay(){if(!this.report||this.done)return;this.report=null;const before=this.biome();this.day++;if(!this.stage&&this.day===4)this.art=image('scene-camp-aurora');this.maxActions=this.dailyActions();this.actions=this.maxActions;this.fire=false;this.visited.clear();this.eventOpen=false;this.workOpen=false;this.message=this.biome()!==before?'进入 '+this.biome().name+' · '+this.biome().desc:this.encounter()?'今日这里发生奇遇！':'新的日出，'+this.weather().name+' · 准备新行动';this.api.sfx('start')}
 finish(win){if(this.done)return;win=!!win&&this.health>0&&this.daysSurvived===this.maxDay&&this.seeds>=this.target;this.done=true;let score=this.daysSurvived*150+this.seeds*230+this.health*15+(this.food+this.water+this.wood)*5+this.shelterLevel*75+this.dewLevel*90+this.pack*65+this.garden*85+this.scout*90+this.eventsUsed*35+this.discovered.size*70+(win?450:0);this.api.sfx(win?'win':'hit');this.api.end(score,win?'萤火引路，平安归来':this.health===0?'旅程在幽谷落幕':'幽谷旅程结束',win?this.maxDay+'个清晨与'+this.target+'盏萤火，终于照亮了回家的小路。':this.health===0?'补给耗尽或寒冷夺去了体力。注意预报、设施与夜晚准备！':'平安度过旅程，但仍有遗失的灯芯等待寻回。',[['生存天数',this.daysSurvived+'/'+this.maxDay],['萤火灯芯',this.seeds+'/'+this.target],['探索区域',this.discovered.size+'/'+new Set(this.scene.regions).size],['剩余体力',this.health+'/10'],['帐篷 / 集露',this.shelterLevel+' / '+this.dewLevel],['设施成长',this.pack+this.garden+this.scout],['完成奇遇',this.eventsUsed],['探索行动',this.routeCount]],{campaignQualified:win,reason:win?'':('目标未达成：生存 '+this.daysSurvived+'/'+this.maxDay+' 天，灯芯 '+this.seeds+'/'+this.target)})}

 pointer(type,x,y){if(type!=='down'||this.done)return;const p=[x,y];if(this.workOpen){if(rectHit(p,368,100,60,40)||rectHit(p,80,576,320,48)){this.workOpen=false;return}for(let i=0;i<4;i++)if(rectHit(p,42,174+i*96,396,81)){this.upgrade(i);return}return}if(this.report){if(rectHit(p,80,416,320,70)||rectHit(p,58,184,364,312))this.nextDay();return}
 if(this.eventOpen){if(rectHit(p,58,303,364,71))this.eventChoice(0);else if(rectHit(p,58,388,364,71))this.eventChoice(1);else if(rectHit(p,110,482,260,44))this.eventChoice(-1);return}
 if(this.encounter()&&rectHit(p,20,60,183,33)){this.openEvent();return}
 for(let i=0;i<4;i++){const px=13+i%2*234,py=245+Math.floor(i/2)*91;if(rectHit(p,px,py,220,81)){this.act(ROUTES[i].id);return}}
 for(let i=0;i<4;i++)if(rectHit(p,14+i*114,465,108,86)){this.act(['shelter','fire','rest','dew'][i]);return}
 if(rectHit(p,322,435,145,24)){this.action('work');return}if(rectHit(p,16,603,448,50))this.night()
 }
 key(k,d){if(!d||this.done)return;if(this.workOpen){if(k==='Escape'||k.toLowerCase()==='u')this.workOpen=false;else if(['1','2','3','4'].includes(k))this.upgrade(+k-1);return}if(this.eventOpen){if(k==='1')this.eventChoice(0);else if(k==='2')this.eventChoice(1);else if(k==='Escape'||k==='0')this.eventChoice(-1);return}if(k===' '||k==='Enter'){this.action('night');return}if(this.report)return;if(k==='e'||k==='E'){this.openEvent();return}if(k==='u'||k==='U'){this.action('work');return}if(k==='r'||k==='R'){this.action('ration');return}if(['1','2','3','4'].includes(k))this.act(ROUTES[+k-1].id);else if(['5','6','7','8'].includes(k))this.act(['shelter','fire','rest','dew'][+k-5])}
 update(dt){this.t+=dt;this.fx.update(dt)}
 draw(c){const w=this.weather();c.fillStyle=gradient(c,0,0,0,H,[[0,'#173941'],[.53,'#183b3c'],[1,'#102a31']]);c.fillRect(0,0,W,H);art(c,this.art,.16);
 rr(c,13,10,454,35,14,'#152b2dd9','#a1c39d44');T(c,'第 '+this.day+' 天  '+w.icon+' '+w.name,25,27,17,w.color,800);T(c,'剩余行动  '+('● '.repeat(this.actions))+('○ '.repeat(Math.max(0,this.maxActions-this.actions))),452,27,14,'#dce4b3',700,'right');
 // Dynamic miniature wilderness panorama.
 c.save();rr(c,14,56,452,132,18,null);c.clip();let sky=gradient(c,0,56,0,188,[[0,w.id==='sun'?'#698c8f':w.id==='cold'?'#526d8d':'#577e87'],[.7,w.id==='sun'?'#d1c296':'#7a9999'],[1,'#2d6261']]);c.fillStyle=sky;c.fillRect(14,56,452,132);
 if(this.rationEnabled()&&this.art?.complete&&this.art.naturalWidth){let scale=452/this.art.naturalWidth,ih=this.art.naturalHeight*scale;c.drawImage(this.art,14,56-(ih-132)*.49,452,ih);c.fillStyle='#102e3640';c.fillRect(14,56,452,132)}else{
 ell(c,71,92,21,21,w.id==='sun'?'#f3deb1':'#dce3d6');c.fillStyle='#4b7478';c.beginPath();c.moveTo(14,151);for(let j=0;j<10;j++)c.lineTo(14+j*53,115+(j%3)*14+(j%2)*-12);c.lineTo(466,188);c.lineTo(14,188);c.closePath();c.fill();c.fillStyle='#214c50';c.beginPath();c.moveTo(14,164);for(let j=0;j<12;j++)c.lineTo(14+j*44,149+Math.sin(j*1.5)*11);c.lineTo(466,188);c.lineTo(14,188);c.closePath();c.fill();
 for(let j=0;j<17;j++)branch(c,23+j*27,137+(j%3)*9,.38+((j*7)%5)*.04,j%2?'#285448':'#326653');
 c.fillStyle='#132f35';c.beginPath();c.moveTo(14,180);c.quadraticCurveTo(116,142,216,176);c.quadraticCurveTo(343,143,466,168);c.lineTo(466,188);c.lineTo(14,188);c.closePath();c.fill();}
 if(this.shelter){campIcon(c,'shelter',105,150,.95);if(this.shelterLevel>=2){c.beginPath();c.moveTo(72,145);c.lineTo(103,118);c.lineTo(135,145);c.lineWidth=4;c.strokeStyle='#f4d39a';c.stroke()}}else {rr(c,82,162,48,8,4,'#846b57');ell(c,106,165,24,6,'#5b5149')}
 if(this.dew)campIcon(c,'dew',224,158,.66);campIcon(c,'fire',168,155,this.fire?.78:.46);if(this.fire){c.save();c.globalAlpha=.18+Math.sin(this.t*7)*.04;ell(c,168,153,35,33,'#ffd699');c.restore()}
 // Display recovered persistent lanterns in a glimmering constellation.
 for(let i=0;i<this.target;i++){let x=294+i%4*45,y=113+Math.floor(i/4)*29+Math.sin(i*1.7)*3;lantern(c,x,y,i<this.seeds,this.target>4?.76:1)}
 if(w.id==='rain'||w.id==='storm'){c.save();c.globalAlpha=.33;for(let i=0;i<25;i++){let x=16+((i*73+this.t*53)%445),y=57+((i*23+this.t*125)%129);line(c,x,y,x-3,y+8,'#d1ebed',1)}c.restore()}
 if(w.id==='cold'){for(let i=0;i<22;i++){let x=16+((i*67+this.t*12)%445),y=57+((i*19+this.t*19)%130);ell(c,x,y,1.6,1.6,'#cbd7e8c0')}}
 c.restore();rr(c,14,56,452,132,18,null,'#abc4a78f',1.4);if(this.encounter()){rr(c,21,61,181,31,12,'#685b35e8','#ffd896',1.4);T(c,'✦ 奇遇：'+this.encounter().title,112,76,13,'#ffe9ad',800,'center')}else if(this.eventResolved.has(this.day)){rr(c,21,61,131,25,10,'#15372bda','#8bac82');T(c,'奇遇已处理',86,73,12,'#cde5b6',700,'center')}
 rr(c,14,197,144,35,12,'#c5aa7921','#c5aa7940');T(c,'木材 '+this.wood+'/'+this.cap(),86,214,15,'#f1d2a0',800,'center');
 rr(c,167,197,145,35,12,'#e0cf7e27','#e0cf7e4d');T(c,'灯芯 '+this.seeds+'/'+this.target,239,214,15,'#ffdf94',800,'center');
 rr(c,321,197,145,35,12,'#9eb58b1e','#9eb58b40');T(c,(this.shelterLevel>=2?'暖篷 Lv.'+this.shelterLevel:this.shelter?'帐篷':'露宿')+(this.dew?' + 集露器':''),393,214,13,this.shelter?'#bbe2aa':'#c1c9b2',700,'center');
 for(let i=0;i<4;i++){let r=ROUTES[i],ch=this.routeGain(r.id),x=13+i%2*234,y=245+Math.floor(i/2)*91,used=this.visited.has(r.id),bonus=this.bonuses[this.day-1]===r.id,disabled=used||(r.id==='ridge'&&this.water===0&&ch.water<0);
 rr(c,x,y,220,81,14,disabled?'#183335':gradient(c,x,y,x,y+81,[[0,'#416360'],[1,'#29474b']]),disabled?'#718a8833':r.color,disabled?1:1.2);ell(c,x+34,y+39,26,28,disabled?'#3d555348':'#172e36ad');c.save();if(disabled)c.globalAlpha=.35;campIcon(c,r.id,x+34,y+38,.76);c.restore();T(c,this.biome().routes[i],x+67,y+20,17,disabled?'#90a6a1':r.color,800);if(bonus&&!disabled)T(c,'丰收',x+206,y+20,12,'#f6d49d',750,'right');T(c,used?'今日已经去过':r.desc,x+67,y+42,13,'#bdd1c8',600);T(c,this.gainText(this.effective(ch))||'补给已满',x+67,y+63,13,ch.health<0||ch.water<0?'#ffd4a7':'#cbeec8',750);
 }
 T(c,this.biome().name+' · 营地'+(this.rationEnabled()?' · 干粮 '+this.rations:''),16,445,14,this.biome().col,800);rr(c,322,435,145,25,9,'#536355','#b4c49f');T(c,'营地工坊 ⟶',394,447,13,'#fbebc1',800,'center');
 const campItems=[{id:'shelter',name:this.shelterLevel?'升级暖篷':'搭帐篷',txt:this.shelterLevel>=3?'已满级':this.shelterLevel?'木-'+(this.shelterLevel+2)+' · 防寒+':'木-4 · 体+1',disable:this.shelterLevel>=3||this.wood<(this.shelterLevel?this.shelterLevel+2:4)},{id:'fire',name:'点篝火',txt:this.fire?'已点燃':'木-2 · 体+1',disable:this.fire||this.wood<2},{id:'rest',name:'休整',txt:'食水-1 · 体+3',disable:this.health===10||this.food<1||this.water<1},{id:'dew',name:'集露器',txt:this.dew?'每夜水+'+this.dewLevel:'木-3 · 每夜水+1',disable:this.dew||this.wood<3}];
 campItems.forEach((it,i)=>{let x=14+i*114,y=465,disabled=it.disable||this.visited.has(it.id);rr(c,x,y,108,86,12,disabled?'#173638':'#375a52',disabled?'#78918b39':'#abc4a37e');c.save();if(disabled)c.globalAlpha=.47;campIcon(c,it.id,x+54,y+20,.52);c.restore();T(c,it.name,x+54,y+45,14,disabled?'#88a5a0':'#e4edcc',800,'center');T(c,it.txt,x+54,y+67,11,disabled?'#8daca3':'#d7d9b2',650,'center')});
 rr(c,15,562,450,33,10,'#193236','#819b9133');T(c,this.message.length>28?this.message.slice(0,27)+'…':this.message,240,578,13,'#cfdfc7',650,'center');
 rr(c,16,603,448,48,13,'#29484a','#849e8a88');T(c,'结束今日',28,619,15,'#fff0c9',800);T(c,'食-'+this.costs().food+' 水-'+this.costs().water+(this.dew?' · 集露+'+this.dewLevel:''),28,637,12,'#c4d7cc',550);T(c,this.day<this.maxDay?'明日 '+this.weatherList[this.day].name:'最后一夜',450,619,14,'#dfd7b3',750,'right');T(c,this.nightHint(),450,637,11,'#a9bdcb',550,'right');T(c,'1–4 探索 · 5–8 营地 · E奇遇 · U工坊',240,667,12,'#a1bdb6',600,'center');
 this.fx.draw(c);
 if(this.workOpen){c.fillStyle='#081921e6';c.fillRect(0,0,W,H);rr(c,29,88,422,548,22,gradient(c,0,88,0,637,[[0,'#45655b'],[1,'#203942']]),'#bdd0ac');T(c,'野营工坊 · 设施升级',51,122,24,'#ffdfa3',850);rr(c,368,100,60,40,11,'#42635d','#a4b797');T(c,'×',398,120,25,'#e5edcf',800,'center');T(c,'剩余行动 '+this.actions+' · 木材 '+this.wood+' · 设施每次消耗1行动',51,151,13,'#e4ddbb',600);
  this.upgradeItems().forEach((u,i)=>{let y=174+i*96,ok=!u.max&&this.actions>0&&this.afford(u.cost)&&!this.visited.has(u.id==='dewUp'?'dew':u.id);rr(c,42,y,396,81,13,ok?'#47655c':'#304d4b',ok?'#e4d29c':'#7d9386');T(c,u.name,58,y+23,18,ok?'#f9ebc2':'#c4d6c8',800);T(c,u.desc,58,y+53,13,'#d4e4cd',600);T(c,u.max?'完成':this.gainText(u.cost),424,y+23,14,ok?'#ffe1a3':'#9eb4a8',750,'right')});rr(c,80,576,320,48,13,'#efcc8e');T(c,'返回营地',240,600,18,'#3b4b42',850,'center')}
 if(this.eventOpen&&this.encounter()){const ev=this.encounter();c.fillStyle='#081921df';c.fillRect(0,0,W,H);rr(c,42,147,396,397,24,gradient(c,42,147,42,544,[[0,'#456b66'],[1,'#203b43']]),'#e3c991aa',1.6);T(c,ev.icon,240,183,30,'#ffdfa3',800,'center');T(c,ev.title,240,218,25,'#ffe3a4',850,'center');let desc=ev.desc,lines=[];while(desc.length){lines.push(desc.slice(0,23));desc=desc.slice(23)}lines.slice(0,3).forEach((v,i)=>T(c,v,240,247+i*18,14,'#d7e9dc',600,'center'));ev.options.forEach((opt,i)=>{let y=303+i*85,ok=this.afford(opt.change)&&!(opt.change.seeds&&this.seeds>=this.target);rr(c,58,y,364,71,14,ok?'#385b56':'#263e43',ok?'#e5ca8a':'#7d9591',1.3);T(c,(i+1)+'  '+opt.label,77,y+24,17,ok?'#ffdf9f':'#96aba7',800);T(c,this.gainText(this.effective(opt.change))+(ok?'':' · 条件不足'),77,y+49,14,ok?'#ddedcf':'#a6b8b5',600)});rr(c,110,482,260,44,13,'#1b353c','#9aafa9');T(c,'暂不参与 / 跳过',240,504,16,'#c4d8d0',700,'center')}
 if(this.report){let r=this.report;c.fillStyle='#081921db';c.fillRect(0,0,W,H);rr(c,56,177,368,321,24,gradient(c,56,177,56,498,[[0,'#335c60'],[1,'#203d44']]),'#b2cbbb9c',1.6);T(c,'第 '+r.day+' 夜',240,205,26,'#f4e3ad',850,'center');T(c,'篝火旁，记录今天的旅程。',240,240,15,'#cedcd5',600,'center');
 rr(c,78,260,324,91,14,'#142d32cb');T(c,'食物 -'+r.food+'   饮水 -'+r.water,240,283,17,'#e3d8b6',800,'center');T(c,r.damage?'体力 -'+r.damage+'  ·  剩余 '+r.health:'睡得安稳，体力保持 '+r.health,240,314,17,r.damage?'#ffbdb0':'#bce3ba',800,'center');let notes=r.reasons.length?r.reasons:['今晚没有额外风险'];notes.slice(0,4).forEach((v,i)=>T(c,v,240,358+i*16,13,'#d4e2d2',600,'center'));
 rr(c,81,416,318,59,16,'#eacb92');T(c,'迎接下一天',240,446,20,'#293d3a',850,'center')}
 }
}
g.ArcadeNew=Object.assign(g.ArcadeNew||{},{bakery:Bakery,camp:Camp});
})(typeof window==='undefined'?globalThis:window);

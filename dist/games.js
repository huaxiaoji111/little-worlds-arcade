(function(g){
'use strict';
const {clamp,rand}=ArcadeCore,W=480,H=680,PI=Math.PI;
const colors={reef:'#7ce9e9',train:'#ffc38d'};
const difficulty=(api)=>api&&['casual','expert'].includes(api.difficulty)?api.difficulty:'normal';
const REEF_PRESETS={
 casual:{oxy:38,time:105,hp:4,jellies:5,burn:.82,damage:2,speed:1.06,chain:6.2},
 normal:{oxy:30,time:90,hp:3,jellies:7,burn:1,damage:3,speed:1,chain:4.8},
 expert:{oxy:25,time:85,hp:3,jellies:10,burn:1.22,damage:5,speed:1.02,chain:3.8}
};
const TRAIN_PRESETS={
 casual:{hp:4,speed:.35,max:.75,rate:.0028,interval:1.62,min:.95,hazard:.54,shield:5,deliver:5,express:1,clean:4},
 normal:{hp:3,speed:.43,max:.84,rate:.004,interval:1.42,min:.77,hazard:.79,shield:4,deliver:6,express:2,clean:5},
 expert:{hp:2,speed:.48,max:.99,rate:.0052,interval:1.28,min:.61,hazard:.94,shield:3.2,deliver:8,express:3,clean:7}
};
function ellipse(ctx,x,y,rx,ry,fill,stroke=null,lw=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
function rr(ctx,x,y,w,h,r,fill,stroke){const v=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+v,y);ctx.arcTo(x+w,y,x+w,y+h,v);ctx.arcTo(x+w,y+h,x,y+h,v);ctx.arcTo(x,y+h,x,y,v);ctx.arcTo(x,y,x+w,y,v);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function txt(ctx,t,x,y,size,color,align='center',weight='600'){ctx.font=(Math.round(Number(weight)/100)*100||600)+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y)}
function glow(ctx,fn,color,blur=15){ctx.save();ctx.shadowBlur=blur;ctx.shadowColor=color;fn();ctx.restore()}
function diamond(ctx,x,y,r,color){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.78,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.78,y);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#ffffff8c';ctx.lineWidth=1.2;ctx.stroke();ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.strokeStyle='#ffffff60';ctx.stroke()}
const REEF_ZONES=[
 {name:'珊瑚浅湾',colors:['#19758b','#195479','#07152b'],current:0,burn:.94,rare:1.05,oxygen:.15,jelly:.85,hazards:0},
 {name:'翡翠洋流',colors:['#1d826b','#14516a','#0a1c3b'],current:23,burn:1,rare:1.2,oxygen:.12,jelly:.9,hazards:1},
 {name:'海底遗迹',colors:['#31648b','#383263','#130e30'],current:8,burn:1.08,rare:1.4,oxygen:.11,jelly:1,hazards:2},
 {name:'极地冷泉',colors:['#4386ac','#29496d','#172941'],current:11,burn:1.13,rare:1.42,oxygen:.16,jelly:1.05,hazards:3},
 {name:'星火热泉',colors:['#52738d','#593b68','#2d142f'],current:17,burn:1.2,rare:1.65,oxygen:.13,jelly:1.15,hazards:4},
 {name:'深渊秘境',colors:['#254d76','#44356b','#140e2f'],current:20,burn:1.24,rare:1.85,oxygen:.14,jelly:1.25,hazards:5}
];
const REEF_GOALS=[300,450,600,750,900,1100];
const REEF_GEAR=[
 {id:'oxygen',icon:'O₂',name:'氧压储罐',desc:'氧气上限 +10 秒，补满',color:'#8feaff'},
 {id:'magnet',icon:'◇',name:'磁力采集器',desc:'采集半径 +11，连采延长',color:'#ffdca3'},
 {id:'armor',icon:'♥',name:'陶瓷潜水甲',desc:'最大护甲 +1，立即修复 2 格',color:'#ffacac'},
 {id:'engine',icon:'»',name:'潮汐推进器',desc:'移动速度 +14%，冲刺更快',color:'#b0f8bd'},
 {id:'scanner',icon:'✦',name:'遗物探测仪',desc:'遗物价值 +40%，更多珍稀发现',color:'#e9c5ff'},
 {id:'stasis',icon:'✧',name:'冷泉隔离层',desc:'耗氧 -14%，热泉伤害降低',color:'#b4dcff'}
];
class Reef{
 constructor(api){
  this.api=api;this.difficulty=difficulty(api);this.cfg={...REEF_PRESETS[this.difficulty]};this.scenario=api.scenario&&api.scenario.stage?api.scenario:null;this.zoneIndex=this.scenario?clamp(Math.floor(this.scenario.stage)-1,0,5):0;
  if(this.scenario){this.cfg.time+=18+this.zoneIndex*8;this.cfg.oxy+=3;this.cfg.hp+=this.zoneIndex>=3?1:0}
  this.zone=REEF_ZONES[this.zoneIndex];this.target=this.scenario?Number(this.scenario.goal||REEF_GOALS[this.zoneIndex]):0;this.diveGoal=[2,2,3,3,4,4][this.zoneIndex];this.rareGoal=[1,2,2,3,4,5][this.zoneIndex];
  this.maxOxygen=this.cfg.oxy;this.maxTime=this.cfg.time;this.maxHP=this.cfg.hp;this.player={x:240,y:72,tx:240,ty:72,hp:this.maxHP,inv:0};
  this.oxygen=this.maxOxygen;this.time=this.maxTime;this.bank=0;this.bag=0;this.cool=0;this.boost=0;this.maxDepth=0;this.t=0;this.spawnClock=0;this.loot=[];this.jellies=[];this.hazards=[];this.particles=[];this.keys={};this.isDown=false;this.done=false;
  this.gear=1;this.nextGear=[130,310,560,920,1350,1900,2600];this.chain=0;this.chainTimer=0;this.bestChain=0;this.relicBag=0;this.relics=0;this.dives=0;this.oxygenPlants=0;this.pearls=0;this.pearlBag=0;this.crystals=0;this.crystalBag=0;this.shields=0;this.bubbleShield=0;this.guardHits=0;this.missions=0;this.missionProgress=0;this.missionType='relic';this.missionCycle=['relic','pearl','dive','crystal','chain'];this.missionChain=0;this.collection={coral:0,pearl:0,relic:0,crystal:0};
  this.mods={oxygen:0,magnet:0,armor:0,engine:0,scanner:0,stasis:0};this.gearOffers=null;this.zoneVisits=new Set([this.zone.name]);this.cache=null;this.cacheUsed=false;this.cacheRefills=0;this.bg=new Image();this.bg.src=this.zoneIndex>=2?'scene-reef-depth.webp':'reef.webp';
  this.populateZone();this.bubbles=Array.from({length:44},()=>({x:rand(0,W),y:rand(0,H),r:rand(1,3.5),s:rand(8,35)}));
 }
 populateZone(){
  this.loot=[];this.jellies=[];this.hazards=[];
  for(let i=0;i<34;i++)this.spawnLoot(i,i===0?'relic':i===1?'oxygen':i===2?'pearl':i===3&&this.zoneIndex>=2?'crystal':i===4&&this.zoneIndex>=3?'shield':null);
  let count=Math.max(4,Math.round(this.cfg.jellies*this.zone.jelly));
  for(let i=0;i<count;i++)this.jellies.push({x:rand(50,430),y:rand(208,625),base:rand(20,460),phase:rand(0,PI*2),speed:rand(.45,1.05)*(this.difficulty==='expert'?1.17:this.difficulty==='casual'?.85:1),r:rand(13,21),guardian:i%5===0&&this.zoneIndex>=2});
  if(this.zoneIndex>=1){let type=this.zoneIndex===1?'current':this.zoneIndex===2?'ruin':this.zoneIndex===3?'cold':this.zoneIndex===4?'heat':'abyss';
   for(let i=0;i<this.zone.hazards;i++){this.hazards.push({x:65+(i%4)*116,y:360+Math.floor(i/4)*98+rand(-44,75),phase:rand(0,6),r:rand(25,39),type,touch:0})}}
 }
 spawnLoot(i,force=null){
  let y=rand(156,631),roll=Math.random(),kind=force||(roll<this.zone.oxygen?'oxygen':roll<this.zone.oxygen+.035+(this.zoneIndex>=3?.03:0)?'shield':roll<this.zone.oxygen+.14+(this.mods.scanner*.035)&&y>310?'relic':roll<.31&&this.zoneIndex>=2?'crystal':roll<.45?'pearl':'treasure');
  if(kind==='relic')y=rand(400,625);if(kind==='oxygen'||kind==='shield')y=rand(190,555);if(kind==='crystal')y=rand(365,630);if(kind==='pearl')y=rand(235,525);
  let value=kind==='relic'?75:kind==='crystal'?48:kind==='pearl'?23:kind==='treasure'?(y>480?30:y>315?20:10):0;
  if(value)value=Math.ceil(value*this.zone.rare*(kind==='relic'?1+.40*this.mods.scanner:1));
  this.loot.push({x:rand(32,448),y,r:kind==='relic'?13:rand(8,12),kind,value,phase:rand(0,PI*2),i})
 }
 missionInfo(){let k=this.missionType;return {name:{relic:'远古遗物',pearl:'珍珠清单',dive:'安全回航',crystal:'晶矿采样',chain:'连采挑战'}[k],target:{relic:2,pearl:3,dive:2,crystal:3,chain:5}[k]+Math.min(2,Math.floor(this.missions/5)),reward:55+this.zoneIndex*15+this.missions*10}}
 advanceMission(delta){this.missionProgress+=delta;let q=this.missionInfo();if(this.missionProgress>=q.target){this.bank+=q.reward;this.missions++;this.missionType=this.missionCycle[this.missions%this.missionCycle.length];if(this.missionType==='crystal'&&this.zoneIndex<2)this.missionType='pearl';this.missionProgress=0;this.part(this.player.x,this.player.y,'#f7efaf',22);this.api.sfx('bank');this.api.toast('采集委托完成 · +'+q.reward+' 分')}}
 hud(){return [{label:'已入库',value:this.bank+'',sub:'分'},{label:'氧气',value:Math.ceil(Math.max(0,this.oxygen))+'秒',pct:this.oxygen/this.maxOxygen,color:'#72e2ee'},{label:'时间',value:Math.ceil(Math.max(0,this.time))+'秒',pct:this.time/this.maxTime},{label:'护甲',value:'♥'.repeat(Math.max(0,this.player.hp)),color:'#ff9c93'}]}
 control(){return '<span class="hinttext">六大海域 · 海底委托<br>入库升级，三选一装备</span><button class="ctrl good" id="dash">冲刺</button><button class="ctrl" id="surface">上浮</button>'+(this.zoneIndex>=2?'<button class="ctrl" data-action="cache"'+(!this.cacheAvailable()?' disabled':'')+'>'+ (this.cacheUsed?'浮标已用':this.cache?'浮标补给':'部署浮标')+'</button>':'')}
 bankLoot(){
  if(!this.bag||this.done||this.time<=0||this.oxygen<=0||this.player.hp<=0)return;let gained=this.bag;this.bank+=gained;this.relics+=this.relicBag;this.pearls+=this.pearlBag;this.crystals+=this.crystalBag;this.dives++;
  if(this.missionType==='relic')this.advanceMission(this.relicBag);else if(this.missionType==='pearl')this.advanceMission(this.pearlBag);else if(this.missionType==='crystal')this.advanceMission(this.crystalBag);else if(this.missionType==='dive')this.advanceMission(1);else if(this.missionType==='chain')this.missionProgress=Math.max(this.missionProgress,this.missionChain),this.advanceMission(0);
  this.cache=null;this.cacheUsed=false;this.bag=0;this.relicBag=0;this.pearlBag=0;this.crystalBag=0;this.chain=0;this.chainTimer=0;this.missionChain=0;this.part(this.player.x,this.player.y,'#ffe6ae',28);this.api.sfx('bank');
  if(this.target&&this.bank>=this.target&&this.dives>=this.diveGoal&&this.relics+this.crystals>=this.rareGoal){this.finish('海域探索完成','本次远征目标已经达成，所有珍宝均安全入库。',true);return}
  this.maybeGear();
  // Expeditions change terrain on safe banking, never strand a player mid-dive.
  let unlock=Math.min(5,Math.floor(this.dives/2));if(!this.scenario&&unlock>this.zoneIndex){this.zoneIndex=unlock;this.zone=REEF_ZONES[unlock];if(unlock>=2)this.bg.src='scene-reef-depth.webp';this.zoneVisits.add(this.zone.name);this.populateZone();this.api.toast('新海域解锁 · '+this.zone.name);this.api.sfx('boost')}
  else this.api.toast('珍宝入库 +'+gained);
 }
 maybeGear(){if(!this.gearOffers&&this.gear<=this.nextGear.length&&this.bank>=this.nextGear[this.gear-1]){this.gearOffers=[...REEF_GEAR].sort((a,b)=>this.mods[a.id]-this.mods[b.id]+(Math.random()-.5)*.5).slice(0,3);this.isDown=false;this.keys={};this.player.tx=this.player.x;this.player.ty=this.player.y;this.api.sfx('boost');this.api.toast('新装备 · 选择一项成长方向')}}
 chooseGear(i){if(!this.gearOffers||!this.gearOffers[i])return;let m=this.gearOffers[i];this.gear++;this.mods[m.id]++;
  if(m.id==='oxygen'){this.maxOxygen+=10;this.oxygen=this.maxOxygen}
  if(m.id==='armor'){this.maxHP++;this.player.hp=Math.min(this.maxHP,this.player.hp+2)}this.gearOffers=null;this.cool=0;this.api.sfx('boost');this.api.toast(m.name+' · 装备 Lv.'+this.gear);this.maybeGear()
 }
 collectLoot(q){let p=this.player;
  if(q.kind==='oxygen'){this.oxygen=Math.min(this.maxOxygen,this.oxygen+8);this.oxygenPlants++;this.part(q.x,q.y,'#96ffc7',15);this.api.toast('氧藻 · 恢复 8 秒氧气');this.api.sfx('collect');return}
  if(q.kind==='shield'){this.bubbleShield=Math.max(this.bubbleShield,8);this.shields++;this.part(q.x,q.y,'#b8f4ff',18);this.api.toast('泡泡护甲 · 8 秒防护');this.api.sfx('boost');return}
  this.chain=this.chainTimer>0?this.chain+1:1;this.chainTimer=this.cfg.chain+this.mods.magnet*.8;this.bestChain=Math.max(this.bestChain,this.chain);this.missionChain=Math.max(this.missionChain,this.chain);
  let bonus=Math.floor(q.value*Math.min(.92,Math.max(0,this.chain-2)*.14)),gained=q.value+bonus;this.bag+=gained;let key=q.kind==='treasure'?'coral':q.kind;this.collection[key]=(this.collection[key]||0)+1;
  if(q.kind==='relic'){this.relicBag++;this.part(q.x,q.y,'#ffda8a',24);this.api.toast('远古遗物 +'+gained+' · 安全入库才计分！')}
  else if(q.kind==='pearl'){this.pearlBag++;this.part(q.x,q.y,'#ffcaed',12)}
  else if(q.kind==='crystal'){this.crystalBag++;this.part(q.x,q.y,'#c7a9ff',20);this.api.toast('星晶矿 +'+gained)}
  else {this.part(q.x,q.y,q.value>=30?'#ffd088':'#77e4ff');if(this.chain>=3&&this.chain%3===0)this.api.toast('连采 ×'+this.chain+' · 价值加成')}
  this.api.sfx('collect')
 }
 move(x,y){this.player.tx=clamp(x,19,W-19);this.player.ty=clamp(y,47,H-25)}
 pointer(type,x,y){if(this.gearOffers){if(type==='down'&&y>=236&&y<=464){let i=Math.floor((y-236)/76);this.chooseGear(i)}return}if(type==='down'||type==='move'&&this.isDown){this.isDown=true;this.move(x,y)}if(type==='up'||type==='cancel')this.isDown=false}
 key(key,down){if(this.done)return;if(this.gearOffers){if(down&&['1','2','3'].includes(key))this.chooseGear(Number(key)-1);return}this.keys[key]=down;if(down&&key===' ')this.dash();if(down&&key==='f')this.surface();if(down&&(key==='c'||key==='C'))this.action('cache')}
 cacheAvailable(){if(this.done||this.zoneIndex<2||this.gearOffers||this.cacheUsed||this.time<=0||this.oxygen<=0||this.player.hp<=0)return false;
 if(!this.cache)return this.player.y>=240&&this.player.y<=535&&this.oxygen>10&&this.oxygen<this.maxOxygen-1;
 return this.cache.armed&&Math.hypot(this.player.x-this.cache.x,this.player.y-this.cache.y)<30&&this.oxygen<this.maxOxygen-1}
 action(a){if(a!=='cache'||!this.cacheAvailable())return false;let p=this.player;if(!this.cache){const cost=this.difficulty==='expert'?8:7;this.oxygen-=cost;this.cache={x:p.x,y:p.y,armed:false};this.api.toast('补给浮标已部署 · 远离后返航补氧');this.part(p.x,p.y,'#91efff',15);return true}
 this.oxygen=Math.min(this.maxOxygen,this.oxygen+this.maxOxygen*.44);this.cache=null;this.cacheUsed=true;this.cacheRefills++;this.api.toast('返航补氧 · 浮标每次入库仅可使用一次');this.part(p.x,p.y,'#b0fafa',24);this.api.sfx('bank');return true}
 surface(){if(this.gearOffers)return;this.player.ty=65;this.player.tx=this.player.x;this.api.toast('自动上浮')}
 dash(){if(this.cool>0||this.gearOffers)return;this.cool=Math.max(2,5-this.mods.engine*.8-(this.gear-1)*.27);this.boost=.85;this.api.sfx('boost');this.api.toast('冲刺 · 暂时免伤')}
 part(x,y,color,n=10){for(let i=0;i<n;i++)this.particles.push({x,y,vx:rand(-75,75),vy:rand(-85,35),life:rand(.25,.7),color})}
 hit(source,damage){let p=this.player;if(p.inv||this.boost||this.bubbleShield>0)return false;p.hp--;p.inv=1.75;this.oxygen=Math.max(0,this.oxygen-damage);this.chain=0;this.chainTimer=0;this.part(p.x,p.y,'#ff9e9c',15);this.api.sfx('hit');this.api.toast(source+' · 氧气 -'+damage+' · 连采中断');return true}
 finish(title,copy,won=false){if(this.done)return;this.done=true;this.api.end(this.bank,title,copy,[['海域探索',this.zoneVisits.size+' / 6'],['遗物 / 星晶',this.relics+' / '+this.crystals],['委托完成',this.missions+' 次'],['装备等级',this.gear],['最高连采',this.bestChain],['安全回航',this.dives+' 次'],['浮标补给',this.cacheRefills+' 次']],{campaignQualified:won,reason:won?'积分、安全回航和珍稀收藏目标已达成':'需要在时限内完成积分、安全回航及珍稀收藏目标'})}
 update(dt){if(this.done||this.gearOffers)return;this.t+=dt;this.time=Math.max(0,this.time-dt);let p=this.player;if(this.time<=0||this.oxygen<=0||p.hp<=0){this.finish(this.time<=0?'探险结束':this.oxygen<=0?'氧气耗尽':'护甲耗尽',this.bag?'未入库珍宝随最后一次潜水丢失。':'成功带回海底珍宝。');return}this.cool=Math.max(0,this.cool-dt);this.boost=Math.max(0,this.boost-dt);p.inv=Math.max(0,p.inv-dt);this.bubbleShield=Math.max(0,this.bubbleShield-dt);this.chainTimer=Math.max(0,this.chainTimer-dt);if(this.chainTimer<=0)this.chain=0;
  const mx=(this.keys.ArrowRight||this.keys.d?1:0)-(this.keys.ArrowLeft||this.keys.a?1:0),my=(this.keys.ArrowDown||this.keys.s?1:0)-(this.keys.ArrowUp||this.keys.w?1:0);if(mx||my){p.tx=clamp(p.tx+mx*280*dt,19,W-19);p.ty=clamp(p.ty+my*280*dt,47,H-25)}
  let dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),step=Math.min(d,(this.boost?525:235+(this.gear-1)*5)*this.cfg.speed*(1+this.mods.engine*.14)*dt);if(d>.1){p.x+=dx/d*step;p.y+=dy/d*step}
  if(p.y>130){p.x=clamp(p.x+Math.sin(this.t*.65+p.y/145)*this.zone.current*dt,19,W-19);this.oxygen-=dt*this.cfg.burn*this.zone.burn*Math.max(.48,1-.14*this.mods.stasis)*(p.y>505&&this.difficulty==='expert'?1.11:1)}
  else if(p.y<112){this.oxygen=Math.min(this.maxOxygen,this.oxygen+dt*19);this.bankLoot();if(this.done||this.gearOffers)return}
  if(this.cache&&Math.hypot(p.x-this.cache.x,p.y-this.cache.y)>85)this.cache.armed=true;this.maxDepth=Math.max(this.maxDepth,p.y);this.spawnClock+=dt;if(this.spawnClock>Math.max(.7,1.4-.07*this.zoneIndex)&&this.loot.length<38){this.spawnClock=0;this.spawnLoot(this.t)}
  if(p.y>130)for(let i=this.loot.length-1;i>=0;i--){let q=this.loot[i];if(Math.hypot(p.x-q.x,p.y-q.y)<(this.boost?43:26)+this.mods.magnet*11){this.collectLoot(q);this.loot.splice(i,1)}}
  for(let j of this.jellies){let swing=240+Math.sin(this.t*j.speed+j.phase)*Math.min(205,145+j.r*2),jy=j.y+Math.sin(this.t*1.2+j.phase)*12;if(j.guardian&&p.y>330){j.x+=clamp(p.x-j.x,-68*dt,68*dt)}else j.x=swing;
   if(Math.hypot(p.x-j.x,p.y-jy)<j.r+13&&this.hit(j.guardian?'遗迹守卫撞击':'水母撞击',this.cfg.damage)){if(j.guardian)this.guardHits++}}
  for(let h of this.hazards){h.touch=Math.max(0,h.touch-dt);let active=Math.sin(this.t*1.9+h.phase)>.45;if(active&&!h.touch&&p.y>210&&Math.hypot(p.x-h.x,p.y-h.y)<h.r+10){h.touch=1.8;
   if(h.type==='current'){p.x=clamp(p.x+45,19,W-19);this.oxygen=Math.max(1,this.oxygen-1);this.api.toast('潮流偏移 · 注意航向')}
   else if(h.type==='cold'&&!this.bubbleShield&&!this.boost){this.oxygen=Math.max(0,this.oxygen-Math.max(1,5-this.mods.stasis*2));this.part(p.x,p.y,'#acddff',15);this.api.toast('冷泉涌动 · 氧气消耗');}
   else if(h.type==='heat'||h.type==='abyss'||h.type==='ruin')this.hit(h.type==='heat'?'热泉喷发':h.type==='abyss'?'深渊脉冲':'遗迹冲击',Math.max(1,4-this.mods.stasis));
  }}
  for(let q of this.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt}this.particles=this.particles.filter(q=>q.life>0);for(let b of this.bubbles){b.y-=b.s*dt;if(b.y<-12){b.y=H+12;b.x=rand(0,W)}}
  const dash=document.getElementById('dash');if(dash){dash.disabled=this.cool>.02;dash.textContent=this.cool>.02?'冲刺 '+Math.ceil(this.cool):'冲刺'}
  if(this.oxygen<=0||p.hp<=0||this.time<=0){let title=this.time<=0?'探险结束':this.oxygen<=0?'氧气耗尽':'护甲耗尽';this.finish(title,this.bag?'未入库珍宝随最后一次潜水丢失。':'成功带回海底珍宝。')}
 }
 draw(c){let grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,this.zone.colors[0]);grad.addColorStop(.25,this.zone.colors[1]);grad.addColorStop(.68,this.zone.colors[2]);grad.addColorStop(1,'#07152b');c.fillStyle=grad;c.fillRect(0,0,W,H);
 if(this.bg.complete&&this.bg.naturalWidth){c.save();c.globalAlpha=.23;let w=this.bg.naturalWidth,h=this.bg.naturalHeight,s=Math.max(W/w,H/h);c.drawImage(this.bg,(W-w*s)/2,(H-h*s)/2,w*s,h*s);c.restore()}
 c.save();c.globalAlpha=.13;for(let i=0;i<6;i++){c.fillStyle='#a6efff';c.beginPath();c.moveTo(i*88-120,0);c.lineTo(i*88-76,0);c.lineTo(i*95+95,500);c.lineTo(i*95+25,500);c.closePath();c.fill()}c.restore();
 c.fillStyle='#7ee7ef16';c.fillRect(0,0,W,112);c.setLineDash([6,7]);c.strokeStyle='#76e8eaa0';c.beginPath();c.moveTo(0,112);c.lineTo(W,112);c.stroke();c.setLineDash([]);txt(c,this.zone.name+' · 安全浮台',240,22,16,'#d8fffd');
 rr(c,11,31,458,24,8,'#083246cc','#9ce4e544');txt(c,'装备 Lv.'+this.gear+' · '+(this.gear<=this.nextGear.length?'升级 '+this.bank+'/'+this.nextGear[this.gear-1]:'装备已满级'),22,47,12,'#fde5ab','left');txt(c,this.target?'远征目标 '+this.bank+'/'+this.target:'已探索 '+this.zoneVisits.size+'/6 海域',458,47,12,'#e2fffc','right');
 if(this.gear<=this.nextGear.length){c.fillStyle='#a4dcf6aa';c.fillRect(14,52,452*clamp(this.bank/this.nextGear[this.gear-1],0,1),2)}
 let mission=this.missionInfo();rr(c,11,61,458,24,7,'#102b42cc','#9ce4e53b');txt(c,'委托 · '+mission.name+' '+this.missionProgress+'/'+mission.target,22,77,12,'#d8ffed','left');txt(c,'奖励 +'+mission.reward,458,77,12,'#ffe7ab','right');
 if(this.target){rr(c,11,89,458,20,7,'#0e3445cc','#97dce766');txt(c,'安全回航 '+this.dives+'/'+this.diveGoal,22,100,12,'#b2f6df','left');txt(c,'珍稀品（遗物/星晶） '+(this.relics+this.crystals)+'/'+this.rareGoal,458,100,12,'#f8e5af','right')}
 if(this.zone.current>0){c.save();c.globalAlpha=.26;for(let i=0;i<6;i++){let y=190+i*76,sign=Math.sin(this.t*.65+y/145)>0?1:-1;for(let j=0;j<5;j++){let x=((this.t*16*sign+j*110+1200)%W+W)%W;c.beginPath();c.moveTo(x-sign*10,y);c.lineTo(x+sign*9,y);c.lineTo(x+sign*4,y-4);c.moveTo(x+sign*9,y);c.lineTo(x+sign*4,y+4);c.strokeStyle='#afeafd';c.lineWidth=1.5;c.stroke()}}c.restore()}
 for(let h of this.hazards){let active=Math.sin(this.t*1.9+h.phase)>.45,color=h.type==='heat'?'#ff9c72':h.type==='cold'?'#8bdfff':h.type==='current'?'#7debcf':'#d89bff';c.save();c.globalAlpha=active?.9:.42;ellipse(c,h.x,h.y,h.r,h.r,active?color+'27':null,color,2);ellipse(c,h.x,h.y,14,10,color+'80',color,1);for(let k=0;k<5;k++){let xx=h.x+Math.sin(k*1.8+this.t)*h.r*.7, yy=h.y+Math.cos(k*2+this.t*2)*h.r*.7;ellipse(c,xx,yy,active?4:2,active?4:2,color)}c.restore();if(active)txt(c,h.type==='heat'?'热泉':h.type==='cold'?'冷泉':h.type==='current'?'回旋流':'脉冲',h.x,h.y+h.r+12,10,color)}
 for(let i=1;i<=5;i++){const y=120+i*100;c.strokeStyle='#b9dbe909';c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();txt(c,Math.round(y/6)+'m',14,y-7,10,'#88aabd80','left')}
 for(let b of this.bubbles)ellipse(c,b.x,b.y,b.r,b.r,null,'#b5eeff40');
 for(let q of this.loot){let bob=Math.sin(this.t*2+(q.phase||0))*4,y=q.y+bob,r=q.r||10;
  if(q.kind==='oxygen'){glow(c,()=>{ellipse(c,q.x,y,9,13,'#47b995','#b9ffd6',1.5);ellipse(c,q.x-7,y+3,4,8,'#65edb5');ellipse(c,q.x+7,y+2,4,8,'#65edb5');ellipse(c,q.x,y-4,3,3,'#dcffea')},'#85ffc0',16);txt(c,'氧藻 +8',q.x,y+23,11,'#a7ffd2');continue}
  if(q.kind==='shield'){glow(c,()=>{ellipse(c,q.x,y,13,13,'#9be9ff34','#aff1ff',2);ellipse(c,q.x-4,y-5,3,3,'#ffffff')},'#89eaff',15);txt(c,'护甲泡泡',q.x,y+23,11,'#b8faff');continue}
  let color=q.kind==='relic'?'#ffdd94':q.kind==='pearl'?'#f5b5e4':q.kind==='crystal'?'#c6a7ff':q.value>=30?'#ffcc6f':q.value>=20?'#b39aff':'#7ce9e9';glow(c,()=>{if(q.kind==='pearl'){ellipse(c,q.x,y,10,10,color,'#ffeaf7',1.5);ellipse(c,q.x-3,y-4,3,3,'#fefaff')}else if(q.kind==='crystal'){diamond(c,q.x-5,y+1,r*.72,color);diamond(c,q.x+4,y-5,r,color)}else diamond(c,q.x,y,r,color);if(q.kind==='relic'){ellipse(c,q.x,y,18,18,null,'#ffe7a97a',1.5);ellipse(c,q.x,y,22,22,null,'#ffbd5333',1)}},color,13);txt(c,({relic:'遗物 +',pearl:'珍珠 +',crystal:'星晶 +'}[q.kind]||'+')+q.value,q.x,y+24,11,q.kind==='relic'?'#ffebaf':'#c8ecf7')
 }
 for(let j of this.jellies){let y=j.y+Math.sin(this.t*1.2+j.phase)*12;glow(c,()=>{c.beginPath();c.ellipse(j.x,y,j.r,j.r*.75,0,PI,2*PI);c.quadraticCurveTo(j.x+j.r*.55,y+5,j.x,y+1);c.quadraticCurveTo(j.x-j.r*.55,y+5,j.x-j.r,y);c.fillStyle=j.guardian?'#ffba909c':'#e08acb9c';c.fill();c.strokeStyle=j.guardian?'#ffc895':'#ffbbeb';c.stroke();for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(j.x+i*j.r*.3,y+1);c.quadraticCurveTo(j.x+i*j.r*.3+Math.sin(this.t*5+i)*7,y+10,j.x+i*j.r*.3,y+24);c.strokeStyle='#ffacdcaa';c.stroke()}},'#ff99db',12)}
 let p=this.player;c.save();c.translate(p.x,p.y);let angle=Math.atan2(p.ty-p.y,p.tx-p.x);if(Math.hypot(p.tx-p.x,p.ty-p.y)<4)angle=0;c.rotate(angle*.2);if(p.inv&&Math.floor(this.t*12)%2)c.globalAlpha=.4;
 if(this.boost||this.bubbleShield){ellipse(c,0,0,32,32,this.bubbleShield?'#9bf4ff20':null,'#93ffff',3);ellipse(c,0,0,40,40,null,'#85fff344')}
 glow(c,()=>{rr(c,-13,-7,26,27,10,'#e8a952','#fff2ad');rr(c,-11,17,8,8,4,'#a9d8d9');rr(c,3,17,8,8,4,'#a9d8d9');ellipse(c,0,-8,15,15,'#d6a45b','#fff1bc',3);ellipse(c,2,-9,10,9,'#103b51','#8bf1f6',1.5);ellipse(c,5,-12,3,2,'#e0ffff');rr(c,-24,1,10,6,3,'#f4cc8e');rr(c,14,1,10,6,3,'#f4cc8e')},'#ffdb89',13);c.restore();
 if(this.bag){let bx=clamp(p.x,60,W-60);rr(c,bx-56,p.y+29,112,22,10,'#102d40df','#ffe39c80');txt(c,'背包 '+this.bag+(this.relicBag?' · ◈'+this.relicBag:''),bx,p.y+44,12,'#ffe4a4')}
 if(this.chain>=2&&this.chainTimer>0){const x=clamp(p.x,65,W-65),y=Math.max(66,p.y-41);rr(c,x-55,y-15,110,24,9,'#164559e8','#d2ffff8c');txt(c,'连采 ×'+this.chain+(this.chain>2?' 加成':''),x,y+1,12,'#b9ffff');c.fillStyle='#a7efff';c.fillRect(x-49,y+6,98*this.chainTimer/(this.cfg.chain+this.mods.magnet*.8),2)}
 if(this.cache){let b=this.cache;glow(c,()=>{ellipse(c,b.x,b.y,14,14,b.armed?'#73dcf2':'#366d83');rr(c,b.x-6,b.y-13,12,26,4,'#c8f7ff','#378ba2');txt(c,'O₂',b.x,b.y+4,10,'#1c5a6d');txt(c,b.armed?'返航补给':'离开后激活',b.x,b.y-23,13,'#abf8ff')},'#8ae6ff',12)}
 for(let q of this.particles){c.globalAlpha=clamp(q.life*3,0,1);ellipse(c,q.x,q.y,2.7,2.7,q.color)}c.globalAlpha=1;
 if(this.gearOffers){c.fillStyle='#071528dc';c.fillRect(0,0,W,H);rr(c,25,158,430,351,22,'#13364b','#95eaf5');txt(c,'珍宝装备进阶',240,195,25,'#ffe5a2');txt(c,'选择一种升级方向 · 潜水计时已暂停',240,217,13,'#a6daea');this.gearOffers.forEach((q,i)=>{let y=237+i*76;rr(c,45,y,390,66,12,'#24516b',q.color);txt(c,q.icon,75,y+38,23,q.color);txt(c,(i+1)+' · '+q.name,109,y+25,17,q.color,'left');txt(c,q.desc,109,y+47,12,'#d4edf5','left')});txt(c,'点击卡片 / 数字键 1–3',240,489,12,'#8fd9ed')}
 if(this.oxygen<9&&!this.gearOffers){c.strokeStyle='rgba(255,105,117,'+(.25+Math.sin(this.t*7)*.17)+')';c.lineWidth=12;c.strokeRect(0,0,W,H);txt(c,'氧气不足，立即上浮！',240,H-20,18,'#ffd6d6')}
 }
}
const TRAIN_ZONES=[
 {name:'暮光配送',sky:['#302144','#ef9d87','#2c284a'],express:5,repair:8,battery:11,route:7,signal:0,volatile:9,traffic:1,pace:1},
 {name:'高架急行',sky:['#102c57','#61bde2','#2a315e'],express:3,repair:9,battery:10,route:6,signal:0,volatile:8,traffic:1,pace:1.04},
 {name:'蓝湾补给',sky:['#12485a','#77e5d0','#20415c'],express:4,repair:4,battery:6,route:5,signal:0,volatile:7,traffic:.85,pace:1.03},
 {name:'星环疾驰',sky:['#402052','#cb6cef','#322246'],express:4,repair:9,battery:7,route:4,signal:9,volatile:6,traffic:1.12,pace:1.14},
 {name:'极夜快线',sky:['#151b42','#6689c4','#252149'],express:4,repair:8,battery:8,route:5,signal:4,volatile:4,traffic:1.2,pace:1.12},
 {name:'终点辉光',sky:['#562a42','#ffc174','#354652'],express:3,repair:6,battery:6,route:4,signal:5,volatile:3,traffic:1.2,pace:1.18}
];
const TRAIN_GOALS=[350,650,900,1300,1700,2300];
const TRAIN_MODS=[
 {id:'engine',icon:'»',name:'闪电引擎',desc:'积分加成 +12%，护盾充能 +4%',color:'#ffd5ab'},
 {id:'armor',icon:'♥',name:'抗撞外骨骼',desc:'最大护甲 +1，修复 2 格',color:'#ffaab7'},
 {id:'battery',icon:'⚡',name:'储能电容',desc:'每次配送额外 +9% 护盾',color:'#a2f0ff'},
 {id:'cargo',icon:'◇',name:'货舱稳定器',desc:'易碎货舱每份额外 +40 分',color:'#d6bfff'},
 {id:'shield',icon:'◎',name:'防护力场',desc:'护盾持续 +1.2 秒',color:'#acffba'},
 {id:'route',icon:'✦',name:'星图导航',desc:'分岔路线和急件 +30 分',color:'#ffcf90'}
];
class Train{
 constructor(api){this.api=api;this.difficulty=difficulty(api);this.cfg={...TRAIN_PRESETS[this.difficulty]};this.scenario=api.scenario&&api.scenario.stage?api.scenario:null;this.zoneIndex=this.scenario?clamp(Math.floor(this.scenario.stage)-1,0,5):0;this.zone=TRAIN_ZONES[this.zoneIndex];this.brakeT=0;this.brakeCD=0;this.brakes=0;this.target=this.scenario?Number(this.scenario.goal||TRAIN_GOALS[this.zoneIndex]):0;this.maxHP=this.cfg.hp+(this.scenario&&this.zoneIndex>=3?1:0);this.t=0;this.score=0;this.deliveries=0;this.deliveryLanes=new Set();this.laneGoal=this.zoneIndex>=3?3:2;this.combo=0;this.maxCombo=0;this.hp=this.maxHP;this.lane=1;this.x=1;this.inv=0;this.shield=0;this.energy=this.zoneIndex>=2?32:0;this.distance=0;this.speed=this.cfg.speed;this.objects=[];this.next=.6;this.done=false;this.touch=null;this.particles=[];this.bg=new Image();this.bg.src=this.zoneIndex>=2?'scene-train-neon.webp':'train.webp';this.lastOpen=1;this.lastSpecial={express:-1,repair:-1,battery:-1,fragile:-1};this.rowCount=0;this.express=0;this.repairs=0;this.batteries=0;this.volatileCount=0;this.cargoLost=0;this.cargo=0;this.depots=0;this.routeDeliveries=0;this.contracts=0;this.contractProgress=0;this.contractType='deliver';this.contractTypes=['deliver','express','clean','cargo','route'];this.district=this.zoneIndex;this.districts=new Set([this.zone.name]);this.stageSector=0;this.gear=1;this.gearGoals=[250,620,1150,1850,2800,4200,6000];this.mods={engine:0,armor:0,battery:0,cargo:0,shield:0,route:0};this.gearOffers=null}
 hud(){return [{label:'快递积分',value:Math.floor(this.score)},{label:'完美连击',value:'×'+this.combo},{label:'护甲',value:'♥'.repeat(Math.max(0,this.hp)),color:'#ff9ca2'},{label:'护盾',value:Math.floor(this.energy)+'%',pct:this.energy/100,color:'#ffc18b'}]}
 control(){return '<button class="ctrl lane" id="left" aria-label="向左">‹</button><button class="ctrl lane half good" id="shield">护盾</button><button class="ctrl lane" id="right" aria-label="向右">›</button>'+(this.zoneIndex>=2?'<button class="ctrl" data-action="brake"'+(!this.brakeAvailable()?' disabled':'')+'>'+ (this.brakeT>0?'减速中':'制动 28')+'</button>':'')}
 contractInfo(){let k=this.contractType;return {name:{express:'急件专送',clean:'连续无失误',cargo:'易碎货物托运',route:'分岔路线配送',deliver:'配送清单'}[k],target:{deliver:this.cfg.deliver,express:this.cfg.express,clean:this.cfg.clean,cargo:2,route:2}[k]+Math.min(2,Math.floor(this.contracts/5)),reward:125+Math.min(12,this.contracts)*25}}
 advanceContract(special,route,amount=1){let k=this.contractType;if(k==='express'&&special!=='express'||k==='cargo'&&special!=='cargoDelivered'||k==='route'&&!route||k!=='cargo'&&special==='cargoDelivered')return;this.contractProgress+=amount;
  let info=this.contractInfo();if(this.contractProgress>=info.target){this.score+=info.reward;this.energy=Math.min(100,this.energy+25);this.contracts++;this.contractType=this.contractTypes[this.contracts%this.contractTypes.length];this.contractProgress=0;this.api.toast('委托完成！奖励 +'+info.reward+' · 护盾充能');this.api.sfx('bank')}
 }
 breakChain(impact=false){this.combo=0;if(this.contractType==='clean')this.contractProgress=0;if(impact&&this.cargo){this.cargoLost+=this.cargo;this.api.toast('易碎货箱受损 · 失去 '+this.cargo+' 件');this.cargo=0}}
 maybeGear(){if(!this.gearOffers&&this.gear<=this.gearGoals.length&&this.score>=this.gearGoals[this.gear-1]){this.gearOffers=[...TRAIN_MODS].sort((a,b)=>this.mods[a.id]-this.mods[b.id]+(Math.random()-.5)*.5).slice(0,3);this.touch=null;this.api.toast('改装工坊 · 选择车辆强化');this.api.sfx('boost')}}
 chooseGear(i){if(!this.gearOffers||!this.gearOffers[i])return;let m=this.gearOffers[i];this.gear++;this.mods[m.id]++;if(m.id==='armor'){this.maxHP++;this.hp=Math.min(this.maxHP,this.hp+2)}if(m.id==='battery')this.energy=Math.min(100,this.energy+35);this.gearOffers=null;this.api.toast('车辆改装 · '+m.name+' Lv.'+this.mods[m.id]);this.api.sfx('boost');this.maybeGear()}
 go(d){if(this.done||this.gearOffers)return;const lane=clamp(this.lane+d,0,2);if(lane===this.lane)return;this.lane=lane;this.api.sfx('move')}
 pointer(type,x,y){if(this.gearOffers){if(type==='down'&&y>=236&&y<=464)this.chooseGear(Math.floor((y-236)/76));return}if(type==='down')this.touch={x,y};if(type==='cancel')this.touch=null;if(type==='up'&&this.touch){let dx=x-this.touch.x;if(Math.abs(dx)>25)this.go(Math.sign(dx));else{let d=x-W/2;if(Math.abs(d)>30)this.go(Math.sign(d))}this.touch=null}}
 key(k,down){if(!down||this.done)return;if(this.gearOffers){if(['1','2','3'].includes(k))this.chooseGear(Number(k)-1);return}if(k==='ArrowLeft'||k==='a')this.go(-1);if(k==='ArrowRight'||k==='d')this.go(1);if(k===' ')this.activate();if(k==='b'||k==='B')this.action('brake')}
 brakeAvailable(){return !this.done&&!this.gearOffers&&this.zoneIndex>=2&&this.energy>=28&&this.brakeCD<=0&&!this.shield}
 action(a){if(a!=='brake'||!this.brakeAvailable())return false;this.energy-=28;this.brakeT=2.1;this.brakeCD=5.4;this.brakes++;this.api.toast('制动 · 减慢前方车道切换');this.api.sfx('move');return true}
 activate(){if(this.gearOffers)return;if(this.energy>=100&&!this.shield){this.energy=0;this.shield=this.cfg.shield+this.mods.shield*1.2;this.api.sfx('boost');this.api.toast('护盾启动 · '+this.shield.toFixed(1)+' 秒')}}
 addRow(){
  let open=Math.floor(rand(0,3));if(Math.abs(open-this.lastOpen)>1&&Math.random()<.72)open=1;this.lastOpen=open;this.rowCount++;let n=this.rowCount,z=this.zone,other=[0,1,2].filter(i=>i!==open),route=n%z.route===0,signal=z.signal&&n%z.signal===0&&!route;
  // Every row always contains at least one unblocked lane. Route branches offer an actual choice.
  const due=['express','repair','battery','fragile'].filter(k=>n%z[k==='fragile'?'volatile':k]===0).sort((a,b)=>this.lastSpecial[a]-this.lastSpecial[b]);let special=n%10===0?'depot':(due[0]||null);
  if(this.cargo&&n%7===0)special='depot';
  if(this.contractType==='cargo'&&n%3===0)special=this.cargo?'depot':'fragile';
  if(this.contractType==='route'&&n%3===0){route=true;signal=false}if(special&&special!=='depot')this.lastSpecial[special]=n;
  let packed=Math.random()<.83,row={id:n,route,signal,moved:false};
  this.objects.push({lane:open,z:0,type:special?'bonus':packed?'parcel':'bonus',special,hit:false,row});
  if(route){let alt=other.splice(Math.floor(Math.random()*other.length),1)[0],altSpecial=special==='fragile'?'express':special==='depot'?'battery':'fragile';this.objects.push({lane:alt,z:0,type:'bonus',special:altSpecial,hit:false,row})}
  for(let lane of other){if(signal||Math.random()<Math.min(.97,this.cfg.hazard*z.traffic))this.objects.push({lane,z:0,type:'hazard',hit:false,row})}
  if(signal){row.from=open;row.to=other[Math.floor(Math.random()*other.length)]}
 }
 resolveRow(list){
  let row=list[0].row;let lane=clamp(Math.round(this.x),0,2),match=list.find(o=>o.lane===lane),x=240+(this.x-1)*139;
  if(!match||match.type==='hazard'){
   this.breakChain(!!match&&!this.shield&&!this.inv);
   if(match){if(!this.shield&&!this.inv){this.hp--;this.inv=1.25;this.api.sfx('hit');this.api.toast('撞到路障！');this.part(x,570,'#ff9484')}else{this.part(x,570,'#86e6ff')}}
   return
  }
  let o=match,k=o.special;this.deliveries++;this.deliveryLanes.add(lane);this.combo++;this.maxCombo=Math.max(this.combo,this.maxCombo);let points=(o.type==='bonus'?45:25)+Math.min(13,this.combo)*5,energy=o.type==='bonus'?25:13;
  if(k==='express'){this.express++;points+=65+this.mods.route*30;energy+=10;this.api.toast('急件投递！额外 +'+(65+this.mods.route*30))}
  else if(k==='repair'){this.repairs++;this.hp=Math.min(this.maxHP,this.hp+1);this.api.toast('维修补给 · 护甲 +1')}
  else if(k==='battery'){this.batteries++;energy+=30;this.api.toast('电池补给 · 额外充能 +30%')}
  else if(k==='fragile'){this.volatileCount++;this.cargo=Math.min(5,this.cargo+1);this.api.toast('易碎货箱 +1 · 找到中转站交付')}
  else if(k==='depot'){let count=this.cargo;this.depots++;if(count){let gain=count*(95+this.mods.cargo*40);points+=gain;this.cargo=0;this.api.toast('中转站 · 交付 '+count+' 件货物，+'+gain+' 分');this.advanceContract('cargoDelivered',false,count)}else{points+=30;this.api.toast('中转站 · 空舱补贴 +30')}}
  else if(this.combo%5===0)this.api.toast('完美 '+this.combo+' 连击！');
  if(row.route){this.routeDeliveries++;points+=20+this.mods.route*30}
  this.score+=Math.round(points*(1+.12*this.mods.engine));this.energy=Math.min(100,this.energy+energy+this.mods.engine*4+this.mods.battery*9);this.api.sfx('collect');this.part(x,570,k==='repair'?'#aaffb9':k==='express'?'#ffb0f3':k==='battery'?'#a2ecff':k==='depot'?'#d4baff':'#ffdc9a');this.advanceContract(k,row.route)
 }
 project(lane,z){let s=.12+.88*z*z;return {x:240+(lane-1)*139*s,y:142+z*z*430,s}}
 part(x,y,color){for(let i=0;i<15;i++)this.particles.push({x,y,vx:rand(-100,100),vy:rand(-95,50),life:rand(.2,.7),color})}
 finish(title,copy,won=false){if(this.done)return;this.done=true;this.api.end(Math.floor(this.score),title,copy,[['配送件数',this.deliveries],['配送车道',this.deliveryLanes.size+'/'+3],['最高连击',this.maxCombo],['完成委托',this.contracts],['货箱 / 中转站',this.volatileCount+' / '+this.depots],['改装等级',this.gear],['路程',Math.floor(this.distance)+'m'],['主动制动',this.brakes]],{campaignQualified:won,reason:won?'配送积分与多车道投递目标已达成':'需要存活并完成积分及多车道投递目标'})}
 update(dt){if(this.done||this.gearOffers)return;this.t+=dt;this.brakeT=Math.max(0,this.brakeT-dt);this.brakeCD=Math.max(0,this.brakeCD-dt);const pace=this.brakeT>0?.53:1;this.distance+=dt*(30+this.t*.5)*pace;this.speed=Math.min(this.cfg.max,this.cfg.speed+this.t*this.cfg.rate)*this.zone.pace*pace;
  let sector=Math.floor(this.distance/450);if(sector!==this.stageSector){this.stageSector=sector;if(!this.scenario){this.zoneIndex=sector%TRAIN_ZONES.length;this.zone=TRAIN_ZONES[this.zoneIndex];this.bg.src=this.zoneIndex>=2?'scene-train-neon.webp':'train.webp';this.district=this.zoneIndex;this.districts.add(this.zone.name)}this.api.toast(this.zone.name+' · 第 '+(sector+1)+' 区段')}
  this.x+=(this.lane-this.x)*Math.min(1,dt*15);this.inv=Math.max(0,this.inv-dt);this.shield=Math.max(0,this.shield-dt);this.next-=dt*pace;
  if(this.next<=0){this.next=Math.max(this.cfg.min,this.cfg.interval-this.t*.007);this.addRow()}
  let rows=new Map();for(let o of this.objects){o.z+=dt*this.speed;if(!o.hit){let list=rows.get(o.row.id)||[];list.push(o);rows.set(o.row.id,list)}}
  for(let list of rows.values()){const row=list[0].row,z=list[0].z;if(row.signal&&!row.moved&&z>.38){let a=list.find(o=>o.lane===row.from),b=list.find(o=>o.lane===row.to);if(a&&b){a.lane=row.to;b.lane=row.from}row.moved=true}if(z>=1){list.forEach(o=>o.hit=true);this.resolveRow(list)}}
  this.objects=this.objects.filter(o=>o.z<1.18);if(!this.scenario)this.score+=dt*3*pace;for(let q of this.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt}this.particles=this.particles.filter(q=>q.life>0);let b=document.getElementById('shield');if(b){b.disabled=this.energy<100||this.shield>0;b.textContent=this.shield>0?'护盾 '+Math.ceil(this.shield):this.energy>=100?'启动护盾':'护盾'}
  if(this.target&&this.score>=this.target&&this.hp>0&&this.deliveryLanes.size>=this.laneGoal){this.finish('远征配送成功','目标积分已经达成，星光快递按时抵达。',true);return}
  if(this.hp<=0){this.finish('配送结束','抢到更多包裹、保持连击，冲击更高纪录。');return}
  this.maybeGear();
 }
 draw(c){const gr=c.createLinearGradient(0,0,0,H);let sky=this.zone.sky;gr.addColorStop(0,sky[0]);gr.addColorStop(.25,sky[1]);gr.addColorStop(.55,sky[2]);gr.addColorStop(1,'#101828');c.fillStyle=gr;c.fillRect(0,0,W,H);if(this.bg.complete&&this.bg.naturalWidth){c.save();c.globalAlpha=.55;let w=this.bg.naturalWidth,h=this.bg.naturalHeight,s=Math.max(W/w,H/h);c.drawImage(this.bg,(W-w*s)/2,(H-h*s)/2,w*s,h*s);c.restore()}
 const vanX=240,vanY=142;glow(c,()=>ellipse(c,vanX,vanY-30,45,45,'#ffe4ae'),'#ffbf98',38);
 for(let side of [-1,1])for(let i=0;i<9;i++){let z=((i/9+this.t*.16)%1),s=z*z;let x=240+side*(60+245*s),y=144+400*s;let ht=(30+110*s);rr(c,x-12*s,y-ht,24*s+12,ht,2,'#271d40bf','#ed94b54f');for(let k=0;k<3;k++){c.fillStyle='#ffd4ad7e';c.fillRect(x-3,y-ht+12+k*14,4+3*s,5)}}
 c.beginPath();c.moveTo(205,vanY);c.lineTo(275,vanY);c.lineTo(470,H);c.lineTo(10,H);c.closePath();c.fillStyle='#151b30ed';c.fill();for(let i=0;i<=3;i++){let x=240+(i-1.5)*147;c.beginPath();c.moveTo(240+(i-1.5)*21,vanY);c.lineTo(x,H);c.lineWidth=i===0||i===3?3:1.7;c.strokeStyle=i===0||i===3?'#f6aa9c':'#ceb3ff70';c.stroke()}
 for(let i=0;i<18;i++){let z=((i/18+this.t*this.speed*.65)%1),s=z*z,y=vanY+538*s,ww=30+200*s;c.beginPath();c.moveTo(240-ww,y);c.lineTo(240+ww,y);c.strokeStyle='rgba(191,152,245,'+(.08+.27*s)+')';c.lineWidth=1+2*s;c.stroke()}
 for(let o of [...this.objects].sort((a,b)=>a.z-b.z)){if(o.hit)continue;let p=this.project(o.lane,o.z),s=p.s;let w=90*s,h=65*s,x=p.x,y=p.y;
 if(o.type==='hazard'){glow(c,()=>{rr(c,x-w/2,y-h,w,h,7*s,'#b13e64','#ff94a8');c.save();c.beginPath();c.rect(x-w/2,y-h,w,h);c.clip();c.strokeStyle='#ffc5b4';c.lineWidth=8*s;for(let k=-2;k<5;k++){c.beginPath();c.moveTo(x-w/2+k*22*s,y);c.lineTo(x-w/2+k*22*s+38*s,y-h);c.stroke()}c.restore();rr(c,x-w*.55,y-3*s,w*1.1,10*s,3*s,'#ff8e9b')},'#ff6e9c',12*s)}else{let color=({express:'#ffade9',repair:'#9effbe',battery:'#99efff',fragile:'#d7b5ff',depot:'#ffe09c'}[o.special]|| (o.type==='bonus'?'#9af7ff':'#ffd68b'));glow(c,()=>{rr(c,x-w/2,y-h,w,h,9*s,'#eacb8620',color);c.lineWidth=4*s;c.strokeStyle=color;c.stroke();if(o.special==='repair'){rr(c,x-13*s,y-h/2-4*s,26*s,8*s,2*s,color);rr(c,x-4*s,y-h/2-13*s,8*s,26*s,2*s,color)}
 else if(o.special==='battery'){rr(c,x-17*s,y-h/2-10*s,34*s,20*s,4*s,color);rr(c,x+16*s,y-h/2-5*s,5*s,10*s,2*s,color);txt(c,'+',x,y-h/2+7*s,15*s,'#173e57')}else if(o.special==='depot'){rr(c,x-19*s,y-h/2-14*s,38*s,28*s,4*s,color);txt(c,'仓',x,y-h/2+6*s,16*s,'#60502d')}else if(o.special==='fragile'){rr(c,x-13*s,y-h/2-12*s,26*s,24*s,3*s,color);txt(c,'◇',x,y-h/2+6*s,14*s,'#473c69')}else {diamond(c,x,y-h/2,17*s,color);if(o.special==='express')txt(c,'!',x,y-h/2+5*s,16*s,'#4d153f')}
 if(s>.29)txt(c,({express:'急件',repair:'维修',battery:'电池',fragile:'易碎货箱',depot:'中转站'}[o.special]||(o.type==='bonus'?'加成':'投递')),x,y+12*s,10*s+5,color)},color,16*s);
 if(o.row.route&&s>.21)txt(c,'分岔 +20',x,y-h-6,10*s+5,'#ffe2ae');
 if(o.row.signal&&!o.row.moved){let to=this.project(o.row.to,o.z);c.save();c.setLineDash([4,3]);c.beginPath();c.moveTo(x,y-h/2);c.lineTo(to.x,to.y-h/2);c.strokeStyle='#fee4a1';c.stroke();c.setLineDash([]);txt(c,o.row.to>o.lane?'→':'←',x,y-h-7,14,'#ffe4a0');c.restore()}}}
 let x=240+(this.x-1)*139,y=575;ellipse(c,x,y+17,50,13,'#01030b99');c.save();c.translate(x,y);if(this.inv&&Math.floor(this.t*12)%2)c.globalAlpha=.42;const tail=36+Math.sin(this.t*31)*13;glow(c,()=>{c.beginPath();c.moveTo(-19,15);c.lineTo(0,15+tail);c.lineTo(19,15);c.closePath();c.fillStyle='#efa878c0';c.fill()},'#ffb176',22);glow(c,()=>{rr(c,-42,-30,84,50,18,'#be515b','#ffbca8');rr(c,-28,-39,56,42,16,'#f0d9c0','#fff1d4');rr(c,-22,-34,44,22,9,'#302746','#9ad9fb');rr(c,-32,1,64,9,3,'#f9c59d');rr(c,-34,15,19,5,3,'#e8ffff');rr(c,15,15,19,5,3,'#e8ffff')},'#ffabaf',13);if(this.shield){ellipse(c,0,0,58,49,'#72e6fd22','#a2faff',3)}c.restore();
 for(let q of this.particles){c.globalAlpha=clamp(q.life*3,0,1);ellipse(c,q.x,q.y,3,3,q.color)}c.globalAlpha=1;
 const mission=this.contractInfo();rr(c,15,10,450,104,11,'#191930de','#e4c7fb66');
 txt(c,'委托 '+(this.contracts+1)+' · '+mission.name,27,29,14,'#ffe1b2','left');txt(c,this.contractProgress+'/'+mission.target+' · +'+mission.reward,452,29,13,'#ffddf9','right');
 rr(c,28,38,424,6,3,'#ffffff25');if(this.contractProgress)rr(c,28,38,424*clamp(this.contractProgress/mission.target,0,1),6,3,'#ffdca2');
 txt(c,this.zone.name+' · '+Math.floor(this.distance)+' m',28,67,13,'#d8e8fa','left');if(this.combo>1)txt(c,'×'+this.combo+' COMBO',452,67,15,'#ffdb98','right');
 txt(c,'改装 Lv.'+this.gear+' · 易碎货箱 '+this.cargo+'/5',28,92,12,'#d5b9f9','left');txt(c,this.target?Math.floor(this.score)+'/'+this.target+' · 车道 '+this.deliveryLanes.size+'/'+this.laneGoal:'配送 '+this.deliveries+' 件',452,92,12,'#ffe7ba','right');
 txt(c,this.brakeT>0?'制动中 · 更慢接近岔道 · 护盾能量已支付':'滑动切换车道 · 易碎货物需中转站交付',240,H-18,13,'#e8cfdc')
 if(this.gearOffers){c.fillStyle='#121128e8';c.fillRect(0,0,W,H);rr(c,25,158,430,351,22,'#2a294a','#ffd0a4');txt(c,'星光改装工坊',240,195,25,'#ffe1b1');txt(c,'选择一项改装升级 · 车辆暂时停车',240,217,13,'#d9c7ec');this.gearOffers.forEach((q,i)=>{let y=237+i*76;rr(c,45,y,390,66,12,'#3d395d',q.color);txt(c,q.icon,75,y+38,23,q.color);txt(c,(i+1)+' · '+q.name,109,y+25,17,q.color,'left');txt(c,q.desc,109,y+47,12,'#e9d9ef','left')});txt(c,'点击卡片 / 数字键 1–3',240,489,12,'#f6d7c4')}
 
 }
}
g.ArcadeGames={Reef,Train};
})(window);

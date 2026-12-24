/* 9.0 · four original real-time action worlds. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,dist,TAU}=g.Frontier;
const {D,K,A,seq,shuffle,adjacent,pane,label,gridPos,cellAt}=g.Horizon;
class Lander extends Game{
 constructor(api){super(api,'lander');this.loadSprites('moon-capsule','landing-pad');this.boot()}
 setup(i){this.padX=100+Math.floor(this.random()*280);this.padW=[133,115,108,98,88,82][i]+[18,0,-8][this.diff];this.floor=546;this.x=clamp(240+(this.random()-.5)*200,54,426);this.y=155;this.vx=0;this.vy=8;this.gravity=44+i*1.5;this.thrust=108;this.wind=(i>1?5+i*2:1)*(this.random()<.5?-1:1);this.fuel=14+[4,2,0][this.diff];this.startFuel=this.fuel;this.maxVertical=[34,29,24][this.diff];this.maxHorizontal=[28,23,19][this.diff];this.horizontal=0;this.engine=false;this.holdX=0;this.holdEngine=false;this.holdId=null;this.assist=false;this.gateY=410;this.gateW=i>=2?[160,135,115][this.diff]-Math.max(0,i-2)*8:0;this.cleared=!this.gateW;this.reserve=i>=4?1.5:0;this.sideJet=i>=2?1:0;this.sideJetUsed=0;this.help='横推或刹车对准月台 · 稳降只管竖速'+(this.gateW?' · 穿过引导窗':'')+(this.reserve?' · 留燃料':'')+(i>=2?' · 侧喷仅一次，耗0.8燃料、横速减60%':'');
 }
 // Neutral-input ballistic preview: release thrust and brake, not an autopilot.
 landingPreview(){let {x,y,vx,vy}=this,t=0,ground=this.floor-24,dt=.025;for(let n=0;n<400&&y<ground;n++){vx=clamp(vx+(this.wind-vx*1.75)*dt,-145,145);vy=clamp(vy+this.gravity*dt,-95,150);x+=vx*dt;y+=vy*dt;t+=dt;if(x<30||x>450){x=clamp(x,30,450);vx*=.15}if(y<136){y=136;vy=Math.max(0,vy)}}return {x,vy,t}}
 get approachAligned(){const safeW=this.padW/2-14;return Math.abs(this.x-this.padX)<=Math.max(3,safeW-3)&&Math.abs(this.vx)<=this.maxHorizontal*.75}
 get gateAligned(){return this.cleared||Math.abs(this.x-this.padX)<=this.gateW/2-7&&Math.abs(this.x+this.vx*.28-this.padX)<=this.gateW/2-5}
 get descentTarget(){
  const h=Math.max(0,this.floor-24-this.y),a=this.thrust-this.gravity,base=Math.min(78,Math.max(9,Math.sqrt(h*75)));
  // Ease toward real entry/landing points when the pilot has not aligned.
  // No lateral steering, window bypass, fuel refund or softened medal threshold.
  if(this.level<2)return base;
  const limit=distance=>Math.max(.8,Math.sqrt(Math.max(0,distance)*2*a)*.68);
  if(!this.cleared&&this.y<this.gateY&&!this.gateAligned)return Math.min(base,limit(this.gateY-this.y-12));
  if(!this.approachAligned)return Math.min(base,limit(h-8));
  return base;
 }
 get firing(){return this.fuel>0&&(this.engine||this.holdEngine||this.keys[' ' ]||this.keys.ArrowUp||this.assist&&this.vy>this.descentTarget)}
 get axis(){return this.keys.ArrowLeft?-1:this.keys.ArrowRight?1:this.holdX||this.horizontal}
 tick(dt){
  const fire=this.firing,axis=this.axis,brake=this.keys.ArrowDown||this.horizontal===0&&!axis;
  if(fire){this.fuel=Math.max(0,this.fuel-dt);if(this.visualR()<.8)this.burst(this.x,this.y+24,'#ffc68d',1)}
  this.vx+=(axis*78+this.wind-this.vx*(brake?1.75:.38))*dt;this.vy+=(this.gravity-(fire?this.thrust:0))*dt;this.vx=clamp(this.vx,-145,145);this.vy=clamp(this.vy,-95,150);
  let oldY=this.y;this.x+=this.vx*dt;this.y+=this.vy*dt;if(!this.cleared&&oldY<this.gateY&&this.y>=this.gateY&&Math.abs(this.x-this.padX)<=this.gateW/2)this.cleared=true;if(this.x<30||this.x>450){this.x=clamp(this.x,30,450);this.vx*=.15;this.fuel=Math.max(0,this.fuel-.07)}
  if(this.y<136){this.y=136;this.vy=Math.max(0,this.vy)}
  if(this.y>=this.floor-24){this.y=this.floor-24;let inside=Math.abs(this.x-this.padX)<=this.padW/2-14,ok=inside&&Math.abs(this.vx)<=this.maxHorizontal&&this.vy<=this.maxVertical&&this.cleared&&this.fuel>=this.reserve;this.burst(this.x,this.y+24,ok?'#c6eecf':'#ffad9a',24);this.finish(ok,inside?.65:.25,Math.max(0,this.fuel*45+250-this.vy*5),[['降落竖速',Math.round(this.vy)],['横速',Math.round(Math.abs(this.vx))],['剩余燃料',this.fuel.toFixed(1)]],!this.cleared?'没有穿过引导窗':this.fuel<this.reserve?'燃料储备不足':inside?'落地速度过高':'没有停在月台范围内')}
  else if(this.time>75)this.finish(false,.3,0,[['燃料',this.fuel.toFixed(1)]],'航时耗尽')
 }
 controls(){return btn('left','左推',this.horizontal===-1)+btn('brake','刹车',this.horizontal===0)+btn('engine',this.engine?'引擎 开':'引擎 关',this.engine,!this.fuel)+btn('right','右推',this.horizontal===1)+btn('assist',this.assist?'稳降 开':'稳降 关',this.assist,!this.fuel)+(this.level>=2?btn('sidejet','侧喷 '+this.sideJet,false,!this.sideJet||this.fuel<this.reserve+.8||Math.abs(this.vx)<6):'')}
 command(a){if(a==='sidejet'&&this.sideJet&&this.fuel>=this.reserve+.8&&Math.abs(this.vx)>=6){this.sideJet--;this.sideJetUsed++;this.fuel-=.8;this.vx*=.40;this.burst(this.x,this.y,'#b9e7ff',14);this.feedback('侧喷制动 · 横速降低 60%')}else if(a==='left')this.horizontal=-1;else if(a==='right')this.horizontal=1;else if(a==='brake')this.horizontal=0;else if(a==='engine'&&this.fuel)this.engine=!this.engine;else if(a==='assist'&&this.fuel){this.assist=!this.assist;this.feedback(this.assist?'稳降已启用 · 仍需手动横推与对准':'稳降已关闭 · 手动控制推力')}}
 touch(t,x,y,id){if(t==='down'&&this.holdId===null){this.holdId=id;this.holdX=x<this.x-24?-1:x>this.x+24?1:0;this.holdEngine=true}else if(t==='move'&&this.holdId===id){this.holdX=x<this.x-24?-1:x>this.x+24?1:0}else if((t==='up'||t==='cancel')&&id===this.holdId){this.holdX=0;this.holdEngine=false;this.holdId=null}}
 input(k,d){if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(k))this.keys[k]=d;if(k==='f'&&d)this.command('sidejet')}
 stats(){let dx=Math.round(this.padX-this.x);return [{...stat('燃料',this.fuel.toFixed(1),this.fuel/this.startFuel,'#edcd9f'),sub:this.reserve?'留'+this.reserve:undefined},stat('高度',Math.max(0,Math.round(this.floor-24-this.y))),{...stat('竖速',Math.round(this.vy)),sub:'/'+this.maxVertical},{...stat('横速 / 偏移',Math.round(this.vx)),sub:(dx>0?'+':'')+dx}]}
 paint(c){pane(c,this.accent);label(c,'月面停泊','侧风 '+(this.wind>0?'→':'←')+Math.abs(this.wind),this.accent);
  rect(c,26,148,428,414,13,'#17243f55','#8494c4');let top=148;for(let j=0;j<12;j++){let y=top+j*34;line(c,32,y,45,y,'#98aacf80',1);line(c,435,y,448,y,'#98aacf80',1)}
  if(this.gateW){line(c,this.padX-this.gateW/2,this.gateY,this.padX+this.gateW/2,this.gateY,this.cleared?'#95edb5':'#ffd593',4);txt(c,this.cleared?'引导窗已通过':'↓ 引导窗',this.padX,this.gateY-12,13,'#f5e7bc','center')}rect(c,26,this.floor,428,20,6,'#726c93','#999abe');this.sprite(c,'landing-pad',this.padX,this.floor-3,this.padW+25,32);rect(c,this.padX-this.padW/2,this.floor-5,this.padW,9,4,'#a390a9','#fff0b3',2);line(c,this.padX,this.floor-76,this.padX,this.floor-12,'#fce9a3',1.5);txt(c,'月台',this.padX,this.floor+11,12,'#fef1ce','center');
  const forecast=this.landingPreview(),fit=Math.abs(forecast.x-this.padX)<=this.padW/2-14;
  // Explicit neutral-brake forecast; player still has to control both axes.
  for(let y=Math.max(195,this.y+36);y<this.floor-25;y+=17){let u=(y-this.y)/Math.max(1,this.floor-24-this.y),x=this.x+(forecast.x-this.x)*u;line(c,x,y,x,y+6,fit?'#a6e7cc':'#f5bb8f',1.4)}
  poly(c,[[forecast.x-7,this.floor-17],[forecast.x+7,this.floor-17],[forecast.x,this.floor-7]],fit?'#a6e7cc':'#f5bb8f');
  let guidance=!this.cleared?(this.y>=this.gateY?'错过引导窗 · 需升回上方':this.gateAligned?'引导窗已对准':'先横向对准引导窗'):this.approachAligned?'月台已对准 · 控制竖速':'调整横向 · 先刹车';
  txt(c,guidance,30,138,13,this.cleared&&this.approachAligned?'#b8f1cb':'#f4d3a6');txt(c,this.assist?'稳降目标 '+Math.round(this.descentTarget):'手动推力',450,138,12,'#c6dcf7','right');
  txt(c,'虚线：停推且刹车时的预计落点',30,568,11,'#a9bcd4');txt(c,'预计竖速 '+Math.round(forecast.vy),450,568,11,forecast.vy<=this.maxVertical?'#b8f1cb':'#f4d3a6','right');
  let ay=this.y+25;if(this.firing){poly(c,[[this.x-12,ay-6],[this.x,ay+28+this.visualR()*16],[this.x+12,ay-6]],'#ffa365');poly(c,[[this.x-5,ay-4],[this.x,ay+18],[this.x+5,ay-4]],'#fff4ae')}
  if(!this.sprite(c,'moon-capsule',this.x,this.y,66,57)){poly(c,[[this.x,this.y-26],[this.x-25,this.y+22],[this.x+25,this.y+22]],'#ccbce9','#f7e5bc',2)}
  line(c,this.x,this.y,this.x+this.vx*.32,this.y+this.vy*.32,'#b9f5ff',2);txt(c,'竖速 '+Math.round(this.vy)+'（≤ '+this.maxVertical+'）',30,584,14,this.vy<=this.maxVertical?'#b4ffc7':'#f4c1a8');txt(c,'横速 '+Math.round(Math.abs(this.vx))+'（≤ '+this.maxHorizontal+'）',450,584,14,'#e3eaff','right')
 }
}
class Sling extends Game{
 constructor(api){super(api,'sling');this.loadSprites('swing-hang','swing-leap','swing-silver-ring','swing-gold-ring');this.boot()}
 setup(i){this.need=4+i;this.hit=0;this.misses=0;this.allowed=[5,4,3][this.diff];this.period=3.1-i*.09-this.diff*.13;this.amp=1.09+i*.015;this.phase=-Math.PI/2;this.window=[.27,.22,.18][this.diff]-i*.004;this.flight=0;this.route=0;this.queue=0;this.recentReady=-Infinity;this.timing={precise:0,early:0,late:0};this.grace=[.19,.16,.14][this.diff];this.gold=0;this.goldNeed=i>=4?Math.ceil(this.need/3):0;this.rings=seq(this.need).map(j=>(.38+this.random()*.42)*(j%2?1:-1));this.limit=28+this.need*8;this.help='亮弧精准释放 · 外圈允许短暂提前/迟按 · 错过会消耗容错'+(i>=2?' · 箭头环需按方向释放':'')+(i>=4?' · 金环路线有配额 '+this.goldNeed:'');
 }
 get angle(){return this.amp*Math.sin(this.phase)}
 get target(){let a=this.rings[Math.min(this.hit,this.need-1)];return this.route?a*.66:a}
 get direction(){return this.level>=2&&this.hit%3===1?(this.target>0?-1:1):0}
 readyAt(phase){return Math.abs(this.amp*Math.sin(phase)-this.target)<=this.window*(this.route?.85:1)&&(!this.direction||Math.sign(Math.cos(phase))===this.direction)}
 get ready(){return this.readyAt(this.phase)}
 get eta(){const w=TAU/this.period;for(let t=0;t<=this.grace+1e-9;t+=.005)if(this.readyAt(this.phase+w*t))return t;return Infinity}
 get inGrace(){return this.time-this.recentReady<=this.grace}
 get timingState(){return this.ready?'precise':this.inGrace?'late':this.eta<Infinity?'early':'outside'}
 get pos(){return {x:240+Math.sin(this.angle)*180,y:210+Math.cos(this.angle)*180}}
 get targetPos(){return {x:240+Math.sin(this.target)*180,y:210+Math.cos(this.target)*180}}
 fly(kind){if(this.flight||this.done)return;this.queue=0;this.recentReady=-Infinity;this.timing[kind]++;if(this.route)this.gold++;this.from=this.pos;let dst=this.targetPos;this.flightRing={...dst,angle:this.target,route:this.route};this.dest={x:dst.x+(this.target>0?36:-36),y:dst.y-36};this.flight=.46;this.hit++;this.burst(dst.x,dst.y,'#fff2b0',20);this.feedback(kind==='precise'?'精准飞跃':kind==='early'?'提前预备 · 稳定飞跃':'迟按补偿 · 稳定飞跃','collect');this.api.sfx?.('collect')}
 miss(){this.queue=0;this.recentReady=-Infinity;this.misses++;this.feedback('错过目标窗 · '+Math.max(0,this.allowed-this.misses)+' 次容错','hit');if(this.misses>=this.allowed)this.finish(false,this.hit/this.need,0,[['成功飞跃',this.hit]],'容错次数用尽')}
 release(){if(this.flight||this.done||this.queue>0)return;if(this.ready){this.fly('precise');return}if(this.inGrace){this.fly('late');return}if(this.eta<Infinity){this.queue=this.grace+.012;this.feedback('已预备释放 · 即将入环');return}this.miss()}
 tick(dt){if(this.flight>0){this.flight=Math.max(0,this.flight-dt);if(!this.flight){if(this.hit>=this.need){this.finish(this.gold>=this.goldNeed,1,900-this.misses*120+this.timing.precise*12,[['成功飞跃',this.hit],['金环',this.gold],['精准',this.timing.precise],['提前',this.timing.early],['迟按',this.timing.late],['错过',this.misses]],'金环路线数量不足');return}this.phase=this.target>0?-Math.PI/2:Math.PI/2;this.recentReady=-Infinity}}else{let old=this.phase,w=TAU/this.period;this.phase+=dt*w;let entered=false;for(let q=old;q<=this.phase;q+=w*.005)if(this.readyAt(q)){entered=true;this.recentReady=this.time-(this.phase-q)/w}if(this.ready){entered=true;this.recentReady=this.time}if(this.queue>0){this.queue=Math.max(0,this.queue-dt);if(entered)this.fly('early');else if(!this.queue)this.miss()}}if(this.time>this.limit)this.finish(false,this.hit/this.need,0,[['成功飞跃',this.hit]],'摆荡时间用尽')}
 controls(){return btn('release',this.queue?'预备释放…':'松手飞跃',true,!!this.flight||!!this.queue)+btn('ready',this.direction?(this.direction>0?'向右释放':'向左释放'):'观察目标窗',false,true)+(this.level>=4?btn('route',this.route?'金环路线':'普通路线',!!this.route,!!this.flight||!!this.queue):'')}
 command(a){if(a==='release')this.release();else if(a==='route'&&this.level>=4&&!this.flight&&!this.queue){this.route=1-this.route;this.recentReady=-Infinity}}
 touch(t,x,y){if(t==='down'&&y>=150&&y<595)this.release()}
 input(k,d){if(d&&(k===' '||k==='Enter'))this.release()}
 stats(){return [stat('飞跃',this.hit+'/'+this.need,this.hit/this.need,this.accent),stat('容错',this.allowed-this.misses),stat('航时',Math.ceil(Math.max(0,this.limit-this.time))+'s')]}
 paint(c){rect(c,15,95,450,505,20,'#1322368c',this.accent+'88');label(c,'云绳飞跃 '+this.hit+'/'+this.need,'目标窗 '+Math.round(this.window*180/Math.PI)+'°',this.accent);bar(c,29,137,422,7,this.hit/this.need,this.accent);
  const center={x:240,y:210},q=this.flight?this.flightRing:this.targetPos,angle=this.flight?this.flightRing.angle:this.target,route=this.flight?this.flightRing.route:this.route,ready=!this.flight&&this.ready;dot(c,240,210,13,'#f2d69a','#fff2ac',2);
  c.beginPath();c.arc(center.x,center.y,180,Math.PI/2-this.amp,Math.PI/2+this.amp);c.strokeStyle='#b5d2e370';c.lineWidth=2;c.stroke();
  let w=this.window*(route?.85:1);if(!this.flight){let v=Math.sqrt(Math.max(0,this.amp*this.amp-angle*angle))*TAU/this.period,outer=w+Math.min(.45,v*this.grace);c.beginPath();c.arc(240,210,180,Math.PI/2-angle-outer,Math.PI/2-angle+outer);c.strokeStyle='#8bf2cfbb';c.lineWidth=6;c.stroke()}
  c.beginPath();c.arc(240,210,180,Math.PI/2-angle-w,Math.PI/2-angle+w);c.strokeStyle='#fff0a4';c.lineWidth=12;c.stroke();this.sprite(c,route?'swing-gold-ring':'swing-silver-ring',q.x,q.y,79,79);
  let p=this.pos;if(this.flight){let f=1-this.flight/.46;p={x:this.from.x+(this.dest.x-this.from.x)*f,y:this.from.y+(this.dest.y-this.from.y)*f-Math.sin(Math.PI*f)*35}}else line(c,240,210,p.x,p.y,'#e3d4a2',5);this.sprite(c,this.flight?'swing-leap':'swing-hang',p.x,p.y,88,90);
  rect(c,28,466,424,93,14,ready?'#3d725f':this.timingState!=='outside'?'#2c5260':'#293f55',ready?'#fff2a7':this.timingState!=='outside'?'#8ce4cf':'#7594ab',ready?2.5:1);txt(c,this.flight?'正在飞跃…':this.queue?'已预备 · 等待入环':ready?'精准释放！':this.timingState==='early'?'可提前释放':this.timingState==='late'?'仍可补偿释放':(this.direction?(this.direction>0?'向右经过目标环':'向左经过目标环'):'观察目标环'),240,491,24,ready?'#fff5b3':'#e0f0ff','center',800);txt(c,'亮弧精准 · 淡绿外弧允许提前或迟按',240,534,15,'#bdd9e9','center');txt(c,'容错 '+Math.max(0,this.allowed-this.misses)+' 次'+(this.goldNeed?' · '+(this.route?'金环':'银环')+' '+this.gold+'/'+this.goldNeed:'')+' · 精准 '+this.timing.precise,240,580,14,'#d8e6ef','center')
 }
}
const COLORS=['#82d9ff','#f5bcf5','#ffcf7f'],NAMES=['蓝露','紫露','金露'];
class Rain extends Game{
 constructor(api){super(api,'rain');this.loadSprites('rain-frog','jewel-drop');this.boot()}
 setup(i){
  this.need=6+i*2;this.total=this.need+Math.ceil(this.need/4)+4;this.hit=0;this.miss=0;this.allowed=this.total-this.need+1;
  // Preserve every original seed, primary position, color, timing and quota.
  const base=seq(this.total).map(j=>({id:j,at:.5+j*(1.14-i*.02-this.diff*.02),x:55+Math.floor(this.random()*370),color:j>1&&j%5===4?-1:Math.floor(this.random()*3),speed:132+i*10+this.diff*7}));
  const supply=[0,1,2].map(k=>base.filter(d=>d.color===k).length);
  this.quota=supply.map(n=>i>=2?Math.min(i>=4?3:2,n):0);
  const spare=supply.map((n,k)=>n-this.quota[k]);this.events=[];this.forkCount=0;
  let lastFork=-3;
  for(let d of base){
   const fork=i>=2&&d.color>=0&&d.id>=1&&d.id-lastFork>=3&&spare[d.color]>0&&this.forkCount<i+1;
   this.events.push({...d,slot:d.id,branch:0,fork});
   // Only branch surplus drops: by catching every logical non-thunder slot,
   // any mix of choices can still fulfill all three color orders.
   if(fork){
    spare[d.color]--;this.forkCount++;lastFork=d.id;
    this.events.push({...d,id:this.total+d.id,slot:d.id,branch:1,fork:true,x:d.x+(d.x<=240?165:-165),color:(d.color+1+(d.id%2))%3});
   }
  }
  this.colorsGot=[0,0,0];this.spawned=0;this.drops=[];this.x=240;this.targetX=240;this.color=0;this.moveId=null;this.limit=80;this.combo=0;this.bestCombo=0;this.flower=0;this.forksCaught=0;
  this.help='移动接露篮 · 1/2/3 切色 · 同色接住 · 雷滴避开'+(i>=2?' · 连线的双露只接一颗，金环花露奖励25分（总分上限不变）；先完成订单':'');
 }
 tick(dt){
  if(this.keys.ArrowLeft)this.targetX-=480*dt;if(this.keys.ArrowRight)this.targetX+=480*dt;
  this.targetX=clamp(this.targetX,42,438);this.x+=clamp(this.targetX-this.x,-465*dt,465*dt);
  while(this.spawned<this.events.length&&this.time>=this.events[this.spawned].at){let e=this.events[this.spawned++];this.drops.push({...e,y:152})}
  for(let d of this.drops)d.y+=d.speed*dt;
  const due=new Map();
  for(let d of this.drops)if(d.y>=521){if(!due.has(d.slot))due.set(d.slot,[]);due.get(d.slot).push(d)}
  for(let choices of due.values()){
   // Resolve a paired arrival as ONE logical slot. The unchosen twin is
   // never a miss, another hit, another color credit or another combo.
   let chosen=choices.find(d=>d.color===this.color&&Math.abs(d.x-this.x)<45);
   if(chosen){
    this.hit++;this.colorsGot[chosen.color]++;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);
    if(chosen.fork)this.forksCaught++;
    if(chosen.branch===1){this.flower++;this.feedback('花露奖励 +25 · 总分上限不变')}
    this.burst(chosen.x,521,COLORS[chosen.color],12);this.api.sfx?.('collect');
   }else{
    let caught=choices.find(d=>Math.abs(d.x-this.x)<45),thunder=choices[0].color===-1;
    if(!thunder||caught){this.miss+=thunder?2:1;this.combo=0;if(caught)this.feedback(thunder?'避开雷滴！':'颜色不匹配','hit')}
   }
  }
  this.drops=this.drops.filter(d=>!due.has(d.slot));
  if(this.hit>=this.need&&this.colorsGot.every((n,k)=>n>=this.quota[k]))this.finish(true,1,Math.max(0,890-this.miss*80+this.bestCombo*10+this.flower*25),[['接露',this.hit],['最佳连击',this.bestCombo],['失误',this.miss],...(this.forkCount?[['花露',this.flower]]:[])]);
  else if(this.miss>=this.allowed||this.spawned===this.events.length&&!this.drops.length||this.time>this.limit)this.finish(false,this.hit/this.need,0,[['接露',this.hit]],'接露目标未达成');
 }
 controls(){return NAMES.map((v,j)=>btn('c'+j,(j+1)+' '+v,this.color===j)).join('')+btn('left','←')+btn('right','→')}
 command(a){if(/^c[0-2]$/.test(a))this.color=+a[1];else if(a==='left')this.targetX=clamp(this.targetX-70,42,438);else if(a==='right')this.targetX=clamp(this.targetX+70,42,438)}
 touch(t,x,y,id){if(t==='down'&&this.moveId===null){this.moveId=id;this.targetX=clamp(x,42,438)}else if(t==='move'&&this.moveId===id)this.targetX=clamp(x,42,438);else if((t==='up'||t==='cancel')&&this.moveId===id)this.moveId=null}
 input(k,d){if(K.includes(k))this.keys[k]=d;else if(d&&/^[1-3]$/.test(k))this.color=+k-1}
 stats(){return [stat('宝石',this.hit+'/'+this.need,this.hit/this.need,this.accent),stat('容错',Math.max(0,this.allowed-this.miss)),stat('连击',this.combo),stat(this.forkCount?'花露':'最佳',this.forkCount?this.flower:this.bestCombo)]}
 paint(c){
  pane(c,this.accent);label(c,'彩露 '+this.hit+'/'+this.need,this.forkCount?'花露 ×'+this.flower:'连击 ×'+this.combo,this.accent);
  bar(c,29,136,422,8,this.hit/this.need,this.accent);rect(c,27,151,426,383,13,'#29344866','#7b8db3');
  c.save();c.beginPath();c.rect(28,152,424,369);c.clip();
  for(let d of this.drops)if(d.fork&&!d.branch){let twin=this.drops.find(q=>q.slot===d.slot&&q.branch===1);if(twin){c.save();c.setLineDash([5,6]);line(c,d.x,d.y,twin.x,twin.y,'#ffe9a7bb',1.7);c.restore();txt(c,'二选一',(d.x+twin.x)/2,d.y-9,12,'#fff0bc','center',700)}}
  for(let d of this.drops){let col=d.color<0?'#262a41':COLORS[d.color];line(c,d.x,d.y-24,d.x,d.y-8,col+'aa',2);
   if(d.color<0){poly(c,[[d.x-6,d.y-14],[d.x+10,d.y-14],[d.x+1,d.y-1],[d.x+10,d.y-1],[d.x-8,d.y+16],[d.x-3,d.y+2],[d.x-12,d.y+2]],'#f5e9a2','#7f4c8c',1.5)}
   else{this.sprite(c,'jewel-drop',d.x,d.y,41,43);dot(c,d.x,d.y,13,col,col,2);if(d.branch)dot(c,d.x,d.y,20,null,'#ffe19c',2);txt(c,String(d.color+1),d.x,d.y+4,14,'#14263c','center',900)}
  }
  c.restore();this.sprite(c,'rain-frog',this.x,554,88,87);rect(c,this.x-45,510,90,16,8,COLORS[this.color],'#f9f0f5',2);txt(c,(this.color+1)+' '+NAMES[this.color],this.x,519,12,'#1a2641','center',800);
  if(this.forkCount){for(let k=0;k<3;k++){let x=35+k*140,ok=this.colorsGot[k]>=this.quota[k];rect(c,x,575,130,20,6,'#112538aa',ok?'#b5e6c6':COLORS[k]);txt(c,(k+1)+' '+NAMES[k]+' '+Math.min(this.colorsGot[k],this.quota[k])+'/'+this.quota[k]+(ok?' ✓':''),x+65,585,12,COLORS[k],'center',700)}}
  else txt(c,this.level>=2?'订单 '+this.quota.map((q,k)=>NAMES[k]+this.colorsGot[k]+'/'+q).join(' · '):'触碰或拖动移动篮子 · 按颜色按钮切换',240,588,13,'#d9e6f9','center');
 }
}
function waterRoutes(n,walls,start){let q=[start],routes=new Map([[start,[]]]);for(let a of q)for(let d of seq(4)){let b=adjacent(a,d,n);if(b>=0&&!walls.has(b)&&!routes.has(b)){routes.set(b,[...routes.get(a),d]);q.push(b)}}return routes}
class Beacon extends Game{
 constructor(api){super(api,'beacon');this.loadSprites('mist-boat','moon-pearl');this.boot()}
 setup(i){this.w=[5,5,6,6,6,7][i];const n=this.w*this.w;this.posNow=0;this.exit=n-1;let wallCount=[3,4,5,7,8,10][i];this.walls=new Set(shuffle(seq(n).filter(x=>x!==0&&x!==this.exit),this.random).slice(0,wallCount));let paths=waterRoutes(this.w,this.walls,0);
  if(!paths.has(this.exit)||paths.size<n*.62){this.walls.clear();paths=waterRoutes(this.w,this.walls,0)}
  this.pearls=new Set(shuffle([...paths.keys()].filter(x=>x!==0&&x!==this.exit),this.random).slice(0,2+Math.floor((i+1)/2)));this.need=this.pearls.size;this.pearlOrder=[...this.pearls];this.ordered=i>=2;this.worded=i>=4;this.shadow=new Set([0,this.exit,...this.pearls]);for(let j=0;j<n;j++)if(j%4===1&&!this.walls.has(j))this.shadow.add(j);
  this.hp=[6,5,4][this.diff];this.maxHP=this.hp;this.exposure=0;this.phaseTime=.90-i*.045-this.diff*.045;this.double=i>=3;this.cooldown=0;this.steps=0;this.timeLimit=90+i*9;this.swipe=null;this.stamps=new Set();this.stamped=0;this.stampTarget=null;this.stampTime=0;this.stampStart=0;this.stampNeed=.32;this.stampUIState=null;
  // Optional landmarks are chosen from the existing accessible non-shadow
  // terrain. Do not consume the original procedural RNG or modify the path.
  if(i>=2){
   const candidates=[...paths.keys()].filter(j=>!this.shadow.has(j)&&!this.walls.has(j)&&seq(this.w).some(ph=>!this.litPhase(j,ph)&&!this.litPhase(j,ph+1)));
   let count=i>=4?3:2;for(let k=0;k<count&&candidates.length;k++){let idx=Math.floor((k+.5)*candidates.length/count);let cell=candidates[Math.min(candidates.length-1,idx)];this.stamps.add(cell)}
  }
  this.help='避开轮转光带 · 集齐月珠后抵港'+(i>=2?' · 按编号取珠；暗时拓印，可选奖励':'')+' · 光带转向前有倒计时';
 }
 litPhase(j,phase){if(this.shadow.has(j))return false;return j%this.w===phase%this.w||(this.double&&Math.floor(j/this.w)===(phase+2)%this.w)}
 lit(j,t=this.time){return this.litPhase(j,Math.floor(t/this.phaseTime))}
 get nextPhaseIn(){return Math.max(0,(Math.floor(this.time/this.phaseTime)+1)*this.phaseTime-this.time)}
 // A dark-window forecast uses exactly the same phase rule as exposure.
 darkWindow(j,t=this.time){
  if(this.walls.has(j))return 0;
  let phase=Math.floor(t/this.phaseTime);
  if(this.litPhase(j,phase))return 0;
  for(let k=1;k<=this.w;k++)if(this.litPhase(j,phase+k))return Math.max(0,(phase+k)*this.phaseTime-t);
  return Infinity;
 }
 get stampReady(){return this.stamps.has(this.posNow)&&this.stampTarget===null&&this.darkWindow(this.posNow)>this.stampNeed+1e-6}
 // Refresh timed controls at their actual state transition, not on the
 // normal quarter-second UI polling interval. Physics and scoring are unchanged.
 get stampControl(){return this.stampTarget!==null?'holding':this.stampReady?'ready':this.stamps.has(this.posNow)?'wait':'none'}
 syncStampUI(){let state=this.stampControl;if(this.stampUIState!==state){this.stampUIState=state;this.api.refreshGameplay?.()}}
 stamp(){if(this.stampReady){this.stampTarget=this.posNow;this.stampTime=0;this.stampStart=this.time;this.syncStampUI()}}

 move(d){if(this.cooldown>0)return;let b=adjacent(this.posNow,d,this.w);if(b<0||this.walls.has(b))return;this.stampTarget=null;this.stampTime=0;this.posNow=b;this.cooldown=.16;this.steps++;if(this.pearls.has(b)&&(!this.ordered||b===this.pearlOrder.find(n=>this.pearls.has(n)))){this.pearls.delete(b);this.burst(this.pos(b).x,this.pos(b).y,'#fff1bb',16);this.api.sfx?.('collect')}else this.api.sfx?.('move');if(b===this.exit&&!this.pearls.size)this.finish(true,1,Math.max(0,600+this.hp*58-this.steps*3+this.stamped*35),[['月珠',this.need],['剩余隐蔽',this.hp],['航行步数',this.steps],...(this.level>=2?[['浮灯拓印',this.stamped]]:[])]);this.syncStampUI()}
 tick(dt){
  if(this.stampTarget!==null){
   // Settle against the exact completion time, not a delayed frame end.
   const finishAt=this.stampStart+this.stampNeed,end=Math.min(this.time,finishAt),window=this.darkWindow(this.stampTarget,this.stampStart);
   if(this.posNow!==this.stampTarget||end>=this.stampStart+window-1e-8){this.stampTarget=null;this.stampTime=0;this.feedback('拓印中断 · 等待下一次暗窗')}
   else{this.stampTime=Math.max(0,end-this.stampStart);if(this.time+1e-8>=finishAt){this.stamps.delete(this.stampTarget);this.stamped++;this.stampTarget=null;this.stampTime=0;this.burst(this.pos(this.posNow).x,this.pos(this.posNow).y,'#f8d6a0',12);this.feedback('浮灯拓印 +35 · 总分上限不变');}}
  }
  this.cooldown=Math.max(0,this.cooldown-dt);if(this.lit(this.posNow))this.exposure+=dt/[1.25,1.05,.88][this.diff];else this.exposure=Math.max(0,this.exposure-dt*1.35);if(this.exposure>=1){this.exposure=0;this.hp--;this.feedback('被探照灯发现！','hit');if(!this.hp)this.finish(false,(this.need-this.pearls.size)/this.need,0,[['已收集',this.need-this.pearls.size]],'隐蔽值耗尽')}if(this.time>this.timeLimit)this.finish(false,(this.need-this.pearls.size)/this.need,0,[['已收集',this.need-this.pearls.size]],'雾港关闭，航时耗尽');
  for(let d of seq(4))if(this.keys[K[d]]&&!this.done&&this.cooldown<=0){this.move(d);break}
  if(this.level>=2&&!this.done)this.syncStampUI();
 }
 controls(){return A.map((v,i)=>btn('d'+i,v)).join('')+(this.level>=2?btn('stamp',this.stampTarget!==null?'拓印中…':this.stamps.has(this.posNow)&&!this.stampReady?'等暗窗':'拓印 +35',this.stampTarget!==null,!this.stampReady):'')}
 command(a){if(/^d[0-3]$/.test(a))this.move(+a[1]);else if(a==='stamp')this.stamp()}
 get size(){return 400/this.w}
 pos(n){return gridPos(n,this.w,40,159,this.size)}
 touch(t,x,y,id){if(t==='down'){if(this.swipe)return;this.swipe={x,y,id};let n=cellAt(x,y,this.w,this.w,40,159,this.size),dir=seq(4).find(d=>adjacent(this.posNow,d,this.w)===n);if(n>=0&&dir!==undefined)this.move(dir)}
 else if(t==='move'&&this.swipe?.id===id){let dx=x-this.swipe.x,dy=y-this.swipe.y;if(Math.hypot(dx,dy)>30&&this.cooldown<=0){this.move(Math.abs(dx)>Math.abs(dy)?dx>0?3:1:dy>0?2:0);this.swipe={x,y,id}}}else if((t==='up'||t==='cancel')&&this.swipe?.id===id)this.swipe=null}
 input(k,d){if(K.includes(k)){this.keys[k]=d;if(d)this.move(K.indexOf(k))}else if(k===' '&&d)this.stamp()}
 stats(){return [stat('月珠',(this.need-this.pearls.size)+'/'+this.need,(this.need-this.pearls.size)/this.need,this.accent),stat('隐蔽',this.hp+'/'+this.maxHP,this.hp/this.maxHP,'#c3f2d2'),stat('暴露',Math.round(this.exposure*100)+'%',this.exposure,'#ffa8a0'),stat('时间',Math.ceil(Math.max(0,this.timeLimit-this.time))+'s')]}
 paint(c){pane(c,this.accent);label(c,'月珠 '+(this.need-this.pearls.size)+'/'+this.need,'灯带转向 '+this.nextPhaseIn.toFixed(1)+'s',this.accent);bar(c,29,137,422,7,this.exposure,'#f6a4a1');
  let s=this.size;for(let j=0;j<this.w*this.w;j++){let p=this.pos(j),wall=this.walls.has(j),lit=this.lit(j),shadow=this.shadow.has(j),e=j===this.exit;rect(c,p.x-s/2+1,p.y-s/2+1,s-2,s-2,6,wall?'#273149':lit?'#d0a76565':shadow?'#24455b':'#1e314d',e?'#a6ffe8':lit?'#f8d791a0':'#7095b263',e?2:1);if(wall){poly(c,[[p.x-s*.3,p.y+s*.21],[p.x-s*.16,p.y-s*.16],[p.x+s*.09,p.y-s*.31],[p.x+s*.29,p.y+s*.21]],'#53617a','#7b91ab')}else if(shadow&&!this.pearls.has(j)&&j!==this.posNow&&!e)dot(c,p.x,p.y,s*.075,'#7db3c6');if(this.pearls.has(j)){this.sprite(c,'moon-pearl',p.x,p.y,s*.75,s*.75);if(this.ordered)txt(c,this.pearlOrder.indexOf(j)+1,p.x,p.y,15,'#352b4b','center',900)}if(!wall&&!lit&&this.litPhase(j,Math.floor(this.time/this.phaseTime)+1))dot(c,p.x,p.y,s*.36,null,'#ff9b9a',1.5);if(this.stamps.has(j)&&j!==this.posNow){rect(c,p.x-s*.22,p.y-s*.22,s*.44,s*.44,5,'#6b503c','#ffe6ab',1.7);txt(c,'印',p.x,p.y,Math.min(17,s*.30),'#ffe6ab','center',800)}if(e)txt(c,'港',p.x,p.y,Math.min(s*.4,24),'#d1fff1','center',800);if(j===this.posNow){this.sprite(c,'mist-boat',p.x,p.y,s*.99,s*.94);dot(c,p.x,p.y,s*.41,null,'#d2f4ff',1.5);if(this.stamps.has(j)){rect(c,p.x-s*.44,p.y-s*.43,s*.30,s*.30,4,'#6b503c','#ffe6ab',1.7);txt(c,'印',p.x-s*.29,p.y-s*.28,Math.min(14,s*.23),'#ffe6ab','center',800);if(this.stampTarget===j)bar(c,p.x-s*.35,p.y+s*.35,s*.7,5,this.stampTime/this.stampNeed,'#ffe6ab')}}}
  txt(c,this.level>=2?'红环：下次亮起 · 浮灯印 '+this.stamped+' / '+(this.stamped+this.stamps.size):'亮格：暴露     暗格：恢复     水岩：阻挡',240,590,13,'#c6e3f7','center');if(this.stamps.has(this.posNow)){const w=this.darkWindow(this.posNow);txt(c,this.stampTarget!==null?'保持原地拓印 '+Math.min(100,Math.floor(this.stampTime/this.stampNeed*100))+'%':this.stampReady?'安全暗窗 '+w.toFixed(1)+'s · 可拓印':'暗窗不足 · 等待灯带扫过',240,568,13,this.stampReady?'#ffe6ab':'#ffd1bb','center',700)}
 }
}
Object.assign(g.Horizon,{waterRoutes});
Object.assign(g.ArcadeNew,{lander:Lander,sling:Sling,rain:Rain,beacon:Beacon});
})(window);

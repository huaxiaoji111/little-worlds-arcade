/*! 11.0 · original flight, skipping, balance and chain-reaction systems. */
(function(g){
'use strict';
const D=g.Dream,{Game,rect,dot,line,poly,txt,bar,btn,stat,seq,rand,clamp,panel,header,button,dist}=D;
class CometCourier extends Game{
 constructor(api){super(api,'cometcourier');this.loadSprites('winged-fox','celestial-gate','violet-comet');this.boot()}
 setup(i){this.target=6+2*i;this.speed=100+i*9+this.diff*12;this.gap=[166,150,134][this.diff]-2*i;this.gates=[];let y=350;for(let j=0;j<this.target;j++){y=clamp(y+(this.random()-.5)*190,235,482);this.gates.push({x:441+j*(260+i*3),y,passed:false})}this.x=112;this.y=350;this.v=0;this.up=false;this.touchId=null;this.shield=[4,3,2][this.diff];this.got=0;this.passed=0;this.help='按住画面 / 空格推进上升，松开下落。穿过星门缺口，撞门会损失护盾。'}
 get nextGate(){return this.gates.find(q=>!q.passed)}
 setUp(v){this.up=!!v}
 controls(){return btn('thrust',this.up?'松开推进':'切换推进',this.up)}
 command(a){if(a==='thrust')this.setUp(!this.up)}
 touch(t,x,y,id){if(t==='down'&&this.touchId===null){this.touchId=id;this.setUp(true)}if((t==='up'||t==='cancel')&&id===this.touchId){this.touchId=null;this.setUp(false)}}
 input(k,d){if(k===' '||k==='ArrowUp'||k==='w')this.setUp(d)}
 tick(dt){this.v=clamp((this.v+(this.up?-480:340)*dt)*Math.exp(-1.35*dt),-210,190);this.y+=this.v*dt;if(this.y<161||this.y>551){this.y=clamp(this.y,161,551);this.v=0}
 for(let q of this.gates){let before=q.x;q.x-=this.speed*dt;if(!q.passed&&before>=this.x&&q.x<this.x){q.passed=true;this.passed++;if(Math.abs(q.y-this.y)<=this.gap/2-16){this.got++;this.burst(this.x,this.y,this.accent,12);this.feedback('通过星门 '+this.got,'collect')}else{this.shield--;this.feedback('擦碰星门','hit');if(!this.shield){this.finish(false,this.got/this.target,0,[['穿门',this.got]],'护盾耗尽');return}}}}
 if(this.passed===this.target){let ok=this.got>=this.target-([2,1,0][this.diff]);this.finish(ok,this.got/this.target,this.got*35+this.shield*80,[['成功星门',this.got+'/'+this.target],['护盾',this.shield]],'成功穿门数量不足')}}
 stats(){return [stat('通过',this.got+'/'+this.target,this.got/this.target,this.accent),stat('护盾',this.shield),stat('推进',this.up?'升':'降')]}
 paint(c){panel(c,this.accent);header(c,'彗光信使','星门 '+this.passed+'/'+this.target,this.accent,this.passed/this.target);c.save();c.beginPath();c.rect(24,149,432,414);c.clip();rect(c,24,149,432,414,8,'#101c3538');for(let j=0;j<16;j++){let x=24+((j*89-this.time*15)%432+432)%432,y=165+(j*73)%385;dot(c,x,y,1.5+(j%3)*.5,'#c5d8ff85')}
 for(let q of this.gates){if(q.x<-30||q.x>490)continue;let top=q.y-this.gap/2,bottom=q.y+this.gap/2;rect(c,q.x-17,149,34,Math.max(0,top-149),7,'#4c4375','#bba7f5');rect(c,q.x-17,bottom,34,Math.max(0,563-bottom),7,'#4c4375','#bba7f5');line(c,q.x-25,top,q.x+25,top,'#f5d8ff',4);line(c,q.x-25,bottom,q.x+25,bottom,'#f5d8ff',4);dot(c,q.x,q.y,7,'#ffebae');this.sprite(c,'celestial-gate',q.x,q.y,48,48)}
 this.sprite(c,'winged-fox',this.x,this.y,70,68);if(this.up)this.sprite(c,'violet-comet',this.x-36,this.y+28,42,42);c.restore();txt(c,this.up?'推进 ↑':'滑行 ↓',240,585,16,this.accent,'center',800)}
}
const ox=240,oy=523;
class MoonStone extends Game{
 constructor(api){super(api,'moonstone');this.loadSprites('moon-otter','river-lantern','moon-pebble');this.boot()}
 setup(i){this.goalCount=3+i;this.got=0;this.miss=0;this.maxMiss=[5,4,3][this.diff];this.radius=[34,28,23][this.diff]-i*.8;this.drag=null;this.help='从月石拖向目标方向并松开；拖动距离决定力量。虚线给出落点预测。';this.newRound()}
 newRound(){this.flight=0;this.launched=false;this.angle=-Math.PI/2;this.power=96;this.current={x:(this.random()-.5)*(36+this.level*6),y:(this.random()-.5)*22};let a=-Math.PI/2+(this.random()-.5)*1.32,p=70+this.random()*54;this.solution={angle:a,power:p};this.target=this.project(a,p,1);this.feedback('瞄准月河光环')}
 project(a=this.angle,p=this.power,t=1){return {x:ox+Math.cos(a)*p*2.45*t+this.current.x*t*t,y:oy+Math.sin(a)*p*2.45*t+this.current.y*t*t}}
 setAim(x,y){let dx=x-ox,dy=y-oy;this.angle=clamp(Math.atan2(dy,dx),-2.8,-.34);this.power=clamp(Math.hypot(dx,dy),45,142)}
 launch(){if(this.launched||this.done)return;this.launched=true;this.flight=0;this.drag=null;this.api.sfx?.('start')}
 controls(){return btn('left','角度 ↶')+btn('right','角度 ↷')+btn('less','力量 −')+btn('more','力量 ＋')+btn('fire','跳石',true,this.launched)}
 command(a){if(this.launched)return;if(a==='left')this.angle=clamp(this.angle-.075,-2.8,-.34);if(a==='right')this.angle=clamp(this.angle+.075,-2.8,-.34);if(a==='less')this.power=clamp(this.power-5,45,142);if(a==='more')this.power=clamp(this.power+5,45,142);if(a==='fire')this.launch()}
 touch(t,x,y,id){if(this.launched)return;if(t==='down'&&this.drag===null){this.drag=id;this.setAim(x,y)}if(t==='move'&&id===this.drag)this.setAim(x,y);if(t==='up'&&id===this.drag){this.setAim(x,y);this.launch()}if(t==='cancel'&&id===this.drag)this.drag=null}
 input(k,d){if(!d)return;let a={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'more',ArrowDown:'less',' ':'fire',Enter:'fire'}[k];if(a)this.command(a)}
 tick(dt){if(!this.launched)return;this.flight+=dt/1.15;if(this.flight<1)return;let p=this.project(),win=dist(p,this.target)<=this.radius;if(win){this.got++;this.burst(p.x,p.y,this.accent,18);this.feedback('跳石入环','collect')}else{this.miss++;this.feedback('落点偏离','hit')}if(this.got===this.goalCount)this.finish(true,1,Math.max(0,1000-this.miss*110),[['入环',this.got],['失误',this.miss]]);else if(this.miss>=this.maxMiss)this.finish(false,this.got/this.goalCount,0,[['入环',this.got]],'月石耗尽');else this.newRound()}
 stats(){return [stat('入环',this.got+'/'+this.goalCount,this.got/this.goalCount,this.accent),stat('月石容错',this.maxMiss-this.miss),stat('力量',Math.round(this.power))]}
 paint(c){panel(c,this.accent);header(c,'月河跳石','容错 '+(this.maxMiss-this.miss),this.accent,this.got/this.goalCount);let t=this.target;for(let j=0;j<6;j++){let y=167+j*63;line(c,34,y,446,y,'#6cb6d52e',2)}dot(c,t.x,t.y,this.radius+6,'#2f566696','#a6e4ff',2);dot(c,t.x,t.y,this.radius,'#1b4c5a99','#eff5c8',2);this.sprite(c,'river-lantern',t.x,t.y,this.radius*1.1,this.radius*1.1);let end=this.project();
 for(let j=1;j<=15;j++){let p=this.project(this.angle,this.power,j/15);dot(c,p.x,p.y,j%3===0?3:1.8,'#dceef9aa')}dot(c,end.x,end.y,7,null,'#fff0bd',2);let p=this.launched?this.project(this.angle,this.power,clamp(this.flight,0,1)):{x:ox,y:oy};let bounce=this.launched?Math.abs(Math.sin(this.flight*Math.PI*4))*24:0;dot(c,p.x,p.y,8,'#15283b88');this.sprite(c,'moon-pebble',p.x,p.y-bounce,39,39);this.sprite(c,'moon-otter',62,557,70,70);txt(c,'水流 '+(this.current.x>=0?'→':'←')+' '+Math.round(Math.abs(this.current.x))+' · 落点虚线',255,576,14,'#d6edf4','center')}
}
class LeafGlider extends Game{
 constructor(api){super(api,'leafglider');this.loadSprites('leaf-panda','wind-feather');this.boot()}
 setup(i){this.target=6+i*2;this.segment=[3.05,2.8,2.55][this.diff]-i*.035;this.tolerance=[.36,.30,.25][this.diff];this.total=this.target+[3,2,1][this.diff];this.targets=[];let angle=0;for(let j=0;j<this.total;j++){angle=clamp(angle+(this.random()-.5)*1.5,-1.0,1.0);this.targets.push(angle)}this.index=0;this.clock=0;this.angle=0;this.v=0;this.desired=0;this.got=0;this.stable=100;this.holding=null;this.help='拖动画面左右设定倾角，保持叶翼靠近金羽标记。阵风会扰动姿态；每轮末判定一次。'}
 get targetAngle(){return this.targets[this.index]??0}
 steer(x){this.desired=clamp((x-240)/170,-1.18,1.18)}
 controls(){return btn('left','左倾')+btn('center','回中')+btn('right','右倾')}
 command(a){if(a==='left')this.desired=clamp(this.desired-.18,-1.18,1.18);if(a==='right')this.desired=clamp(this.desired+.18,-1.18,1.18);if(a==='center')this.desired=0}
 touch(t,x,y,id){if(t==='down'&&this.holding===null){this.holding=id;this.steer(x)}if(t==='move'&&id===this.holding)this.steer(x);if((t==='up'||t==='cancel')&&id===this.holding)this.holding=null}
 input(k,d){if(k==='ArrowLeft'||k==='ArrowRight')this.keys[k]=d;if(k===' '&&d)this.desired=0}
 tick(dt){if(this.keys.ArrowLeft)this.desired-=dt*.85;if(this.keys.ArrowRight)this.desired+=dt*.85;this.desired=clamp(this.desired,-1.18,1.18);this.clock+=dt;let wind=Math.sin(this.time*(1.4+.13*this.level))*(.75+.2*this.diff)+Math.sin(this.time*2.7)*.22;this.v+=(9*(this.desired-this.angle)+wind-4.3*this.v)*dt;this.angle=clamp(this.angle+this.v*dt,-1.48,1.48);let error=Math.abs(this.angle-this.targetAngle);this.stable=clamp(this.stable+(error>1? -11:4)*dt,0,100);if(this.stable<=0){this.finish(false,this.got/this.target,0,[['风羽',this.got]],'叶翼失稳');return}if(this.clock>=this.segment){this.clock-=this.segment;if(error<=this.tolerance){this.got++;this.burst(240+this.targetAngle*145,300,this.accent,9);this.feedback('捕获金羽','collect')}else this.feedback('错过风羽','hit');this.index++;if(this.got>=this.target||this.index>=this.total)this.finish(this.got>=this.target,this.got/this.target,this.stable*8,[['风羽',this.got],['稳定',Math.round(this.stable)]],'风羽数量不足')}}
 stats(){return [stat('金羽',this.got+'/'+this.target,this.got/this.target,this.accent),stat('稳定',Math.round(this.stable)+'%',this.stable/100,this.accent),stat('倒计时',Math.max(0,this.segment-this.clock).toFixed(1)+'s')]}
 paint(c){panel(c,this.accent);header(c,'风叶行者','风羽 '+(this.index+1)+'/'+this.total,this.accent,this.got/this.target);let yy=335,x=a=>240+Math.sin(a)*166,y=a=>yy-Math.cos(a)*166;for(let j=-6;j<=6;j++){let a=j*.2;line(c,x(a),y(a),240+Math.sin(a)*180,yy-Math.cos(a)*180,'#b3d6e9',2)}let t=this.targetAngle;for(let j=-3;j<=3;j++){let a=t+j*this.tolerance/3;dot(c,x(a),y(a),3,'#ffe4a6')}this.sprite(c,'wind-feather',x(t),y(t)-25,50,50);line(c,240,yy,x(this.angle),y(this.angle),'#bff5eb',4);dot(c,x(this.angle),y(this.angle),9,'#fff7d8','#385f72');c.save();c.translate(240,yy+78);c.rotate(this.angle);this.sprite(c,'leaf-panda',0,0,230,200);c.restore();bar(c,48,498,384,9,1-this.clock/this.segment,'#f7d19a');txt(c,'金羽判定前保持对齐',240,522,15,'#ffe5bb','center');let p=240+this.desired*170;line(c,70,569,410,569,'#7894ab',5);dot(c,p,569,13,'#fbe1ad','#f3f6e9',2);txt(c,'左倾',53,589,12,'#e7d8b8','center');txt(c,'右倾',427,589,12,'#e7d8b8','center')}
}
class SparkFest extends Game{
 constructor(api){super(api,'sparkfest');this.loadSprites('festival-rabbit','spark-orb');this.boot()}
 setup(i){this.target=3+i;this.round=0;this.got=0;this.misses=0;this.maxMiss=[4,3,2][this.diff];this.blast=[66,58,51][this.diff];this.help='等待星火聚拢，点击一枚起爆。扩散光圈碰触其他星火会连锁；每轮一次起爆。';this.newRound()}
 newRound(){this.clock=0;this.lit=false;this.finishAt=0;this.orbs=seq(8+Math.floor(this.level/2)+this.diff).map((_,j)=>({a:j*Math.PI*2/(8+Math.floor(this.level/2)+this.diff),bias:.8+this.random()*.3,phase:this.random()*Math.PI*2,lit:false,age:0,x:0,y:0}));this.need=this.orbs.length-[3,2,1][this.diff];this.cycle=4.2+this.random()*.8;this.deadline=this.cycle*2.5;this.cursor=0;this.updatePositions()}
 updatePositions(){let spread=22+127*Math.pow(.5+.5*Math.cos(this.clock*Math.PI*2/this.cycle),2);for(let q of this.orbs){if(q.lit)continue;let a=q.a+this.clock*.36+.15*Math.sin(this.clock+q.phase),r=spread*q.bias;q.x=240+Math.cos(a)*r;q.y=342+Math.sin(a)*r}}
 ignite(q){if(!q||q.lit)return;q.lit=true;q.age=0;this.burst(q.x,q.y,this.accent,8);this.api.sfx?.('collect')}
 start(j){if(this.lit||this.done||!this.orbs[j])return;this.lit=true;this.finishAt=this.clock+2.4;this.ignite(this.orbs[j])}
 controls(){return btn('prev','上一星火',false,this.lit)+btn('next','下一星火',false,this.lit)+btn('ignite','起爆',true,this.lit)}
 command(a){if(a==='prev')this.cursor=(this.cursor+this.orbs.length-1)%this.orbs.length;if(a==='next')this.cursor=(this.cursor+1)%this.orbs.length;if(a==='ignite')this.start(this.cursor)}
 touch(t,x,y){if(t!=='down'||this.lit)return;let q=this.orbs.map((p,j)=>({j,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0];if(q.d<=30)this.start(q.j)}
 input(k,d){if(!d)return;if(k==='ArrowLeft')this.command('prev');if(k==='ArrowRight')this.command('next');if(k===' '||k==='Enter')this.command('ignite')}
 tick(dt){this.clock+=dt;this.updatePositions();if(this.lit){for(let q of this.orbs.filter(p=>p.lit)){q.age+=dt;let r=this.blast*Math.min(1,q.age/.40);if(q.age<.92)for(let b of this.orbs)if(!b.lit&&dist(q,b)<=r)this.ignite(b)}if(this.clock>=this.finishAt||this.orbs.every(q=>q.lit)){this.settle(this.orbs.filter(q=>q.lit).length>=this.need)}}else if(this.clock>=this.deadline)this.settle(false)}
 settle(ok){if(ok){this.got++;this.feedback('连锁成功','collect')}else{this.misses++;this.feedback('未达连锁目标','hit')}this.round++;if(this.got>=this.target)this.finish(true,1,Math.max(0,1000-this.misses*100),[['庆典轮数',this.got],['失误',this.misses]]);else if(this.misses>=this.maxMiss)this.finish(false,this.got/this.target,0,[['庆典轮数',this.got]],'庆典火种耗尽');else this.newRound()}
 stats(){return [stat('成功轮数',this.got+'/'+this.target,this.got/this.target,this.accent),stat('本轮目标',this.need),stat('容错',this.maxMiss-this.misses)]}
 paint(c){panel(c,this.accent);header(c,'星火庆典','连锁 '+this.orbs.filter(q=>q.lit).length+'/'+this.need,this.accent,this.got/this.target);dot(c,240,342,177,'#351f4d4f','#ab84c762',1);for(let q of this.orbs){if(q.lit){let radius=this.blast*Math.min(1,q.age/.4);if(q.age<1.1)dot(c,q.x,q.y,radius,'#ed9bca30','#ffe0b9',2);dot(c,q.x,q.y,8,'#fff5b8')}else{this.sprite(c,'spark-orb',q.x,q.y,42,42);dot(c,q.x,q.y,19,null,this.orbs[this.cursor]===q?'#fff7cd':'#bc98e1',this.orbs[this.cursor]===q?3:1)}}this.sprite(c,'festival-rabbit',58,562,72,72);txt(c,this.lit?'星火连锁中…':'等待聚拢 · 点一颗起爆',263,562,16,'#ffdeea','center');if(!this.lit)bar(c,103,584,325,5,1-this.clock/this.deadline,this.accent)}
}
Object.assign(g.ArcadeNew,{cometcourier:CometCourier,moonstone:MoonStone,leafglider:LeafGlider,sparkfest:SparkFest});
})(window);

/* 7.0 arcade worlds: original flight, momentum stacking, fishing and wildlife photography. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,dist,TAU,cover,glyph}=g.Frontier;
const GF=[5,7,8,10,12,14];
class Glide extends Game{
 constructor(api){super(api,'glide');this.loadSprites('glider');this.boot()}
 setup(i){this.need=GF[i];this.total=this.need+3;this.progress=0;this.endAt=(this.total+1)*88+70;this.altitude=82+(this.diff===0?14:this.diff===2?-8:0);this.rings=0;this.hits=0;this.x=240;this.target=240;this.slow=false;this.pid=null;this.bank=0;this.gates=[];this.thermals=[];this.rocks=[];
  let prev=240;for(let j=0;j<this.total;j++){let x=clamp(prev+(this.random()-.5)*270,65,415);if(j%3===2)x=clamp(480-x,65,415);let d=100+j*88;let moving=i>=2&&(j%3===1||i===5&&j%4===2),kind=i>=3&&j%4===2?'slow':i>=4&&j%4===0?'fast':'any';this.gates.push({x,bx:x,d,seen:false,got:false,moving,kind,phase:this.random()*6.28});prev=x;
   if(j%2===0)this.thermals.push({x:clamp(x+(this.random()-.5)*85,60,420),d:d-40,seen:false});
   if(j>=1&&j%2===i%2)this.rocks.push({x:clamp(x+(x<240?125:-125)+(this.random()-.5)*38,48,432),d:d-10,hit:false,r:25+i*1.5})
  }this.help=i>=3?'蓝环必须减速、橙环必须巡航 · 预判移动风环 · 气流补高度':i>=2?'部分风环左右飘移 · 提前预判 · 气流补高度':'拖动控制横向飞行 · 金环补高度，蓝色上升气流更安全';
 }
 controls(){return btn('left','← 向左')+btn('right','向右 →')+btn('brake',this.slow?'恢复速度':'减速滑翔',true)}
 command(a){if(a==='left'||a==='right')this.target=clamp(this.target+(a==='left'?-90:90),28,452);if(a==='brake')this.slow=!this.slow}
 touch(t,x,y,id){if(t==='cancel'||t==='up'){if(this.pid===id||id===undefined)this.pid=null;return}if(t==='down'&&this.pid===null)this.pid=id??0;if((t==='down'||t==='move')&&(id===this.pid||id===undefined))this.target=clamp(x,28,452)}
 input(k,d){if(k==='ArrowLeft'||k==='a')this.keys.left=d;if(k==='ArrowRight'||k==='d')this.keys.right=d;if(k===' '&&d)this.command('brake')}
 tick(dt){
  // Fixed substeps avoid skipping a ring on a slow frame or under an Android refresh cap.
  for(let rem=dt;rem>1e-8&&!this.done;rem-=Math.min(.025,rem))this.step(Math.min(.025,rem));
 }
 step(dt){let d0=this.progress;let velocity=(this.keys.right?1:0)-(this.keys.left?1:0);if(velocity)this.target=clamp(this.x+velocity*110,28,452);
  let wind=Math.sin(this.progress*.012+this.level)*((this.level+1)*7),dx=clamp((this.target-this.x)*6,-285,285)+wind;this.x=clamp(this.x+dx*dt,25,455);this.bank=clamp(dx/300,-1,1);let speed=(48+this.level*3+(this.diff-1)*5)*(this.slow?.68:1);this.progress+=speed*dt;for(let p of this.gates)if(p.moving&&!p.seen)p.x=clamp(p.bx+Math.sin(this.progress*.032+p.phase)*(22+this.level*4),49,431);this.altitude-=dt*(this.slow?1.75:1.08+this.level*.06);
  for(let p of this.thermals)if(!p.seen&&d0<=p.d&&this.progress>=p.d){p.seen=true;if(Math.abs(this.x-p.x)<60){this.altitude=Math.min(100,this.altitude+16);this.burst(p.x,488,'#9cefff',10);this.feedback('搭上上升气流','boost')}}
  for(let p of this.gates)if(!p.seen&&d0<=p.d&&this.progress>=p.d){p.seen=true;let matching=p.kind==='any'||p.kind==='slow'&&this.slow||p.kind==='fast'&&!this.slow;if(Math.abs(this.x-p.x)<(this.diff===0?46:this.diff===1?38:31)&&matching){p.got=true;this.rings++;this.altitude=Math.min(100,this.altitude+4);this.burst(p.x,493,'#ffdc92');this.feedback('穿过风环 '+this.rings+'/'+this.need,'collect')}else if(!matching)this.feedback('速度模式错误 · '+(p.kind==='slow'?'蓝环要求减速':'橙环要求巡航'),'hit')}
  for(let p of this.rocks)if(!p.hit&&Math.abs(p.d-this.progress)<11&&Math.abs(p.x-this.x)<p.r+9){p.hit=true;this.altitude-=17;this.hits++;this.burst(this.x,493,'#ff9a89');this.feedback('撞上漂浮岩块 · 高度降低','hit')}
  if(this.altitude<=0){this.altitude=0;this.finish(false,this.rings/this.need,0,this.result(),'滑翔高度耗尽');return}
  if(this.progress>=this.endAt){let ok=this.rings>=this.need;this.finish(ok,this.rings/this.need,this.rings*45+this.altitude*3-this.hits*60,this.result(),'已抵达终点，但风环收集不足')}
 }
 result(){return [['风环',this.rings+'/'+this.need],['高度',Math.round(this.altitude)+'%'],['碰撞',this.hits],['航程',Math.round(this.progress/this.endAt*100)+'%']]}
 stats(){return [stat('风环',this.rings+'/'+this.need,this.rings/this.need,'#ffd590'),stat('高度',Math.ceil(this.altitude)+'%',this.altitude/100,'#9ce6ff'),stat('航程',Math.floor(clamp(this.progress/this.endAt,0,1)*100)+'%',this.progress/this.endAt,'#a6dfbd'),stat('速度',this.slow?'慢速':'巡航')]}
 paint(c){
  rect(c,15,90,450,511,23,'#173949d4','#9ad8ef66');c.save();c.beginPath();c.rect(18,94,444,502);c.clip();
  const gr=c.createLinearGradient(0,90,0,601);gr.addColorStop(0,'#42768f');gr.addColorStop(1,'#1c485f');c.fillStyle=gr;c.fillRect(17,91,446,510);cover(c,this.scene,.73);
  for(let j=0;j<16;j++){let y=(j*97+this.progress*1.5)%620-15,x=30+(j*137)%420;for(let k=0;k<3;k++)dot(c,x+k*24,y+Math.sin(j+k)*7,22+k*4,'#d4edf018')}
  for(let j=0;j<7;j++){let y=(j*111+this.progress*2)%650-25;let z=20+Math.sin(j*5)*13;poly(c,[[18,y-53],[18+z,y-9],[18+z+19,y+32],[18,y+61]],'#173b50','#749bad45');poly(c,[[462,y-53],[462-z,y-9],[462-z-19,y+32],[462,y+61]],'#173b50','#749bad45')}
  const screen=d=>493-(d-this.progress)*2.45;
  for(let p of this.thermals){let y=screen(p.d);if(y<75||y>610)continue;dot(c,p.x,y,49,p.seen?'#87ecff15':'#9ff6ff29','#9eefff88',1.4);for(let j=0;j<3;j++){let yy=y+19-j*20;poly(c,[[p.x-12,yy+6],[p.x,yy-9],[p.x+12,yy+6],[p.x,yy]],'#b9f3ff66')}}
  for(let p of this.gates){let y=screen(p.d);if(y<73||y>610)continue;let col=p.got?'#95f4cf':p.seen?'#8d9bb2':p.kind==='slow'?'#80dcff':p.kind==='fast'?'#ffa779':'#ffda8c';dot(c,p.x,y,36,null,col+'77',7);dot(c,p.x,y,36,null,col,2.5);if(!p.seen){dot(c,p.x,y-36,5,'#fff0bd');if(p.kind!=='any')txt(c,p.kind==='slow'?'慢':'快',p.x,y,17,col,'center');else glyph(c,3,p.x,y,9,col);if(p.moving)txt(c,'↔',p.x,y-48,13,col,'center')}}
  for(let p of this.rocks){let y=screen(p.d);if(y<73||y>620)continue;let points=Array.from({length:7},(_,i)=>{let a=i*TAU/7;return [p.x+Math.cos(a)*p.r,y+Math.sin(a)*p.r*(.7+.15*Math.sin(i))]});poly(c,points,p.hit?'#755d63':'#6f7c91','#c8b5ad',2);line(c,p.x-p.r*.5,y-4,p.x+9,y+8,'#acb4bd88',2)}
  let planeY=493;c.save();c.translate(this.x,planeY);c.rotate(this.bank*.30);if(!this.sprite(c,'glider',0,0,76,70)){poly(c,[[0,-26],[-34,17],[-4,9],[0,20],[5,8],[34,17]],'#f1f1e1','#b4e4f4',2);poly(c,[[0,-26],[0,7],[-34,17]],'#b5d9e5');poly(c,[[0,-26],[0,7],[34,17]],'#e5f5f7')}c.restore();line(c,this.x-15,planeY+20,this.x-15+this.bank*15,planeY+53,'#fff5be55',2);line(c,this.x+15,planeY+20,this.x+15+this.bank*15,planeY+53,'#fff5be55',2);c.restore();
  rect(c,25,105,430,35,10,'#112a3abf');txt(c,'高度',35,122,13,'#d1ecf4');bar(c,80,117,165,10,this.altitude/100,this.altitude>30?'#9ce9f6':'#fd907b');txt(c,'风环 '+this.rings+'/'+this.need,444,122,15,'#ffe3a3','right')
 }
}
const CN=[5,6,7,8,9,10];
class Crane extends Game{
 constructor(api){super(api,'crane');this.loadSprites('crate','skill-stabilizer','skill-heavy-crate');this.boot()}
 setup(i){this.need=CN[i];this.maxMiss=this.diff===0?5:this.diff===1?4:3;this.misses=0;this.placed=0;this.precision=0;this.center=240;this.swing=0;this.phase=0;this.width=140-i*8;this.height=28;this.base={x:240,w:180-i*6,y:562};this.stack=[];this.fall=null;this.amplitude=58+i*10+(this.diff===2?12:this.diff===0?-9:0);this.freq=(i>=2?1.28+i*.10:1.45+i*.12)+(this.diff===2?.12:0);this.heavy=i>=3;this.stability=i>=2;this.brace=0;this.braceCharges=i>=2?[4,3,3][this.diff]:0;this.braceCap=[4,3,3][this.diff];this.braceUsed=0;this.braceEarned=0;this.bracePrecise=0;this.help=this.stability?'金槽与整塔重心均须安全 · 定钩暂时停摆，精确吊装可补充次数 · 重箱谨慎使用':'调整吊臂中心 · 预测虚线落点 · 尽量与下方货箱对齐'}
 cargoWeight(){return this.heavy&&this.placed%3===1?3:1}
 socket(){let top=this.top(),offset=this.stability&&this.placed>0&&(this.level>=3||this.placed%2===1)?(this.placed%2?1:-1)*(16+this.level*2):0;return top.x+offset}
 socketTolerance(){return (this.level>=3?[30,26,22]:[23,19,16])[this.diff]}
 support(x,w){if(!this.stability)return true;if(Math.abs(x-this.socket())>this.socketTolerance())return false;let arr=[...this.stack,{x,w,mass:this.cargoWeight()}],sum=0,mass=0;for(let j=arr.length-1;j>=0;j--){let q=arr[j];sum+=q.x*q.mass;mass+=q.mass;let p=j?arr[j-1]:this.base,com=sum/mass,margin=5+(this.level-2)*3+(this.diff===2?5:0);if(Math.abs(com-p.x)>p.w/2-margin)return false}return true}
 top(){return this.stack.at(-1)||this.base}
 hook(){return {x:clamp(this.center+Math.sin(this.phase)*this.amplitude,28+this.width/2,452-this.width/2),vx:this.brace>0?0:Math.cos(this.phase)*this.amplitude*this.freq}}
 landing(){let h=this.top().y-this.height/2-135,tf=Math.sqrt(Math.max(0,h)*2/680);let p=this.hook();return clamp(p.x+p.vx*.65*tf,0,480)}
 release(){if(this.fall)return;let p=this.hook();this.fall={x:p.x,y:135,vx:p.vx*.65,vy:0,w:this.width};this.api.sfx?.('start')}
 stabilize(){if(this.level<2||this.fall||this.brace>0||!this.braceCharges)return;this.braceCharges--;this.braceUsed++;this.brace=[2.8,2.5,2.2][this.diff];this.feedback('定钩制动 · 在短暂稳定期调整并释放','boost')}
 adjust(n){if(!this.fall)this.center=clamp(n,80,400)}
 controls(){return btn('left','吊臂 ←',false,!!this.fall)+btn('drop',this.fall?'落箱中':'释放货箱',true,!!this.fall)+btn('right','吊臂 →',false,!!this.fall)+(this.level>=2?btn('brace',this.brace>0?'定钩 '+this.brace.toFixed(1)+'s':'定钩 '+this.braceCharges,true,!!this.fall||this.brace>0||!this.braceCharges):'')}
 command(a){if(a==='drop')this.release();else if(a==='left')this.adjust(this.center-32);else if(a==='right')this.adjust(this.center+32);else if(a==='brace')this.stabilize()}
 touch(t,x,y){if(this.fall)return;if(t==='down'&&y>=190&&y<=610)this.release();else if((t==='down'||t==='move')&&y<190)this.adjust(x)}
 input(k,d){if(k==='ArrowLeft'||k==='a')this.keys.left=d;if(k==='ArrowRight'||k==='d')this.keys.right=d;if(d&&(k===' '||k==='Enter'))this.release();if(d&&k==='f')this.stabilize()}
 tick(dt){let v=(this.keys.right?1:0)-(this.keys.left?1:0);if(v)this.adjust(this.center+v*165*dt);let frozen=Math.min(dt,this.brace);this.brace=Math.max(0,this.brace-dt);this.phase+=(dt-frozen)*this.freq;
  if(!this.fall)return;
  let p=this.fall,top=this.top();for(let r=dt;r>1e-8&&this.fall;r-=Math.min(r,1/120)){
   let s=Math.min(r,1/120);p.x+=p.vx*s;p.y+=p.vy*s+340*s*s;p.vy+=680*s;
   if(p.y+this.height/2>=top.y){let overlap=Math.max(0,Math.min(p.x+p.w/2,top.x+top.w/2)-Math.max(p.x-p.w/2,top.x-top.w/2));let ratio=overlap/p.w;let edge=Math.abs(p.x-top.x);this.fall=null;
    if(ratio>=(this.diff===0?.50:this.diff===1?.6:.68)&&edge<top.w*.5&&p.x>p.w/2+12&&p.x<468-p.w/2&&this.support(p.x,p.w)){let aligned=this.level>=2&&Math.abs(p.x-this.socket())<=this.socketTolerance()*.65;let box={x:p.x,w:p.w,mass:this.cargoWeight(),y:top.y-this.height,col:['#fac288','#a2c8ee','#b6e3c3','#c4b4ed'][this.placed%4]};this.stack.push(box);this.placed++;this.precision+=ratio;if(aligned&&++this.bracePrecise%2===0){let before=this.braceCharges;this.braceCharges=Math.min(this.braceCap,this.braceCharges+1);this.braceEarned+=this.braceCharges-before}this.burst(p.x,box.y,this.accent);this.feedback(ratio>.9?'完美落箱！':'稳定落箱 '+this.placed+'/'+this.need,'collect');this.width=Math.max(64,140-this.level*8-(this.placed%3)*8);
     if(this.placed>=this.need)this.finish(true,1,this.precision*64+(this.maxMiss-this.misses)*65,this.result())
    }else{this.misses++;this.burst(clamp(p.x,20,460),top.y,'#fe8e83',20);this.feedback((this.support(p.x,p.w)?'货箱未稳':'重心超出下层支点')+' · 失误 '+this.misses+'/'+this.maxMiss,'hit');if(this.misses>=this.maxMiss)this.finish(false,this.placed/this.need,0,this.result(),'失误次数耗尽 · 货箱尚未堆叠完成')}
   }
  }
 }
 result(){return [['货箱',this.placed+'/'+this.need],['失误',this.misses],['定钩',this.braceUsed],['补充',this.braceEarned],['平均重叠',Math.round(100*this.precision/Math.max(1,this.placed))+'%']]}
 stats(){return [stat('货箱',this.placed+'/'+this.need,this.placed/this.need,this.accent),stat('失误',this.misses+'/'+this.maxMiss,this.misses/this.maxMiss,'#f59c93'),stat('重叠',Math.round(100*this.precision/Math.max(1,this.placed))+'%'),stat('吊臂',this.fall?'落箱中':'待释放'),...(this.level>=2?[stat('定钩',this.brace>0?this.brace.toFixed(1)+'s':this.braceCharges+' 次')]:[])]}
 crate(c,x,y,w,h,col){rect(c,x-w/2,y,w,h,5,col+'cc',col,1.5);rect(c,x-w/2+5,y+4,w-10,h-8,3,'#24394950','#253c4e80');line(c,x-w/2+8,y+7,x+w/2-8,y+h-7,col+'99',2);line(c,x+w/2-8,y+7,x-w/2+8,y+h-7,col+'99',2);line(c,x-w/2+5,y+3,x+w/2-5,y+3,'#fff3da77',2);this.sprite(c,'crate',x,y+h/2,w-6,h-2)}
 paint(c){
  rect(c,14,89,452,513,18,'#1a2c3ee2','#f6d29f66');c.save();c.beginPath();c.rect(17,92,446,507);c.clip();cover(c,this.scene,.66);c.restore();for(let i=0;i<6;i++)line(c,35+i*81,106,35+i*81,580,'#a2b4c416',1);for(let i=0;i<6;i++)line(c,22,130+i*80,458,130+i*80,'#a2b4c416',1);
  rect(c,22,96,436,13,4,'#9daec1','#d0dce6');for(let i=0;i<11;i++)line(c,28+i*39,97,47+i*39,108,'#556e85',2);
  rect(c,this.center-24,99,48,21,6,'#c4a366','#ffe0a4');let h=this.hook(),top=this.top();if(!this.fall){line(c,this.center,119,h.x,121,'#dedee5',3);this.crate(c,h.x,121,this.width,this.height,'#f9c385');c.setLineDash([4,7]);line(c,this.landing(),155,this.landing(),top.y,this.stability?(this.support(this.landing(),this.width)?'#98fbc6':'#ff938d'):'#ffe2a0aa',1.8);c.setLineDash([]);let z=this.landing();rect(c,z-this.width/2,top.y-this.height,this.width,this.height,4,'#ffedaf16','#ffe9ab66');if(this.stability){let tx=this.socket();line(c,tx-this.socketTolerance(),top.y-1,tx+this.socketTolerance(),top.y-1,'#ffd58c',5);dot(c,tx,top.y-1,4,'#fff4bf')}}
  else this.crate(c,this.fall.x,this.fall.y-this.height/2,this.fall.w,this.height,'#ffce93');
  rect(c,this.base.x-this.base.w/2-5,this.base.y,this.base.w+10,18,4,'#617d8f','#9db9c6');for(let j=0;j<7;j++)line(c,this.base.x-this.base.w/2+j*this.base.w/7,this.base.y+2,this.base.x-this.base.w/2+11+j*this.base.w/7,this.base.y+15,'#e4bf78',2);
  for(const p of this.stack){this.crate(c,p.x,p.y,p.w,this.height,p.col);if(this.heavy&&p.mass>1){this.sprite(c,'skill-heavy-crate',p.x-14,p.y+this.height/2,23,23);txt(c,'重',p.x+8,p.y+this.height/2,13,'#fff4c8','center')}}if(!this.fall&&this.heavy){if(this.cargoWeight()>1)this.sprite(c,'skill-heavy-crate',h.x-this.width/2+12,135,22,22);txt(c,this.cargoWeight()>1?'重箱 ×3':'轻箱 ×1',h.x+4,135,15,'#fff5cd','center')}
  if(this.level>=2){rect(c,23,169,434,26,7,'#142836cb');this.sprite(c,'skill-stabilizer',44,182,23,23);txt(c,this.brace>0?'定钩中 · '+this.brace.toFixed(1)+' 秒 · 调整中心后释放':'定钩余 '+this.braceCharges+' · 精准 '+this.bracePrecise%2+'/2 · 补 1 次',240,182,13,this.brace>0?'#a4f6c9':'#d5e9ef','center')}else txt(c,'触摸吊臂调整中心',240,178,12,'#b8d0df','center');txt(c,'稳定落箱 '+this.placed+'/'+this.need,240,590,15,this.accent,'center');
 }
}
const FN=[2,3,3,4,4,5];
const SPECIES=[{name:'青叶鳍',col:'#9ce1aa',fight:.8},{name:'银月鲤',col:'#c8e7ff',fight:1},{name:'霞影鱼',col:'#f9b3c7',fight:1.13},{name:'蓝焰鱼',col:'#97cfff',fight:1.32},{name:'紫晶鳐',col:'#c3adff',fight:1.45},{name:'星纹鱼',col:'#ffd38b',fight:1.62}];
class Fish extends Game{
 constructor(api){super(api,'fish');this.loadSprites('fish-leaf','fish-silver','fish-fire');this.boot()}
 setup(i){this.need=FN[i];this.clock=80+i*15+(this.diff===0?22:this.diff===2?-8:0);this.caught=[];this.bait=0;this.quota=i>=2?[1,i>=3?1:0,i>=4?(i===5?2:1):0]:[0,0,0];this.lost=0;this.state='ready';this.wait=0;this.bite=0;this.tension=50;this.distance=100;this.strain=0;this.slack=0;this.fish=null;this.fishTime=0;this.held=false;this.toggle=false;this.pid=null;this.help=i>=2?'选择鱼饵以针对鱼种 · 漂移安全区内收线 · 达成全部鱼类订单':'抛竿 → 咬钩时扬竿 → 按住收线，松开降低张力'}
 caughtGroup(group){return this.caught.filter(n=>Math.floor(SPECIES.findIndex(s=>s.name===n)/2)===group).length}
 remainingQuota(){return this.quota.map((n,i)=>Math.max(0,n-this.caughtGroup(i)))}
 setBait(n){if(this.state==='ready'&&this.level>=2){this.bait=n;this.feedback('鱼饵 '+['叶','霞','星'][n]+' · 针对对应水层')}}
 safeBounds(){let shift=this.level>=3?Math.sin(this.fishTime*1.6+this.bait*1.4)*(this.level>=5?16:10):0,half=this.level>=4?(this.diff===2?19:23):28;return [50+shift-half,50+shift+half]}
 get reeling(){return this.held||this.toggle||this.pid!==null}
 cast(){if(this.state!=='ready')return;this.state='waiting';this.wait=1.1+this.random()*2;let rank=this.level>=2?this.bait*2+Math.floor(this.random()*2):Math.min(5,Math.floor(this.random()*3)+Math.floor(this.level/2));this.fish=SPECIES[rank];this.feedback('鱼线入水 · 等待浮标下沉','start')}
 hook(){if(this.state==='bite'){this.state='fight';this.tension=49;this.distance=100;this.strain=0;this.slack=0;this.fishTime=0;this.toggle=false;this.held=false;this.pid=null;this.feedback('成功扬竿 · 控制张力','collect')}else if(this.state==='waiting'){this.state='ready';this.lost++;this.feedback('扬竿过早 · 鱼群游走','hit')}}
 primary(){if(this.state==='ready')this.cast();else if(this.state==='waiting'||this.state==='bite')this.hook();else if(this.state==='fight')this.toggle=!this.toggle}
 controls(){let label={ready:'抛竿',waiting:'等待咬钩',bite:'立即扬竿',fight:this.toggle?'停止收线':'持续收线'}[this.state];return btn('primary',label,this.state==='bite'||this.state==='fight',this.state==='waiting')+btn('relax','松线',false,this.state!=='fight'||!this.toggle)+(this.level>=2?['叶饵','霞饵','星饵'].map((s,i)=>btn('bait'+i,s,i===this.bait,this.state!=='ready')).join(''):'')}
 command(a){if(/^bait[0-2]$/.test(a))this.setBait(Number(a.at(-1)));if(a==='primary')this.primary();if(a==='relax'){this.toggle=false;this.held=false;this.pid=null}}
 touch(t,x,y,id){if(t==='up'||t==='cancel'){if(this.pid===id||id===undefined)this.pid=null;return}if(t!=='down')return;if(this.state==='fight'){if(this.pid===null)this.pid=id??0}else this.primary()}
 input(k,d){if(d&&/^[1-3]$/.test(k))this.setBait(Number(k)-1);if(k===' '||k==='Enter'){if(d&&this.state!=='fight')this.primary();else if(this.state==='fight')this.held=d}}
 escape(reason){this.lost++;this.state='ready';this.toggle=false;this.held=false;this.pid=null;this.feedback(reason,'hit')}
 tick(dt){this.clock=Math.max(0,this.clock-dt);if(this.clock<=0){this.finish(false,this.caught.length/this.need,0,this.result(),'垂钓时间结束');return}
  if(this.state==='waiting'){this.wait-=dt;if(this.wait<=0){this.state='bite';this.bite=[1.65,1.35,1.05][this.diff];this.feedback('咬钩了！立即扬竿','collect')}}
  else if(this.state==='bite'){this.bite-=dt;if(this.bite<=0)this.escape('错过咬钩时机')}
  else if(this.state==='fight'){
   this.fishTime+=dt;let fight=this.fish.fight*(.87+this.diff*.12),surge=(Math.sin(this.fishTime*2.9)+.48*Math.sin(this.fishTime*5.3))*7.5*fight;
   this.tension=clamp(this.tension+dt*((this.reeling?31:-27)+surge*fight),0,100);let [lo,hi]=this.safeBounds(),safe=this.tension>=lo&&this.tension<=hi;
   if(this.reeling&&safe)this.distance-=dt*(22/fight);else if(!this.reeling)this.distance+=dt*(safe?.85:3);
   this.distance=clamp(this.distance,0,100);this.strain=this.tension>89?this.strain+dt:Math.max(0,this.strain-2*dt);this.slack=this.tension<11?this.slack+dt:Math.max(0,this.slack-2*dt);
   if(this.strain>(this.diff===0?1.2:.78)){this.escape('张力过高，钓线断开');return}if(this.slack>1.25){this.escape('鱼线太松，鱼儿逃走');return}
   if(this.distance<=0){this.caught.push(this.fish.name);this.burst(240,335,this.fish.col,26);this.feedback('捕获 '+this.fish.name,'bank');this.state='ready';this.toggle=false;this.held=false;this.pid=null;if(this.caught.length>=this.need&&this.remainingQuota().every(n=>n===0))this.finish(true,1,Math.round(this.clock*3+this.caught.length*62+new Set(this.caught).size*35-this.lost*30),this.result())}
  }
 }
 result(){return [['鱼获',this.caught.length+'/'+this.need],['鱼种',new Set(this.caught).size],['订单余量',this.remainingQuota().join('/')],['脱钩',this.lost],['余时',Math.ceil(this.clock)+' 秒']]}
 stats(){return [stat('鱼获',this.caught.length+'/'+this.need,this.caught.length/this.need,this.accent),stat('余时',Math.ceil(this.clock)+'s'),stat('张力',this.state==='fight'?Math.round(this.tension)+'%':'—',this.state==='fight'?this.tension/100:0,'#efb494'),stat('状态',{ready:'待抛竿',waiting:'等鱼',bite:'咬钩',fight:'搏鱼'}[this.state])]}
 fishShape(c,x,y,col,r=1){c.save();c.translate(x,y);c.scale(r,r);let idx=SPECIES.findIndex(s=>s.col===col);if(this.sprite(c,['fish-leaf','fish-silver','fish-fire'][Math.max(0,idx)%3],0,0,112,72)){c.restore();return}poly(c,[[-21,0],[-43,-16],[-43,16]],col);c.beginPath();c.ellipse(0,0,27,14,0,0,TAU);c.fillStyle=col;c.fill();line(c,-12,-6,8,-5,'#f4fbef88',2);dot(c,17,-3,3,'#243e50');poly(c,[[-4,-13],[4,-23],[13,-10]],col+'ba');c.restore()}
 paint(c){
  rect(c,14,89,452,512,20,'#143849dd','#8ce4b777');c.save();c.beginPath();c.rect(17,92,446,506);c.clip();
  let gr=c.createLinearGradient(0,90,0,600);gr.addColorStop(0,'#243b57');gr.addColorStop(.36,'#235976');gr.addColorStop(1,'#102b3d');c.fillStyle=gr;c.fillRect(17,92,446,506);cover(c,this.scene,.72);
  let y=206;for(let j=0;j<16;j++){let x=24+(j*81)%430,yy=y+j*25+Math.sin(this.time+j)*5;line(c,x-26,yy,x+42,yy,'#a8e6df30',2)}
  for(let j=0;j<25;j++){let x=24+(j*39)%430,y=125+(j*71)%380;dot(c,x+Math.sin(this.time*.9+j)*9,y+Math.cos(this.time+j)*10,1.8+(j%3),j%2?'#bbf3af66':'#b5dcff55')}
  dot(c,385,155,39,'#c3e7d325');dot(c,385,155,23,'#ddecceba');
  if(this.state==='fight'){
   let x=240+Math.sin(this.fishTime*2.3)*110*this.distance/100,y=244+this.distance*1.8;this.fishShape(c,x,y,this.fish.col,1.1);line(c,42,140,x,y,'#ecede6af',1.6);txt(c,this.fish.name,240,188,19,this.fish.col,'center')
  }else if(this.state!=='ready'){let y=285+(this.state==='bite'?20+Math.sin(this.time*26)*10:Math.sin(this.time*3)*5);line(c,40,140,240,y,'#e9f0e5aa',1.4);dot(c,240,y,10,this.state==='bite'?'#ffd888':'#e4bfb1');rect(c,236,y-18,8,15,4,'#fff4ca');for(let j=0;j<3;j++)dot(c,240,y+7,16+j*11,null,'#cff5e050',1.4);txt(c,this.state==='bite'?'咬钩！':'等待浮标变化…',240,365,23,this.state==='bite'?'#ffd785':'#b8dedf','center')}
  else{txt(c,this.level>=2?'选鱼饵 · 订单 '+this.remainingQuota().join(' / '):'湖面静候你的鱼线',240,287,23,this.accent,'center');txt(c,this.level>=2?'叶 / 霞 / 星 三种水层':'触碰湖面或点抛竿',240,322,15,'#c0e4dc','center')}
  c.restore();rect(c,26,440,428,147,14,'#102a3bec','#9cd1c37a');
  txt(c,'钓线张力',38,461,15,'#c1dfdf');txt(c,this.state==='fight'?Math.round(this.tension)+'%':'等待搏鱼',440,461,15,'#e5f6f0','right');
  rect(c,40,475,400,19,8,'#4d333b');let [lo,hi]=this.safeBounds();rect(c,40+400*lo/100,475,400*(hi-lo)/100,19,6,'#438c73');if(this.state==='fight'){line(c,40+400*this.tension/100,471,40+400*this.tension/100,498,'#fff5d1',4)}txt(c,'太松          安全区          太紧',240,509,12,'#cadfe3','center');txt(c,'拉近距离',38,533,13,'#b7dce2');bar(c,123,528,312,10,this.state==='fight'?1-this.distance/100:0,'#96e2b2');this.caught.slice(-7).forEach((n,i)=>{dot(c,51+i*54,565,14,'#285b60','#97d7c5');txt(c,'✓',51+i*54,565,14,'#b8ffd0','center')});if(!this.caught.length)txt(c,'鱼获将在此记录',240,565,13,'#9bbbcb','center');if(this.level>=2){rect(c,26,395,428,34,9,'#14283bdc');txt(c,'订单剩余 叶 '+this.remainingQuota()[0]+' · 霞 '+this.remainingQuota()[1]+' · 星 '+this.remainingQuota()[2],240,412,15,'#ffe7ae','center')}
 }
}
const PHN=[3,4,5,6,7,8],PALS=['#a8f1dc','#d2c0ff','#ffe3a0','#93d9ff','#f8b5ce','#b9f4a7'];
class Photo extends Game{
 constructor(api){super(api,'photo');this.loadSprites('moth','crystal','flower','skill-film','skill-camera');this.boot()}
 setup(i){this.need=PHN[i];this.clock=56+i*13+(this.diff===0?15:this.diff===2?-6:0);this.film=this.need+(this.diff===0?6:this.diff===1?4:3);this.used=0;this.snaps=[];this.portfolio=new Set();this.filmEarned=0;this.aperture=0;this.typeQuota=i>=4?[2,2,i===5?2:1]:[0,0,0];this.focus=0;this.track=-1;this.threshold=[.58,.72,.84][this.diff];this.aim={x:240,y:346};this.target={...this.aim};this.pid=null;this.subjects=Array.from({length:this.need+2},(_,n)=>({id:n,col:PALS[n%PALS.length],kind:n%3,x:100+(n*87)%280,y:188+(n*59)%270,bx:98+(n*91)%280,by:180+(n*67)%270,a:this.random()*TAU,b:this.random()*TAU,radius:20+n%4*3,got:false}));this.help=i>=4?'正确镜头与发光姿态 · 三种精拍各≥96%可补1张底片（限一次）':i===3?'切换镜头（晶体用微距） · 等待发光姿态 · 对焦后拍摄':i>=2?'晶体用微距，其他用广角 · 对焦后拍摄':'拖动取景框追踪目标 · 对焦条充满后按拍摄键'}
 quotaLeft(){return this.typeQuota.map((n,k)=>Math.max(0,n-this.snaps.filter(p=>p.kind===k).length))}
 pose(p){return this.level<3||p.kind===1||Math.sin(this.time*(p.kind===0?2.7:1.8)+p.b)>(this.level>=5?-.12:-.45)}
 apertureOK(p){return this.level<2||this.aperture===(p.kind===1?1:0)}
 ready(p){return p&&!p.got&&this.focus>=this.threshold&&this.apertureOK(p)&&this.pose(p)}
 shutter(){if(this.film<=0)return;let p=this.subjects[this.track],quality=p&&!p.got?Math.round(clamp(this.focus,0,1)*100):0;this.film--;this.used++;
  if(this.ready(p)){p.got=true;this.snaps.push({id:p.id,kind:p.kind,quality});this.burst(p.x,p.y,p.col,25);if(this.level>=4&&quality>=96){this.portfolio.add(p.kind);if(this.portfolio.size>=3&&!this.filmEarned){this.film++;this.filmEarned=1;this.feedback('三类精拍完成 · 底片补给 +1','boost')}else this.feedback('清晰影像 '+quality+'% · 精拍 '+this.portfolio.size+'/3','collect')}else this.feedback('清晰影像 '+quality+'% · 图鉴 +1','collect')}else this.feedback(!p||this.focus<this.threshold?'未成功对焦 · 消耗底片':!this.apertureOK(p)?'镜头不匹配 · 消耗底片':'错过发光姿态 · 消耗底片','hit');
  this.focus=0;this.track=-1;if(this.snaps.length>=this.need&&this.quotaLeft().every(n=>n===0))this.finish(true,1,this.snaps.reduce((a,b)=>a+b.quality,0)*.65+this.film*50+this.clock*2,this.result());else if(this.film<=0)this.finish(false,this.snaps.length/this.need,0,this.result(),'底片已用完 · 图鉴尚未完成')
 }
 controls(){return btn('previous','‹ 寻找目标')+btn('shutter','拍摄',true,this.film<=0)+btn('next','寻找目标 ›')+(this.level>=2?btn('lens',this.aperture?'微距镜头':'广角镜头',true):'')}
 command(a){if(a==='lens'&&this.level>=2){this.aperture=1-this.aperture;this.focus=0;this.feedback(this.aperture?'微距镜头 · 晶体':'广角镜头 · 飞蛾与花灵')}if(a==='shutter')this.shutter();if(a==='next'||a==='previous'){let list=this.subjects.filter(p=>!p.got);if(!list.length)return;let n=list.findIndex(p=>p.id===this.track);let p=list[(n+(a==='next'?1:list.length-1)+list.length)%list.length];this.target={x:p.x,y:p.y}}}
 touch(t,x,y,id){if(t==='cancel'||t==='up'){if(this.pid===id||id===undefined)this.pid=null;return}if(t==='down'&&this.pid===null)this.pid=id??0;if((t==='down'||t==='move')&&(this.pid===id||id===undefined)){this.target={x:clamp(x,42,438),y:clamp(y,126,536)}}}
 input(k,d){let names={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};if(names[k])this.keys[names[k]]=d;if(d&&(k===' '||k==='Enter'))this.shutter();if(d&&k==='l')this.command('lens')}
 tick(dt){
  this.clock=Math.max(0,this.clock-dt);if(this.clock<=0){this.finish(false,this.snaps.length/this.need,0,this.result(),'极夜摄影时间结束');return}
  this.target.x=clamp(this.target.x+((this.keys.right?1:0)-(this.keys.left?1:0))*220*dt,42,438);this.target.y=clamp(this.target.y+((this.keys.down?1:0)-(this.keys.up?1:0))*220*dt,126,536);
  let f=Math.min(1,dt*9);this.aim.x+=(this.target.x-this.aim.x)*f;this.aim.y+=(this.target.y-this.aim.y)*f;
  let sp=.48+this.level*.08+this.diff*.09;for(let p of this.subjects){p.x=clamp(p.bx+Math.sin(this.time*sp+p.a)*(28+this.level*4),38,442);p.y=clamp(p.by+Math.cos(this.time*(sp*.8)+p.b)*(26+this.level*3),125,535)}
  let near=null,gap=Infinity;for(let p of this.subjects){if(p.got)continue;let d=dist(this.aim,p);if(d<gap){gap=d;near=p}}
  if(near&&gap<near.radius+([24,19,15][this.diff])){if(this.track!==near.id){this.track=near.id;this.focus=0}let centered=gap<near.radius;this.focus=clamp(this.focus+dt*(this.apertureOK(near)?(centered?1.35:.45):-.6),0,1)}else{this.focus=Math.max(0,this.focus-dt*2.5);if(this.focus===0)this.track=-1}
 }
 result(){return [['清晰影像',this.snaps.length+'/'+this.need],['平均清晰度',Math.round(this.snaps.reduce((a,b)=>a+b.quality,0)/Math.max(1,this.snaps.length))+'%'],['剩余底片',this.film],['精拍补给',this.filmEarned],['余时',Math.ceil(this.clock)+' 秒']]}
 stats(){return [stat('图鉴',this.snaps.length+'/'+this.need,this.snaps.length/this.need,this.accent),stat('底片',this.film),stat('对焦',Math.round(this.focus*100)+'%',this.focus,this.focus>=this.threshold?'#b2f9c5':'#b9b0ff'),stat('余时',Math.ceil(this.clock)+'s'),...(this.level>=4?[stat('精拍补给',this.filmEarned?'已取得':this.portfolio.size+'/3')]:[])]}
 paint(c){
  rect(c,14,89,452,512,20,'#172a48e0','#b49de955');c.save();c.beginPath();c.rect(17,92,446,506);c.clip();
  let gr=c.createLinearGradient(0,90,0,601);gr.addColorStop(0,'#131c38');gr.addColorStop(.7,'#3a4168');gr.addColorStop(1,'#132c49');c.fillStyle=gr;c.fillRect(17,92,446,506);cover(c,this.scene,.72);
  for(let j=0;j<5;j++)for(let i=0;i<24;i++){let x=17+i*20,y=145+j*12+Math.sin(i*.25+this.time*.25+j*.2)*44;line(c,x,y,x+21,145+j*12+Math.sin((i+1)*.25+this.time*.25+j*.2)*44,j%2?'#a4f3cf2c':'#c3bcfb35',9)}
  for(let i=0;i<42;i++){let x=22+(i*119)%432,y=110+(i*53)%410;dot(c,x,y,1+i%2,'#d0d7fd55')}
  if(this.level<3){poly(c,[[17,510],[72,420],[135,495],[211,393],[273,490],[355,416],[463,495],[463,601],[17,601]],'#20354e');poly(c,[[17,548],[100,498],[171,541],[267,466],[337,526],[417,470],[463,510],[463,601],[17,601]],'#29485d');}else{let shade=c.createLinearGradient(0,350,0,600);shade.addColorStop(0,'#08172a00');shade.addColorStop(1,'#08172a88');c.fillStyle=shade;c.fillRect(17,350,446,250)}
  for(const p of this.subjects){c.save();c.translate(p.x,p.y);if(p.got)c.globalAlpha=.34;let r=p.radius;let glow=c.createRadialGradient(0,0,2,0,0,r*2.1);glow.addColorStop(0,p.col+'aa');glow.addColorStop(1,p.col+'00');dot(c,0,0,r*2.1,glow);if(this.sprite(c,['moth','crystal','flower'][p.kind],0,0,r*2.65,r*2.65)){}else if(p.kind===0){let wing=10+Math.sin(this.time*9+p.a)*5;for(let s of [-1,1]){c.beginPath();c.ellipse(s*r*.55,0,r*.92,wing,s*.5,0,TAU);c.fillStyle=p.col+'aa';c.fill()}dot(c,0,0,5,p.col)}else if(p.kind===1){poly(c,[[0,-r],[r*.7,0],[0,r],[-r*.7,0]],p.col+'aa',p.col,2);dot(c,0,0,5,'#faffff')}else {for(let i=0;i<6;i++){let a=i*TAU/6+this.time*.5;dot(c,Math.cos(a)*r*.57,Math.sin(a)*r*.57,6,p.col+'b0')}dot(c,0,0,8,p.col)}if(p.got){dot(c,0,r+12,8,'#102e30','#b8ffdf');line(c,-4,r+12,-1,r+15,'#b8ffdf',2);line(c,-1,r+15,4,r+9,'#b8ffdf',2)}else if(this.level>=2){if(!this.apertureOK(p))txt(c,'换镜',0,r+13,12,'#f8dbaf','center');else if(this.pose(p)){dot(c,0,r+12,6,'#c8ffda','#193e47');dot(c,0,r+12,2,'#fff')}else{for(let j=-1;j<=1;j++)dot(c,j*5,r+12,1.8,'#e6cda2')}}c.restore()}
  let{x,y}=this.aim,r=41,p=this.subjects[this.track],col=this.ready(p)?'#b3ffcf':'#f0e5ff';for(let sx of [-1,1])for(let sy of [-1,1]){let a=x+sx*r,b=y+sy*r;line(c,a,b,a-sx*16,b,col,2);line(c,a,b,a,b-sy*16,col,2)}dot(c,x,y,3,col);dot(c,x,y,28,null,col+'44');c.restore();
  rect(c,24,101,432,34,9,'#121b30cf');if(this.level>=2)this.sprite(c,'skill-camera',47,118,25,25);txt(c,this.level>=4?'订单 蛾/晶/花 '+this.quotaLeft().join('/') :this.level>=2?(this.aperture?'微距 · 晶体':'广角 · 生灵'):'极夜取景',this.level>=2?66:35,118,14,this.accent);txt(c,'剩余底片 '+this.film,445,118,14,'#e3ebf8','right');
  rect(c,25,547,430,48,11,'#102138e0','#8ea1cf77');txt(c,this.ready(p)?'清晰 · 可拍摄':p&&!this.apertureOK(p)?'需要换镜头':p&&this.focus>=this.threshold?'等待发光姿态':'追踪发光生物',38,561,14,col);if(this.level>=4){this.sprite(c,'skill-film',300,560,24,24);txt(c,this.filmEarned?'补给完成':'精拍 '+this.portfolio.size+'/3 · 96%',440,561,12,this.filmEarned?'#bbf4cf':'#f4e5a9','right')}bar(c,39,578,401,8,this.focus,col);
 }
}
Object.assign(g.ArcadeNew,{glide:Glide,crane:Crane,fish:Fish,photo:Photo});
g.FrontierAction={GF,CN,FN,PHN,SPECIES};
})(typeof window==='undefined'?globalThis:window);

/* Four independent real-time physics, reaction and original music games. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,dist,TAU,glyph,cover}=g.Frontier;
const rad=a=>a*Math.PI/180,normalize=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI;
function innerScene(c,game,opacity=.72){rect(c,16,90,448,510,20,'#162638c2','#b7d3e377');c.save();c.beginPath();c.rect(18,93,444,504);c.clip();cover(c,game.scene,opacity);c.restore()}
function aimDot(c,x,y,col){dot(c,x,y,10,null,col,1.6);line(c,x-14,y,x-5,y,col,1.4);line(c,x+5,y,x+14,y,col,1.4);line(c,x,y-14,x,y-5,col,1.4);line(c,x,y+5,x,y+14,col,1.4)}
const ASTART={x:61,y:505},GRAV=185;
class Archery extends Game{
 constructor(api){super(api,'archery');this.loadSprites('arrow-gold','ring-target','star-node');this.boot()}
 setup(i){this.need=3+i;this.left=this.need+[5,4,3][this.diff];this.hits=0;this.bull=0;this.missed=0;this.shot=null;this.angle=-.47;this.power=400;this.wind=0;this.arrowType=0;this.surveyed=false;this.target=null;this.aim={x:384,y:236};this.newTarget();this.aimAt(this.aim.x,this.aim.y);this.help='点击目标附近设置射线 · 微调角度/力度后发射 · 注意移动靶与横风'+(i>=2?'；星印靶用星箭，抗横风；普通靶用木箭；两次靶心命中可启用预判':'')}
 newTarget(){this.surveyed=false;let i=this.level;this.wind=(this.random()-.5)*(35+i*12+(this.diff===2?15:0));this.target={x:385,y:218+Math.floor(this.random()*160),amp:i===0?0:12+i*5+(this.diff===2?7:0),phase:this.random()*TAU,freq:.58+i*.18,r:[35,30,25][this.diff]-Math.min(4,i),seal:i>=2?(this.hits+this.missed)%2:0}}
 targetAt(t){let p=this.target;return{x:p.x+Math.sin(p.phase+t*p.freq*.71)*Math.min(14,this.level*2),y:p.y+Math.sin(p.phase+t*p.freq)*p.amp}}
 aimAt(x,y){x=clamp(x,135,438);y=clamp(y,135,530);this.aim={x,y};const t=1;let vx=(x-ASTART.x-.5*this.wind*(this.arrowType?.45:1)*t*t)/t,vy=(y-ASTART.y-.5*GRAV*t*t)/t;this.angle=clamp(Math.atan2(vy,vx),-1.4,.2);this.power=clamp(Math.hypot(vx,vy),100,650)}
 setAim(da,dp){if(this.shot)return;this.angle=clamp(this.angle+da,-1.4,.2);this.power=clamp(this.power+dp,100,650)}
 fire(){if(this.shot||this.left<=0)return;this.left--;this.shot={type:this.arrowType,wind:this.wind*(this.arrowType?.45:1),x:ASTART.x,y:ASTART.y,vx:Math.cos(this.angle)*this.power,vy:Math.sin(this.angle)*this.power,t:0};this.api.sfx?.('start')}
 finishShot(hit,precision=0){let s=this.shot;this.shot=null;if(hit){this.hits++;this.bull+=+(precision<=.36);if(precision<=.36)this.precision();this.burst(s.x,s.y,'#ffe0a0',22);this.feedback(precision<=.36?'正中靶心！':'成功命中','collect')}else{this.missed++;this.feedback('箭矢飞离环靶','hit')}
  if(this.hits>=this.need)this.finish(true,1,this.bull*80+this.left*48+this.hits*25,[['命中',this.hits],['靶心',this.bull],['剩余箭矢',this.left]]);
  else if(!this.left)this.finish(false,this.hits/this.need,0,[['命中',this.hits],['脱靶',this.missed]],'箭矢用完，命中数量不足');else this.newTarget();
 }
 tick(dt){if(this.keys.up)this.setAim(-dt*.55,0);if(this.keys.down)this.setAim(dt*.55,0);if(this.keys.left)this.setAim(0,-dt*165);if(this.keys.right)this.setAim(0,dt*165);if(!this.shot)return;
  for(let remain=dt;remain>1e-8&&this.shot&&!this.done;remain-=Math.min(.01,remain)){let s=this.shot,h=Math.min(.01,remain),before=this.targetAt(this.time-remain),rx=s.x-before.x,ry=s.y-before.y;s.x+=s.vx*h+.5*s.wind*h*h;s.y+=s.vy*h+.5*GRAV*h*h;s.vx+=s.wind*h;s.vy+=GRAV*h;s.t+=h;let p=this.targetAt(this.time-remain+h),ax=s.x-p.x,ay=s.y-p.y;if(rx<=0&&ax>=0||Math.abs(ax)<.025&&Math.abs(ay)<this.target.r){let t=ax-rx>1e-9?clamp(-rx/(ax-rx),0,1):1,error=Math.abs(ry+(ay-ry)*t)/this.target.r;this.finishShot(error<=1&&s.type===this.target.seal,error);break}if(s.x>472||s.x<8||s.y<82||s.y>600||s.t>4){this.finishShot(false);break}}
 }
 controls(){return btn('up','抬弓')+btn('down','压弓')+btn('less','减力')+btn('more','加力')+btn('fire','发射',true,!!this.shot)+(this.level>=2?btn('arrow',this.arrowType?'星箭':'木箭',this.arrowType===1,!!this.shot)+btn('focus','预判 '+this.focus,this.surveyed,!this.focus||!!this.shot||this.surveyed):'')}
 command(a){if(a==='focus'&&!this.shot&&!this.surveyed&&this.spendFocus()){this.surveyed=true;this.feedback('预判 · 完整箭道与未来靶心')}else if(a==='arrow'&&this.level>=2&&!this.shot){this.arrowType=1-this.arrowType;this.aimAt(this.aim.x,this.aim.y)}else if(a==='fire')this.fire();else if(a==='up')this.setAim(-.045,0);else if(a==='down')this.setAim(.045,0);else if(a==='less')this.setAim(0,-20);else if(a==='more')this.setAim(0,20)}
 touch(t,x,y){if(this.shot)return;if((t==='down'||t==='move')&&x>=110&&y>=140&&y<=552)this.aimAt(x,y);else if(t==='down'&&x<110&&y>=445&&y<=572)this.fire()}
 input(k,d){let n={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[k];if(n)this.keys[n]=d;else if(d&&(k==='Enter'||k===' '))this.fire();else if(d&&k==='f')this.command('focus')}
 stats(){return [stat('命中',this.hits+'/'+this.need,this.hits/this.need,this.accent),stat('箭矢',this.left),stat('风力',Math.round(this.wind)),stat('靶心',this.bull)]}
 paint(c){innerScene(c,this,.73);rect(c,24,101,432,50,11,'#122838d9');txt(c,'命中 '+this.hits+'/'+this.need,35,118,16,this.accent);txt(c,'剩余 '+this.left+' 箭',445,118,15,'#f2e4cf','right');txt(c,'横风 '+(this.wind>0?'→ ':'← ')+Math.abs(Math.round(this.wind)),35,140,12,'#d5ebf8');bar(c,282,134,160,8,this.power/650,'#ffd99a');
  let t=this.targetAt(this.time),r=this.target.r;dot(c,t.x,t.y,r+7,'#ffebac29','#f5dea5',2);if(!this.sprite(c,'ring-target',t.x,t.y,r*2.6,r*2.6)){dot(c,t.x,t.y,r,'#f7dc8a','#f6f4d8',2);dot(c,t.x,t.y,r*.6,'#e68b8d');dot(c,t.x,t.y,r*.23,'#fff4bf')}dot(c,t.x,t.y,r,null,this.target.seal?'#c6a8ff':'#fff5c5',this.target.seal?4:1.4);if(this.level>=2)txt(c,this.target.seal?'星':'木',t.x,t.y-r-14,16,'#ffe7bc','center');
  if(!this.shot){let vx=Math.cos(this.angle)*this.power,vy=Math.sin(this.angle)*this.power,until=this.surveyed?1.35:this.diff===2?.51:this.diff===1?.86:1.1;for(let z=.09;z<until;z+=.09){let x=ASTART.x+vx*z+.5*this.wind*(this.arrowType?.45:1)*z*z,y=ASTART.y+vy*z+.5*GRAV*z*z;if(x>450||y<153)break;dot(c,x,y,2.6,'#fff0b6bb')}aimDot(c,this.aim.x,this.aim.y,'#ffe9a5bb');if(this.surveyed){let q=this.targetAt(this.time+1);dot(c,q.x,q.y,r*.36,null,'#a6f4ef',3);txt(c,'预测靶心',q.x,q.y+20,11,'#a6f4ef','center')}}
  c.save();c.translate(ASTART.x,ASTART.y);c.rotate(this.angle);c.beginPath();c.arc(0,0,32,-1.25,1.25);c.lineWidth=5;c.strokeStyle='#e4bb7b';c.stroke();line(c,10,-30,-8,0,'#f8e9d0',1.5);line(c,-8,0,10,30,'#f8e9d0',1.5);if(!this.shot)this.sprite(c,'arrow-gold',11,0,65,17);c.restore();
  if(this.shot){let a=this.shot;c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(a.vy,a.vx));if(!this.sprite(c,'arrow-gold',-18,0,56,15))line(c,-40,0,6,0,'#f3e2a0',3);c.restore()}
  rect(c,25,557,430,38,10,'#132c3ee9');txt(c,'角度 '+Math.round(this.angle*180/Math.PI)+'° · 力度 '+Math.round(this.power/6.5)+'% · '+(this.shot?'箭矢飞行中':'触摸瞄准，再发射'),240,577,13,'#dceaf0','center');
 }
}
const CENTER={x:240,y:348},RS=81;
class Shield extends Game{
 constructor(api){super(api,'shield');this.loadSprites('star-shield','star-core','meteor-orb','star-node');this.boot()}
 setup(i){this.need=10+i*3;this.total=this.need+3;this.shieldAngle=-Math.PI/2;this.width=[.76,.60,.47][this.diff]-i*.010;this.hp=[5,4,3][this.diff];this.maxHP=this.hp;this.blocked=0;this.missed=0;this.spawned=0;this.combo=0;this.bestCombo=0;this.polarity=0;this.next=.65;this.guardPulse=0;this.meteors=[];this.help='拖动星盾绕核心旋转 · 星盾弧线挡住能量球 · 方向键旋转'+(i>=2?' · 同色盾才能反弹，按相位切换；两次中央反弹可扩盾':'')}
 spawn(){let a=this.random()*TAU;this.meteors.push({a,r:210,v:91+this.level*9+this.diff*8,kind:this.level>=2?this.spawned%2:0,processed:false});this.spawned++;this.next=[.94,.85,.74][this.diff]-this.level*.035}
 aim(x,y){if(dist({x,y},CENTER)>10)this.shieldAngle=Math.atan2(y-CENTER.y,x-CENTER.x)}
 get activeWidth(){return this.width*(this.guardPulse>0?1.55:1)}
 step(dt){this.guardPulse=Math.max(0,this.guardPulse-dt);let v=(this.keys.right?1:0)-(this.keys.left?1:0);this.shieldAngle=normalize(this.shieldAngle+v*4.3*dt);this.next-=dt;if(this.next<=0&&this.spawned<this.total)this.spawn();
  for(let m of this.meteors){let old=m.r;m.r+=(m.processed?m.reflect?175:-m.v:-m.v)*dt;
   if(!m.processed&&old>=RS&&m.r<=RS){m.processed=true;let error=Math.abs(normalize(m.a-this.shieldAngle));if(error<=this.activeWidth&&m.kind===this.polarity){m.reflect=true;this.blocked++;if(error<=this.width*.35)this.precision();this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);this.burst(CENTER.x+Math.cos(m.a)*RS,CENTER.y+Math.sin(m.a)*RS,'#c5edff',14);this.feedback('反弹 '+this.blocked+'/'+this.need,'collect')}else{this.hp--;this.missed++;this.combo=0;this.burst(CENTER.x,CENTER.y,'#ffa89b',15);this.feedback('星核受击 · 能量 '+this.hp,'hit')}}
   if(this.blocked>=this.need){this.finish(true,1,this.bestCombo*25+this.hp*65,[['反弹',this.blocked],['最长连击',this.bestCombo],['星核能量',this.hp]]);return}
   if(this.hp<=0||this.total-this.missed<this.need){this.finish(false,this.blocked/this.need,0,[['反弹',this.blocked],['受击',this.missed]],'星核无法继续守护');return}
  }
  this.meteors=this.meteors.filter(m=>m.r>18&&m.r<248);if(this.spawned===this.total&&!this.meteors.some(m=>!m.processed)&&!this.done)this.finish(false,this.blocked/this.need,0,[['反弹',this.blocked]],'袭击结束，反弹数量不足')
 }
 tick(dt){for(let r=dt;r>1e-8&&!this.done;r-=Math.min(.02,r))this.step(Math.min(.02,r))}
 controls(){return btn('left','↶ 左转')+btn('right','右转 ↷',true)+(this.level>=2?btn('phase',this.polarity?'紫盾':'蓝盾',!!this.polarity)+btn('focus','扩盾 '+this.focus,this.guardPulse>0,!this.focus||this.guardPulse>0):'')}
 command(a){if(a==='focus'&&this.guardPulse<=0&&this.spendFocus()){this.guardPulse=1.35;this.feedback('星盾扩张 · 仍须匹配相位')}else if(a==='phase'&&this.level>=2)this.polarity=1-this.polarity;else if(a==='left'||a==='right')this.shieldAngle=normalize(this.shieldAngle+(a==='left'?-.48:.48))}
 touch(t,x,y){if(t==='down'||t==='move')this.aim(x,y)}
 input(k,d){if(k==='ArrowLeft'||k==='a')this.keys.left=d;if(k==='ArrowRight'||k==='d')this.keys.right=d;if(k==='f'&&d)this.command('focus');if(k==='x'&&d)this.command('phase')}
 stats(){return [stat('反弹',this.blocked+'/'+this.need,this.blocked/this.need,this.accent),stat('星核',this.hp+'/'+this.maxHP,this.hp/this.maxHP,'#a6efd7'),stat('连击',this.combo),stat('中心反弹',this.precisionHits)]}
 paint(c){innerScene(c,this,.7);rect(c,24,101,432,44,10,'#14283ddc');txt(c,'星盾 '+this.blocked+'/'+this.need,36,122,17,this.accent);for(let i=0;i<this.maxHP;i++)glyph(c,3,440-i*20,122,8,i<this.hp?'#ffe5a3':'#62718b');
  for(let r of [RS,140,210])dot(c,CENTER.x,CENTER.y,r,r===RS?'#4c92f518':null,'#b6d4fa35',1.2);let pulse=3+Math.sin(this.time*3)*2;dot(c,CENTER.x,CENTER.y,49+pulse,'#5ec3ff20','#b4eaff66',1.7);if(!this.sprite(c,'star-core',CENTER.x,CENTER.y,82,82))glyph(c,3,CENTER.x,CENTER.y,33,this.accent);
  const a=this.shieldAngle;c.beginPath();c.arc(CENTER.x,CENTER.y,RS,a-this.activeWidth,a+this.activeWidth);c.strokeStyle=this.polarity?'#d4a2ff':'#c7edff';c.lineWidth=9;c.stroke();c.beginPath();c.arc(CENTER.x,CENTER.y,RS+8,a-this.activeWidth,a+this.activeWidth);c.strokeStyle='#95c9fd70';c.lineWidth=4;c.stroke();let sx=CENTER.x+Math.cos(a)*RS,sy=CENTER.y+Math.sin(a)*RS;this.sprite(c,'star-shield',sx,sy,52,52);
  for(const m of this.meteors){let x=CENTER.x+Math.cos(m.a)*m.r,y=CENTER.y+Math.sin(m.a)*m.r;if(y<146||y>568)continue;let trail=m.reflect?-25:28;line(c,x,y,x+Math.cos(m.a)*trail,y+Math.sin(m.a)*trail,m.reflect?'#a8e8ff9a':'#dbb5ff96',4);if(!this.sprite(c,'meteor-orb',x,y,35,35))dot(c,x,y,13,m.reflect?'#a4dfff':'#c4a2f4','#e7e5ff',2);dot(c,x,y,17,null,m.kind?'#dc95ff':'#8bdbff',3);txt(c,m.kind?'紫':'蓝',x,y,11,'#fff4d7','center')}
  rect(c,24,554,432,42,11,'#13263bd8');txt(c,'连击 '+this.combo+' · 最佳 '+this.bestCombo+' · 星流 '+this.spawned+'/'+this.total,240,575,15,'#e1ecff','center');
 }
}
const PADS=['#d5a8f2','#f3c689','#a8e7db','#9ecafe'],TONES=[261.626,329.628,392,523.251];
class Echo extends Game {
 constructor(api){super(api,'echo');this.loadSprites('moonharp','moon-fairy','star-node');this.boot()}
 setup(i){this.need=[4,5,5,6,6,7][i];this.round=0;this.notes=[];this.index=0;this.errors=0;this.maxErrors=[5,4,3][this.diff];this.flash=-1;this.flashTime=0;this.seqClock=0;this.previewIndex=0;this.phase='preview';this.interval=[.75,.61,.48][this.diff];this.replay=[4,2,1][this.diff];this.resonance=0;this.transform='forward';this.shift=0;this.respondLeft=0;this.help=i>=5?'看本轮变奏：逆奏、循环移位或两者组合 · 在节拍限时内复奏':i>=2?'听完旋律后按本轮变奏规则演奏 · 逆奏需倒序，循环移位向上循环':'先听/看月琴演奏，再按顺序复奏 · 琴键颜色与编号均可辨认';this.beginRound()}
 beginRound(){let n=Math.min(9,2+Math.floor(this.level/2)+this.round);this.notes=Array.from({length:n},()=>Math.floor(this.random()*4));this.transform=this.level<2?'forward':this.level===2?'reverse':this.level===3?'shift':this.level===4?(this.round%2?'shift':'reverse'):['reverse','shift','both'][this.round%3];this.shift=this.transform==='shift'||this.transform==='both'?(this.level===5&&this.round%2?2:1):0;this.resetPreview()}
 expected(j){let k=this.transform==='reverse'||this.transform==='both'?this.notes.length-1-j:j;return (this.notes[k]+this.shift)%4}
 transformLabel(){return this.transform==='forward'?'原序':this.transform==='reverse'?'倒序':this.transform==='shift'?'循环移位 +'+this.shift:'倒序并循环移位 +'+this.shift}
 resetPreview(){this.phase='preview';this.previewIndex=0;this.seqClock=.65;this.flash=-1;this.flashTime=0;this.index=0}
 playNote(n){this.flash=n;this.flashTime=.32;this.api.tone?.(TONES[n],.29,.055,'sine')}
 tick(dt){this.flashTime=Math.max(0,this.flashTime-dt);if(this.phase==='respond'&&this.level>=5){this.respondLeft-=dt;if(this.respondLeft<=0){this.errors++;if(this.errors>=this.maxErrors){this.finish(false,this.round/this.need,0,[['乐章',this.round],['错误',this.errors]],'变奏限时结束');return}this.feedback('超时 · 重新聆听','hit');this.resetPreview();return}}if(this.phase!=='preview')return;this.seqClock-=dt;if(this.seqClock<=0){if(this.previewIndex<this.notes.length){this.playNote(this.notes[this.previewIndex++]);this.seqClock=this.interval}
  else{this.phase='respond';this.flashTime=0;this.index=0;this.respondLeft=this.notes.length*[3.2,2.4,1.6][this.diff]+2;this.feedback('轮到你 · '+this.transformLabel()+' · '+this.notes.length+' 音','move')}}
 }
 tap(n){if(this.phase!=='respond'||n<0||n>3)return;this.playNote(n);if(n!==this.expected(this.index)){this.errors++;this.feedback('回声不同 · 剩余容错 '+(this.maxErrors-this.errors),'hit');if(this.errors>=this.maxErrors){this.finish(false,this.round/this.need,0,[['乐章',this.round],['错误',this.errors]],'容错用尽，回声尚未完成');return}this.resetPreview();return}
  this.index++;this.resonance++;this.burst(74+n*111,437,PADS[n],8);if(this.index===this.notes.length){this.round++;if(this.round>=this.need){this.finish(true,1,this.resonance*17+(this.maxErrors-this.errors)*75,[['乐章',this.round],['正确音符',this.resonance],['失误',this.errors]]);return}this.feedback('乐章 '+this.round+' 完成 · 听新旋律','collect');this.beginRound()}
 }
 replayNotes(){if(this.replay>0&&this.phase==='respond'){this.replay--;this.resetPreview();this.feedback('重新聆听 · 剩余 '+this.replay)}}
 controls(){return PADS.map((_,n)=>btn('n'+n,['1 Do','2 Mi','3 Sol','4 Do↑'][n],this.flash===n&&this.flashTime>0,this.phase!=='respond')).join('')+btn('replay','再听 '+this.replay,false,this.phase!=='respond'||!this.replay)}
 command(a){if(/^n[0-3]$/.test(a))this.tap(+a[1]);else if(a==='replay')this.replayNotes()}
 touch(t,x,y){if(t==='down'&&x>=20&&x<460&&y>=374&&y<=503)this.tap(Math.floor((x-20)/110));else if(t==='down'&&y>=548&&y<=594)this.replayNotes()}
 input(k,d){if(!d)return;if(/^[1-4]$/.test(k))this.tap(+k-1);else if(k==='r')this.replayNotes();else if(['a','s','d','f'].includes(k))this.tap('asdf'.indexOf(k))}
 stats(){return [stat('乐章',this.round+'/'+this.need,this.round/this.need,this.accent),stat('回声',this.phase==='preview'?'聆听':this.index+'/'+this.notes.length),stat('容错',this.maxErrors-this.errors),stat('重听',this.replay)]}
 paint(c){innerScene(c,this,.74);rect(c,24,101,432,45,11,'#211f3bdc');txt(c,'乐章 '+Math.min(this.round+1,this.need)+' / '+this.need,34,123,17,this.accent);txt(c,'容错 '+(this.maxErrors-this.errors),445,123,15,'#eadcfb','right');
  this.sprite(c,'moonharp',173,244,180,181);this.sprite(c,'moon-fairy',326,240,139,158);
  rect(c,26,322,428,42,10,'#24213ee6');txt(c,this.transformLabel()+' · '+(this.phase==='preview'?'聆听 '+this.previewIndex+'/'+this.notes.length:'复奏 '+this.index+'/'+this.notes.length+(this.level>=5?' · '+Math.ceil(this.respondLeft)+'s':'')),240,343,16,this.phase==='preview'?'#e5d3ff':'#ffe5ac','center');
  for(let i=0;i<4;i++){let x=20+i*110,bright=this.flashTime>0&&this.flash===i;rect(c,x+4,374,102,130,15,bright?PADS[i]:'#24304ce8',PADS[i],bright?4:1.5);dot(c,x+55,416,19,bright?'#fff1d2':PADS[i]+'aa');glyph(c,i,x+55,416,11,bright?'#684f81':'#e9f1fb');txt(c,String(i+1),x+55,458,27,bright?'#293044':'#ffffff','center',800);txt(c,['Do','Mi','Sol','Do↑'][i],x+55,487,13,bright?'#293044':PADS[i],'center')}
  for(let n=0;n<this.notes.length;n++){let x=240-this.notes.length*13+n*26+13;dot(c,x,530,7,n<this.index||this.phase==='preview'&&n<this.previewIndex?'#edd7fa':'#364564','#d9c0f4',1)}
  rect(c,25,549,430,46,11,'#282a46e2','#c0a6e2');txt(c,'重新聆听 '+this.replay+' 次'+(this.shift?' · 4 后循环到 1':''),240,572,15,'#e7dbfb','center');
 }
}
const CSTART={x:240,y:533};
class Curl extends Game{
 constructor(api){super(api,'curl');this.loadSprites('curl-blue','curl-gold','ice-brush','ring-target');this.boot()}
 setup(i){this.limit=5+Math.floor(i/2);this.goalPoints=12+i*2;this.scorePoints=0;this.shots=0;this.stoneType=0;this.stone=null;this.finished=[];this.sweep=false;this.held=false;this.pid=null;this.sweepFuel=2.2;this.angle=-Math.PI/2;this.power=220;this.aim={x:240,y:195};this.newLane();this.aimAt(this.aim.x,this.aim.y);this.help='点击冰道设定落点 · 发壶后按住扫冰降低摩擦 · 靠近星环中心得分'+(i>=2?' · 金区用金壶，低摩擦；蓝区用蓝壶；两次五分停壶获得急刹':'')}
 newLane(){let k=this.level;this.target={x:240+Math.round((this.random()-.5)*(k*14)),y:201-Math.min(35,k*5)};this.baseFriction=53+k*4+this.diff*4+Math.floor(this.random()*7);this.laneType=k>=2?this.shots%2:0;this.friction=this.baseFriction*(this.stoneType?.84:1);this.wind=(this.random()-.5)*(k*2+this.diff*1.2);this.obstacles=k>=2?[{x:95+Math.floor(this.random()*28),y:320},{x:358-Math.floor(this.random()*28),y:276}]:[];this.sweepFuel=2.2;this.sweep=false;this.held=false}
 aimAt(x,y){x=clamp(x,43,437);y=clamp(y,140,515);this.aim={x,y};let dx=x-CSTART.x,dy=y-CSTART.y,d=Math.hypot(dx,dy);this.power=clamp(Math.sqrt(2*this.friction*d),65,300);this.angle=clamp(Math.atan2(dy,dx),-Math.PI+.16,-.16)}
 adjust(da,dp){if(this.stone)return;this.angle=clamp(this.angle+da,-Math.PI+.16,-.16);this.power=clamp(this.power+dp,65,300)}
 launch(){if(this.stone||this.shots>=this.limit)return;this.shots++;this.stone={x:CSTART.x,y:CSTART.y,vx:Math.cos(this.angle)*this.power,vy:Math.sin(this.angle)*this.power,t:0,points:[]};this.sweepFuel=2.2;this.api.sfx?.('start')}
 get sweeping(){return this.stone&&this.sweepFuel>0&&(this.sweep||this.held||this.pid!==null)}
 finishShot(){let s=this.stone,d=dist(s,this.target),r=[1.16,1,.88][this.diff],points=this.stoneType!==this.laneType?0:d<20*r?5:d<43*r?3:d<69*r?1:0;this.scorePoints+=points;if(points===5)this.precision();this.finished.push({x:s.x,y:s.y,points});this.stone=null;this.sweep=false;this.held=false;this.pid=null;this.burst(s.x,s.y,points?'#a4ecff':'#d0d5e9',18);this.feedback(points?'停壶得 '+points+' 分':'未停入星环',points?'collect':'hit');
  if(this.scorePoints>=this.goalPoints)this.finish(true,1,(this.limit-this.shots)*80+this.scorePoints*17,[['环区积分',this.scorePoints],['投壶',this.shots],['五分中心',this.finished.filter(o=>o.points===5).length]]);
  else if(this.shots>=this.limit)this.finish(false,this.scorePoints/this.goalPoints,0,[['环区积分',this.scorePoints],['投壶',this.shots]],'投壶次数用完，积分不足');
  else this.newLane()
 }
 tick(dt){if(!this.stone)return;for(let rem=dt;rem>1e-8&&this.stone&&!this.done;rem-=Math.min(.0125,rem)){let s=this.stone,h=Math.min(.0125,rem),speed=Math.hypot(s.vx,s.vy),sweep=!!this.sweeping;let f=this.friction*(sweep?.56:1);if(sweep)this.sweepFuel=Math.max(0,this.sweepFuel-h);
  if(speed<=f*h){this.finishShot();break}let nx=s.vx/speed,ny=s.vy/speed;s.x+=s.vx*h-.5*f*nx*h*h;s.y+=s.vy*h-.5*f*ny*h*h;s.vx-=f*nx*h;s.vy-=f*ny*h;s.vx+=this.wind*h;s.t+=h;
  for(let o of this.obstacles){let dx=s.x-o.x,dy=s.y-o.y,d=Math.hypot(dx,dy);if(d<28&&d>.01){let ux=dx/d,uy=dy/d,v=s.vx*ux+s.vy*uy;if(v<0){s.vx-=1.7*v*ux;s.vy-=1.7*v*uy;s.vx*=.65;s.vy*=.65;this.api.sfx?.('hit')}s.x=o.x+29*ux;s.y=o.y+29*uy}}
  if(s.x<33||s.x>447){s.x=clamp(s.x,33,447);s.vx*=-.56}if(s.y<157||s.y>561){s.y=clamp(s.y,157,561);s.vy*=-.48}if(s.t>9){this.finishShot();break}}
 }
 controls(){return btn('left','角度 ←',false,!!this.stone)+btn('right','角度 →',false,!!this.stone)+btn('less','减力',false,!!this.stone)+btn('more','加力',false,!!this.stone)+btn('launch',this.stone?'滑行中':'投壶',true,!!this.stone)+btn('sweep',this.sweep?'停止扫冰':'扫冰',this.sweep,!this.stone||this.sweepFuel<=0)+(this.level>=2?btn('stone',this.stoneType?'金壶':'蓝壶',!!this.stoneType,!!this.stone)+btn('focus','急刹 '+this.focus,false,!this.focus||!this.stone||Math.hypot(this.stone.vx,this.stone.vy)<50):'')}
 command(a){if(a==='focus'&&this.stone&&Math.hypot(this.stone.vx,this.stone.vy)>=50&&this.spendFocus()){this.stone.vx*=.86;this.stone.vy*=.86;this.burst(this.stone.x,this.stone.y,'#d1f3ff',8);this.feedback('急刹 · 当前速度降低 14%')}else if(a==='stone'&&this.level>=2&&!this.stone){this.stoneType=1-this.stoneType;this.friction=this.baseFriction*(this.stoneType?.84:1);this.aimAt(this.aim.x,this.aim.y)}else if(a==='launch')this.launch();else if(a==='sweep'&&this.stone)this.sweep=!this.sweep;else if(a==='left')this.adjust(-.045,0);else if(a==='right')this.adjust(.045,0);else if(a==='less')this.adjust(0,-10);else if(a==='more')this.adjust(0,10)}
 touch(t,x,y,id){if(t==='cancel'||t==='up'){if(this.pid===id||id===undefined)this.pid=null;return}if(this.stone){if(t==='down')this.pid=id??0;return}if((t==='down'||t==='move')&&y>=140&&y<510)this.aimAt(x,y);else if(t==='down'&&y>=516&&y<=565)this.launch()}
 input(k,d){if(k===' '){if(this.stone)this.held=d;else if(d)this.launch()}else if(k==='Enter'&&d)this.launch();else if(d){let a={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'less',ArrowUp:'more',f:'focus'}[k];if(a)this.command(a)}}
 stats(){return [stat('积分',this.scorePoints+'/'+this.goalPoints,this.scorePoints/this.goalPoints,this.accent),stat('投壶',this.shots+'/'+this.limit),stat('扫冰',this.sweepFuel.toFixed(1)+'s',this.sweepFuel/2.2,'#bce5f5'),stat('力度',Math.round(this.power/3)+'%')]}
 paint(c){innerScene(c,this,.74);rect(c,24,101,432,44,11,'#152e43d9');txt(c,'积分 '+this.scorePoints+'/'+this.goalPoints,35,121,18,this.accent);txt(c,'投壶 '+this.shots+'/'+this.limit,445,121,15,'#d7edf4','right');rect(c,30,151,420,421,13,'#65bbd329','#b1e8f55f');
  let t=this.target,r=[1.16,1,.88][this.diff];for(let [n,color] of [[69,'#538cce8a'],[43,'#f4ca8b9a'],[20,'#a8e7f0c0']])dot(c,t.x,t.y,n*r,color,'#e5f8facc',1.7);dot(c,t.x,t.y,5,'#fff6c0');txt(c,this.level>=2?(this.laneType?'金5':'蓝5'):'5',t.x,t.y,15,'#214455','center');txt(c,'3',t.x,t.y+33*r,13,'#142c45','center');txt(c,'1',t.x,t.y+55*r,13,'#dbf4ff','center');
  for(let o of this.obstacles){if(!this.sprite(c,'curl-gold',o.x,o.y,47,47))dot(c,o.x,o.y,20,'#e2b06c','#ffffd3',2)}
  for(let [i,p] of this.finished.slice(-6).entries()){dot(c,47+i*27,588,13,p.points?'#5dabb9':'#445c73','#a6d4e2');txt(c,p.points,47+i*27,588,13,'#f2fafb','center')}
  if(!this.stone){let dx=Math.cos(this.angle),dy=Math.sin(this.angle),range=this.power*this.power/(2*this.friction);for(let n=18;n<range;n+=18)dot(c,CSTART.x+dx*n,CSTART.y+dy*n,2.2,'#f9f5cdac');aimDot(c,this.aim.x,this.aim.y,'#f9f8cbb8');if(!this.sprite(c,'curl-blue',CSTART.x,CSTART.y,57,49))dot(c,CSTART.x,CSTART.y,21,'#8cdbef','#dff9fa',2)}
  else{let s=this.stone;if(!this.sprite(c,'curl-blue',s.x,s.y,53,46))dot(c,s.x,s.y,20,'#86d9ee','#ecffff',2);if(this.sweeping){this.sprite(c,'ice-brush',s.x+32,s.y-19,48,48);for(let i=0;i<4;i++)dot(c,s.x+18*Math.sin(this.time*18+i),s.y+16+i*5,2,'#c8f8ff')}}
  txt(c,'摩擦 '+this.friction+' · 扫冰 '+this.sweepFuel.toFixed(1)+'s',446,588,12,'#d7ecf4','right');
 }
}
Object.assign(g.ArcadeNew,{archery:Archery,shield:Shield,echo:Echo,curl:Curl});g.ConstellationAction={ASTART,GRAV,CSTART,RS,CENTER,normalize};
})(typeof window==='undefined'?globalThis:window);

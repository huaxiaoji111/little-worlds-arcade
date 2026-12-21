(function(g){
'use strict';
const W=480,H=680,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
function rand(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function rr(c,x,y,w,h,r,fill,stroke,lw=1){r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function txt(c,s,x,y,size=14,color='#fff',align='left',weight='600'){c.fillStyle=color;c.font=weight+' '+size+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y)}
function circ(c,x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.4;c.stroke()}}
function poly(c,pts,fill,stroke){c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
function line(c,x,y,xx,yy,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()}
function diamond(c,x,y,r,col){poly(c,[[x,y-r],[x+r*.75,y],[x,y+r],[x-r*.75,y]],col,'#ffffffa0');poly(c,[[x,y-r],[x,y+r],[x+r*.75,y]],'#ffffff37')}
function button(a,label,active=false,disabled=false){return '<button class="ctrl'+(active?' good':'')+'" data-action="'+a+'"'+(disabled?' disabled':'')+' style="min-width:0;flex:1;font-size:12px;padding:8px 4px">'+label+'</button>'}
function art(k){if(typeof Image==='undefined')return null;let im=new Image();im.src=g.ARCADE_IMAGES&&g.ARCADE_IMAGES[k]||k+'.webp';return im}
function cover(c,im,x,y,w,h,alpha){if(!im||!im.complete||!im.naturalWidth)return;c.save();c.globalAlpha=alpha;let s=Math.max(w/im.naturalWidth,h/im.naturalHeight);c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(im,x+(w-im.naturalWidth*s)/2,y+(h-im.naturalHeight*s)/2,im.naturalWidth*s,im.naturalHeight*s);c.restore()}
const JD=[
 {name:'云端起航',desc:'平稳阶梯 · 练习起跳和横向落点',n:8,need:6,dy:79,gaps:105,moving:0,fragile:0,wind:0,orbs:0,time:100,goal:700,shade:['#17456b','#36688a','#9bc7b4'],accent:'#bbf3ac'},
 {name:'流风峡湾',desc:'侧风涌动 · 移动浮岛',n:10,need:7,dy:86,gaps:114,moving:3,fragile:0,wind:16,orbs:0,time:110,goal:850,shade:['#184976','#1e6582','#65b6be'],accent:'#abedff'},
 {name:'脆晶悬崖',desc:'易碎平台 · 快速连续起跳',n:11,need:8,dy:88,gaps:124,moving:2,fragile:3,wind:0,orbs:1,time:115,goal:1000,shade:['#333c73','#5b60a0','#c1a8db'],accent:'#edc2ff'},
 {name:'飞羽矿岛',desc:'羽翼二段跳 · 矿岛急流',n:12,need:9,dy:91,gaps:129,moving:3,fragile:2,wind:27,orbs:1,time:125,goal:1150,shade:['#4c3c70','#946f98','#e7ba97'],accent:'#ffdda8'},
 {name:'弦月风暴',desc:'周期风暴珠 · 移动与脆晶平台',n:14,need:10,dy:93,gaps:135,moving:4,fragile:3,wind:32,orbs:3,time:140,goal:1400,shade:['#232b59','#41518b','#8d89c8'],accent:'#b8c6ff'},
 {name:'极光归门',desc:'综合远征 · 强风、浮岛、风暴珠',n:16,need:12,dy:94,gaps:142,moving:5,fragile:4,wind:39,orbs:3,time:155,goal:1750,shade:['#263b6b','#27778a','#b4e1cc'],accent:'#acf7e0'}
];
const JP={
 casual:{hp:5,speed:264,jump:450,gravity:686,time:1.18,wind:.55},
 normal:{hp:4,speed:255,jump:445,gravity:710,time:1,wind:.8},
 expert:{hp:3,speed:264,jump:457,gravity:740,time:.92,wind:1}
};
class Jump{
 constructor(api){this.api=api;this.difficulty=JP[api.difficulty]?api.difficulty:'normal';this.cfg=JP[this.difficulty];this.scenario=api.scenario&&api.scenario.stage?api.scenario:null;this.selected=this.scenario?clamp(this.scenario.stage-1,0,5):0;this.selecting=!this.scenario;this.bg=art('jump');this.keys={};this.particles=[];this.done=false;this.t=0;this.setup(this.selected)}
 setup(i){this.selected=i;this.level=JD[i];let d=this.level,R=rand(125319+i*19703+(this.scenario?0:Math.floor(Math.random()*900000)));this.platforms=[];this.orbs=[];this.bonuses=[];this.camera=0;this.clock=d.time*this.cfg.time;this.time=0;this.score=0;this.crystals=0;this.rings=0;this.highest=0;this.falls=0;this.jumps=0;this.cleared=false;this.inv=0;this.msg='';this.msgT=0;this.particles=[];this.keys={};this.done=false;this.checkpoint=0;this.landed=new Set([0]);let x=240,y=545;this.platforms.push({i:0,x,y,w:210,kind:'base',offset:0,phase:0,fallen:0,breakAt:0});let n=d.n,move=[],frag=[];for(let j=0;j<d.moving;j++)move.push(2+((j*3+i)%Math.max(1,n-3)));for(let j=0;j<d.fragile;j++)frag.push(3+((j*4+i)%Math.max(1,n-4)));for(let k=1;k<=n;k++){
   let sign=x<150?1:x>330?-1:R()<.52?1:-1;let delta=d.gaps*(.52+R()*.48)*sign;x=clamp(x+delta,78,402);y-=d.dy-10+R()*16;
   let cp=k%4===0||k===n;let kind=k===n?'portal':cp?'checkpoint':move.includes(k)?'moving':frag.includes(k)?'fragile':(i>=3&&k%5===2?'feather':'normal');
   let w=kind==='portal'?150:cp?142:122-(i>=4?9:0)+(kind==='moving'?12:0);if(this.difficulty==='casual')w+=16;if(this.difficulty==='expert')w-=7;
   let amp=kind==='moving'?Math.min(25,x-50,430-x):0;let p={i:k,x,y,w,kind,amp,offset:0,phase:R()*TAU,fallen:0,breakAt:0};this.platforms.push(p);
   if(k>1&&k%3===1&&k!==n){let prev=this.platforms[k-1];this.bonuses.push({x:(prev.x+p.x)/2,y:p.y-26,taken:false,phase:R()*TAU})}
  }
  for(let j=0;j<d.orbs;j++){let k=clamp(3+j*4,2,n-1),p=this.platforms[k];this.orbs.push({x:p.x<240?365:115,y:p.y-43,phase:R()*TAU,base:p.x<240?365:115,amp:20+4*i})}
  this.player={x:240,y:545,vx:0,vy:0,hp:this.cfg.hp,target:240,ground:0,air:0,coyote:.12,feather:0};this.targetIndex=null;this.t=0;
 }
 notify(s){this.msg=s;this.msgT=2.4;this.api.toast&&this.api.toast(s)}
 select(i){if(!this.selecting)return;this.setup((i+6)%6);this.api.sfx&&this.api.sfx('move')}
 begin(){if(!this.selecting)return;this.selecting=false;this.notify('点触岛屿方向即可跃起')}
 hud(){if(this.selecting)return [{label:'远征路线',value:(this.selected+1)+'/6',color:'#aef5dd'},{label:'浮岛',value:this.level.n+' 座'},{label:'目标风晶',value:this.level.need},{label:'体力',value:'♥'.repeat(this.cfg.hp)}];return [{label:'高度',value:this.highest+'/'+this.level.n,pct:this.highest/this.level.n,color:this.level.accent},{label:'风晶',value:this.crystals+'/'+this.level.need,pct:clamp(this.crystals/this.level.need,0,1),color:'#ffd796'},{label:'体力',value:'♥'.repeat(Math.max(0,this.player.hp))||'—',color:'#ff9fbd'},{label:'余时',value:Math.ceil(Math.max(0,this.clock))+'s',color:'#b4dcff'}]}
 control(){if(this.selecting)return button('prev','‹ 上一关')+button('next','下一关 ›')+button('begin','进入岛屿',true);return button('left','◀ 左')+button('leap',this.player.feather&&this.player.ground===null?'羽翼跳':'跃起',true)+button('right','右 ▶')+button('stop','停步')}
 action(n){if(this.done)return;if(this.selecting){if(n==='prev')this.select(this.selected-1);if(n==='next')this.select(this.selected+1);if(n==='begin')this.begin();return}if(n==='left'){this.player.target=clamp(this.player.x-125,20,460)}else if(n==='right'){this.player.target=clamp(this.player.x+125,20,460)}else if(n==='stop'){this.player.target=this.player.x;this.player.vx=0}else if(n==='leap'){this.jump()}}
 pointer(type,x,y){if(this.done)return;if(this.selecting){if(type!=='down')return;if(y>=205&&y<487){let k=Math.floor((y-205)/94)*2+(x>=240?1:0);if(x>30&&x<450&&k>=0&&k<6)this.select(k)}else if(y>=512&&y<592)this.begin();return}if(type==='down'||type==='move'){if(y<104||y>590)return;this.player.target=clamp(x,18,462);if(type==='down')this.jump()}}
 key(k,d){if(this.done)return;if(this.selecting){if(d&&(k==='ArrowLeft'||k==='ArrowUp'))this.select(this.selected-1);if(d&&(k==='ArrowRight'||k==='ArrowDown'))this.select(this.selected+1);if(d&&(k===' '||k==='Enter'))this.begin();return}if(['a','A','ArrowLeft','d','D','ArrowRight'].includes(k)){this.keys[k]=d;if(!d&&!Object.values(this.keys).some(Boolean))this.player.target=this.player.x}if(d&&(k===' '||k==='Enter'||k==='w'||k==='W'||k==='ArrowUp'))this.jump()}
 jump(){let p=this.player;if(p.ground!==null||p.coyote>0){p.vy=-this.cfg.jump;p.ground=null;p.coyote=0;p.air=0;this.jumps++;this.api.sfx&&this.api.sfx('boost');this.burst(p.x,p.y,'#e3fff2',7);return true}if(p.feather>0&&p.air>.18&&p.vy>-135){p.feather--;p.vy=-this.cfg.jump*.8;this.jumps++;this.api.sfx&&this.api.sfx('boost');this.burst(p.x,p.y,'#ffe6a3',15);return true}return false}
 px(p){return p.x+(p.offset||0)}
 burst(x,y,color,num=8){for(let i=0;i<num;i++){if(this.particles.length>80)break;let a=Math.random()*TAU,sp=30+Math.random()*75;this.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:.3+Math.random()*.5,color})}}
 land(p){let q=this.player;q.y=p.y;q.vy=0;q.ground=p.i;q.coyote=.1;q.air=0;if(!this.landed.has(p.i)){this.landed.add(p.i);this.highest=Math.max(this.highest,p.i);if(p.i>0){this.crystals++;this.score+=87;this.burst(q.x,q.y-15,'#ffe3a4',12);this.api.sfx&&this.api.sfx('collect');if(p.kind==='feather'){q.feather=1;this.notify('飞羽充能 · 空中可额外跳一次')}if(p.kind==='checkpoint'){this.checkpoint=p.i;this.notify('检查点已点亮！')}}}
  if(p.kind==='fragile'&&!p.breakAt)p.breakAt=this.t+1.35;if(p.kind==='portal'){if(this.crystals>=this.level.need){this.cleared=true;this.score+=200+(this.selected+1)*110+Math.round(this.clock*.7);this.finish(true)}else this.notify('还需 '+(this.level.need-this.crystals)+' 枚风晶，返回未点亮浮岛')}}
 respawn(hit){if(this.done)return;let q=this.player;q.hp--;this.falls++;if(q.hp<=0){this.finish(false);return}let p=this.platforms[this.checkpoint]||this.platforms[0];q.x=this.px(p);q.y=p.y;q.target=q.x;q.vx=0;q.vy=0;q.ground=p.i;q.coyote=.1;q.air=0;q.feather=0;this.inv=2;this.camera=Math.min(0,q.y-430);for(let o of this.platforms)if(o.kind==='fragile'&&o.i>=p.i){o.breakAt=0;o.fallen=0}this.notify(hit?'风暴触碰！返回检查点':'坠落！返回检查点');this.api.sfx&&this.api.sfx('hit')}
 update(dt){if(this.done)return;dt=clamp(dt,0,.1);this.t+=dt;this.msgT=Math.max(0,this.msgT-dt);this.inv=Math.max(0,this.inv-dt);if(this.selecting)return;this.clock-=dt;this.time+=dt;if(this.clock<=0){this.finish(false);return}
  let n=Math.max(1,Math.ceil(dt/.013)),s=dt/n;for(let j=0;j<n&&!this.done;j++)this.step(s);
  for(let o of this.particles){o.t-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=70*dt}this.particles=this.particles.filter(o=>o.t>0);
  this.camera=lerp(this.camera,Math.min(0,this.player.y-372),1-Math.exp(-dt*5));if(this.player.y>680||this.player.y-this.camera>655)this.respawn(false)
 }
 step(dt){let q=this.player;for(let p of this.platforms){let old=p.offset;p.offset=p.amp?Math.sin(this.t*1.25+p.phase)*p.amp:0;if(q.ground===p.i&&p.kind==='moving'){q.x+=p.offset-old;q.target+=p.offset-old}if(p.breakAt&&this.t>=p.breakAt){p.fallen=1;if(q.ground===p.i){q.ground=null;q.coyote=.12}}}
  let kd=Number(!!(this.keys.d||this.keys.D||this.keys.ArrowRight))-Number(!!(this.keys.a||this.keys.A||this.keys.ArrowLeft)),want=kd?kd*this.cfg.speed:clamp((q.target-q.x)*8,-this.cfg.speed,this.cfg.speed);q.vx=lerp(q.vx,want,Math.min(1,dt*18));let wind=q.ground===null?Math.sin(this.t*1.25+this.highest*.4)*this.level.wind*this.cfg.wind:0;q.x=clamp(q.x+(q.vx+wind)*dt,16,464);
  if(q.ground!==null){let p=this.platforms[q.ground];if(p.fallen||Math.abs(q.x-this.px(p))>p.w/2+8){q.ground=null;q.coyote=.09}else{q.y=p.y;q.vy=0}}
  if(q.ground===null){q.air+=dt;q.coyote=Math.max(0,q.coyote-dt);let py=q.y;q.vy+=this.cfg.gravity*dt;q.y+=q.vy*dt;if(q.vy>=0){let hits=this.platforms.filter(p=>!p.fallen&&py<=p.y&&q.y>=p.y&&Math.abs(q.x-this.px(p))<=p.w/2+8).sort((a,b)=>a.y-b.y);if(hits.length)this.land(hits[0])}}
  if(this.done)return;
  for(let b of this.bonuses)if(!b.taken&&Math.hypot(q.x-b.x,q.y-17-b.y)<24){b.taken=true;this.rings++;this.score+=35;this.burst(b.x,b.y,'#b5e9ff',12);this.api.sfx&&this.api.sfx('collect')}
  for(let o of this.orbs){o.x=o.base+Math.sin(this.t*1.4+o.phase)*o.amp;let active=Math.sin(this.t*2+o.phase)>.12;if(active&&this.inv<=0&&Math.hypot(q.x-o.x,q.y-17-o.y)<24){this.respawn(true);break}}
 }
 finish(ok){if(this.done)return;this.done=true;this.cleared=ok;this.api.end(this.score,ok?'极光航线 · 门扉点亮':'风之旅 · 冒险结算',ok?'成功跃抵终点，风晶已照亮归途！':'继续尝试触屏瞄准落点、点亮检查点。风晶需踩上新的浮岛获取。',[['远征路线',this.level.name],['最高浮岛',this.highest+'/'+this.level.n],['风晶',this.crystals],['星环',this.rings],['跳跃',this.jumps],['坠落',this.falls]],{campaignQualified:!!ok})}
 draw(c){let d=this.level,grad=c.createLinearGradient(0,0,0,680);d.shade.forEach((k,i)=>grad.addColorStop(i/2,k));c.fillStyle=grad;c.fillRect(0,0,W,H);cover(c,this.bg,0,0,W,H,.26);let R=rand(9321+this.selected*329);for(let i=0;i<45;i++){let x=R()*W,y=((R()*765-this.camera*.25+this.t*3)%765+765)%765-55;circ(c,x,y,1+R()*1.6,'#ffffff56')}
  for(let i=0;i<5;i++){let x=((i*163+80+this.t*3)%650)-80,y=((i*147-this.camera*.16)%650+650)%650;c.save();c.globalAlpha=.22;for(let j=0;j<3;j++){c.beginPath();c.ellipse(x+j*35,y+(j===1?-9:0),40,13+j*2,0,0,TAU);c.fillStyle='#e4f6fb';c.fill()}c.restore()}
  rr(c,16,15,448,84,15,'#0d253bdc','#bedbec44');txt(c,'风之跃岛  /  '+d.name,30,37,21,d.accent,'left','800');txt(c,this.selecting?'浮空旅行 · 选择你的路线':'触屏点落点跃起 · 拖动可微调',30,65,12,'#d5e6f1');if(!this.selecting){txt(c,'◆ '+this.score,448,39,16,'#ffe1a0','right','800');rr(c,30,81,418,6,3,'#ffffff24');rr(c,30,81,418*this.highest/d.n,6,3,d.accent)}
  if(this.selecting){rr(c,20,120,440,72,15,'#12283ddd','#ffffff2f');txt(c,'选择一座浮空群岛',240,145,24,'#f2fff5','center','800');txt(c,'每次落岛可收集风晶；抵达传送门通关',240,176,13,'#c4dfeb','center');JD.forEach((l,i)=>{let x=31+i%2*211,y=205+Math.floor(i/2)*94,sel=i===this.selected;rr(c,x,y,202,83,12,sel?'#27485c':'#193348',sel?l.accent:'#e4f3ff45',sel?2:1);txt(c,l.name,x+13,y+20,17,l.accent,'left','800');txt(c,l.n+' 岛 · 风晶 '+l.need+' 枚',x+13,y+43,12,'#e3edf4');txt(c,l.desc.split(' · ')[0],x+13,y+63,12,'#c4d8ed');if(sel)txt(c,'✓',x+183,y+20,17,l.accent,'center')});rr(c,31,512,418,72,16,d.accent);txt(c,'进入 '+d.name,240,548,23,'#17344b','center','800');txt(c,'轻触画面跃起 · 下方左右键也可操作',240,637,13,'#e7f4fa','center');return}
  c.save();c.beginPath();c.rect(10,105,460,486);c.clip();for(let p of this.platforms){let y=p.y-this.camera,x=this.px(p);if(y<55||y>650||p.fallen)continue;let col=p.kind==='fragile'?'#dfb3e7':p.kind==='moving'?'#a1e9fd':p.kind==='feather'?'#ffe2a0':p.kind==='checkpoint'?'#9ff7cd':p.kind==='portal'?'#f9db9a':d.accent;let w=p.w;
    c.save();c.shadowColor='#15244488';c.shadowBlur=13;poly(c,[[x-w/2,y+3],[x+w/2,y+3],[x+w*.29,y+29],[x+w*.06,y+40],[x-w*.28,y+27]],'#344a5e','#9bbcca78');c.shadowBlur=0;rr(c,x-w/2,y-4,w,12,5,col,'#ebfff0');for(let j=0;j<4;j++){poly(c,[[x-w*.37+j*w*.2,y+7],[x-w*.31+j*w*.2,y+25],[x-w*.20+j*w*.2,y+7]],'#7194a08c')}
    if(p.kind==='moving'){txt(c,'‹   ›',x,y+21,13,'#bff3ff','center')}
    if(p.kind==='fragile'){for(let j=0;j<3;j++)line(c,x-w*.24+j*w*.2,y+3,x-w*.14+j*w*.2,y+12,'#665f86',2);if(p.breakAt){rr(c,x-w/2,y+18,w*clamp((p.breakAt-this.t)/1.35,0,1),4,2,'#ffafce')}}
    if(p.kind==='checkpoint'){line(c,x+w/2-6,y-4,x+w/2-6,y-39,'#caf7e4',2);poly(c,[[x+w/2-6,y-38],[x+w/2+21,y-29],[x+w/2-6,y-20]],this.checkpoint>=p.i?'#a8ffe0':'#7fa4c7')}
    if(p.kind==='portal'){c.strokeStyle=this.crystals>=d.need?'#ffeab5':'#9ba5b6';c.lineWidth=6;c.shadowColor=col;c.shadowBlur=16;c.beginPath();c.ellipse(x,y-44,27,43,0,0,TAU);c.stroke();c.shadowBlur=0;txt(c,this.crystals>=d.need?'归门':'集齐风晶',x,y-100,14,'#fff8d0','center','800')}
    else if(p.i>0&&!this.landed.has(p.i)){c.shadowColor='#ffed9d';c.shadowBlur=10;diamond(c,x,y-28+Math.sin(this.t*3+p.i)*2,10,'#ffe09b');c.shadowBlur=0}
    else if(p.i>0){txt(c,'✦',x,y-17,13,'#d7ffdf','center')}
    c.restore();
  }
  for(let b of this.bonuses)if(!b.taken){let y=b.y-this.camera;c.strokeStyle='#d5f3ff';c.lineWidth=3;c.beginPath();c.ellipse(b.x,y,10,14,Math.sin(this.t+b.phase)*.5,0,TAU);c.stroke();circ(c,b.x,b.y-this.camera,3,'#fff6c2')}
  for(let o of this.orbs){let y=o.y-this.camera,active=Math.sin(this.t*2+o.phase)>.12;circ(c,o.x,y,20,active?'#f09bbf44':'#eef4f322');circ(c,o.x,y,12,active?'#ef9dc5':'#7d92b2','#ffedff');txt(c,'ϟ',o.x,y,18,'#65345d','center','800')}
  for(let b of this.particles)circ(c,b.x,b.y-this.camera,3*clamp(b.t,0,1),b.color);
  let p=this.player,sy=p.y-this.camera,blink=this.inv>0&&Math.floor(this.t*10)%2;c.save();if(blink)c.globalAlpha=.42;
  if(p.ground===null){line(c,p.x,sy-19,p.target,sy-19,'#e8fff494',1);circ(c,p.target,sy-19,4,'#eaffee')}
  // hooded wind courier
  c.shadowColor='#123a4c';c.shadowBlur=8;poly(c,[[p.x-7,sy-18],[p.x-22-p.vx*.027,sy-10],[p.x-18,sy-25],[p.x-5,sy-30]],'#a6edda','#f4fff0');c.shadowBlur=0;rr(c,p.x-12,sy-24,24,22,9,'#347c87','#d9fff0',1.5);circ(c,p.x,sy-27,12,'#f4d5a0','#fff6d9');rr(c,p.x-7,sy-28,14,5,3,'#435c70');circ(c,p.x+4,sy-26,1.5,'#fef5d2');line(c,p.x-7,sy-2,p.x-7,sy+1,'#0b3348',4);line(c,p.x+7,sy-2,p.x+7,sy+1,'#0b3348',4);if(p.feather)txt(c,'✧',p.x+17,sy-35,18,'#fff4b1','center');c.restore();
  c.restore();rr(c,12,105,456,486,14,null,'#e1f1ff55');rr(c,16,604,448,60,13,'#122d45e8','#c1e0ef44');txt(c,'◆ 风晶 '+this.crystals+' / '+d.need,29,625,16,'#ffe4ab','left','800');txt(c,'检查点 '+this.checkpoint+' 岛',29,647,12,'#cbddec');txt(c,'风场 '+(d.wind?Math.round(Math.sin(this.t*1.25+this.highest*.4)*d.wind*this.cfg.wind)+'':'平静'),448,626,14,d.accent,'right');txt(c,p.feather?'飞羽可用':'着陆后可再次跳跃',448,647,12,'#d9eef4','right');if(this.msgT>0){rr(c,40,112,400,34,9,'#15364aec','#e3ffee88');txt(c,this.msg,240,129,14,'#f3ffe9','center','800')}
 }
}
const MAT={
 ore:['矿石','#a5c5df','◆',9],bio:['藻种','#9adc96','●',9],water:['净水','#8ed6fa','滴',10],metal:['合金','#f3d595','▰',44],fiber:['纤维','#b5f1d9','≈',49],module:['模块','#e1baff','▣',96],console:['终端','#f5c2a0','▦',162]
};
const MG={
 mine:{n:'矿钻',icon:'◆',cost:23,out:'ore',batch:2,watt:1,rank:0,patch:'ore',desc:'采矿 +2'},
 algae:{n:'藻舱',icon:'●',cost:23,out:'bio',batch:2,watt:1,rank:0,patch:'bio',desc:'藻种 +2'},
 water:{n:'净水舱',icon:'滴',cost:22,out:'water',batch:2,watt:1,rank:0,patch:'water',desc:'净水 +2'},
 smelter:{n:'熔炉',icon:'▰',cost:33,out:'metal',needs:{ore:2},batch:1,watt:2,rank:1,desc:'2矿→1合金'},
 loom:{n:'编织机',icon:'≈',cost:33,out:'fiber',needs:{bio:1,water:1},batch:1,watt:2,rank:1,desc:'藻+水→纤维'},
 assembler:{n:'装配机',icon:'▣',cost:44,out:'module',needs:{metal:1,fiber:1},batch:1,watt:2,rank:2,desc:'合金+纤维→模块'},
 terminal:{n:'终端线',icon:'▦',cost:47,out:'console',needs:{module:1,water:1},batch:1,watt:3,rank:3,desc:'模块+水→终端'},
 solar:{n:'太阳能',icon:'☀',cost:27,out:null,watt:0,rank:-1,desc:'发电 +5'},
 storage:{n:'储运舱',icon:'▤',cost:21,out:null,watt:0,rank:-1,desc:'各物资容量 +8'}
};
const MIDS=Object.keys(MG),FD=[
 {name:'晶矿试产',desc:'矿钻、熔炉构成第一条生产链',cash:100,power:6,turns:12,goal:450,orders:[['metal',2],['metal',3],['metal',3]],open:['mine','smelter','solar','storage']},
 {name:'藻纤订单',desc:'藻舱及净水舱共用编织机',cash:125,power:6,turns:15,goal:510,orders:[['fiber',2],['water',3],['fiber',3],['fiber',3]],open:['algae','water','loom','solar','storage']},
 {name:'双线生产',desc:'同时供应合金与纤维，管理电网',cash:157,power:7,turns:18,goal:675,orders:[['metal',2],['fiber',2],['metal',3],['fiber',3],['metal',2]],open:['mine','algae','water','smelter','loom','solar','storage']},
 {name:'精工模块',desc:'双线汇入装配环节',cash:194,power:7,turns:22,goal:920,orders:[['metal',2],['fiber',2],['module',2],['module',2],['module',3]],open:['mine','algae','water','smelter','loom','assembler','solar','storage']},
 {name:'智能终端',desc:'多级供应链，终端消耗额外净水',cash:220,power:7,turns:26,goal:1200,orders:[['metal',2],['fiber',2],['module',2],['console',1],['console',2],['console',2]],open:MIDS},
 {name:'极光总装',desc:'阴影班次减电，优化电网及库存',cash:235,power:7,turns:30,goal:1610,orders:[['fiber',2],['metal',3],['module',2],['console',2],['module',2],['console',3],['console',3]],open:MIDS,storm:true}
];
const FP={casual:{cash:22,power:2,turns:4},normal:{cash:0,power:0,turns:0},expert:{cash:0,power:-1,turns:-2}};
const GRID={x:32,y:145,w:83,h:65,cols:5,rows:4}; 
class Factory{
 constructor(api){this.api=api;this.difficulty=FP[api.difficulty]?api.difficulty:'normal';this.cfg=FP[this.difficulty];this.scenario=api.scenario&&api.scenario.stage?api.scenario:null;this.selected=this.scenario?clamp(this.scenario.stage-1,0,5):0;this.selecting=!this.scenario;this.bg=art('factory');this.t=0;this.setup(this.selected)}
 setup(i){this.selected=i;this.level=FD[i];this.inventory=Object.fromEntries(Object.keys(MAT).map(k=>[k,0]));this.cash=this.level.cash+this.cfg.cash;this.limit=this.level.turns+this.cfg.turns;this.turn=0;this.score=0;this.done=false;this.mode='build';this.blueprint=this.level.open[0];this.cell=7;this.orders=this.level.orders.map((a,i)=>({id:i,mat:a[0],qty:a[1],done:false}));this.shipped=0;this.shipUnits=0;this.produced=0;this.watt=0;this.deliveries=[];this.msg='点设备蓝图，再点相邻的空地建造';this.msgT=4;this.fx=[];this.tiles=Array.from({length:20},(_,i)=>({i,patch:[0,3,9,12,15].includes(i)?'ore':[1,6,10,14,18].includes(i)?'bio':[4,8,11,16,19].includes(i)?'water':null,kind:i===7?'core':null,level:1,status:''}));this.t=0}
 notify(s){this.msg=s;this.msgT=3.5;this.api.toast&&this.api.toast(s)}
 select(i){if(!this.selecting)return;this.setup((i+6)%6);this.api.sfx&&this.api.sfx('move')}
 begin(){if(!this.selecting)return;this.selecting=false;this.notify('先铺生产链；所有接通核心的机器才有电')}
 neighbors(i){let r=Math.floor(i/5),c=i%5;return [r>0?i-5:-1,r<3?i+5:-1,c>0?i-1:-1,c<4?i+1:-1].filter(x=>x>=0)}
 network(skip=-1){let q=[7],seen=new Set(q);for(let j=0;j<q.length;j++){for(let n of this.neighbors(q[j]))if(n!==skip&&!seen.has(n)&&this.tiles[n].kind){seen.add(n);q.push(n)}}return seen}
 solarPenalty(t=this.turn+1){return this.level.storm&&t>0&&t%4===0?2:0}
 capacity(){return 14+this.tiles.filter(t=>t.kind==='storage').reduce((a,t)=>a+t.level*8,0)}
 power(turn=this.turn+1){return Math.max(1,this.level.power+this.cfg.power+this.tiles.filter(t=>t.kind==='solar').reduce((a,t)=>a+t.level*5,0)-this.solarPenalty(turn))}
 check(id){return this.level.open.includes(id)&&MG[id]}
 place(i,id=this.blueprint){if(this.done||this.selecting)return false;let t=this.tiles[i],m=this.check(id);if(!t||!m||t.kind){this.notify('请选择空地及可用设备');return false}
  let net=this.network();if(!this.neighbors(i).some(n=>net.has(n))){this.notify('设备需与核心电网相邻');return false}if(this.cash<m.cost){this.notify('资金不足：需要 '+m.cost);return false}let bonus=m.patch===t.patch&&m.patch;this.cash-=m.cost;t.kind=id;t.level=1;t.status='待命';this.cell=i;this.api.sfx&&this.api.sfx('move');this.notify(m.n+' 建成'+(bonus?' · 地块额外产量 +1':''));return true}
 upgradeCost(t){return Math.round(MG[t.kind].cost*(t.level===1?.7:1))}
 upgrade(i=this.cell){let t=this.tiles[i];if(!t||!MG[t.kind]){this.notify('先点选一台设备');return false}if(t.level>=3){this.notify('设备已达最高 3 级');return false}let cost=this.upgradeCost(t);if(this.cash<cost){this.notify('升级资金不足，需要 '+cost);return false}this.cash-=cost;t.level++;this.mode='build';this.notify(MG[t.kind].n+' 已提升至 '+t.level+' 级');this.api.sfx&&this.api.sfx('upgrade');return true}
 resale(t){return Math.floor(MG[t.kind].cost*(t.level===1?.55:t.level===2?.9:1.4))}
 sell(i){let t=this.tiles[i];if(!t||!MG[t.kind]){this.notify('请点选要拆除的设备');return false}let net=this.network(i),others=this.tiles.filter(o=>o.i!==i&&o.kind);if(others.some(o=>!net.has(o.i))){this.notify('不能切断其他设备的电网');return false}let cash=this.resale(t);this.cash+=cash;t.kind=null;t.level=1;t.status='';this.cell=i;this.mode='build';this.inventory=Object.fromEntries(Object.entries(this.inventory).map(([k,v])=>[k,Math.min(v,this.capacity())]));this.notify('设备回收 +' +cash+' 金币');this.api.sfx&&this.api.sfx('move');return true}
 hud(){if(this.selecting)return [{label:'工厂路线',value:(this.selected+1)+'/6',color:'#f6c481'},{label:'初始资金',value:this.cash},{label:'订单',value:this.orders.length},{label:'班次',value:this.limit}];return [{label:'现金',value:this.cash+' G',color:'#f4d499'},{label:'班次',value:this.turn+'/'+this.limit,pct:this.turn/this.limit,color:'#a1dcf3'},{label:'可用电力',value:this.power()+' ⚡',color:'#c4f2a9'},{label:'订单',value:this.shipped+'/'+this.orders.length,pct:this.shipped/this.orders.length,color:'#f8c89b'}]}
 control(){if(this.selecting)return button('prev','‹ 上一关')+button('next','下一关 ›')+button('begin','开工',true);let tile=this.tiles[this.cell],can=!!(tile&&MG[tile.kind]);return button('build','建造',this.mode==='build')+button('upgrade','升级'+(can&&tile.level<3?' '+this.upgradeCost(tile):''),false,!can||tile.level>=3||this.done)+button('sell',this.mode==='sell'?'取消拆除':'拆除',this.mode==='sell')+button('advance','下一班 ▶',true,this.done)}
 action(n){if(this.done)return;if(this.selecting){if(n==='prev')this.select(this.selected-1);if(n==='next')this.select(this.selected+1);if(n==='begin')this.begin();return}if(n==='build'){this.mode='build';this.notify('选择生产蓝图后点击连接的空地')}else if(n==='advance')this.advance();else if(n==='upgrade')this.upgrade();else if(n==='sell'){this.mode=this.mode==='sell'?'build':'sell';this.notify(this.mode==='sell'?'拆除模式：点设备回收，切断电网时会阻止':'返回建造模式')}}
 pointer(type,x,y){if(type!=='down'||this.done)return;if(this.selecting){if(y>=205&&y<487){let i=Math.floor((y-205)/94)*2+(x>=240?1:0);if(x>30&&x<450&&i>=0&&i<6)this.select(i)}else if(y>=512&&y<592)this.begin();return}
  if(x>=GRID.x&&x<GRID.x+GRID.w*5&&y>=GRID.y&&y<GRID.y+GRID.h*4){let i=Math.floor((y-GRID.y)/GRID.h)*5+Math.floor((x-GRID.x)/GRID.w);this.cell=i;let t=this.tiles[i];if(this.mode==='sell')this.sell(i);else if(!t.kind)this.place(i);else if(t.kind==='core')this.notify('核心电网；设备须通过相邻设备连接');else this.notify(MG[t.kind].n+' Lv.'+t.level+' · '+(t.status||'待命')+' · 点击升级提升产能');return}
  if(x>=20&&x<460&&y>=533&&y<646){let i=Math.floor((y-533)/56)*5+Math.floor((x-20)/88);let id=MIDS[i];if(id&&this.check(id)){this.blueprint=id;this.mode='build';this.api.sfx&&this.api.sfx('move');let m=MG[id];this.notify(m.n+' '+m.cost+' G · '+m.desc)}else if(id)this.notify('该路线尚未开放此设备');return}}
 key(k,d){if(!d||this.done)return;if(this.selecting){if(k==='ArrowLeft'||k==='ArrowUp')this.select(this.selected-1);if(k==='ArrowRight'||k==='ArrowDown')this.select(this.selected+1);if(k===' '||k==='Enter')this.begin();return}
 if(k===' ')this.advance();else if(k==='Enter'){if(this.mode==='sell')this.sell(this.cell);else this.place(this.cell)}else if(k==='u'||k==='U')this.upgrade();else if(k==='s'||k==='S')this.action('sell');else if(/^([1-9])$/.test(k)&&this.check(MIDS[+k-1])){this.blueprint=MIDS[+k-1];this.mode='build'}else if(k.startsWith('Arrow')){let n=this.cell+(k==='ArrowLeft'?-1:k==='ArrowRight'?1:k==='ArrowUp'?-5:5);if(n>=0&&n<20)this.cell=n}}
 update(dt){if(this.done)return;this.t+=clamp(dt,0,.1);this.msgT=Math.max(0,this.msgT-dt);this.fx=this.fx.filter(o=>(o.t-=dt)>0)}
 advance(){if(this.done||this.selecting)return;this.turn++;this.watt=0;let available=this.power(this.turn),cap=this.capacity(),net=this.network(),machines=this.tiles.filter(t=>MG[t.kind]&&net.has(t.i)).sort((a,b)=>MG[a.kind].rank-MG[b.kind].rank||a.i-b.i),made=0,sent=[];const dispatch=()=>{for(let o of this.orders){if(o.done)continue;if(this.inventory[o.mat]>=o.qty){o.done=true;this.inventory[o.mat]-=o.qty;let value=o.qty*MAT[o.mat][3]+55;this.score+=value;let cash=o.qty*(o.mat==='console'?18:o.mat==='module'?15:11)+18;this.cash+=cash;this.shipped++;this.shipUnits+=o.qty;sent.push(MAT[o.mat][0]+' ×'+o.qty);this.deliveries.push(o)}}};const reserved=k=>this.orders.filter(o=>!o.done&&o.mat===k).reduce((a,o)=>a+o.qty,0);dispatch();
  for(let t of machines){let m=MG[t.kind],out=m.out;t.status='待命';if(!out){t.status=t.kind==='solar'?'供电 +'+(5*t.level):'容量 +'+(8*t.level);continue}
   let wanted=m.batch+(t.level-1)+(m.patch&&m.patch===t.patch?1:0);if(this.inventory[out]>=cap){t.status='满仓';continue}if(available-this.watt<m.watt){t.status='缺电';continue}let amount=Math.min(wanted,cap-this.inventory[out]);if(m.needs)for(let k in m.needs)amount=Math.min(amount,Math.floor(Math.max(0,this.inventory[k]-reserved(k))/m.needs[k]));if(amount<=0){t.status=m.needs&&Object.keys(m.needs).some(k=>reserved(k)>0&&this.inventory[k]>0)?'留货':'缺料';continue}
   if(m.needs)for(let k in m.needs)this.inventory[k]-=m.needs[k]*amount;this.inventory[out]+=amount;this.produced+=amount;made+=amount;this.watt+=m.watt;t.status='+'+amount+' '+MAT[out][0];this.fx.push({i:t.i,t:.65,text:'+'+amount,col:MAT[out][1]});dispatch()
  }

  if(sent.length){this.notify('订单交付！'+sent.join(' · '));this.api.sfx&&this.api.sfx('collect')}else if(!made){this.notify('本班次未生产；检查电力、原料和库存');this.api.sfx&&this.api.sfx('hit')}else this.notify('第 '+this.turn+' 班 · 产出 '+made+' 件 · 用电 '+this.watt+'/'+available);
  if(this.shipped===this.orders.length){this.score+=180+(this.limit-this.turn)*6;this.finish(true)}else if(this.turn>=this.limit)this.finish(false)
 }
 finish(ok){if(this.done)return;this.done=true;this.api.end(this.score,ok?'全量交付 · 工程验收':'工期结束 · 生产复盘',ok?'所有合同如期交付！可以继续优化设备布局、升级与库存周转。':'订单尚未全部完成；检查缺电、缺料及满仓状态，优先保障生产链。',[['工厂路线',this.level.name],['合同交付',this.shipped+'/'+this.orders.length],['货物交付',this.shipUnits],['生产总量',this.produced],['使用班次',this.turn+'/'+this.limit],['结余资金',this.cash+' G']],{campaignQualified:!!ok})}
 mi(c,id,x,y,s=1){let m=MG[id];if(!m)return;let col=m.out?MAT[m.out][1]:'#f6d68f';c.save();c.translate(x,y);c.scale(s,s);
  if(id==='mine'){poly(c,[[-17,10],[-11,-9],[1,-13],[15,10]],col,'#cce3ed');poly(c,[[-6,-11],[-3,-23],[6,-23],[8,-11]],'#708e9d','#cde9ed');line(c,7,-13,14,-17,col,3)}
  else if(id==='algae'||id==='water'){rr(c,-15,-18,30,29,8,'#425e59',col,2);rr(c,-11,-9,22,17,5,col);for(let i=0;i<3;i++)circ(c,-7+i*7,-3+Math.sin(i*2)*4,2,'#f4fff4aa');line(c,-8,-20,8,-20,col,2)}
  else if(id==='solar'){poly(c,[[-18,-10],[16,-10],[20,6],[-13,6]],'#8ab2e2','#f0e1a3');for(let i=-10;i<17;i+=9)line(c,i,-9,i+4,5,'#454f80',1);line(c,-15,-2,18,-2,'#454f80');line(c,0,7,0,13,'#e6cb82',3)}
  else if(id==='storage'){rr(c,-16,-13,32,26,4,'#8c8064','#f3d59d');for(let i=0;i<3;i++)line(c,-10,-7+i*7,10,-7+i*7,'#f3d59d',2)}
  else{rr(c,-17,-14,34,27,4,'#576a77',col,1.6);rr(c,-11,-9,22,11,3,col);txt(c,m.icon,0,-2,12,'#35485c','center','900');line(c,-10,8,10,8,'#cfe3eb',2);if(id==='smelter')poly(c,[[11,-14],[11,-23],[16,-23],[16,-14]],'#8996a4','#e5cda2')}
  c.restore()}
 draw(c){let grad=c.createLinearGradient(0,0,0,680);grad.addColorStop(0,'#26343c');grad.addColorStop(.48,'#263c43');grad.addColorStop(1,'#152932');c.fillStyle=grad;c.fillRect(0,0,W,H);cover(c,this.bg,0,0,W,H,.22);rr(c,16,15,448,78,15,'#132631ed','#95b5c855');txt(c,'微缩工厂  /  '+this.level.name,28,38,20,'#f6d391','left','800');txt(c,this.selecting?this.level.desc:'先满足订单留货，再向下游供料',28,64,13,'#d1e4df');if(!this.selecting)txt(c,this.cash+' G',448,66,17,'#f5d58a','right','800');
  if(this.selecting){rr(c,20,118,440,72,15,'#172c36dc','#f8ebd233');txt(c,'选择工业挑战',240,143,24,'#eff5e8','center','800');txt(c,'在限定班次内完成所有订单',240,174,13,'#c4dce0','center');FD.forEach((l,i)=>{let x=31+i%2*211,y=205+Math.floor(i/2)*94,sel=i===this.selected;rr(c,x,y,202,83,12,sel?'#3d5051':'#263a43',sel?'#f5cf8e':'#d8e9e044',sel?2:1);txt(c,l.name,x+13,y+20,17,'#f5d391','left','800');txt(c,l.orders.length+' 订单 · '+(l.turns+this.cfg.turns)+' 班',x+13,y+43,12,'#e3edf4');txt(c,l.desc.slice(0,13),x+13,y+63,12,'#c4d8e0');if(sel)txt(c,'✓',x+182,y+20,17,'#b9f1c8','center')});rr(c,31,512,418,72,16,'#f2ce91');txt(c,'开工 '+this.level.name,240,548,23,'#31434a','center','800');txt(c,'每班自动生产与交货 · 自由规划布局',240,637,13,'#e7f4fa','center');return}
  let mats=Object.keys(MAT),cap=this.capacity();for(let i=0;i<mats.length;i++){let k=mats[i],x=20+i*63,y=101;rr(c,x,y,60,35,7,'#1d3038ea','#cfe1e02f');txt(c,MAT[k][0],x+30,y+9,11,MAT[k][1],'center');txt(c,this.inventory[k]+'/'+cap,x+30,y+24,12,'#f5f8f5','center','800')}
  rr(c,22,140,436,273,12,'#122733e8','#cce6de30');let net=this.network(),selected=this.tiles[this.cell];
  for(let t of this.tiles){let row=Math.floor(t.i/5),col=t.i%5,x=GRID.x+col*GRID.w,y=GRID.y+row*GRID.h,cx=x+38,cy=y+30,sel=t.i===this.cell,buildable=!t.kind&&this.neighbors(t.i).some(n=>net.has(n)),pcolor=t.patch?MAT[t.patch][1]:'#a2b9b9';let bg=t.kind==='core'?'#506669':t.kind?'#32474b':buildable?'#30434a':'#253840';
   rr(c,x+1,y+2,77,59,7,bg,sel?'#ffe2a3':buildable?'#b1dbc291':'#a8d4c52c',sel?2.3:1);if(t.patch){circ(c,x+10,y+12,3,pcolor);txt(c,t.patch==='ore'?'矿':t.patch==='bio'?'藻':'水',x+18,y+12,9,pcolor)}
   if(t.kind==='core'){circ(c,cx,cy-3,18,'#b1e6b3','#ebfff2');line(c,cx-10,cy-3,cx+10,cy-3,'#416b69',4);line(c,cx,cy-13,cx,cy+7,'#416b69',4);txt(c,'核心',cx,y+51,11,'#eaffdf','center','800')}
   else if(t.kind){this.mi(c,t.kind,cx,cy-4,.87);txt(c,MG[t.kind].n+' '+t.level,cx,y+43,11,'#e8eee9','center','800');txt(c,t.status,cx,y+55,9,t.status==='缺料'||t.status==='缺电'?'#f4a3a3':t.status==='满仓'?'#f1cf92':'#b3ebbb','center')}
   else if(buildable)txt(c,'+',cx,cy,20,'#b8e2c5','center');
  }
  for(let t of this.tiles)if(t.kind){let x=GRID.x+t.i%5*GRID.w+39,y=GRID.y+Math.floor(t.i/5)*GRID.h+31;for(let n of this.neighbors(t.i))if(n>t.i&&this.tiles[n].kind){let xx=GRID.x+n%5*GRID.w+39,yy=GRID.y+Math.floor(n/5)*GRID.h+31;let dx=xx-x,dy=yy-y;line(c,x+dx*.42,y+dy*.42,x+dx*.58,y+dy*.58,'#8ae0c0',3);circ(c,(x+xx)/2,(y+yy)/2,2,'#dcfff0')}}
  for(let f of this.fx){let x=GRID.x+f.i%5*GRID.w+39,y=GRID.y+Math.floor(f.i/5)*GRID.h+27-(1-f.t/.65)*16;c.save();c.globalAlpha=clamp(f.t/.25,0,1);txt(c,f.text,x,y,17,f.col,'center','900');c.restore()}
  rr(c,20,420,440,98,10,'#132b38ee','#acc9d34b');txt(c,'班次 '+this.turn+'/'+this.limit,30,436,14,'#f7d59a','left','800');txt(c,'下一班电力 '+this.power()+(this.solarPenalty()?' · 阴影 -2':''),448,436,12,this.solarPenalty()?'#f3b3a3':'#b6e6bc','right');
  let open=this.orders.filter(o=>!o.done),shown=open.slice(0,3);txt(c,'未交合同 '+open.length,30,458,11,'#c6dce1');if(!shown.length)txt(c,'全部交付 ✓',240,482,18,'#c4f3cc','center','800');
  shown.forEach((o,i)=>{let x=30+i*142,y=469;rr(c,x,y,135,34,7,'#314951','#aecdd849');txt(c,MAT[o.mat][0]+' ×'+o.qty,x+7,y+10,13,MAT[o.mat][1]);let got=Math.min(this.inventory[o.mat],o.qty);rr(c,x+7,y+24,120,4,2,'#7c98994d');rr(c,x+7,y+24,120*got/o.qty,4,2,MAT[o.mat][1]);txt(c,got+'/'+o.qty,x+126,y+11,10,'#e5f1ea','right')});
  txt(c,'选择蓝图',21,526,12,'#c0d7d5');txt(c,'点空地建造 · '+(this.mode==='sell'?'拆除模式':'建造模式'),457,526,12,this.mode==='sell'?'#f2a3a3':'#c1dad0','right');
  MIDS.forEach((id,i)=>{let m=MG[id],allowed=!!this.check(id),x=20+i%5*88,y=533+Math.floor(i/5)*56,sel=this.mode==='build'&&id===this.blueprint;rr(c,x+1,y+1,84,51,8,sel?'#4e615a':'#30424b',sel?'#ffe0a2':allowed?'#c5d8d64f':'#73868c44',sel?2:1);c.save();c.globalAlpha=allowed?1:.32;txt(c,m.icon,x+13,y+17,15,m.out?MAT[m.out][1]:'#f3d896','center','800');txt(c,m.n,x+23,y+16,12,'#f0f4ef');txt(c,m.cost+' G',x+43,y+38,11,this.cash>=m.cost?'#e7dca5':'#f1a8a3','center');c.restore()});
  let m=MG[this.blueprint],msg=this.msgT>0?this.msg:this.mode==='sell'?'点设备拆除；不会允许断电':selected&&MG[selected.kind]?MG[selected.kind].n+' Lv.'+selected.level+' · '+MG[selected.kind].desc:'蓝图 '+m.n+' · '+m.desc;rr(c,20,650,440,22,6,'#30494a');txt(c,msg,240,661,11,'#e7f2e5','center','600')
 }
}
g.ArcadeNew=Object.assign(g.ArcadeNew||{},{jump:Jump,factory:Factory});
g.ArcadeNewLevels=Object.assign(g.ArcadeNewLevels||{},{jump:JD,factory:FD});
})(typeof window==='undefined'?globalThis:window);

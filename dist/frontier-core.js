/* Shared 7.0 canvas toolkit. No external runtime or data requests. */
(function(g){
'use strict';
const W=480,H=680,TAU=Math.PI*2,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rng=seed=>{let n=seed>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)};
function rect(c,x,y,w,h,r,fill,stroke,lw=1){
 r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
function dot(c,x,y,r,fill,stroke,lw=1){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function line(c,x,y,xx,yy,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke();c.lineCap='butt'}
function poly(c,points,fill,stroke,lw=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}}
function txt(c,s,x,y,size=15,color='#edf6ff',align='left',weight=600){c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(s),x,y)}
function wrap(c,s,x,y,width,size=14,col='#bfd3df',lh=20,max=3){let a='',rows=0;c.font='500 '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';for(const ch of String(s)){if(c.measureText(a+ch).width>width&&a){txt(c,a,x,y+rows*lh,size,col,'left',500);if(++rows>=max)return;a=ch}else a+=ch}if(a&&rows<max)txt(c,a,x,y+rows*lh,size,col,'left',500)}
function bar(c,x,y,w,h,p,color,bg='#26364c'){rect(c,x,y,w,h,h/2,bg);if(p>0)rect(c,x,y,Math.max(h,clamp(p,0,1)*w),h,h/2,color)}
function gradient(c,a,b){let k=c.createLinearGradient(0,0,W,H);k.addColorStop(0,a);k.addColorStop(1,b);c.fillStyle=k;c.fillRect(0,0,W,H)}
function image(g,key){if(typeof Image==='undefined')return null;let i=new Image();i.src=g.ARCADE_IMAGES?.[key]||key+'.webp';return i}
function cover(c,im,alpha){if(!im||!im.complete||!im.naturalWidth||!im.naturalHeight)return;c.save();c.globalAlpha=alpha;let r=Math.max(W/im.naturalWidth,H/im.naturalHeight);c.drawImage(im,(W-im.naturalWidth*r)/2,(H-im.naturalHeight*r)/2,im.naturalWidth*r,im.naturalHeight*r);c.restore()}
function btn(id,name,active=false,disabled=false){return '<button class="ctrl frontier-ctrl'+(active?' good':'')+'" data-action="'+id+'"'+(disabled?' disabled':'')+'>'+name+'</button>'}
const stat=(label,value,pct,color)=>({label,value,...(pct===undefined?{}:{pct:clamp(pct,0,1),color})});
function glyph(c,k,x,y,r,col){
 if(k===0)poly(c,[[x,y-r],[x+r*.8,y],[x,y+r],[x-r*.8,y]],col);
 else if(k===1)dot(c,x,y,r*.85,col);
 else if(k===2)poly(c,[[x,y-r],[x+r*.9,y+r*.75],[x-r*.9,y+r*.75]],col);
 else if(k===3)poly(c,Array.from({length:8},(_,i)=>{let a=i*TAU/8-Math.PI/2,z=i%2?r*.36:r;return [x+Math.cos(a)*z,y+Math.sin(a)*z]}),col);
 else if(k===4){for(let i=0;i<5;i++){let a=i*TAU/5;dot(c,x+Math.cos(a)*r*.59,y+Math.sin(a)*r*.59,r*.41,col)}dot(c,x,y,r*.35,'#ffefd1')}
 else if(k===5){c.save();c.beginPath();c.arc(x,y,r,-1.1,1.1+Math.PI, false);c.quadraticCurveTo(x+r*.75,y+r*.1,x+Math.cos(-1.1)*r,y+Math.sin(-1.1)*r);c.closePath();c.fillStyle=col;c.fill();c.restore()}
}
function hex(c,x,y,r,fill,stroke,lw=1){poly(c,Array.from({length:6},(_,i)=>{let a=(i*60-30)*Math.PI/180;return [x+r*Math.cos(a),y+r*Math.sin(a)]}),fill,stroke,lw)}
class Game{
 constructor(api,key){
  this.api=api;this.id=key;this.def=g.FrontierSpec[key]||g.ConstellationSpec?.[key]||g.HorizonSpec?.[key]||g.DreamSpec?.[key]||g.PromenadeSpec?.[key];this.meta=this.def.meta;this.accent=this.meta.color;this.scenario=api.scenario||null;this.league=api.league||null;this.practice=!this.scenario&&!this.league&&api.practice&&Number.isInteger(api.practice.seed)&&api.practice.seed>=0&&api.practice.seed<=0xffffffff?api.practice:null;
  this.level=this.scenario?clamp(this.scenario.stage-1,0,5):this.league?clamp(this.league.stage-1,0,5):this.practice?clamp(this.practice.stage-1,0,5):0;this.mode=['casual','normal','expert'].includes(api.difficulty)?api.difficulty:'normal';this.diff=['casual','normal','expert'].indexOf(this.mode);
  this.selecting=!this.scenario&&!this.league&&!this.practice;this.art=image(g,key);this.scene=image(g,'scene-'+key);this.sprites={};this.fx=[];this.visualR=rng(917+key.length*381);this.freeSeed=this.league?this.league.seed>>>0:this.practice?this.practice.seed:Math.floor(Math.random()*0xffffffff);
 }
 loadSprites(...ids){for(const id of ids)this.sprites[id]=image(g,'sprite-'+id)}
 sprite(c,id,x,y,w,h){const im=this.sprites[id];if(!im||!im.complete||!im.naturalWidth||!im.naturalHeight)return false;let r=Math.min(w/im.naturalWidth,h/im.naturalHeight);c.drawImage(im,x-im.naturalWidth*r/2,y-im.naturalHeight*r/2,im.naturalWidth*r,im.naturalHeight*r);return true}
 boot(){this.prepare(this.level)}
 prepare(i){this.level=i;this.challenge=this.def.world.stages[i];this.goal=this.scenario?.goal||this.challenge[1];this.random=rng((this.scenario?17237+this.id.length*127:this.freeSeed)+i*10309);this.done=false;this.time=0;this.score=0;this.fx=[];this.keys={};this.message='';this.messageTime=0;this.masteryAudit={rejected:0,revisions:0};this.focus=0;this.focusUses=0;this.focusProgress=0;this.precisionHits=0;this.scene=image(g,'scene-'+this.id+(this.id==='sling'?'-swing-'+(i<2?'a':i<4?'b':i===4?'c':'d'):((this.id==='crane'&&i>=2)||(this.id==='photo'&&i>=3))?(i>=4?'-skill-b':'-skill-a'):i>=3&&['auction','clockwork','dockyard','flood','echo'].includes(this.id)?'-synergy':i>=2&&['thread','moonstone','leafglider','sparkfest','archery','shield','curl','lander','prism','post','mine','coral','cargo','lantern','echo','inn','aqueduct','museum','market'].includes(this.id)?'-mastery':''));this.setup(i)}
 feedback(s,type='move'){if(type==='hit'&&this.masteryAudit)this.masteryAudit.rejected++;this.message=s;this.messageTime=2.7;this.api.sfx?.(type)}
 revise(){this.masteryAudit.revisions++}
 // Precision is a real, independent run counter. Two precise events fund one
 // optional assist; neither score nor the normal win condition is changed.
 precision(){this.precisionHits++;if(this.level<2)return false;this.focusProgress++;if(this.focusProgress>=2){this.focusProgress=0;const before=this.focus;this.focus=Math.min(2,this.focus+1);return this.focus>before}return false}
 spendFocus(){if(this.level<2||this.done||this.focus<=0)return false;this.focus--;this.focusUses++;return true}
 burst(x,y,color=this.accent,n=14){if(this.api.reducedMotion)return;for(let i=0;i<n;i++){let a=this.visualR()*TAU,v=25+this.visualR()*118,t=.35+this.visualR()*.5;this.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t,max:t,color,r:1+this.visualR()*3})}if(this.fx.length>140)this.fx.splice(0,this.fx.length-140)}
 animate(dt){for(const p of this.fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=48*dt;p.t-=dt}this.fx=this.fx.filter(p=>p.t>0)}
 fxDraw(c){for(const p of this.fx){c.globalAlpha=clamp(p.t/p.max,0,1);dot(c,p.x,p.y,p.r,p.color)}c.globalAlpha=1}
 finish(ok,progress,bonus,stats,reason='目标尚未完成'){
  if(this.done)return;this.done=true;this.keys={};this.score=Math.round(ok?this.goal+clamp(bonus,0,1000):clamp(progress,0,.99)*Math.max(0,this.goal-1)*.76);
  this.api.sfx?.(ok?'win':'hit');
  this.api.end(this.score,ok?'远方有光！':'旅程暂歇',ok?'已完成本幕玩法目标。':reason,[['挑战',this.challenge[0]],['有效操作时间',this.time.toFixed(1)+' 秒'],...(!this.scenario&&!this.league?[['布局编号',this.freeSeed]]:[]),...stats],{campaignQualified:!!ok,reason:ok?'':reason});
 }
 hud(){return this.selecting?[stat('章节',this.level+1+'/6'),stat('目标',this.goal),stat('难度',['轻松','标准','专家'][this.diff])]:this.stats()}
 control(){return this.selecting?btn('prev','‹ 上一章')+btn('next','下一章 ›')+btn('newseed','换布局')+btn('begin','启程',true):this.controls()}
 action(a){if(this.done)return;if(this.selecting){if(a==='prev')this.prepare((this.level+5)%6);else if(a==='next')this.prepare((this.level+1)%6);else if(a==='newseed'){this.freeSeed=(this.freeSeed+0x9e3779b9)>>>0;this.prepare(this.level)}else if(a==='begin'){this.selecting=false;this.feedback('启程 · '+this.challenge[0],'start')}return}this.command(a)}
 pointer(type,x,y,id){if(this.done)return;if(this.selecting){if(type==='down'){if(y>=158&&y<508&&x>=18&&x<462){let row=Math.floor((y-158)/117),col=x>=240?1:0;if(row<3)this.prepare(row*2+col)}else if(y>=535&&y<=597)this.action('begin')}return}this.touch(type,x,y,id)}
 key(k,down){if(this.done)return;if(this.selecting){if(!down)return;if(k==='ArrowLeft'||k==='ArrowUp')this.action('prev');if(k==='ArrowRight'||k==='ArrowDown')this.action('next');if(k==='Enter'||k===' ')this.action('begin');return}this.input(k,down)}
 update(dt){if(this.done||this.selecting||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.1);this.time+=dt;this.messageTime=Math.max(this.messageTime-dt,0);this.tick(dt);this.animate(dt)}
 draw(c){gradient(c,'#0d1627','#273347');cover(c,this.scene,this.meta.edition>=10?.82:.59);if(this.selecting){this.picker(c);return}this.paint(c);this.fxDraw(c);this.header(c);this.footer(c)}
 picker(c){
  cover(c,this.art,.65);rect(c,12,11,456,658,21,'#101d2bd6','#788da47a');txt(c,this.meta.title,28,42,26,this.accent);txt(c,this.meta.en,29,69,12,'#a4b8c9','left',700);wrap(c,this.meta.desc,29,102,422,16,'#d7e9f0',23,2);txt(c,'选择任意一幕自由挑战',28,140,13,'#9fb3c7');
  this.def.world.stages.forEach((s,i)=>{let x=22+(i%2)*220,y=158+Math.floor(i/2)*117,sel=i===this.level;rect(c,x,y,216,108,13,sel?'#344d65':'#19293b',sel?this.accent:'#5a6c8570',sel?2:1);txt(c,String(i+1).padStart(2,'0'),x+12,y+20,12,this.accent);txt(c,s[0],x+43,y+20,17,'#f0f6fc');wrap(c,s[2],x+12,y+47,194,14,'#c7d9e8',19,2);txt(c,'目标 '+s[1]+' 分',x+12,y+91,12,sel?this.accent:'#8fa4b8')});
  rect(c,24,535,432,60,13,this.accent);txt(c,'开始 · '+this.challenge[0],240,565,20,'#142539','center',800);txt(c,'布局 '+this.freeSeed+' · 可点换布局练习',240,627,13,'#c7d8e1','center')
 }
 header(c){rect(c,12,10,456,66,15,'#101c2df2',this.accent+'68');txt(c,this.meta.title,25,30,20,this.accent);txt(c,this.challenge[0],25,56,13,'#b0c5d5');txt(c,'目标 '+this.goal,453,30,15,'#f2f8ff','right');txt(c,['轻松','标准','专家'][this.diff],453,55,12,'#a9bdcf','right')}
 footer(c){rect(c,12,614,456,54,12,'#101e2df2','#6f83984d');wrap(c,this.messageTime>0?this.message:this.help,23,632,434,14,this.messageTime>0?this.accent:'#c7d9e4',19,2)}
 // Subclasses implement the gameplay hooks. Every hook is called only while active.
 setup(){} stats(){return []} controls(){return ''} command(){} touch(){} input(){} tick(){} paint(){} 
}
g.Frontier={W,H,TAU,clamp,dist,rng,rect,dot,line,poly,txt,wrap,bar,gradient,cover,btn,stat,glyph,hex,Game};
g.ArcadeNew=g.ArcadeNew||{};
})(typeof window==='undefined'?globalThis:window);

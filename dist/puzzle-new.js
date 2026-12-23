(function(global){
'use strict';
const W=480,H=680,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const difficultyOf=api=>['casual','normal','expert'].includes(api&&api.difficulty)?api.difficulty:'normal';
const difficultyLabel=d=>({casual:'悠闲',normal:'标准',expert:'专家'}[d]);
// Local records for each individual world/song and difficulty, independent of the global score.
const loadRecords=key=>{try{let d=JSON.parse(global.localStorage.getItem('odyssey-'+key+'-records-v1')||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch(e){return {}}};
const saveRecords=(key,records)=>{try{global.localStorage.setItem('odyssey-'+key+'-records-v1',JSON.stringify(records))}catch(e){}};

const rgba=(hex,a)=>{let n=parseInt(hex.slice(1),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+clamp(a,0,1)+')'};
function rr(ctx,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function box(ctx,x,y,w,h,r,fill,stroke=null,lw=1){rr(ctx,x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
function poly(ctx,pts,fill,stroke=null,lw=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
function text(ctx,s,x,y,size=16,color='#fff',align='left',bold=false){ctx.fillStyle=color;ctx.font=(bold?'700 ':'500 ')+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(s),x,y)}
function circle(ctx,x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function line(ctx,x1,y1,x2,y2,color,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
const GEMS=[
 ['','#5bc7ff','#254b8c','#bfeeff'],['雾晶','#49e1cb','#176f91','#b6ffef'],['萤晶','#77e285','#277149','#d6ffd0'],['焰晶','#ffb35e','#b35a45','#fff0a5'],['暮晶','#c28cff','#7246ad','#f6d9ff'],['星晶','#74b7ff','#344dca','#d7e8ff'],['曜晶','#ffd66c','#925a31','#fff9c9'],['虹晶','#ff86c1','#8542a5','#ffe9fb'],['幻灵','#9cf9ff','#534ec4','#faffff']
];
function gemInfo(t){return GEMS[Math.min(t,8)]||GEMS[1]}
function gem(ctx,x,y,t,size=28,alpha=1){let info=gemInfo(t),[name,col,dark,hi]=info;ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.translate(x,y);let d=size,pts=[[0,-d],[d*.78,-d*.43],[d*.85,d*.43],[0,d],[-d*.85,d*.43],[-d*.78,-d*.43]],center=[0,-d*.08];let glow=ctx.createRadialGradient(0,0,0,0,0,d*1.52);glow.addColorStop(0,rgba(col,.34));glow.addColorStop(1,rgba(col,0));circle(ctx,0,0,d*1.52,glow);
 ctx.shadowBlur=10;ctx.shadowColor=col;
 poly(ctx,pts,dark,rgba(hi,.82),1.4);ctx.shadowBlur=0;
 poly(ctx,[pts[0],pts[1],center,pts[5]],hi);poly(ctx,[pts[1],pts[2],center],col);poly(ctx,[pts[2],pts[3],center],rgba(dark,.95));poly(ctx,[pts[3],pts[4],center],col);poly(ctx,[pts[4],pts[5],center],rgba(col,.86));poly(ctx,[pts[0],center,pts[5]],rgba('#ffffff',.26));line(ctx,pts[0][0],pts[0][1],center[0],center[1],rgba('#ffffff',.72),1.2);line(ctx,center[0],center[1],pts[3][0],pts[3][1],rgba('#ffffff',.35),1);
 circle(ctx,-d*.42,-d*.42,Math.max(1.4,d*.055),'#fff');text(ctx,t,0,d*.05,Math.max(11,d*.48),'#0b1e42','center',true);ctx.restore()
}
const WORLDS=[
 {name:'晨露工坊',desc:'五格基础 · 金色刻纹增益',n:5,rocks:[[2,4,1]],runes:3,mult:1,goal:240,base:'#73e8d6'},
 {name:'契约集市',desc:'双晶订单 · 交付额外赏金',n:5,rocks:[],runes:4,mult:1.38,pairs:true,goal:600,base:'#f5cc8a'},
 {name:'霜封矿井',desc:'裂冰矿石 · 合成震碎相邻冰岩',n:5,rocks:[[0,4,1],[1,0,1],[2,2,2],[3,4,1],[4,0,2]],runes:2,mult:1.08,goal:800,base:'#a5d6ff'},
 {name:'六芒幻阵',desc:'六格广场 · 大型连锁和刻纹',n:6,rocks:[[1,4,1],[4,1,1]],runes:7,mult:1.15,goal:1200,base:'#d6b4ff'},
 {name:'风暴熔炉',desc:'每 7 步结晶风暴 · 金光共振',n:5,rocks:[[0,4,1],[4,0,1]],runes:5,mult:1.2,storm:7,goal:1000,base:'#ffb18e'},
 {name:'龙晶圣庭',desc:'六格远古阵 · 双晶委托与风暴',n:6,rocks:[[1,4,2],[2,2,2],[3,4,1],[4,1,2],[5,5,1]],runes:6,mult:1.30,pairs:true,storm:10,goal:1800,base:'#f6df93'}
];
const TECHS=[
 {name:'商会徽印',desc:'每级订单赏金 +20%，获得更多符尘。',col:'#f6cf87'},
 {name:'星火仪式',desc:'每级合成充能 +7%；二级共振清除行列。',col:'#a9eafd'},
 {name:'匠心工艺',desc:'每升一级补充锤击与换晶；合成定期补锤。',col:'#d8b0ff'}
];
class Crystal{
 constructor(api){
  this.api=api;this.difficulty=difficultyOf(api);this.scenario=api&&api.scenario;let s=Number(this.scenario&&this.scenario.stage);this.campaign=Number.isInteger(s)&&s>=1&&s<=6;this.selecting=!this.campaign;this.techOpen=false;this.records=loadRecords('crystal');this.stars=Array.from({length:54},()=>[rnd(0,W),rnd(0,H),rnd(.5,1.6),rnd(0,Math.PI*2)]);this.setup(this.campaign?s-1:0);
 }
 setup(idx){
  this.quickRng=this.scenario?.quickPlay?this.scenario.seed>>>0:null;this.worldIndex=clamp(idx,0,WORLDS.length-1);this.world=WORLDS[this.worldIndex];this.n=this.world.n;this.cell=420/this.n;this.board=Array(this.n*this.n).fill(0);this.rocks={};this.runestones={};this.score=0;this.stage=1;this.turns=0;this.merges=0;this.maxTier=1;this.bestChain=0;this.chain=0;
  this.tools=this.difficulty==='casual'?{swap:3,hammer:3,undo:2}:this.difficulty==='expert'?{swap:1,hammer:1,undo:1}:{swap:2,hammer:2,undo:1};this.orders=0;this.contractTier=this.difficulty==='expert'?3:2;this.contractQty=this.world.pairs?2:1;this.energy=0;this.resonances=0;this.mode='place';this.active=Math.floor(this.board.length/2);this.t=0;this.flash=0;this.banner='';this.bannerT=0;this.parts=[];this.rings=[];this.floats=[];this.dead=0;this.ended=false;this.snapshot=null;this.dust=2;this.tech=[0,0,0];this.rocksCleared=0;this.runeHits=0;this.storms=0;this.goalReached=false;
  for(let [r,c,v] of this.world.rocks){let i=r*this.n+c;this.rocks[i]=Math.max(1,v+(this.difficulty==='expert'&&v>1?1:0));this.board[i]=-1}
  let seeds=[[1,1,1],[1,2,1],[this.n-2,1,2],[this.n-1,1,2],[this.n-2,this.n-2,1]];
  if(this.n===6){seeds.push([0,1,2],[0,2,2],[4,3,3],[2,0,1],[3,0,1])}else if(this.difficulty==='casual')seeds.pop();
  if(this.difficulty==='expert')seeds.push([0,3,3],[2,1,2],[this.n-1,this.n-2,1]);
  for(let [r,c,v] of seeds){let i=r*this.n+c;if(this.board[i]!==-1)this.board[i]=v}
  // Fixed rune sites create recognizable maps; the player's choice of merge landing cell matters.
  let preferred=[[0,0],[1,3],[2,3],[this.n-2,0],[this.n-1,this.n-2],[this.n-1,this.n-1],[0,this.n-1],[2,1],[3,2],[0,2]];
  for(let [r,c] of preferred){let i=r*this.n+c;if(this.board[i]===-1||i in this.runestones)continue;let j=Object.keys(this.runestones).length;if(j>=this.world.runes)break;this.runestones[i]=['gold','charge','dust'][j%3]}
  this.maxTier=Math.max(...this.board);this.queue=[1,2,this.nextGem()];this.stageTarget=this.difficulty==='casual'?200:this.difficulty==='expert'?320:240;
 }
 pick(i){if(!this.selecting)return;this.setup((i+WORLDS.length)%WORLDS.length);this.api.sfx('move')}
 startWorld(){if(!this.selecting)return;this.selecting=false;this.api.sfx('start');this.api.toast('开启 '+this.world.name)}
 roll(){if(this.quickRng===null)return Math.random();this.quickRng=(Math.imul(this.quickRng,1664525)+1013904223)>>>0;return this.quickRng/4294967296}
 nextGem(){let u=this.roll(),s=this.stage;let a=this.difficulty==='casual'?.64:this.difficulty==='expert'?.38:.52,b=this.difficulty==='casual'?.94:this.difficulty==='expert'?.76:.86;return u<a?1:u<b?2:u<.975?3:Math.min(5,2+Math.floor(s/2))}
 contractCount(){return this.board.filter(v=>v===this.contractTier).length}
 canDeliver(){return this.contractCount()>=this.contractQty}
 canResonate(){return this.energy>=100&&this.board.some(v=>v>0&&v<=2||v===-1)}
 canSave(){return this.tools.hammer>0||this.tools.undo>0&&!!this.snapshot||this.canDeliver()||this.canResonate()}
 nextContract(){let tiers=[2,2,3,2,3,3,4,3,4,5];return Math.min(6,tiers[this.orders%tiers.length]+Math.floor(this.orders/tiers.length)+(this.difficulty==='expert'?1:0))}
 techCost(i){return 3+2*this.tech[i]}
 buyTech(i){if(!Number.isInteger(i)||i<0||i>2)return;if(this.tech[i]===3||this.dust<this.techCost(i)){this.api.toast(this.tech[i]===3?'已达最高等级':'符尘不足，合成与订单可收集');return}this.dust-=this.techCost(i);this.tech[i]++;this.snapshot=null;if(i===2){this.tools.hammer=Math.min(6,this.tools.hammer+2);this.tools.swap=Math.min(6,this.tools.swap+1)}if(i===1)this.energy=Math.min(100,this.energy+25);this.banner=TECHS[i].name+' Lv.'+this.tech[i]+' 已锻造';this.bannerT=2;this.flash=.8;this.api.sfx('win');this.techOpen=false;this.advance()}
 advance(){
  while(this.score>=this.stageTarget){this.stage++;this.stageTarget+=Math.round((220*this.stage+160)*(this.difficulty==='casual'?.86:this.difficulty==='expert'?1.20:1));this.tools.swap=Math.min(6,this.tools.swap+1);this.tools.hammer=Math.min(6,this.tools.hammer+1);this.dust++;this.banner='阶段 '+this.stage+' · 工具与符尘补充';this.bannerT=1.8;this.flash=.8;this.api.sfx('win')}
  if(this.campaign&&!this.goalReached&&this.score>=Number(this.scenario.goal||this.world.goal)){this.goalReached=true;this.api.toast('远征目标达成，可结算或继续冲分');this.banner='远征达成 · 可结算解锁下一站';this.bannerT=3;}
  if(this.board.every(Boolean)){if(this.canSave()){this.dead=0;this.banner='晶格已满！订单或工具可挽救';this.bannerT=3;this.api.toast('晶格已满，提交订单或使用工具')}else if(this.dead<=0)this.dead=.9}else this.dead=0
 }
 deliver(){if(!this.canDeliver()){this.api.toast('订单需要 '+this.contractQty+' 枚 Lv.'+this.contractTier+' 晶体');return}this.snapshotNow();let tier=this.contractTier,qty=this.contractQty;for(let j=0;j<qty;j++){let i=this.board.indexOf(tier);this.board[i]=0;this.burst(i,gemInfo(tier)[1],25)}this.orders++;let gain=Math.round((55+35*tier+Math.min(6,this.orders)*12)*qty*this.world.mult*(1+this.tech[0]*.2));this.score+=gain;this.dust+=qty+1+this.tech[0];this.tools.hammer=Math.min(6,this.tools.hammer+1);if(this.orders%3===0)this.tools.undo=Math.min(4,this.tools.undo+1);this.energy=Math.min(100,this.energy+20+5*this.tech[0]);this.contractTier=this.nextContract();this.contractQty=this.world.pairs?(this.orders%3===0?2:1):(this.orders>=3&&this.orders%4===2?2:1);this.mode='place';this.banner='委托交付 · +'+gain+' 晶能 / 符尘';this.bannerT=1.8;this.api.sfx('bank');this.advance()}
 breakRock(i,power=1){if(this.board[i]!==-1)return;this.rocks[i]-=power;if(this.rocks[i]>0){this.burst(i,'#a6d7f7',8);return}delete this.rocks[i];this.board[i]=0;this.rocksCleared++;this.dust++;this.score+=46;this.burst(i,'#bfeaff',24);this.rings.push({i,t:0,c:'#aadfff'});this.api.sfx('collect')}
 resonate(i){if(this.energy<100){this.mode='place';return}let row=Math.floor(i/this.n),col=i%this.n,slots=[];for(let k=0;k<this.board.length;k++)if((Math.floor(k/this.n)===row||this.tech[1]>=2&&k%this.n===col)&&(this.board[k]===-1||this.board[k]>0&&this.board[k]<=2))slots.push(k);if(!slots.length){this.api.toast('选其他行，净化 1—2 阶晶体与冰岩');return}this.snapshotNow();this.energy=0;this.resonances++;let cleared=0;for(let k of slots){if(this.board[k]===-1){this.breakRock(k,2);if(!this.board[k])cleared++}else{this.burst(k,'#d4e7ff',12);this.board[k]=0;cleared++;this.score+=18}}this.dust++;this.mode='place';this.banner='共振净化 · 清除 '+cleared+' 格';this.bannerT=1.8;this.api.sfx('boost');this.advance()}
 hud(){return [{label:'工坊阶段',value:this.stage,color:'#bc9dff'},{label:'晶能',value:this.score,pct:Math.min(1,this.score/(this.campaign?Number(this.scenario.goal||this.world.goal):this.stageTarget)),color:'#72ead7'},{label:'符尘 / 晶阶',value:this.dust+' · Lv.'+this.maxTier,color:'#f5d49a'},{label:'剩余格',value:this.board.filter(x=>!x).length+'/'+this.board.length,color:'#f6dfa5'}]}
 control(){let b=(a,label,sel=false,dim=false)=>'<button class="ctrl'+(sel?' selected':'')+'" style="padding:8px 3px;min-width:0;font-size:12px;'+(dim?'opacity:.6':'')+'" data-action="'+a+'">'+label+'</button>';if(this.selecting)return b('prev','上一图')+b('next','下一图')+b('begin','开工',true);if(this.techOpen)return TECHS.map((t,i)=>b('tech'+i,t.name,this.tech[i]>0,this.tech[i]>=3||this.dust<this.techCost(i))).join('')+b('tech','返回');return b('swap','换晶',false,!this.tools.swap)+b('hammer','锤击',this.mode==='hammer',!this.tools.hammer)+b('undo','撤销',false,!this.tools.undo)+b('order','订单',this.canDeliver(),!this.canDeliver())+b('resonate','共振',this.mode==='resonate',this.energy<100)+b('tech','工艺')+b('finish','结算')}
 action(name){if(this.ended)return;
  if(this.selecting){if(name==='prev')this.pick(this.worldIndex-1);if(name==='next')this.pick(this.worldIndex+1);if(name==='begin')this.startWorld();return}
  if(name==='tech'){this.techOpen=!this.techOpen;this.mode='place';this.api.sfx('turn');return}
  if(this.techOpen){if(/^tech[0-2]$/.test(name))this.buyTech(+name.slice(-1));return}
  if(name==='order'){this.deliver();return}
  if(name==='resonate'){if(this.energy<100){this.api.toast('合成晶体积蓄共振 '+this.energy+'%');return}this.mode=this.mode==='resonate'?'place':'resonate';this.api.toast(this.mode==='resonate'?'点击晶格：净化低阶晶体与冰岩':'已取消共振');this.api.sfx('turn');return}
  if(name==='swap'){if(this.tools.swap<=0){this.api.toast('换晶次数用完');return}if(this.dead>0){this.api.toast('晶格已满，使用锤击或撤销');return}this.snapshotNow();this.tools.swap--;this.queue.push(this.nextGem());this.queue.shift();this.mode='place';this.banner='晶体已更换';this.bannerT=1.2;this.api.sfx('turn')}
  if(name==='hammer'){if(!this.tools.hammer){this.api.toast('锤击次数用完');return}this.mode=this.mode==='hammer'?'place':'hammer';this.api.toast(this.mode==='hammer'?'点击已放置晶体或冰岩进行碎晶':'已取消锤击');this.api.sfx('turn')}
  if(name==='undo'){if(!this.tools.undo){this.api.toast('撤销次数用完');return}if(!this.snapshot){this.api.toast('没有可撤销的放置');return}let a=this.snapshot,undo=this.tools.undo;Object.assign(this,a);this.tools.undo=Math.max(0,Math.min(undo,a.tools.undo)-1);this.snapshot=null;this.mode='place';this.dead=0;this.rings=[];this.parts=[];this.floats=[];this.banner='晶格回溯';this.bannerT=1.4;this.api.sfx('turn')}
  if(name==='finish')this.finish()
 }
 pointer(type,x,y){if(this.selecting){if(type!=='down')return;if(y>=201&&y<477&&x>=42&&x<=438){let row=Math.floor((y-201)/92),col=x<240?0:1;this.pick(row*2+col)}else if(y>=490&&y<=554)this.startWorld();return}
 if(this.techOpen){if(type!=='down')return;if(x>=50&&x<=430&&y>=220&&y<454)this.buyTech(Math.floor((y-220)/78));else if(y>=478&&y<=535)this.action('tech');return}
 let i=this.index(x,y);if(type==='move'){if(i>=0)this.active=i;return}if(type!=='down'||this.ended)return;if(i>=0){this.active=i;this.use(i);return}
 if(y>=17&&y<=47&&x>=290){this.action('tech');return}if(y>=48&&y<=76&&x>=308){this.action('order');return}
 if(y>607&&y<675){let j=clamp(Math.floor((x-20)/111),0,3);if(j===0)this.action('swap');else if(j===1)this.action('hammer');else if(j===2)this.action('undo');else this.action('resonate')}
 }
 key(k,d){if(!d||this.ended)return;if(this.selecting){if(k==='ArrowLeft'||k==='ArrowUp')this.pick(this.worldIndex-1);if(k==='ArrowRight'||k==='ArrowDown')this.pick(this.worldIndex+1);if(k===' '||k==='Enter')this.startWorld();return}if(k==='6'){this.action('tech');return}if(this.techOpen){if(['1','2','3'].includes(k))this.buyTech(+k-1);if(k==='Escape')this.action('tech');return}let x=this.active%this.n,y=Math.floor(this.active/this.n);if(k==='ArrowLeft')x=Math.max(0,x-1);if(k==='ArrowRight')x=Math.min(this.n-1,x+1);if(k==='ArrowUp')y=Math.max(0,y-1);if(k==='ArrowDown')y=Math.min(this.n-1,y+1);this.active=y*this.n+x;if(k===' '||k==='Enter')this.use(this.active);if(k==='1')this.action('swap');if(k==='2')this.action('hammer');if(k==='3')this.action('undo');if(k==='4')this.action('order');if(k==='5')this.action('resonate')}
 index(x,y){let col=Math.floor((x-28)/this.cell),row=Math.floor((y-122)/this.cell);return col>=0&&col<this.n&&row>=0&&row<this.n?row*this.n+col:-1}
 pos(i){return [28+this.cell/2+(i%this.n)*this.cell,122+this.cell/2+Math.floor(i/this.n)*this.cell]}
 neighbors(i){const x=i%this.n,y=Math.floor(i/this.n),out=[];if(x)out.push(i-1);if(x<this.n-1)out.push(i+1);if(y)out.push(i-this.n);if(y<this.n-1)out.push(i+this.n);return out}
 group(i){let t=this.board[i];if(t<=0)return [];let seen=new Set([i]),q=[i];for(let j=0;j<q.length;j++)for(let k of this.neighbors(q[j]))if(this.board[k]===t&&!seen.has(k)){seen.add(k);q.push(k)}return q}
 snapshotNow(){this.snapshot={board:this.board.slice(),rocks:{...this.rocks},runestones:{...this.runestones},queue:this.queue.slice(),score:this.score,stage:this.stage,stageTarget:this.stageTarget,turns:this.turns,merges:this.merges,maxTier:this.maxTier,bestChain:this.bestChain,chain:this.chain,orders:this.orders,contractTier:this.contractTier,contractQty:this.contractQty,energy:this.energy,resonances:this.resonances,dust:this.dust,tech:[...this.tech],rocksCleared:this.rocksCleared,runeHits:this.runeHits,storms:this.storms,goalReached:this.goalReached,tools:{...this.tools}}}
 triggerStorm(i){if(!this.world.storm||this.turns%this.world.storm!==0)return;let empty=this.board.map((v,k)=>!v&&!(k in this.runestones)?k:-1).filter(k=>k!==-1);if(empty.length<=2)return;let k=empty[Math.floor(this.roll()*empty.length)];this.board[k]=-1;this.rocks[k]=this.difficulty==='expert'?2:1;this.storms++;this.rings.push({i:k,t:0,c:'#e6adff'});this.api.toast('结晶风暴：熔炉中凝成冰岩！');if(this.bannerT<.5){this.banner='风暴降临 · 邻接合成可碎岩';this.bannerT=2}}
 use(i){if(!Number.isInteger(i)||i<0||i>=this.board.length||this.selecting||this.techOpen||this.ended)return;
  if(this.mode==='resonate'){this.resonate(i);return}
  if(this.mode==='hammer'){if(!this.board[i]){this.api.toast('这里没有晶体');return}if(this.tools.hammer<=0){this.mode='place';return}this.snapshotNow();let t=this.board[i];this.tools.hammer--;if(t<0)this.breakRock(i,2);else{this.board[i]=0;this.burst(i,gemInfo(t)[1],18)}this.mode='place';this.dead=0;this.api.sfx('hit');this.banner='碎晶成功';this.bannerT=1.1;this.advance();return}
  if(this.board[i]){this.api.toast(this.board[i]===-1?'冰岩：锤击或邻接合成可碎除':'请选择空白晶格');return}
  this.snapshotNow();let t=this.queue.shift();this.queue.push(this.nextGem());this.board[i]=t;this.turns++;this.score+=3*t;this.maxTier=Math.max(this.maxTier,t);this.chain=0;this.api.sfx('move');this.rings.push({i,t:0,c:gemInfo(t)[1]});
  while(this.board[i]>0&&this.board[i]<8){
   let g=this.group(i);if(g.length<3)break;
   let v=this.board[i];this.chain++;this.merges++;this.dust+=1+(g.length>=5?1:0);let rockHits=new Set();for(let k of g){for(let r of this.neighbors(k))if(this.board[r]===-1)rockHits.add(r);if(k!==i)this.board[k]=0;this.burst(k,gemInfo(v)[1],9)}
   this.board[i]=v+1;this.maxTier=Math.max(this.maxTier,v+1);
   let gain=Math.round(18*v*g.length*this.chain*(this.runestones[i]==='gold'?1.5:1));if(this.runestones[i]){this.runeHits++;if(this.runestones[i]==='charge')this.energy=Math.min(100,this.energy+24);if(this.runestones[i]==='dust')this.dust+=2;this.rings.push({i,t:0,c:this.runestones[i]==='gold'?'#ffe28e':this.runestones[i]==='charge'?'#a4eaff':'#f0bcff'})}
   this.score+=gain;for(let k of rockHits)this.breakRock(k,1);let p=this.pos(i);this.floats.push({x:p[0],y:p[1]-12,txt:'+'+gain,t:0,c:gemInfo(v+1)[3]});this.rings.push({i,t:0,c:gemInfo(v+1)[1]});if(this.tech[2]&&this.merges%(6-this.tech[2])===0)this.tools.hammer=Math.min(6,this.tools.hammer+1);
   this.api.sfx(this.chain>1?'win':'collect');
  }
  if(this.board[i]===8){let g=this.group(i);if(g.length>=3){let gain=1200+g.length*160;for(let k of g){this.board[k]=0;this.burst(k,'#fff3a5',18)}this.score+=gain;this.chain++;this.merges++;this.dust+=4;this.api.sfx('win');let p=this.pos(i);this.floats.push({x:p[0],y:p[1],txt:'大爆发 +'+gain,t:0,c:'#fff3a5'})}}
  this.bestChain=Math.max(this.bestChain,this.chain);
  if(this.chain)this.energy=Math.min(100,this.energy+this.chain*((this.difficulty==='casual'?38:this.difficulty==='expert'?19:27)+7*this.tech[1]));
  if(this.chain){this.banner=this.chain>1?'连锁升阶 ×'+this.chain:'成功炼成 '+gemInfo(this.maxTier)[0]+(this.runestones[i]?' · 刻纹发动':'');this.bannerT=1.45}
  this.triggerStorm(i);this.advance()
 }
 burst(i,c,n){let [x,y]=this.pos(i);for(let j=0;j<n;j++){if(this.parts.length>170)break;let a=rnd(0,6.283),v=rnd(18,138);this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:rnd(.24,.7),c,s:rnd(1.5,4.5)})}}
 finish(){if(this.ended||this.selecting)return;this.ended=true;let key=this.worldIndex+':'+this.difficulty,prev=this.records[key]||{score:0,tier:0,clears:0};this.records[key]={score:Math.max(Number(prev.score)||0,this.score),tier:Math.max(Number(prev.tier)||0,this.maxTier),clears:(Number(prev.clears)||0)+1};saveRecords('crystal',this.records);this.api.end(this.score,this.world.name+' · 工坊结算',this.maxTier>=6?'你已炼成稀有晶体，收获颇丰！':'研究刻纹与工艺升级，完成委托并创造更长连锁。',[['合成次数',this.merges],['最高晶阶','Lv.'+this.maxTier],['最长连锁',this.bestChain],['完成订单',this.orders],['冰岩破除',this.rocksCleared],['刻纹发动',this.runeHits],['工艺等级',this.tech.reduce((a,b)=>a+b,0)],['共振次数',this.resonances]])}
 update(dt){if(this.ended)return;dt=clamp(dt,0,.1);this.t+=dt;this.flash=Math.max(0,this.flash-dt);this.bannerT=Math.max(0,this.bannerT-dt);for(let p of this.parts){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=140*dt;p.vx*=.97}this.parts=this.parts.filter(p=>p.t<p.life);for(let r of this.rings)r.t+=dt;this.rings=this.rings.filter(r=>r.t<.55);for(let f of this.floats)f.t+=dt;this.floats=this.floats.filter(f=>f.t<1.1);
  if(this.selecting||this.techOpen)return;if(this.dead>0){this.dead-=dt;if(this.dead<=0)this.finish()}
  else if(this.board.every(Boolean)&&!this.canSave()){this.dead=.9}
 }
 draw(ctx){
  let bg=ctx.createLinearGradient(0,0,480,680);bg.addColorStop(0,'#151338');bg.addColorStop(.53,'#0c1530');bg.addColorStop(1,'#081c2a');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  let light=ctx.createRadialGradient(240,245,0,240,245,370);light.addColorStop(0,rgba(this.world.base,.15));light.addColorStop(1,rgba(this.world.base,0));ctx.fillStyle=light;ctx.fillRect(0,0,480,680);
  this.stars.forEach(([x,y,r,p])=>circle(ctx,x,y,r,'rgba(167,216,255,'+(.12+.18*(.5+.5*Math.sin(this.t*1.3+p)))+')'));
  box(ctx,20,17,440,87,16,'rgba(28,35,70,.85)','#5e5d9a');
  text(ctx,this.world.name,35,37,21,this.world.base,'left',true);box(ctx,302,23,142,26,8,'#31435b','#8390b2');text(ctx,'工艺 · 符尘 '+this.dust,373,36,13,'#f8e3b2','center',true);
  text(ctx,'订单 Lv.'+this.contractTier+' ×'+this.contractQty+' · '+this.contractCount()+'/'+this.contractQty,35,62,14,'#e7d3a7');box(ctx,308,49,136,26,8,this.canDeliver()?'#527c78':'#29395b',this.canDeliver()?'#a3f7d7':'#556588');text(ctx,this.canDeliver()?'提交订单':'暂缺晶体',376,62,13,this.canDeliver()?'#e9fff5':'#b3bfd8','center',true);
  box(ctx,35,81,410,7,4,'#343151');box(ctx,35,81,410*clamp(this.score/(this.campaign?Number(this.scenario.goal||this.world.goal):this.stageTarget),0,1),7,4,this.world.base);
  text(ctx,'✦ 合成 +50%    ϟ 共振 +24    ◇ 符尘 +2',240,98,11,'#c1d0ec','center');
  box(ctx,20,114,440,435,20,'#111c38','#7775bd',1.6);
  let p=this.cell/2-4;
  for(let i=0;i<this.board.length;i++){let [x,y]=this.pos(i),v=this.board[i],selected=this.active===i,isHammer=this.mode==='hammer';
   let inRow=this.mode==='resonate'&&(Math.floor(i/this.n)===Math.floor(this.active/this.n)||this.tech[1]>=2&&i%this.n===this.active%this.n),isOrder=v===this.contractTier,rune=this.runestones[i],runeCol={gold:'#ffe4a2',charge:'#9aefff',dust:'#efb3ff'}[rune];
   let inner=ctx.createLinearGradient(x-p,y-p,x+p,y+p);inner.addColorStop(0,v?'#26375c':'#1b2544');inner.addColorStop(1,v?'#142346':'#11203b');
   box(ctx,x-p,y-p,p*2,p*2,12,inner,inRow?'#b4c8ff':selected?(isHammer?'#ffc07c':'#91eed8'):(rune?runeCol:isOrder?'#e8c27d':v?'#3b5179':'#2a4260'),inRow||selected||rune||isOrder?2:1);
   if(v>0){gem(ctx,x,y-3,v,p*.68);text(ctx,gemInfo(v)[0],x,y+p-7,10,'#c5d8ed','center')}
   else if(v===-1){poly(ctx,[[x-p*.66,y-p*.4],[x-p*.15,y-p*.74],[x+p*.67,y-p*.32],[x+p*.5,y+p*.55],[x-p*.48,y+p*.61]],'#497590','#b9e5f7',1.5);line(ctx,x-p*.15,y-p*.74,x+p*.13,y,'#b9e7f8',2);line(ctx,x+p*.13,y,x-p*.34,y+p*.34,'#d6e8fa',1.5);text(ctx,'岩 '+this.rocks[i],x,y+1,13,'#eefaff','center',true)}
   else{line(ctx,x-5,y,x+5,y,selected?'#88e4d6':'#345273',1.6);line(ctx,x,y-5,x,y+5,selected?'#88e4d6':'#345273',1.6)}
   if(rune){circle(ctx,x-p+10,y-p+10,8,rgba(runeCol,.18));text(ctx,rune==='gold'?'✦':rune==='charge'?'ϟ':'◇',x-p+10,y-p+10,12,runeCol,'center',true)}
   if(isHammer&&v){line(ctx,x-p*.7,y-p*.7,x-p*.45,y-p*.45,'#ffc285',2);line(ctx,x+p*.7,y+p*.7,x+p*.45,y+p*.45,'#ffc285',2)}
  }
  for(let r of this.rings){let [x,y]=this.pos(r.i);ctx.beginPath();ctx.arc(x,y,14+r.t*91,0,Math.PI*2);ctx.strokeStyle=rgba(r.c,(1-r.t/.55)*.9);ctx.lineWidth=3;ctx.stroke()}
  this.parts.forEach(p=>circle(ctx,p.x,p.y,p.s*(1-p.t/p.life),rgba(p.c,1-p.t/p.life)));
  this.floats.forEach(f=>text(ctx,f.txt,f.x,f.y-55*f.t,18,rgba(f.c,Math.min(1,(1.1-f.t)*3)),'center',true));
  box(ctx,20,556,440,48,12,'#192b48','#4e5889');
  text(ctx,'本次',36,573,12,'#c5cdef');gem(ctx,108,580,this.queue[0],21);text(ctx,gemInfo(this.queue[0])[0],136,581,17,'#fff','left',true);
  line(ctx,230,563,230,596,'#53638c',1);text(ctx,'下一枚',244,580,13,'#aeb9d7');gem(ctx,333,579,this.queue[1],16,.8);gem(ctx,397,579,this.queue[2],16,.55);
  let tools=[['换晶',this.tools.swap+' 次','#8ed7f2'],['锤击',this.tools.hammer+' 次','#ffc078'],['撤销',this.tools.undo+' 次','#c6b2ff'],['共振',this.energy+'%','#8cf0ed']];tools.forEach(([label,n,color],i)=>{let x=20+i*111,sel=i===1&&this.mode==='hammer'||i===3&&this.mode==='resonate';box(ctx,x,616,106,48,12,sel?'#365c65':'#1d2c47',sel?'#b6ffea':i===3&&this.energy>=100?'#8cf0ed':'#455a80',sel?2:1);text(ctx,label,x+10,632,15,color,'left',true);text(ctx,n,x+96,649,13,'#e7e6f6','right');if(i===3){box(ctx,x+10,653,86,5,3,'#40556e');box(ctx,x+10,653,86*this.energy/100,5,3,'#8cf0ed')}});
  if(this.bannerT>0){let alpha=Math.min(1,this.bannerT*2.5);box(ctx,32,108,416,31,11,rgba('#123040',alpha*.95),rgba('#b7f7df',alpha*.55));text(ctx,this.banner,240,124,14,rgba('#e4fff7',alpha),'center',true)}
  if(this.flash>0){ctx.fillStyle='rgba(143,248,205,'+(this.flash*.09)+')';ctx.fillRect(0,0,W,H)}
  if(this.selecting){box(ctx,28,131,424,443,22,'#171f3c','#a4a0d7',1.7);text(ctx,'选一座晶石工坊',240,161,24,'#f2e1ff','center',true);text(ctx,'六张地图 · 订单、冰岩、符尘与工艺',240,183,13,'#b9b5d6','center');WORLDS.forEach((w,i)=>{let x=42+(i%2)*198,y=201+Math.floor(i/2)*92,sel=i===this.worldIndex;box(ctx,x,y,190,82,12,sel?'#354566':'#202b49',sel?w.base:'#53617e',sel?2:1);text(ctx,w.name,x+12,y+18,17,w.base,'left',true);let parts=w.desc.split(' · '),rec=this.records[i+':'+this.difficulty];text(ctx,parts[0]+' · '+(w.n===6?'6×6':'5×5'),x+12,y+40,11,'#d3d9ed');text(ctx,rec?'纪录 '+rec.score+' · Lv.'+rec.tier:(parts[1].length>14?parts[1].slice(0,14):parts[1]),x+12,y+61,11,'#c0c8df');if(sel)text(ctx,'✓',x+173,y+18,13,w.base,'center',true)});box(ctx,42,490,396,64,13,this.world.base);text(ctx,'进入 '+this.world.name,240,523,20,'#14263d','center',true)}
  if(this.techOpen){box(ctx,36,145,408,407,22,'#1b2545','#c6b3fc',1.8);text(ctx,'符尘锻造 · 本局永久',240,178,23,'#f2e1ff','center',true);text(ctx,'剩余符尘 '+this.dust+' · 合成、订单、碎岩可获取',240,202,13,'#bcbfda','center');TECHS.forEach((tech,i)=>{let y=220+i*78,lv=this.tech[i],allowed=lv<3&&this.dust>=this.techCost(i);box(ctx,50,y,380,69,12,allowed?'#3a4562':'#252e4c',allowed?tech.col:'#596585');text(ctx,tech.name+' Lv.'+lv+'/3',65,y+18,17,tech.col,'left',true);text(ctx,lv>=3?'已满级':this.techCost(i)+' 尘',411,y+18,14,allowed?'#ffe9a8':'#b5bfd4','right',true);text(ctx,tech.desc,65,y+46,12,'#d1d9ef')});box(ctx,50,478,380,57,13,'#394465','#7786aa');text(ctx,'返回工坊',240,506,18,'#e1eaff','center',true)}
 }
}

const LANES=['#ff718f','#ffc26c','#77e4d6','#ad9bff'],KEYS=['D','F','J','K'],LABELS=['霞','金','潮','紫'];
// Nine original synthesized arrangements; pitches and patterns are authored here.
const SONGS=[
 {name:'落日序曲',short:'落日',desc:'舒展的夕阳律动',bpms:[106,119,132],mel:[2,6,9,11,7,5,4,9,2,5,10,7,4,6,11,9,0,4,7,12,10,7,5,2],bass:[146.83,130.81,164.81,110],hue:'#ffb593',chord:4,sky:'#5c2d62'},
 {name:'蓝湾回音',short:'蓝湾',desc:'潮汐回声音符 · 二段连击',bpms:[91,102,114],mel:[0,7,9,2,4,7,5,2,0,4,9,7,2,5,11,9,4,2,7,4,0,9,7,2],bass:[130.81,98,110,116.54],hue:'#91e8ee',chord:5,echo:3,swing:true,sky:'#284f76'},
 {name:'星桥双音',short:'星桥',desc:'桥间交错 · 密集双音',bpms:[121,135,147],mel:[7,12,9,14,11,16,9,14,4,11,7,12,9,16,14,11,5,12,10,17,14,12,7,9],bass:[164.81,146.83,123.47,130.81],hue:'#d4b5ff',chord:2,dual:true,sky:'#482d82'},
 {name:'镜像霓虹',short:'霓虹',desc:'反向音轨 · 分段镜像',bpms:[114,129,143],mel:[3,10,6,13,15,8,5,10,6,13,17,10,5,12,8,15,6,10,13,18,13,8,3,10],bass:[155.56,116.54,138.59,103.83],hue:'#ff95d9',chord:4,mirror:true,echo:5,spark:4,sky:'#76265e'},
 {name:'森海热潮',short:'森海',desc:'金色火花 · 热潮延长',bpms:[119,137,151],mel:[5,9,12,14,9,16,12,17,7,12,9,14,17,12,7,19,12,16,21,17,14,9,5,12],bass:[174.61,146.83,196,130.81],hue:'#a8e7ae',chord:3,spark:2,fever:9,feverBonus:1.7,sky:'#245c58'},
 {name:'雾灯圆舞',short:'圆舞',desc:'三拍圆舞 · 摇曳切分',bpms:[112,128,141],mel:[0,3,7,12,7,3,2,5,9,14,9,5,3,7,10,15,10,7,5,8,12,17,12,8],bass:[130.81,116.54,155.56,98],hue:'#f5c8c0',chord:4,meter:3,swing:true,echo:4,bars:[9,9,10],sky:'#685061'},
 {name:'月岛微光',short:'月岛',desc:'慢板细雨 · 回音与金音',bpms:[84,95,108],mel:[4,7,11,9,6,14,11,2,4,9,12,7,2,11,14,9,11,12,16,14,9,4,7,2],bass:[146.83,110,130.81,164.81],hue:'#b7d8ff',chord:5,echo:2,spark:3,sky:'#34477c'},
 {name:'银河急奏',short:'银河',desc:'加速挑战 · 交错镭射',bpms:[132,149,166],mel:[7,15,10,17,12,19,14,21,15,10,17,22,19,14,7,12,9,16,14,22,17,12,9,19],bass:[196,146.83,174.61,130.81],hue:'#fbbf84',chord:2,dual:true,mirror:true,spark:3,sky:'#6c3850'},
 {name:'天穹终演',short:'天穹',desc:'谢幕大曲 · 全机制组合',bpms:[126,148,164],mel:[0,5,12,17,7,14,19,12,16,9,21,14,10,17,22,15,19,12,24,17,21,14,10,7],bass:[130.81,196,155.56,174.61],hue:'#ffdc8b',chord:2,dual:true,mirror:true,echo:2,spark:2,fever:8,feverBonus:1.6,bars:[10,10,12],sky:'#593d75'}
];
const RHYTHM_CAMPAIGN=[0,1,3,2,4,8],RHYTHM_GOALS=[8000,10000,12000,14500,16500,22000];
const RHYTHM_MIN_ACC=[.55,.58,.60,.64,.68,.72],RHYTHM_MIN_HITS=[.65,.68,.70,.74,.78,.82];
const safeRecordNumber=(v,max=1e9)=>Number.isFinite(Number(v))?clamp(Number(v),0,max):0;
const pitch=n=>261.6256*Math.pow(2,n/12);
class Rhythm{
 constructor(api){
  this.api=api;this.difficulty=difficultyOf(api);this.scenario=api&&api.scenario;let stage=Number(this.scenario&&this.scenario.stage);this.campaign=Number.isInteger(stage)&&stage>=1&&stage<=6;this.campaignStage=this.campaign?stage:0;this.goal=this.campaign&&Number.isFinite(Number(this.scenario.goal))&&Number(this.scenario.goal)>0?Math.floor(Number(this.scenario.goal)):RHYTHM_GOALS[stage-1];this.minAcc=this.campaign?RHYTHM_MIN_ACC[stage-1]:0;this.minHits=this.campaign?RHYTHM_MIN_HITS[stage-1]:0;this.song=this.campaign?RHYTHM_CAMPAIGN[stage-1]:0;this.page=Math.floor(this.song/3);this.records=loadRecords('rhythm');this.t=-2.7;this.selecting=true;this.score=0;this.combo=0;this.bestCombo=0;this.perfect=0;this.good=0;this.miss=0;this.strays=0;this.hits=0;this.lastTap=[-Infinity,-Infinity,-Infinity,-Infinity];this.notes=[];this.beats=[];this.length=0;this.beatIndex=0;this.phase=1;this.judge='准备';this.judgeT=0;this.flashes=[0,0,0,0];this.particles=[];this.ended=false;this.phaseEnds=[];this.chords=[];this.echoes=[];this.duetsHit=0;this.echoHits=0;this.sparkHits=0;this.fever=0;this.feverT=0;this.feverCount=0;this.phraseHits=0;this.art=typeof Image==='undefined'?null:new Image();if(this.art)this.art.src='scene-rhythm-sunset.webp';this.goodWindow=this.difficulty==='casual'?.245:this.difficulty==='expert'?.145:.19;this.perfectWindow=this.difficulty==='casual'?.12:this.difficulty==='expert'?.065:.09;
  this.makeChart();this.stars=Array.from({length:36},()=>[rnd(0,480),rnd(12,270),rnd(.45,1.8),rnd(.1,.65)]);
 }
 changePage(dir){if(!this.selecting||this.campaign)return;this.page=(this.page+dir+Math.ceil(SONGS.length/3))%Math.ceil(SONGS.length/3);this.chooseSong(this.page*3);this.api.sfx('move')}
 chooseSong(index){if(!this.selecting||this.campaign||!Number.isInteger(index))return;this.song=clamp(index,0,SONGS.length-1);this.page=Math.floor(this.song/3);this.makeChart();this.api.sfx('move');this.api.toast('已选择 '+SONGS[this.song].name)}
 startSong(){if(!this.selecting)return;this.selecting=false;this.t=-2.7;this.api.sfx('start')}
 makeChart(){
  this.notes=[];this.beats=[];this.phaseEnds=[];this.chords=[];this.echoes=[];this.beatIndex=0;this.phase=1;
  let at=0,track=SONGS[this.song],difficulty=this.difficulty,rate=difficulty==='casual'?.92:difficulty==='expert'?1.08:1,meter=track.meter||4;
  let parts=[
   {bars:7,patterns:[[0,1,2,3],[1,2,1,0],[3,2,0,2],[0,1,3,2],[2,0,1,3],[3,1,2,0],[1,0,2,3]],extras:[false,false,true,false,true,false,true]},
   {bars:7,patterns:[[0,2,1,3],[2,1,3,0],[1,3,2,0],[3,2,0,1],[0,1,3,2],[2,0,3,1],[1,3,0,2]],extras:[true,true,false,true,true,true,true]},
   {bars:8,patterns:[[0,3,1,2],[2,0,3,1],[1,0,2,3],[3,1,0,2],[1,2,3,0],[0,2,1,3],[3,0,2,1],[0,1,2,3]],extras:[true,true,true,true,true,true,true]}
  ];
  this.bpms=track.bpms.map(v=>Math.round(v*rate));this.feverLength=track.fever||7;this.feverBonus=track.feverBonus||1.5;
  parts.forEach((part,p)=>{
   let step=60/this.bpms[p],bars=track.bars?track.bars[p]:part.bars;
   for(let bar=0;bar<bars;bar++){
    let row=part.patterns[bar%part.patterns.length],root=track.bass[(bar+p+this.song)%4],mirror=track.mirror&&(p===1||p===2&&bar%2===1);
    for(let b=0;b<meter;b++){
      let time=at+(bar*meter+b)*step,lane=(row[(b+this.song)%4]+this.song+bar*((track.dual||track.mirror)?1:0))%4;if(mirror)lane=3-lane;
      this.beats.push({t:time,root:root*(b===2?1.5:1),freq:pitch(track.mel[(p*7+bar*3+b)%track.mel.length]),accent:b===0?1:b===2?.75:.42,p});
      let chord=difficulty==='expert'?(p>0&&b===0||(p===2&&b===2)):difficulty==='casual'?(p===2&&b===0&&bar%5===2):(p!==0&&b===0&&(bar+p)%track.chord===0);
      if(track.dual&&b===0&&p!==0&&bar%2===0)chord=true;
      let spark=!!(track.spark&&b===Math.min(meter-1,2)&&(bar+p)%track.spark===0),echo=!!(track.echo&&b===0&&(bar+p)%track.echo===0&&(!chord||difficulty==='expert'));
      let first={t:time,lane,p,done:false,chord:-1,echo:-1,spark};this.notes.push(first);
      if(chord){let other=(lane+2)%4,id=this.chords.length;first.chord=id;this.chords.push({hits:0,t:time,lanes:[lane,other]});this.notes.push({t:time,lane:other,p,done:false,chord:id,echo:-1,spark:false})}
      if(echo){let other=(lane+1+(p%2))%4,id=this.echoes.length,tail=time+step*.75;first.echo=id;this.echoes.push({hits:0,exact:0,t:time,tail,lanes:[lane,other]});this.notes.push({t:tail,lane:other,p,done:false,chord:-1,echo:id,spark:false,tail:true});this.beats.push({t:tail,root:root*2,freq:pitch(track.mel[(bar*5+b+8)%track.mel.length]),accent:.25,p,echo:id})}
      let extra=p===0?(part.extras[bar%part.extras.length]&&b===2):p===1?(part.extras[bar%part.extras.length]&&(b===1||b===meter-1)):b!==0||bar%3===0;
      if(difficulty==='casual')extra=extra&&(bar+b+p)%3!==0;else if(difficulty==='expert')extra=extra||p>0&&b===2;
      if(this.song===1&&p>0&&b===1)extra=(bar+p)%2===0;else if(track.dual&&p>0&&b===2)extra=true;
      if(extra){let other=(lane+1+(bar+b)%2)%4;if(echo&&other===(lane+1+(p%2))%4)other=(other+1)%4;this.notes.push({t:time+step*(track.swing?.62:.5),lane:other,p,done:false,chord:-1,echo:-1,spark:false,extra:true,root:root*2,freq:pitch(track.mel[(bar*3+b+p+3)%track.mel.length])})}
    }
   }
   at+=bars*meter*step;this.phaseEnds.push(at);
  });
  // Keep all main notes and chord pairs; choose lanes for optional echo tails and
  // subdivisions only if a player can physically re-tap that lane in time.
  const gap=difficulty==='casual'?.25:difficulty==='expert'?.17:.21,placed=this.notes.filter(n=>!n.tail&&!n.extra),dropEcho=new Set();
  const fits=(n,lane)=>placed.every(o=>o.lane!==lane||Math.abs(o.t-n.t)>=gap-1e-7);
  const place=(n,allowed)=>{for(let d of [0,1,3,2]){const lane=(n.lane+d)%4;if(allowed(lane)&&fits(n,lane)){n.lane=lane;placed.push(n);return true}}return false};
  for(let n of this.notes.filter(n=>n.tail).sort((a,b)=>a.t-b.t)){let e=this.echoes[n.echo];if(place(n,l=>l!==e.lanes[0]))e.lanes[1]=n.lane;else dropEcho.add(n.echo)}
  for(let n of this.notes.filter(n=>n.extra).sort((a,b)=>a.t-b.t)){if(place(n,()=>true))this.beats.push({t:n.t,root:n.root,freq:n.freq,accent:.20,p:n.p,extra:true})}
  if(dropEcho.size){let map=new Map(),echoes=[];this.echoes.forEach((e,i)=>{if(!dropEcho.has(i)){map.set(i,echoes.length);echoes.push(e)}});for(const n of placed)if(n.echo>=0)n.echo=map.has(n.echo)?map.get(n.echo):-1;this.beats=this.beats.filter(b=>b.echo===undefined||!dropEcho.has(b.echo));this.echoes=echoes}
  this.notes=placed.sort((a,b)=>a.t-b.t);this.phrases=[];this.phraseHits=0;
  if(this.campaign?this.campaignStage>=3:true){let singles=this.notes.filter(n=>n.p>=1&&n.chord<0&&n.echo<0&&!n.spark&&!n.extra&&!n.tail);for(let i=0;i+2<singles.length;i+=5){let ns=singles.slice(i,i+3);if(ns[2].t-ns[0].t>4)continue;let id=this.phrases.length;this.phrases.push({hits:[],failed:false,done:false,strays:null});ns.forEach((n,j)=>{n.phrase=id;n.phraseIndex=j+1})}}
  this.beats.sort((a,b)=>a.t-b.t);this.length=at;this.total=this.notes.length;this.minGap=gap;
 }
 accuracy(final=false){let graded=final?this.total:this.perfect+this.good+this.miss;let total=graded+this.strays*.85;return total?(this.perfect+this.good*.65)/total:1}
 hud(){let acc=Math.round(this.accuracy()*100);return [{label:'分数',value:this.score,color:'#ffc391'},{label:'连击',value:this.combo+'×',color:'#d4b5ff'},{label:'精准度',value:acc+'%'+(this.campaign?' / '+Math.round(this.minAcc*100)+'%':''),color:'#91ecd9',pct:acc/100},{label:'乐章',value:['暖场','律动','终章'][this.phase-1],pct:clamp(this.t/this.length,0,1),color:'#ffcda7'}]}
 control(){let b=(a,label,sel=false)=>'<button class="ctrl'+(sel?' selected':'')+'" style="min-width:0;flex:1;font-size:12px;padding:8px 4px" data-action="'+a+'">'+label+'</button>';if(this.selecting){if(this.campaign)return b('begin','开始远征演出',true);return b('prev','‹')+SONGS.slice(this.page*3,this.page*3+3).map((track,i)=>b('song'+(this.page*3+i),track.short,this.song===this.page*3+i)).join('')+b('next','›')+b('begin','开始',true)}return LANES.map((c,i)=>'<button class="ctrl" style="min-width:0;flex:1;border-color:'+c+';color:'+c+';touch-action:none" data-action="lane'+i+'">'+LABELS[i]+' · '+KEYS[i]+'</button>').join('')}
 action(n){if(/^song[0-8]$/.test(n))this.chooseSong(Number(n.slice(-1)));else if(n==='prev')this.changePage(-1);else if(n==='next')this.changePage(1);else if(n==='begin')this.startSong();else if(/^lane[0-3]$/.test(n))this.tap(Number(n.slice(-1)))}
 pointer(type,x,y){if(type!=='down')return;if(this.selecting){if(x>=55&&x<=425){if(!this.campaign&&y>=210&&y<426){let k=Math.floor((y-210)/72);this.chooseSong(this.page*3+clamp(k,0,2))}else if(!this.campaign&&y>=436&&y<=477){if(x<170)this.changePage(-1);else if(x>311)this.changePage(1)}else if(y>=490&&y<=547)this.startSong()}return}if(x>=24&&x<=456&&y>=72&&y<=680){let l=clamp(Math.floor((x-24)/108),0,3);this.tap(l)}}
 key(k,down){if(!down)return;if(this.selecting){let i=['1','2','3'].indexOf(k);if(i>=0)this.chooseSong(this.page*3+i);if(k==='ArrowLeft')this.changePage(-1);if(k==='ArrowRight')this.changePage(1);if(k==='Enter'||k===' ')this.startSong();return}let i=['d','f','j','k'].indexOf(String(k).toLowerCase());if(i<0)i=['1','2','3','4'].indexOf(k);if(i>=0)this.tap(i)}
 tone(f,d,v,w){if(this.api.tone)this.api.tone(f,d,v,w)}
 tap(i){
  if(this.ended||this.selecting||!Number.isInteger(i)||i<0||i>=4)return;if(this.t-this.lastTap[i]<.045)return;this.lastTap[i]=this.t;this.flashes[i]=.23;
  let best=null,bd=.32;
  // Search only notes around current beat, preventing repeated hits and wrong-lane scoring.
  for(let n of this.notes){if(n.t>this.t+this.goodWindow)break;if(n.done||n.lane!==i)continue;let e=Math.abs(n.t-this.t);if(e<bd){best=n;bd=e}}
  if(!best||bd>this.goodWindow){
   if(this.t>=-.23){this.strays++;this.combo=0;this.fever=Math.max(0,this.fever-10);this.score=Math.max(0,this.score-({casual:30,normal:45,expert:60}[this.difficulty]));this.judge='空拍';this.judgeT=.38;this.tone(105,.055,.025,'triangle')}
   return;
  }
  best.done=true;this.combo++;this.hits++;this.bestCombo=Math.max(this.bestCombo,this.combo);
  let exact=bd<=this.perfectWindow;if(exact){this.perfect++;this.judge='完美';}else{this.good++;this.judge='良好'}
  let bonus=1+Math.min(5,Math.floor(this.combo/12))*.12,feverBonus=this.feverT>0?this.feverBonus:1;this.score+=Math.round((exact?120:72)*bonus*feverBonus);
  if(best.chord>=0){let g=this.chords[best.chord];if(++g.hits===2){this.duetsHit++;this.score+=Math.round(80*feverBonus);this.judge='双音完成';this.tone(1174.66,.2,.04,'sine')}}
  if(best.echo>=0){let e=this.echoes[best.echo];e.hits++;e.exact+=Number(exact);if(e.hits===2){this.echoHits++;this.score+=Math.round((e.exact===2?185:115)*feverBonus);this.judge='回音完成';this.tone(1318.51,.23,.037,'sine')}}
  if(best.phrase!==undefined){let group=this.phrases[best.phrase];if(group.strays===null)group.strays=this.strays;group.hits.push(this.t-best.t);if(group.hits.length===3&&!group.done){group.done=true;let spread=Math.max(...group.hits)-Math.min(...group.hits),tol=this.difficulty==='casual'?.075:this.difficulty==='expert'?.035:.052;if(!group.failed&&this.strays===group.strays&&group.hits.every(x=>Math.abs(x)<=this.perfectWindow)&&spread<=tol){this.phraseHits++;this.score+=Math.round(210*feverBonus);this.judge='乐句同步完成';this.tone(1567.98,.25,.03,'sine')}}}
  if(best.spark){this.sparkHits++;this.score+=Math.round((exact?135:75)*feverBonus);this.judge='金音闪耀'}
  if(this.feverT<=0){this.fever=Math.min(100,this.fever+(exact?9:5)+(best.spark?18:0));if(this.fever===100){this.feverT=this.feverLength;this.feverCount++;this.fever=0;this.api.toast('热潮开启 · '+this.feverLength+' 秒得分 ×'+this.feverBonus);this.api.sfx('boost')}}
  this.judgeT=.65;this.tone([587.33,698.46,880,1046.5][i],.095,.05,'sine');
  let x=78+i*108;for(let j=0;j<18;j++){if(this.particles.length>175)break;let a=rnd(0,Math.PI*2),s=rnd(40,170);this.particles.push({x,y:534,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.25,.5),t:0,c:LANES[i],r:rnd(1,4)})}
 }
 missNote(n){if(n.done)return;if(n.phrase!==undefined)this.phrases[n.phrase].failed=true;n.done=true;this.miss++;this.combo=0;this.fever=Math.max(0,this.fever-12);this.judge='错过';this.judgeT=.52}
 finish(){if(this.ended||this.selecting||this.t<this.length+.65)return;for(const n of this.notes)if(!n.done)this.missNote(n);this.ended=true;let a=this.accuracy(true),coverage=this.hits/this.total,grade=a>=.92?'S':a>=.80?'A':a>=.65?'B':a>=.45?'C':'D';let qualified=!this.campaign||(this.score>=this.goal&&a>=this.minAcc&&coverage>=this.minHits);
  if(!this.campaign){let key=this.song+':'+this.difficulty,prev=this.records[key]||{score:0,acc:0,grade:'D',plays:0},prevAcc=safeRecordNumber(prev.acc,1);this.records[key]={score:Math.max(safeRecordNumber(prev.score),this.score),acc:Math.max(prevAcc,a),grade:a>=prevAcc||!['S','A','B','C','D'].includes(prev.grade)?grade:prev.grade,plays:Math.floor(safeRecordNumber(prev.plays))+1};saveRecords('rhythm',this.records)}
  let copy=this.campaign&&!qualified?'远征需要 '+this.goal+' 分、'+Math.round(this.minAcc*100)+'% 准确率和 '+Math.round(this.minHits*100)+'% 命中率。避免乱点，下次再挑战！':this.campaign?'所有远征演出目标已经达成！':a>=.92?'惊艳的演出，全场为你的指尖喝彩！':a>=.65?'顺利穿越落日三乐章，再挑战更高评价。':'练习观察判定线，让下一次演出更精准。';
  this.api.end(this.score,'演出完成 · '+grade+' 级',copy,[['准确率',Math.round(a*100)+'%'],['命中率',Math.round(coverage*100)+'%'],['空拍',this.strays],['完美',this.perfect],['良好',this.good],['错过',this.miss],['曲目',SONGS[this.song].name],['双音完成',this.duetsHit+'/'+this.chords.length],['回音完成',this.echoHits+'/'+this.echoes.length],['金音闪耀',this.sparkHits],['乐句同步',this.phraseHits+'/'+this.phrases.length],['热潮次数',this.feverCount],['最大连击',this.bestCombo]],{campaignQualified:qualified,reason:qualified?'':('尚缺：'+[this.score<this.goal?'得分 '+this.score+'/'+this.goal:null,a<this.minAcc?'准确率 '+Math.round(a*100)+'/'+Math.round(this.minAcc*100)+'%':null,coverage<this.minHits?'命中率 '+Math.round(coverage*100)+'/'+Math.round(this.minHits*100)+'%':null].filter(Boolean).join(' · '))})}
 update(dt){
  if(this.ended)return;dt=Number.isFinite(dt)?clamp(dt,0,.1):0;if(this.selecting)return;this.t+=dt;this.judgeT=Math.max(0,this.judgeT-dt);this.feverT=Math.max(0,this.feverT-dt);
  for(let i=0;i<4;i++)this.flashes[i]=Math.max(0,this.flashes[i]-dt);
  for(let p of this.particles){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=210*dt}this.particles=this.particles.filter(p=>p.t<p.life);
  while(this.beatIndex<this.beats.length&&this.beats[this.beatIndex].t<=this.t){let b=this.beats[this.beatIndex++];this.tone(b.root,b.extra?.045:.10,.033*b.accent,'triangle');this.tone(b.freq,b.extra?.07:.18,b.extra?.009:.014,'sine');if(b.accent===1)this.tone(74,.09,.035,'sine')}
  let next=this.t<this.phaseEnds[0]?1:this.t<this.phaseEnds[1]?2:3;if(next!==this.phase){this.phase=next;this.api.toast(next===2?'第二乐章：律动加速':'最终乐章：密集音符');this.api.sfx('boost')}
  for(let n of this.notes){if(n.t>=this.t-this.goodWindow)break;if(!n.done)this.missNote(n)}
  if(this.t>=this.length+.65){for(let n of this.notes)if(!n.done)this.missNote(n);this.finish()}
 }
 draw(ctx){
  let sky=ctx.createLinearGradient(0,0,0,680);sky.addColorStop(0,'#20163e');sky.addColorStop(.22,SONGS[this.song].sky);sky.addColorStop(.42,SONGS[this.song].hue);sky.addColorStop(.82,'#24214b');sky.addColorStop(1,'#11162c');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);if(this.art?.complete&&this.art.naturalWidth&&(this.campaignStage>=3||!this.campaign)){let s=Math.max(W/this.art.naturalWidth,H/this.art.naturalHeight);ctx.save();ctx.globalAlpha=.35;ctx.drawImage(this.art,(W-this.art.naturalWidth*s)/2,(H-this.art.naturalHeight*s)/2,this.art.naturalWidth*s,this.art.naturalHeight*s);ctx.restore()}
  this.stars.forEach(([x,y,r,a])=>circle(ctx,x,y,r,'rgba(255,236,224,'+a+')'));
  let sun=ctx.createLinearGradient(0,72,0,230);sun.addColorStop(0,'#ffe2a5');sun.addColorStop(.52,'#f9aa88');sun.addColorStop(1,'#e9758b');
  ctx.save();ctx.shadowColor='#fd928b';ctx.shadowBlur=38;circle(ctx,240,184,90,sun);ctx.shadowBlur=0;ctx.restore();
  // distant mountain silhouettes and city;
  poly(ctx,[[0,273],[58,198],[116,250],[172,199],[228,259],[315,208],[390,249],[455,182],[480,217],[480,450],[0,450]],'#553354');
  poly(ctx,[[0,308],[52,262],[104,294],[163,240],[223,310],[292,272],[353,309],[415,240],[480,288],[480,485],[0,485]],'#362c50');
  for(let i=0;i<24;i++){let x=i*23+3,h=22+((i*71)%57);ctx.fillStyle=i%2?'#26243c':'#292843';ctx.fillRect(x,324-h,17,h);for(let r=0;r<Math.floor(h/12);r++)if((i+r)%3!==1){ctx.fillStyle='#dc8e82';ctx.fillRect(x+5,328-h+r*12,3,4);}}
  // translucent rhythm board
  box(ctx,17,65,446,595,22,'rgba(16,19,43,.88)','#aa89bf',1.5);
  // section label and progress
  text(ctx,SONGS[this.song].name,22,24,20,'#ffe8dc','left',true);text(ctx,difficultyLabel(this.difficulty)+' · '+this.bpms[this.phase-1]+' BPM',458,24,14,'#ffd3bf','right');
  box(ctx,23,45,260,6,3,'#62466b');box(ctx,23,45,260*clamp(this.t/this.length,0,1),6,3,SONGS[this.song].hue);box(ctx,302,44,155,9,4,'#62466b');box(ctx,302,44,155*(this.feverT>0?this.feverT/this.feverLength:this.fever/100),9,4,this.feverT>0?'#ffda8c':'#ad9bff');text(ctx,this.feverT>0?'热潮 ×'+this.feverBonus:'热潮 '+this.fever+'%',380,38,11,'#fff2c7','center',true);
  // lane dividers and vertical paths
  for(let i=0;i<4;i++){
   let x=24+i*108,col=LANES[i],g=ctx.createLinearGradient(x,72,x+108,542);g.addColorStop(0,rgba(col,.035));g.addColorStop(1,rgba(col,.13+this.flashes[i]*.9));ctx.fillStyle=g;ctx.fillRect(x,75,108,464);
   if(i>0)line(ctx,x,75,x,545,rgba(col,.23),1.3);
   let pulse=ctx.createLinearGradient(0,75,0,535);pulse.addColorStop(0,'rgba(255,255,255,0)');pulse.addColorStop(1,rgba(col,.45));line(ctx,x+54,75,x+54,535,pulse,1);
  }
  // faint guides for upcoming beat travel
  for(let y=122;y<520;y+=83)line(ctx,24,y,456,y,'rgba(190,178,229,.1)');
  // Constant visual note speed: tempo changes alter density, never make notes jump.
  let travel=1.53*(this.difficulty==='casual'?1.16:this.difficulty==='expert'?.88:1),vel=(534-87)/travel;
  for(let g of this.chords){let d=g.t-this.t;if(g.hits===2||d>travel||d<-.25)continue;let yy=534-d*vel;if(yy>=77&&yy<590){let a=78+g.lanes[0]*108,b=78+g.lanes[1]*108;line(ctx,a,yy,b,yy,'#fff0b2',4);circle(ctx,(a+b)/2,yy,5,'#ffe7a3')}}
  for(let n of this.notes){
   if(n.done)continue;let d=n.t-this.t;if(d>travel+.08)break;let y=534-d*vel;if(y<77||y>590)continue;let x=24+n.lane*108,col=LANES[n.lane];let trail=ctx.createLinearGradient(0,y-45,0,y);trail.addColorStop(0,rgba(col,0));trail.addColorStop(1,rgba(col,.28));box(ctx,x+12,y-49,84,49,12,trail);
   ctx.save();ctx.shadowColor=col;ctx.shadowBlur=12;box(ctx,x+9,y-13,90,25,11,col,rgba('#ffffff',.8),1.3);ctx.shadowBlur=0;box(ctx,x+17,y-8,74,5,3,rgba('#ffffff',.57));if(n.chord>=0){box(ctx,x+9,y-13,90,25,11,'rgba(255,236,174,.13)','#fff0b8',2.2);text(ctx,'双',x+54,y+1,12,'#fff7d2','center',true)}if(n.echo>=0){box(ctx,x+9,y-13,90,25,11,'rgba(225,183,255,.20)','#ecd4ff',2.2);text(ctx,n.tail?'响':'回',x+54,y+1,12,'#fff1ff','center',true)}if(n.phrase!==undefined){box(ctx,x+9,y-13,90,25,11,'#9edfff22','#c8f5ff',2.2);text(ctx,'同步 '+n.phraseIndex+'/3',x+54,y+1,12,'#eaffff','center',true)}if(n.spark){box(ctx,x+9,y-13,90,25,11,'rgba(255,222,142,.23)','#fff0a2',2.2);text(ctx,'✦',x+54,y+1,16,'#fff3b1','center',true)}ctx.restore()
  }
  // hit line and tap pads
  ctx.save();ctx.shadowColor='#fff5d8';ctx.shadowBlur=14;line(ctx,24,534,456,534,'#fff4b9',3);ctx.shadowBlur=0;ctx.restore();
  for(let i=0;i<4;i++){let x=24+i*108,col=LANES[i],active=this.flashes[i]>0;
   box(ctx,x+5,554,98,94,15,rgba(col,active?.37:.10),rgba(col,active?1:.62),active?2.5:1.4);circle(ctx,x+54,585,18,rgba(col,active?.7:.25));text(ctx,LABELS[i],x+54,585,20,active?'#ffffff':col,'center',true);text(ctx,KEYS[i],x+54,624,17,'#eae3f1','center',true)
  }
  this.particles.forEach(p=>circle(ctx,p.x,p.y,p.r*(1-p.t/p.life),rgba(p.c,1-p.t/p.life)));
  // quiet summary overlay avoids covering approaching notes
  if(this.combo>1){let a=.9;box(ctx,164,84,152,41,13,'rgba(26,28,54,.86)','#7d6c93');text(ctx,this.combo+' 连击',240,105,20,'#ffe3bf','center',true)}
  if(this.feverT>0){ctx.save();ctx.shadowColor='#ffda8c';ctx.shadowBlur=16;rr(ctx,17,65,446,595,22);ctx.strokeStyle='rgba(255,213,141,.83)';ctx.lineWidth=2;ctx.stroke();ctx.restore()}
  if(this.judgeT>0&&this.t>=0){let alpha=Math.min(1,this.judgeT*3),col=['完美','双音完成','回音完成','金音闪耀'].includes(this.judge)?'#ffe5a4':this.judge==='良好'?'#92eedd':'#ff879c';box(ctx,172,145,136,42,15,rgba('#181c36',alpha*.82),rgba(col,alpha*.45));text(ctx,this.judge,240,165,24,rgba(col,alpha),'center',true)}
  if(this.selecting){box(ctx,42,126,396,440,24,'#211d39','#e2acd0',1.5);text(ctx,this.campaign?'远征演出 · 第 '+this.campaignStage+' 站':'选择演出曲目',240,161,23,'#ffe3c0','center',true);text(ctx,this.campaign?'目标 '+this.goal+' 分 · '+difficultyLabel(this.difficulty):'9 首原创曲目 · 每首独立谱面',240,188,13,'#cbb7d5','center');
  if(this.campaign){let track=SONGS[this.song];box(ctx,55,220,370,205,15,'#423651',track.hue,1.6);text(ctx,track.name,240,255,25,track.hue,'center',true);text(ctx,track.desc,240,290,15,'#e2d5ea','center');text(ctx,track.bpms.join(' / ')+' BPM',240,321,17,'#f1dbd3','center',true);text(ctx,'双音 '+this.chords.length+' · 回音 '+this.echoes.length,240,352,14,'#cdd8f3','center');text(ctx,this.total+' 个音符 · '+Math.round(this.length)+' 秒',240,381,14,'#e7d4eb','center');text(ctx,'准确 ≥ '+Math.round(this.minAcc*100)+'% · 命中 ≥ '+Math.round(this.minHits*100)+'%',240,448,14,'#cdbfe0','center')}
  else {SONGS.slice(this.page*3,this.page*3+3).forEach((track,i)=>{let y=210+i*72,j=this.page*3+i,sel=j===this.song;box(ctx,55,y,370,63,13,sel?'#553f65':'#272540',sel?track.hue:'#665574',sel?2:1);text(ctx,track.name,74,y+20,19,sel?track.hue:'#efe2f4','left',true);text(ctx,track.desc,74,y+45,13,'#c6c0dc');text(ctx,track.bpms[0]+'–'+track.bpms[2],406,y+20,12,'#dccde8','right');let rec=this.records[j+':'+this.difficulty];text(ctx,rec?rec.grade+' · '+rec.score:(sel?'已选择':'未演出'),405,y+44,11,sel?track.hue:'#b1a9c8','right',true)});box(ctx,55,436,115,41,9,'#42364f','#866e97');text(ctx,'‹ 上一页',113,457,13,'#f0dfe9','center',true);text(ctx,(this.page+1)+' / '+Math.ceil(SONGS.length/3),240,457,14,'#cdbfe0','center',true);box(ctx,310,436,115,41,9,'#42364f','#866e97');text(ctx,'下一页 ›',368,457,13,'#f0dfe9','center',true)}
  box(ctx,55,490,370,57,13,'#e6ba95');text(ctx,'开始演出',240,519,19,'#32263d','center',true)}else if(this.t<0){let count=Math.ceil(-this.t),word=count>=1?count:'开始';box(ctx,124,250,232,124,24,'rgba(26,24,54,.94)','#e2acd0',1.6);text(ctx,'准备节奏',240,275,17,'#f8b7cd','center');text(ctx,word,240,329,48,'#fff3d9','center',true)}
  text(ctx,'双音同按 · 回音两拍 · 金音加分 · 空拍扣分',240,672,12,'#b9afce','center');
 }
}
global.ArcadeNew=Object.assign(global.ArcadeNew||{}, {crystal:Crystal,rhythm:Rhythm});
})(window);

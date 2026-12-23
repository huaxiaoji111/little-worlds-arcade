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
 {name:'晨露工坊',desc:'五格基础 · 金色刻纹增益',n:5,rocks:[[2,4,1]],runes:3,mult:1,goal:450,base:'#73e8d6'},
 {name:'契约集市',desc:'双晶订单 · 交付额外赏金',n:5,rocks:[],runes:4,mult:1.38,pairs:true,goal:800,base:'#f5cc8a'},
 {name:'霜封矿井',desc:'裂冰矿石 · 合成震碎相邻冰岩',n:5,rocks:[[0,4,1],[1,0,1],[2,2,2],[3,4,1],[4,0,2]],runes:2,mult:1.08,goal:1000,base:'#a5d6ff'},
 {name:'六芒幻阵',desc:'六格广场 · 大型连锁和刻纹',n:6,rocks:[[1,4,1],[4,1,1]],runes:7,mult:1.15,goal:1400,base:'#d6b4ff'},
 {name:'风暴熔炉',desc:'每 7 步结晶风暴 · 金光共振',n:5,rocks:[[0,4,1],[4,0,1]],runes:5,mult:1.2,storm:7,goal:1700,base:'#ffb18e'},
 {name:'龙晶圣庭',desc:'六格远古阵 · 双晶委托与风暴',n:6,rocks:[[1,4,2],[2,2,2],[3,4,1],[4,1,2],[5,5,1]],runes:6,mult:1.30,pairs:true,storm:10,goal:2200,base:'#f6df93'}
];
const TECHS=[
 {name:'商会徽印',desc:'每级订单赏金 +15%；第2级起额外获得符尘。',col:'#f6cf87'},
 {name:'星火仪式',desc:'每级合成充能 +3；二级起净化行和列。',col:'#a9eafd'},
 {name:'匠心工艺',desc:'每级补充换晶；前两级各补 1 次锤击。',col:'#d8b0ff'}
];
// Campaign goals combine score AND crafted progress, never free starting crystals.
const RULES=[
 {merges:5,tier:3,orders:1,goal:450},
 {merges:8,tier:3,orders:1,goal:800},
 {merges:10,tier:3,orders:2,goal:1000},
 {merges:12,tier:4,orders:2,goal:1400},
 {merges:14,tier:4,orders:2,goal:1700},
 {merges:17,tier:4,orders:3,goal:2200}
];
class Crystal {
 constructor(api){
  this.api=api;this.difficulty=difficultyOf(api);this.scenario=api&&api.scenario;let s=Number(this.scenario&&this.scenario.stage);this.campaign=Number.isInteger(s)&&s>=1&&s<=6;this.selecting=!this.campaign;this.techOpen=false;this.recordKey=this.campaign?'crystal-balanced-campaign':'crystal-balanced';this.records=loadRecords(this.recordKey);this.stars=Array.from({length:44},()=>[rnd(0,W),rnd(0,H),rnd(.5,1.6),rnd(0,Math.PI*2)]);this.seed=((Number(api&&api.seed)||Math.floor(Math.random()*4294967295))>>>0)||0x47ad21ab;this.setup(this.campaign?s-1:0);
 }
 setup(idx){
  this.worldIndex=clamp(idx,0,WORLDS.length-1);this.facets=0;this.art=typeof Image==='undefined'?null:new Image();if(this.art&&this.worldIndex>=2)this.art.src='scene-crystal-atelier.webp';this.world=WORLDS[this.worldIndex];const fallback=RULES[this.worldIndex];this.rules={...fallback,...(this.scenario&&this.scenario.rules||{})};this.rules.goal=Number(this.scenario&&this.scenario.goal)||fallback.goal;
  this.scoreFactor=this.difficulty==='casual'?.72:this.difficulty==='expert'?1.18:1;this.n=this.world.n;this.cell=420/this.n;this.board=Array(this.n*this.n).fill(0);this.crafted=Array(this.n*this.n).fill(false);this.rocks={};this.runestones={};this.score=0;this.stage=1;this.turns=0;this.merges=0;this.maxTier=1;this.craftedMaxTier=1;this.bestChain=0;this.chain=0;
  this.tools=this.difficulty==='casual'?{swap:2,hammer:2,undo:2}:this.difficulty==='expert'?{swap:1,hammer:1,undo:1}:{swap:2,hammer:1,undo:1};
  this.orders=0;this.contractTier=2;this.contractQty=this.world.pairs?2:1;this.energy=0;this.resonances=0;this.mode='place';this.active=-1;this.pending=-1;this.preview=null;this.t=0;this.flash=0;this.banner='';this.bannerT=0;this.parts=[];this.rings=[];this.floats=[];this.dead=0;this.ended=false;this.snapshot=null;this.dust=1;this.tech=[0,0,0];this.rocksCleared=0;this.runeHits=0;this.storms=0;this.goalReached=false;this.rng=(this.seed^Math.imul(this.worldIndex+1,0x9e3779b1))>>>0||0x9e3779b1;this.bag=[];
  for(let [r,c,v] of this.world.rocks){let i=r*this.n+c;this.rocks[i]=Math.max(1,v+(this.difficulty==='expert'&&v>1?1:0));this.board[i]=-1}
  // Starting material is raw: only real merge results carry the trade seal.
  let seeds=[[1,1,1],[1,2,1],[this.n-2,1,2],[this.n-1,1,2],[this.n-2,this.n-2,1]];
  if(this.n===6)seeds.push([0,1,2],[0,2,2],[4,3,3],[2,0,1],[3,0,1]);else if(this.difficulty==='casual')seeds.pop();
  if(this.difficulty==='expert')seeds.push([0,3,3],[2,1,4],[this.n-1,this.n-2,3]);
  for(let [r,c,v] of seeds){let i=r*this.n+c;if(this.board[i]!==-1)this.board[i]=v}
  // Fixed rune sites make both preview and routes meaningful.
  let preferred=[[0,0],[1,3],[2,3],[this.n-2,0],[this.n-1,this.n-2],[this.n-1,this.n-1],[0,this.n-1],[2,1],[3,2],[0,2]];
  for(let [r,c] of preferred){let i=r*this.n+c;if(this.board[i]===-1||i in this.runestones)continue;let j=Object.keys(this.runestones).length;if(j>=this.world.runes)break;this.runestones[i]=['gold','charge','dust'][j%3]}
  this.maxTier=Math.max(...this.board);this.queue=[1,this.nextGem(),this.nextGem()];this.stageTarget=380;this.recoveryNotice=false;
 }
 random(){let n=this.rng>>>0;n^=n<<13;n^=n>>>17;n^=n<<5;this.rng=n>>>0||0xabcbae41;return this.rng/4294967296}
 nextGem(){
  if(!this.bag.length){let q=this.difficulty==='casual'?[1,1,1,1,1,1,1,1,2,2,2,3]:this.difficulty==='expert'?[1,1,1,1,2,2,2,2,3,3,3,4]:[1,1,1,1,1,2,2,2,2,3,3,4];for(let i=q.length-1;i>0;i--){let j=Math.floor(this.random()*(i+1));[q[i],q[j]]=[q[j],q[i]]}this.bag=q}
  return this.bag.pop()
 }
 pick(i){if(!this.selecting)return;this.setup((i+WORLDS.length)%WORLDS.length);this.api.sfx('move')}
 startWorld(){if(!this.selecting)return;this.selecting=false;this.api.sfx('start');this.api.toast('点空格预览，再点确认；相连三枚升阶')}
 clearPreview(){this.pending=-1;this.active=-1;this.preview=null}
 previewAt(i){if(!Number.isInteger(i)||i<0||i>=this.board.length||this.board[i]!==0||this.mode!=='place')return this.clearPreview();this.pending=i;this.active=i;this.preview=this.resolve(i,this.queue[0]);if(this.preview)this.preview.storm=this.forecastStorm(this.preview.board);}
 confirm(){if(this.pending<0){this.api.toast('先点一个空白晶格预览');return}let i=this.pending;this.clearPreview();this.use(i)}
 contractCount(){return this.board.filter((v,i)=>v===this.contractTier&&this.crafted[i]).length}
 canDeliver(){return this.contractCount()>=this.contractQty}
 rescueTech(){return this.tech[2]<2&&this.dust>=this.techCost(2)}
 canResonate(){return this.energy>=100&&this.board.some(v=>v>0&&v<=2||v===-1)}
 canResonateFree(){return this.energy>=100&&this.board.some((v,i)=>v>0&&v<=2||v===-1&&this.rocks[i]<=2)}
 canSave(){return this.tools.hammer>0||this.tools.undo>0&&!!this.snapshot||this.canDeliver()||this.canResonateFree()||this.rescueTech()}
 nextContract(){let tiers=[2,2,3,2,3,2,3,4,2,3,4,3,4];return Math.min(5,tiers[this.orders%tiers.length]+Math.floor(this.orders/tiers.length))}
 techCost(i){return 5+8*this.tech[i]}
 buyTech(i){if(this.ended||!Number.isInteger(i)||i<0||i>2)return;
  if(this.tech[i]===3||this.dust<this.techCost(i)){this.api.toast(this.tech[i]===3?'已达最高等级':'符尘不足，合成与订单可收集');return}
  this.dust-=this.techCost(i);this.tech[i]++;this.snapshot=null;this.clearPreview();
  if(i===2){if(this.tech[i]<=2)this.tools.hammer=Math.min(3,this.tools.hammer+1);this.tools.swap=Math.min(3,this.tools.swap+1)}
  if(i===1)this.energy=Math.min(100,this.energy+10);
  this.banner=TECHS[i].name+' Lv.'+this.tech[i]+' 已锻造';this.bannerT=2;this.flash=.8;this.api.sfx('win');this.techOpen=false;this.advance()
 }
 campaignReady(){return this.campaign&&this.score>=this.rules.goal&&this.merges>=this.rules.merges&&this.craftedMaxTier>=this.rules.tier&&this.orders>=this.rules.orders}
 advance(){
  while(this.score>=this.stageTarget){this.stage++;this.stageTarget+=Math.round((320*this.stage+240)*(this.difficulty==='casual'?.90:this.difficulty==='expert'?1.15:1));if(this.stage===4||this.stage===7)this.tools.swap=Math.min(3,this.tools.swap+1);if(this.stage===5||this.stage===9)this.tools.hammer=Math.min(3,this.tools.hammer+1);this.banner='工坊阶段 '+this.stage;this.bannerT=1.6;this.flash=.8;this.api.sfx('win')}
  let ready=this.campaignReady();if(ready&&!this.goalReached){this.api.toast('远征所有目标达成，可结算通关');this.banner='远征达成 · 点击结算解锁下一站';this.bannerT=3}this.goalReached=ready;
  if(this.board.every(Boolean)){if(this.canSave()){this.dead=0;if(!this.recoveryNotice){this.recoveryNotice=true;this.banner=this.rescueTech()?'满格！工艺可购买救场锤击':'满格！用订单、共振、撤销或锤击救场';this.bannerT=3;this.api.toast(this.banner)}}else if(this.dead<=0){this.dead=3;this.banner='已无救场资源 · 即将结算';this.bannerT=3}}else{this.dead=0;this.recoveryNotice=false}
 }
 deliver(){
  if(!this.canDeliver()){this.api.toast('订单只收 '+this.contractQty+' 枚亲手合成的 Lv.'+this.contractTier+' 晶体');return}
  this.snapshotNow();this.clearPreview();let tier=this.contractTier,qty=this.contractQty;
  for(let j=0;j<qty;j++){let i=this.board.findIndex((v,k)=>v===tier&&this.crafted[k]);this.board[i]=0;this.crafted[i]=false;this.burst(i,gemInfo(tier)[1],18)}
  this.orders++;let gain=Math.round((30+18*tier)*qty*this.world.mult*(1+this.tech[0]*.15)*this.scoreFactor);this.score+=gain;this.dust+=1+(this.tech[0]>=2?1:0);this.energy=Math.min(100,this.energy+4+this.tech[0]*2);this.contractTier=this.nextContract();this.contractQty=this.world.pairs?(this.orders%3===0?2:1):(this.orders>=4&&this.orders%4===0?2:1);this.mode='place';this.banner='亲自合成的晶体已交付 · +'+gain;this.bannerT=1.8;this.api.sfx('bank');this.advance()
 }
 breakRock(i,power=1){if(this.board[i]!==-1)return false;this.rocks[i]-=power;if(this.rocks[i]>0){this.burst(i,'#a6d7f7',8);return false}delete this.rocks[i];this.board[i]=0;this.crafted[i]=false;this.rocksCleared++;this.dust++;this.score+=Math.round(24*this.scoreFactor);this.burst(i,'#bfeaff',24);this.rings.push({i,t:0,c:'#aadfff'});this.api.sfx('collect');return true}
 resonate(i){
  if(!this.canResonate()){this.mode='place';this.clearPreview();return}
  let row=Math.floor(i/this.n),col=i%this.n,slots=[];
  for(let k=0;k<this.board.length;k++)if((Math.floor(k/this.n)===row||this.tech[1]>=2&&k%this.n===col)&&(this.board[k]===-1||this.board[k]>0&&this.board[k]<=2))slots.push(k);
  if(!slots.length){this.api.toast('选其他行，净化 1—2 阶晶体与冰岩');return}
  this.snapshotNow();this.clearPreview();this.energy=0;this.resonances++;let cleared=0;
  for(let k of slots){if(this.board[k]===-1){if(this.breakRock(k,2))cleared++}else{this.burst(k,'#d4e7ff',10);this.board[k]=0;this.crafted[k]=false;cleared++}}
  this.mode='place';this.banner='共振净化 · 清除 '+cleared+' 格';this.bannerT=1.8;this.api.sfx('boost');this.advance()
 }
 hud(){return [{label:'工坊阶段',value:this.stage,color:'#bc9dff'},{label:'晶能',value:this.score,pct:Math.min(1,this.score/(this.campaign?this.rules.goal:this.stageTarget)),color:'#72ead7'},{label:'符尘 / 炼成',value:this.dust+' · Lv.'+this.craftedMaxTier,color:'#f5d49a'},{label:'剩余格',value:this.board.filter(x=>!x).length+'/'+this.board.length,color:'#f6dfa5'}]}
 control(){
  let b=(a,label,sel=false,disabled=false)=>'<button class="ctrl'+(sel?' selected':'')+'" style="padding:6px 4px;min-width:0;font-size:12px;min-height:38px;'+(sel?'border-color:#8deee1;':'')+'" data-action="'+a+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
  if(this.selecting)return b('prev','上一图')+b('next','下一图')+b('begin','开工',true);
  if(this.techOpen)return TECHS.map((t,i)=>b('tech'+i,t.name,this.tech[i]>0,this.tech[i]>=3||this.dust<this.techCost(i))).join('')+(this.worldIndex>=2?b('facet','降阶 2尘',false,!this.canFacet()):'')+b('tech','返回');
  return '<div style="flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">'+(this.mode==='facet'?b('cancelFacet','取消降阶',true):b('confirm','确认落子',this.pending>=0,this.pending<0||this.mode!=='place'))+b('order','订单 '+this.contractCount()+'/'+this.contractQty,this.canDeliver(),!this.canDeliver())+b('tech','工艺')+b('finish',this.goalReached?'通关结算':'结算',this.goalReached)+b('swap','换晶 '+this.tools.swap,false,!this.tools.swap||this.board.every(Boolean))+b('hammer','锤击 '+this.tools.hammer,this.mode==='hammer',!this.tools.hammer)+b('undo','撤销 '+this.tools.undo,false,!this.tools.undo||!this.snapshot)+b('resonate','共振 '+this.energy+'%',this.mode==='resonate',!this.canResonate())+'</div>'
 }
 action(name){
  if(this.ended)return;
  if(this.selecting){if(name==='prev')this.pick(this.worldIndex-1);if(name==='next')this.pick(this.worldIndex+1);if(name==='begin')this.startWorld();return}
  if(name==='tech'){this.techOpen=!this.techOpen;this.mode='place';this.clearPreview();this.api.sfx('turn');return}
  if(this.techOpen){if(name==='facet'&&this.canFacet()){this.techOpen=false;this.clearPreview();this.mode='facet';this.api.toast('点未加印的 Lv.2以上原晶，消耗2符尘降一阶');return}if(/^tech[0-2]$/.test(name))this.buyTech(+name.slice(-1));return}
  if(name==='cancelFacet'){this.mode='place';this.api.sfx('turn');return}if(name==='confirm'){this.confirm();return}
  if(name==='order'){this.deliver();return}
  if(name==='resonate'){if(!this.canResonate()){this.api.toast('合成积蓄共振 '+this.energy+'%');return}this.clearPreview();this.mode=this.mode==='resonate'?'place':'resonate';this.api.toast(this.mode==='resonate'?'点晶格：净化低阶晶体与冰岩':'已取消共振');this.api.sfx('turn');return}
  if(name==='swap'){if(!this.tools.swap||this.board.every(Boolean)){this.api.toast(this.tools.swap?'满格，换晶无法救场':'换晶次数用完');return}this.snapshotNow();this.clearPreview();this.tools.swap--;this.queue.shift();this.queue.push(this.nextGem());this.mode='place';this.banner='晶体已更换';this.bannerT=1.2;this.api.sfx('turn');this.advance();return}
  if(name==='hammer'){if(!this.tools.hammer){this.api.toast('锤击次数用完');return}this.clearPreview();this.mode=this.mode==='hammer'?'place':'hammer';this.api.toast(this.mode==='hammer'?'点已放置晶体或冰岩碎晶':'已取消锤击');this.api.sfx('turn');return}
  if(name==='undo'){if(!this.tools.undo||!this.snapshot){this.api.toast('没有可撤销操作');return}let a=this.snapshot,undo=this.tools.undo;Object.assign(this,a);this.tools.undo=Math.max(0,Math.min(undo,a.tools.undo)-1);this.snapshot=null;this.mode='place';this.dead=0;this.clearPreview();this.rings=[];this.parts=[];this.floats=[];this.banner='晶格及晶袋回溯';this.bannerT=1.4;this.api.sfx('turn');this.advance();return}
  if(name==='finish')this.finish()
 }
 pointer(type,x,y){
  if(this.ended)return;
  if(this.selecting){if(type!=='down')return;if(y>=201&&y<477&&x>=42&&x<=438){let row=Math.floor((y-201)/92),col=x<240?0:1;this.pick(row*2+col)}else if(y>=490&&y<=554)this.startWorld();return}
  if(this.techOpen){if(type!=='down')return;if(x>=50&&x<=430&&y>=220&&y<454)this.buyTech(Math.floor((y-220)/78));else if(y>=478&&y<=535)this.action('tech');return}
  let i=this.index(x,y);
  if(type==='move'){if(i>=0&&this.mode!=='place')this.active=i;return}
  if(type!=='down')return;
  if(i>=0){this.active=i;if(this.mode!=='place'){this.use(i);return}
   if(this.board[i]){this.clearPreview();this.api.toast(this.board[i]===-1?'冰岩：锤击或邻接合成可碎除':'请选择空白晶格');return}
   if(this.pending===i)this.confirm();else this.previewAt(i);return
  }
  if(y>=17&&y<=47&&x>=290){this.action('tech');return}if(y>=48&&y<=76&&x>=308){this.action('order');return}
  if(y>620&&y<675){let j=clamp(Math.floor((x-20)/111),0,3);this.action(['swap','hammer','undo','resonate'][j])}
 }
 key(k,d){
  if(!d||this.ended)return;
  if(this.selecting){if(k==='ArrowLeft'||k==='ArrowUp')this.pick(this.worldIndex-1);if(k==='ArrowRight'||k==='ArrowDown')this.pick(this.worldIndex+1);if(k===' '||k==='Enter')this.startWorld();return}
  if(k==='Escape'&&this.mode==='facet'){this.action('cancelFacet');return}if(k==='6'){this.action('tech');return}if(k==='7'&&this.worldIndex>=2&&this.canFacet()){this.techOpen=true;this.action('facet');return}if(this.techOpen){if(['1','2','3'].includes(k))this.buyTech(+k-1);if(k==='Escape')this.action('tech');return}
  let a=this.active>=0?this.active:Math.floor(this.board.length/2),x=a%this.n,y=Math.floor(a/this.n),move=true;
  if(k==='ArrowLeft')x=Math.max(0,x-1);else if(k==='ArrowRight')x=Math.min(this.n-1,x+1);else if(k==='ArrowUp')y=Math.max(0,y-1);else if(k==='ArrowDown')y=Math.min(this.n-1,y+1);else move=false;
  if(move){this.active=y*this.n+x;let i=this.active;if(this.mode==='place'){this.previewAt(i);this.active=i}return}
  if(k===' '||k==='Enter'){if(this.active>=0){if(this.mode!=='place')this.use(this.active);else if(!this.board[this.active]){if(this.pending===this.active)this.confirm();else this.previewAt(this.active)}}return}
  if(k==='1')this.action('swap');if(k==='2')this.action('hammer');if(k==='3')this.action('undo');if(k==='4')this.action('order');if(k==='5')this.action('resonate')
 }
 index(x,y){let col=Math.floor((x-28)/this.cell),row=Math.floor((y-122)/this.cell);return col>=0&&col<this.n&&row>=0&&row<this.n?row*this.n+col:-1}
 pos(i){return [28+this.cell/2+(i%this.n)*this.cell,122+this.cell/2+Math.floor(i/this.n)*this.cell]}
 neighbors(i){const x=i%this.n,y=Math.floor(i/this.n),out=[];if(x)out.push(i-1);if(x<this.n-1)out.push(i+1);if(y)out.push(i-this.n);if(y<this.n-1)out.push(i+this.n);return out}
 group(i,board=this.board){let t=board[i];if(t<=0)return [];let seen=new Set([i]),q=[i];for(let j=0;j<q.length;j++)for(let k of this.neighbors(q[j]))if(board[k]===t&&!seen.has(k)){seen.add(k);q.push(k)}return q}
 snapshotNow(){this.snapshot={facets:this.facets,board:this.board.slice(),crafted:this.crafted.slice(),rocks:{...this.rocks},queue:this.queue.slice(),bag:this.bag.slice(),rng:this.rng,score:this.score,stage:this.stage,stageTarget:this.stageTarget,turns:this.turns,merges:this.merges,maxTier:this.maxTier,craftedMaxTier:this.craftedMaxTier,bestChain:this.bestChain,chain:this.chain,orders:this.orders,contractTier:this.contractTier,contractQty:this.contractQty,energy:this.energy,resonances:this.resonances,dust:this.dust,tech:[...this.tech],rocksCleared:this.rocksCleared,runeHits:this.runeHits,storms:this.storms,goalReached:this.goalReached,recoveryNotice:this.recoveryNotice,tools:{...this.tools}}}
 // Simulate the exact placement once. The preview and actual merge commit share this code.
 resolve(i,t){
  if(this.board[i]!==0||t<=0)return null;
  const board=this.board.slice(),crafted=this.crafted.slice(),rocks={...this.rocks},events=[],all=new Set(),broken=[],hits=new Set();let score=0,chain=0,dust=0,maxTier=t,energy=0,runeHits=0,finalTier=t;
  board[i]=t;crafted[i]=false;
  while(board[i]>0&&board[i]<=8){
   let g=this.group(i,board),v=board[i];if(g.length<3)break;
   chain++;let blast=v===8,hit=new Set();
   for(let k of g){all.add(k);for(let r of this.neighbors(k))if(board[r]===-1)hit.add(r);if(k!==i||blast){board[k]=0;crafted[k]=false}}
   board[i]=blast?0:v+1;crafted[i]=!blast;finalTier=board[i];maxTier=Math.max(maxTier,blast?8:v+1);
   const rune=this.runestones[i];if(rune){runeHits++;if(rune==='charge')energy+=16;if(rune==='dust')dust++}
   const gain=Math.round((blast?900+100*Math.min(5,g.length):16*v*g.length*(1+.45*(chain-1))*(rune==='gold'?1.5:1))*this.scoreFactor);
   score+=gain;dust+=1+(g.length>=5?1:0);
   for(let k of hit){hits.add(k);rocks[k]--;if(rocks[k]<=0){delete rocks[k];board[k]=0;crafted[k]=false;broken.push(k);score+=Math.round(24*this.scoreFactor);dust++}}
   events.push({group:g,tier:v,result:finalTier,gain});if(blast)break;
  }
  if(chain)energy+=chain*((this.difficulty==='casual'?20:this.difficulty==='expert'?12:16)+3*this.tech[1]);
  return {board,crafted,rocks,events,affected:[...all],broken,hits:[...hits],score,chain,dust,maxTier,energy,runeHits,finalTier}
 }
 forecastStorm(board){
  if(!this.world.storm||(this.turns+1)%this.world.storm!==0)return -1;
  let empty=board.flatMap((v,k)=>!v&&!(k in this.runestones)?[k]:[]);
  if(empty.length<=3)return -1;
  let rng=this.rng,bag=this.bag.slice();this.nextGem();let k=empty[Math.floor(this.random()*empty.length)];this.rng=rng;this.bag=bag;return k
 }
 triggerStorm(){if(!this.world.storm||this.turns%this.world.storm!==0)return;let empty=this.board.map((v,k)=>!v&&!(k in this.runestones)?k:-1).filter(k=>k!==-1);if(empty.length<=3)return;let k=empty[Math.floor(this.random()*empty.length)];this.board[k]=-1;this.crafted[k]=false;this.rocks[k]=this.difficulty==='expert'?2:1;this.storms++;this.rings.push({i:k,t:0,c:'#e6adff'});this.api.toast('结晶风暴：凝成冰岩！');if(this.bannerT<.5){this.banner='风暴降临 · 邻接合成可碎岩';this.bannerT=2}}
 canFacet(){return this.worldIndex>=2&&this.dust>=2&&!this.ended&&this.board.some((v,i)=>v>=2&&!this.crafted[i])}
 facet(i){if(!this.canFacet()||!Number.isInteger(i)||i<0||i>=this.board.length||this.board[i]<2||this.crafted[i]){this.api.toast('只能降阶未加印的原晶，须有2符尘');return false}this.snapshotNow();this.clearPreview();this.dust-=2;this.board[i]--;this.facets++;this.mode='place';this.banner='原晶降阶 · 配合下一次落子合成';this.bannerT=1.6;this.burst(i,'#b7e4ff',15);this.api.sfx('move');this.advance();return true}
 use(i){
  if(!Number.isInteger(i)||i<0||i>=this.board.length||this.selecting||this.techOpen||this.ended)return;
  if(this.mode==='resonate'){this.resonate(i);return}if(this.mode==='facet'){this.facet(i);return}
  if(this.mode==='hammer'){
   if(!this.board[i]){this.api.toast('这里没有晶体');return}if(!this.tools.hammer){this.mode='place';return}
   this.snapshotNow();this.clearPreview();let t=this.board[i];this.tools.hammer--;
   if(t<0)this.breakRock(i,2);else{this.board[i]=0;this.crafted[i]=false;this.burst(i,gemInfo(t)[1],16)}
   this.mode='place';this.dead=0;this.api.sfx('hit');this.banner='碎晶成功';this.bannerT=1.1;this.advance();return
  }
  if(this.board[i]){this.api.toast('请选择空白晶格');return}
  this.snapshotNow();this.clearPreview();let t=this.queue[0],m=this.resolve(i,t);if(!m)return;this.queue.shift();this.queue.push(this.nextGem());this.turns++;
  this.board=m.board;this.crafted=m.crafted;this.rocks=m.rocks;this.chain=m.chain;this.score+=m.score;this.dust+=m.dust;this.energy=Math.min(100,this.energy+m.energy);this.maxTier=Math.max(this.maxTier,m.maxTier);if(m.chain)this.craftedMaxTier=Math.max(this.craftedMaxTier,m.maxTier);this.merges+=m.chain;this.bestChain=Math.max(this.bestChain,m.chain);this.runeHits+=m.runeHits;this.rocksCleared+=m.broken.length;
  this.api.sfx('move');this.rings.push({i,t:0,c:gemInfo(t)[1]});
  for(let e of m.events){for(let k of e.group)this.burst(k,gemInfo(e.tier)[1],9);let p=this.pos(i);this.floats.push({x:p[0],y:p[1]-12,txt:'+'+e.gain,t:0,c:gemInfo(e.result||8)[3]});this.rings.push({i,t:0,c:gemInfo(e.result||8)[1]})}
  for(let k of m.broken){this.burst(k,'#bfeaff',20);this.rings.push({i:k,t:0,c:'#aadfff'})}
  if(m.chain){this.api.sfx(m.chain>1?'win':'collect');this.banner=m.finalTier===0?'幻灵大爆发':(m.chain>1?'连锁 ×'+m.chain+' · ':'成功炼成 ')+gemInfo(m.finalTier)[0]+' Lv.'+m.finalTier;this.bannerT=1.65}
  let mergeBanner=m.chain?this.banner:'';this.triggerStorm();this.advance();if(mergeBanner&&!this.goalReached&&!this.board.every(Boolean)){this.banner=mergeBanner;this.bannerT=1.65}
 }
 burst(i,c,n){let [x,y]=this.pos(i);for(let j=0;j<n;j++){if(this.parts.length>140)break;let a=rnd(0,6.283),v=rnd(18,138);this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:rnd(.24,.7),c,s:rnd(1.5,4.5)})}}
 finish(){if(this.ended||this.selecting)return;this.ended=true;let key=this.worldIndex+':'+this.difficulty,prev=this.records[key]||{score:0,tier:0,clears:0},qualified=this.campaignReady();this.records[key]={score:Math.max(Number(prev.score)||0,this.score),tier:Math.max(Number(prev.tier)||0,this.craftedMaxTier),clears:(Number(prev.clears)||0)+(qualified?1:0)};saveRecords(this.recordKey,this.records);this.api.end(this.score,this.world.name+' · 工坊结算',this.campaign?(qualified?'远征目标全部达成！':'本次尚有远征目标未完成，继续规划合成与订单。'):'先把同阶连在一起，再寻找落点触发连锁。每次救场都很珍贵。',[['合成次数',this.merges],['亲手炼成','Lv.'+this.craftedMaxTier],['最长连锁',this.bestChain],['完成订单',this.orders],['破除冰岩',this.rocksCleared],['刻纹发动',this.runeHits]],{campaignQualified:qualified})}
 update(dt){if(this.ended)return;dt=clamp(dt,0,.1);this.t+=dt;this.flash=Math.max(0,this.flash-dt);this.bannerT=Math.max(0,this.bannerT-dt);for(let p of this.parts){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=140*dt;p.vx*=.97}this.parts=this.parts.filter(p=>p.t<p.life);for(let r of this.rings)r.t+=dt;this.rings=this.rings.filter(r=>r.t<.55);for(let f of this.floats)f.t+=dt;this.floats=this.floats.filter(f=>f.t<1.1);
  if(this.selecting)return;
  if(!this.board.every(Boolean)||this.canSave()){this.dead=0;return}
  if(this.dead<=0)this.dead=3;else{this.dead-=dt;if(this.dead<=0)this.finish()}
 }
 draw(ctx){
  let bg=ctx.createLinearGradient(0,0,480,680);bg.addColorStop(0,'#151338');bg.addColorStop(.53,'#0c1530');bg.addColorStop(1,'#081c2a');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);if(this.art?.complete&&this.art.naturalWidth){let s=Math.max(W/this.art.naturalWidth,H/this.art.naturalHeight);ctx.save();ctx.globalAlpha=.44;ctx.drawImage(this.art,(W-this.art.naturalWidth*s)/2,(H-this.art.naturalHeight*s)/2,this.art.naturalWidth*s,this.art.naturalHeight*s);ctx.restore()}
  let light=ctx.createRadialGradient(240,245,0,240,245,370);light.addColorStop(0,rgba(this.world.base,.15));light.addColorStop(1,rgba(this.world.base,0));ctx.fillStyle=light;ctx.fillRect(0,0,480,680);
  this.stars.forEach(([x,y,r,p])=>circle(ctx,x,y,r,'rgba(167,216,255,'+(.12+.18*(.5+.5*Math.sin(this.t*1.3+p)))+')'));
  box(ctx,20,17,440,87,16,'rgba(28,35,70,.85)','#5e5d9a');
  text(ctx,this.world.name,35,37,21,this.world.base,'left',true);box(ctx,302,23,142,26,8,'#31435b','#8390b2');text(ctx,'工艺 · 符尘 '+this.dust,373,36,13,'#f8e3b2','center',true);
  text(ctx,'合成品 Lv.'+this.contractTier+' ×'+this.contractQty+' · '+this.contractCount()+'/'+this.contractQty,35,62,14,'#e7d3a7');box(ctx,308,49,136,26,8,this.canDeliver()?'#527c78':'#29395b',this.canDeliver()?'#a3f7d7':'#556588');text(ctx,this.canDeliver()?'提交订单':'暂缺晶体',376,62,13,this.canDeliver()?'#e9fff5':'#b3bfd8','center',true);
  box(ctx,35,81,410,7,4,'#343151');box(ctx,35,81,410*clamp(this.score/(this.campaign?this.rules.goal:this.stageTarget),0,1),7,4,this.world.base);
  text(ctx,this.campaign?('合成 '+this.merges+'/'+this.rules.merges+' · 炼成 Lv.'+this.craftedMaxTier+'/'+this.rules.tier+' · 订单 '+this.orders+'/'+this.rules.orders+' · '+this.score+'/'+this.rules.goal):'✦ 合成 +50%    ϟ 共振 +16    ◇ 符尘 +1',240,98,this.campaign?11:12,'#c1d0ec','center',true);
  box(ctx,20,114,440,435,20,'#111c38','#7775bd',1.6);
  let p=this.cell/2-4,pv=this.preview;
  for(let i=0;i<this.board.length;i++){let [x,y]=this.pos(i),v=this.board[i],selected=this.active===i,isHammer=this.mode==='hammer',canFacet=this.mode==='facet'&&v>=2&&!this.crafted[i];
   let inRow=this.mode==='resonate'&&(Math.floor(i/this.n)===Math.floor(this.active/this.n)||this.tech[1]>=2&&i%this.n===this.active%this.n),isOrder=v===this.contractTier&&this.crafted[i],affected=pv&&pv.affected.includes(i),rockHint=pv&&pv.hits.includes(i),stormHint=pv&&pv.storm===i,rune=this.runestones[i],runeCol={gold:'#ffe4a2',charge:'#9aefff',dust:'#efb3ff'}[rune];
   let inner=ctx.createLinearGradient(x-p,y-p,x+p,y+p);inner.addColorStop(0,v?'#26375c':'#1b2544');inner.addColorStop(1,v?'#142346':'#11203b');
   box(ctx,x-p,y-p,p*2,p*2,12,affected?'#3c5f60':rockHint?'#456177':stormHint?'#633b5a':inner,canFacet?'#b3eaff':affected?'#79f8d6':rockHint?'#bfe7ff':stormHint?'#f8b2fc':inRow?'#b4c8ff':selected?(isHammer?'#ffc07c':'#91eed8'):(rune?runeCol:isOrder?'#e8c27d':v?'#3b5179':'#2a4260'),affected||rockHint||stormHint||inRow||selected||rune||isOrder?2.5:1);
   if(v>0){gem(ctx,x,y-3,v,p*.68);text(ctx,gemInfo(v)[0],x,y+p-7,10,this.crafted[i]?'#ffe4a2':'#c5d8ed','center');if(this.crafted[i])text(ctx,'✓',x+p-11,y-p+11,11,'#ffe4a2','center',true)}
   else if(v===-1){poly(ctx,[[x-p*.66,y-p*.4],[x-p*.15,y-p*.74],[x+p*.67,y-p*.32],[x+p*.5,y+p*.55],[x-p*.48,y+p*.61]],'#497590','#b9e5f7',1.5);line(ctx,x-p*.15,y-p*.74,x+p*.13,y,'#b9e7f8',2);line(ctx,x+p*.13,y,x-p*.34,y+p*.34,'#d6e8fa',1.5);text(ctx,'岩 '+this.rocks[i],x,y+1,13,'#eefaff','center',true)}
   else if(stormHint){text(ctx,'将结冰',x,y,12,'#ffbdff','center',true)}else if(pv&&this.pending===i){gem(ctx,x,y-1,pv.finalTier||8,p*.63,.72);text(ctx,pv.chain?(pv.finalTier?'升至 Lv.'+pv.finalTier:'大爆发'):'放置 Lv.'+this.queue[0],x,y+p-8,11,'#a7ffea','center',true)}else{line(ctx,x-5,y,x+5,y,selected?'#88e4d6':'#345273',1.6);line(ctx,x,y-5,x,y+5,selected?'#88e4d6':'#345273',1.6)}
   if(rune){circle(ctx,x-p+10,y-p+10,8,rgba(runeCol,.18));text(ctx,rune==='gold'?'✦':rune==='charge'?'ϟ':'◇',x-p+10,y-p+10,12,runeCol,'center',true)}
   if(isHammer&&v){line(ctx,x-p*.7,y-p*.7,x-p*.45,y-p*.45,'#ffc285',2);line(ctx,x+p*.7,y+p*.7,x+p*.45,y+p*.45,'#ffc285',2)}
  }
  for(let r of this.rings){let [x,y]=this.pos(r.i);ctx.beginPath();ctx.arc(x,y,14+r.t*91,0,Math.PI*2);ctx.strokeStyle=rgba(r.c,(1-r.t/.55)*.9);ctx.lineWidth=3;ctx.stroke()}
  this.parts.forEach(p=>circle(ctx,p.x,p.y,p.s*(1-p.t/p.life),rgba(p.c,1-p.t/p.life)));
  this.floats.forEach(f=>text(ctx,f.txt,f.x,f.y-55*f.t,18,rgba(f.c,Math.min(1,(1.1-f.t)*3)),'center',true));
  box(ctx,20,552,440,48,12,'#192b48','#4e5889');
  text(ctx,'当前',36,570,12,'#c5cdef');gem(ctx,94,576,this.queue[0],20);text(ctx,'Lv.'+this.queue[0]+' '+gemInfo(this.queue[0])[0],122,577,15,'#fff','left',true);
  line(ctx,242,558,242,594,'#53638c',1);text(ctx,'后续',252,577,12,'#aeb9d7');gem(ctx,329,576,this.queue[1],16,.95);gem(ctx,395,576,this.queue[2],16,.7);text(ctx,pv?((pv.chain?'绿框合成 · 连锁 '+pv.chain+' · +'+pv.score:'仅放置，不合成')+(pv.storm>=0?' · 紫格结冰':' · 再点确认')):(this.mode==='place'?'点空格预览 · 再点确认 · ✦增分 / ϟ充能 / ◇符尘':this.mode==='hammer'?'选择要碎除的晶格':this.mode==='facet'?'点发光原晶降一阶 · 2符尘':'选择要净化的行'),240,611,12,pv&&pv.chain?'#8cf5d7':'#d1dee7','center',true);
  let tools=[['换晶',this.tools.swap+' 次','#8ed7f2'],['锤击',this.tools.hammer+' 次','#ffc078'],['撤销',this.tools.undo+' 次','#c6b2ff'],['共振',this.energy+'%','#8cf0ed']];tools.forEach(([label,n,color],i)=>{let x=20+i*111,sel=i===1&&this.mode==='hammer'||i===3&&this.mode==='resonate';box(ctx,x,626,106,44,12,sel?'#365c65':'#1d2c47',sel?'#b6ffea':i===3&&this.energy>=100?'#8cf0ed':'#455a80',sel?2:1);text(ctx,label,x+10,641,15,color,'left',true);text(ctx,n,x+96,658,13,'#e7e6f6','right');if(i===3){box(ctx,x+10,663,86,5,3,'#40556e');box(ctx,x+10,663,86*this.energy/100,5,3,'#8cf0ed')}});
  if(this.bannerT>0&&!pv){let alpha=Math.min(1,this.bannerT*2.5);box(ctx,20,601,440,22,9,rgba('#123040',alpha*.98),rgba('#b7f7df',alpha*.65));text(ctx,this.banner,240,612,13,rgba('#e4fff7',alpha),'center',true)}
  if(this.flash>0){ctx.fillStyle='rgba(143,248,205,'+(this.flash*.09)+')';ctx.fillRect(0,0,W,H)}
  if(this.selecting){box(ctx,28,131,424,443,22,'#171f3c','#a4a0d7',1.7);text(ctx,'选一座晶石工坊',240,161,24,'#f2e1ff','center',true);text(ctx,'相邻三枚升阶 · '+difficultyLabel(this.difficulty)+' '+Math.round(100*this.scoreFactor)+'% 计分',240,183,13,'#b9b5d6','center');WORLDS.forEach((w,i)=>{let x=42+(i%2)*198,y=201+Math.floor(i/2)*92,sel=i===this.worldIndex;box(ctx,x,y,190,82,12,sel?'#354566':'#202b49',sel?w.base:'#53617e',sel?2:1);text(ctx,w.name,x+12,y+18,17,w.base,'left',true);let parts=w.desc.split(' · '),rec=this.records[i+':'+this.difficulty];text(ctx,parts[0]+' · '+(w.n===6?'6×6':'5×5'),x+12,y+40,11,'#d3d9ed');text(ctx,rec?'纪录 '+rec.score+' · Lv.'+rec.tier:(parts[1].length>14?parts[1].slice(0,14):parts[1]),x+12,y+61,11,'#c0c8df');if(sel)text(ctx,'✓',x+173,y+18,13,w.base,'center',true)});box(ctx,42,490,396,64,13,this.world.base);text(ctx,'进入 '+this.world.name,240,523,20,'#14263d','center',true)}
  if(this.techOpen){box(ctx,36,145,408,407,22,'#1b2545','#c6b3fc',1.8);text(ctx,'符尘锻造 · 本局永久',240,178,23,'#f2e1ff','center',true);text(ctx,'剩余符尘 '+this.dust+' · 合成、订单、碎岩可获取',240,202,13,'#bcbfda','center');TECHS.forEach((tech,i)=>{let y=220+i*78,lv=this.tech[i],allowed=lv<3&&this.dust>=this.techCost(i);box(ctx,50,y,380,69,12,allowed?'#3a4562':'#252e4c',allowed?tech.col:'#596585');text(ctx,tech.name+' Lv.'+lv+'/3',65,y+18,17,tech.col,'left',true);text(ctx,lv>=3?'已满级':this.techCost(i)+' 尘',411,y+18,14,allowed?'#ffe9a8':'#b5bfd4','right',true);text(ctx,tech.desc,65,y+46,12,'#d1d9ef')});box(ctx,50,478,380,57,13,'#394465','#7786aa');text(ctx,'返回工坊',240,506,18,'#e1eaff','center',true)}
 }
}

global.ArcadeNew=Object.assign(global.ArcadeNew||{}, {crystal:Crystal});
})(typeof window==='undefined'?globalThis:window);

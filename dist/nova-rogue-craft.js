(function(g){
'use strict';
const W=480,H=680,PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}};
const shuffle=(arr,r)=>{for(let i=arr.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
function box(c,x,y,w,h,r,fill,stroke,lw=1){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function txt(c,s,x,y,size=14,color='#f4f6e7',align='left',weight='600'){c.fillStyle=color;c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y)}
function circle(c,x,y,r,col,stroke,lw=1){c.beginPath();c.arc(x,y,r,0,TAU);if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function poly(c,pts,fill,stroke,lw=1){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function line(c,x,y,xx,yy,col,lw=1){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()}
function gem(c,x,y,r,col='#b4ffd8'){poly(c,[[x,y-r],[x+r*.8,y-2],[x+r*.45,y+r*.75],[x-r*.45,y+r*.75],[x-r*.8,y-2]],col,'#ffffff93');poly(c,[[x,y-r],[x+r*.45,y+r*.75],[x-r*.45,y+r*.75]],'#ffffff2f');line(c,x,y-r,x,y+r*.5,'#ffffffb5')}
function art(k){if(typeof Image==='undefined')return null;const im=new Image();im.src=(g.ARCADE_IMAGES&&g.ARCADE_IMAGES[k])||k+'.webp';return im}
function bg(c,img,a,b,alpha=.22){const gr=c.createLinearGradient(0,0,0,H);gr.addColorStop(0,a);gr.addColorStop(1,b);c.fillStyle=gr;c.fillRect(0,0,W,H);if(img&&img.complete&&img.naturalWidth){const s=Math.max(W/img.naturalWidth,H/img.naturalHeight);c.save();c.globalAlpha=alpha;c.drawImage(img,(W-img.naturalWidth*s)/2,(H-img.naturalHeight*s)/2,img.naturalWidth*s,img.naturalHeight*s);c.restore()}}
function button(a,label,active=false,disabled=false){return '<button class="ctrl'+(active?' good':'')+'" data-action="'+a+'"'+(disabled?' disabled':'')+' style="min-width:0;flex:1;font-size:12px;padding:7px 3px">'+label+'</button>'}
function notify(game,str,type='move'){game.msg=str;game.msgT=3.4;if(game.api.sfx)game.api.sfx(type)}
const modeName={casual:'轻松',normal:'标准',expert:'专家'},scoreFactor={casual:.85,normal:1,expert:1.12};
const adjustedScore=game=>Math.floor(game.score*scoreFactor[game.difficulty]);
function menu(c,game,list,title,sub,accent,action){
 box(c,25,92,430,492,20,'#132c2ef2','#e3f9dc4d');txt(c,title,240,120,23,accent,'center','800');txt(c,sub,240,152,12,'#c2e5d3','center');
 for(let i=0;i<6;i++){const x=40+(i%2)*204,y=184+Math.floor(i/2)*96,on=game.selected===i;box(c,x,y,196,86,11,on?'#36524af4':'#1e3840f1',on?accent:'#a5c8bc40',on?2:1);txt(c,'0'+(i+1)+'  '+list[i].name,x+12,y+23,16,on?accent:'#e9f3e0');txt(c,list[i].brief,x+12,y+47,11,'#c0d7cd');txt(c,on?'已选择':'点击选择',x+12,y+68,10,on?accent:'#779c98')}
 box(c,40,491,400,66,14,accent);txt(c,action+' '+list[game.selected].name,240,524,20,'#132e31','center','800');
}
function menuTap(game,x,y){if(x>=40&&x<=440&&y>=184&&y<472){let i=Math.floor((y-184)/96)*2+Math.floor((x-40)/204);if(i>=0&&i<6)game.choose(i)}else if(x>=40&&x<=440&&y>=491&&y<=557)game.begin()}
function menuAction(game,a){if(a==='prev')game.choose((game.selected+5)%6);if(a==='next')game.choose((game.selected+1)%6);if(a==='begin')game.begin()}
function selectControls(){return button('prev','‹ 上一关')+button('next','下一关 ›')+button('begin','开始',true)}

// ===== 森语遗迹 =====
const RST=[
 {name:'绿荫石门',brief:'钥匙 · 2枚森晶',desc:'取得钥匙，打开石门，携带2枚森晶撤离。',relic:2,enemies:2,traps:0,rune:0,boss:0,turns:155,goal:800,theme:'#b9f0b4',ground:'#284b40',wall:'#30483b'},
 {name:'蘑雾回廊',brief:'毒菇 · 3枚森晶',desc:'穿越毒菇回廊，打开石门，携带3枚森晶撤离。',relic:3,enemies:3,traps:2,rune:0,boss:0,turns:172,goal:1050,theme:'#f2b8e3',ground:'#49415b',wall:'#433d4b'},
 {name:'萤石古井',brief:'侧殿灵印 · 3枚森晶',desc:'激活符石并开门，收集3枚森晶，抵达古井。',relic:3,enemies:3,traps:3,rune:1,boss:0,turns:180,goal:1250,theme:'#b4dfff',ground:'#244f60',wall:'#354754'},
 {name:'苔藓迷宫',brief:'顺序灵印 · 4枚森晶',desc:'激活2块符石、打开石门，带走4枚森晶。',relic:4,enemies:4,traps:3,rune:2,boss:0,turns:195,goal:1550,theme:'#d1ec8e',ground:'#364e32',wall:'#3b5034'},
 {name:'银叶神殿',brief:'多座侧殿 · 守殿者',desc:'打开石门、激活符石、击败守殿者并带走4枚森晶。',relic:4,enemies:4,traps:4,rune:1,boss:1,turns:206,goal:1750,theme:'#f5daa0',ground:'#4d443c',wall:'#4d473e'},
 {name:'森灵圣窟',brief:'灵印仪式 · 守护灵',desc:'激活2块符石、开门、击败守护灵、带走5枚森晶并撤离。',relic:5,enemies:5,traps:5,rune:2,boss:1,turns:218,goal:2200,theme:'#b6f5e1',ground:'#2c5550',wall:'#274547'}
];
const RM={casual:{hp:18,potions:4,light:4,turn:1.22,foe:0,view:3},normal:{hp:15,potions:3,light:3,turn:1,foe:0,view:2},expert:{hp:13,potions:3,light:2,turn:.92,foe:1,view:2}};
const N=11,DX=20,DY=143,S=40;
function neighbors(i){return [i%N>0?i-1:-1,i%N<N-1?i+1:-1,i>=N?i-N:-1,i<N*(N-1)?i+N:-1].filter(n=>n>=0)}
function flood(tiles,start,allow){let q=[start],prev=new Map([[start,-1]]),d=new Map([[start,0]]);for(let p=0;p<q.length;p++){let i=q[p];for(let n of neighbors(i))if(!prev.has(n)&&tiles[n]!==null&&(!allow||allow(n))){q.push(n);prev.set(n,i);d.set(n,d.get(i)+1)}}return {q,prev,d}}
function backtrack(prev,end){const a=[];if(!prev.has(end))return a;while(end!==-1){a.unshift(end);end=prev.get(end)}return a}
const SEALS=[{name:'月',col:'#d6d7ff'},{name:'叶',col:'#bceac3'},{name:'焰',col:'#ffcf8b'},{name:'潮',col:'#8de5ed'}];
function sealCandidates(tiles,path,gate){let f=flood(tiles,path[0],n=>n!==gate),main=new Set(path);return f.q.filter(n=>!main.has(n)).map(n=>{let route=backtrack(f.prev,n),anchor=route.findLast(i=>main.has(i));return {n,anchor:path.indexOf(anchor),branch:route[route.indexOf(anchor)+1],depth:route.length-route.indexOf(anchor)-1}}).filter(q=>q.depth>=2)}
function maze(R,level,foe,sealCount=0){
 const start=N+1;let tiles,path,exit;
 // DFS spanning tree; guarantee route long enough for all progression objects.
 for(let attempt=0;attempt<500;attempt++){
  tiles=Array(N*N).fill(null);tiles[start]={type:'floor'};let stack=[start];
  while(stack.length){let i=stack[stack.length-1],opts=[[-2,0],[2,0],[0,-2],[0,2]].map(([dx,dy])=>[i%N+dx,Math.floor(i/N)+dy]).filter(([x,y])=>x>0&&x<N-1&&y>0&&y<N-1&&tiles[x+y*N]===null);if(!opts.length){stack.pop();continue}let [x,y]=opts[Math.floor(R()*opts.length)],j=x+y*N;tiles[(j+i)/2]={type:'floor'};tiles[j]={type:'floor'};stack.push(j)}
  let f=flood(tiles,start);exit=f.q.reduce((max,n)=>f.d.get(n)>f.d.get(max)?n:max,start);path=backtrack(f.prev,exit);if(path.length>=34&&(!sealCount||sealCandidates(tiles,path,path[Math.floor((path.length-3)*.60)+1]).length>=sealCount))break;
 }
 // Fallback remains connected even if an unlucky short tree occurred.
 let slots=path.slice(1,-1),used=new Set(),take=(fraction)=>{let index=Math.floor((slots.length-1)*fraction),cands=slots.map((i,j)=>[i,Math.abs(index-j)]).filter(([i])=>!used.has(i)).sort((a,b)=>a[1]-b[1]);if(!cands.length)return -1;let i=cands[0][0];used.add(i);return i};
 let place=(f,type,extra={})=>{let i=take(f);if(i>=0)tiles[i]={type,...extra};return i};
 let key=place(.09,'key'),runes=[];for(let j=0;j<level.rune;j++)runes.push(place(.30+j*.12,'rune'));
 let gate=place(.60,'gate'),relics=[];for(let j=0;j<level.relic;j++)relics.push(place(.16+.69*j/Math.max(1,level.relic-1),'relic'));
 let bosses=[];if(level.boss)bosses.push(place(.96,'enemy',{kind:'boss',hp:8+foe,max:8+foe,dmg:3}));
 let enemies=[];for(let j=0;j<level.enemies;j++){let hp=3+(j%2)+foe,kind=['sprout','spore','stone'][j%3];enemies.push(place(.20+.68*j/Math.max(1,level.enemies-1),'enemy',{kind,hp,max:hp,dmg:kind==='stone'?2:1}))}
 for(let j=0;j<level.traps;j++)place(.25+.56*j/Math.max(1,level.traps-1),'trap',{armed:true});
 // Two guaranteed herbal caches on the main trail; side branches reward optional exploration.
 place(.48,'potion');place(.79,'lantern');
 let candidates=sealCandidates(tiles,path,gate),seals=[];if(sealCount){if(candidates.length<sealCount)throw Error('No reachable seal chambers');let branches=new Set;for(let k=0;k<sealCount;k++){let pool=candidates.filter(q=>!branches.has(q.branch));if(!pool.length)pool=candidates;pool.sort((a,b)=>b.depth-a.depth||a.anchor-b.anchor);let sample=pool.slice(0,Math.min(pool.length,3)),p=sample[Math.floor(R()*sample.length)];seals.push({i:p.n,anchor:p.anchor,depth:p.depth,branch:p.branch});branches.add(p.branch);candidates=candidates.filter(q=>q.n!==p.n)}
  // Traversal order is published at the start; tougher chapters have a less direct ritual.
  seals.sort((a,b)=>a.anchor-b.anchor||a.depth-b.depth);if(foe&&sealCount>=2)seals.reverse();else if(sealCount>=3){const a=seals[1];seals[1]=seals[2];seals[2]=a}
  let glyphs=shuffle(SEALS.map((_,i)=>i),R);for(let j=0;j<seals.length;j++){let q=seals[j];q.glyph=glyphs[j];tiles[q.i]={type:'seal',glyph:q.glyph}}
 }
 let side=shuffle(tiles.map((t,i)=>t&&!path.includes(i)&&t.type!=='seal'?i:-1).filter(i=>i>=0),R);
 side.slice(0,Math.min(5,side.length)).forEach((i,j)=>{tiles[i]={type:j===2?'lantern':j===4?'potion':'coin'}});
 tiles[start]={type:'floor'};tiles[exit]={type:'exit'};
 return {tiles,start,exit,path,key,runes,gate,relics,bosses,enemies,seals};
}
class Ruins{
 constructor(api){this.api=api;this.difficulty=RM[api.difficulty]?api.difficulty:'normal';this.cfg=RM[this.difficulty];this.scenario=api.scenario&&api.scenario.stage?api.scenario:null;this.selected=this.scenario?clamp(this.scenario.stage-1,0,5):0;this.selecting=!this.scenario;this.image=art('ruins');this.done=false;this.clock=0;this.choose(this.selected)}
 choose(i,seed){if(this.done)return;this.selected=i;this.level=RST[i];let s=seed===undefined?(this.scenario?.quickPlay?this.scenario.seed:this.scenario?89173+i*57403:Math.floor(Math.random()*4e9)):seed;this.seed=s;this.sealCount=Math.max(0,[0,0,1,2,2,3][i]+(i>=4&&this.difficulty==='expert'?1:0)-(i>=3&&this.difficulty==='casual'?1:0));this.map=maze(rng(s),this.level,this.cfg.foe,this.sealCount);this.seals=0;this.sealHistory=[];this.image=art(i>=2?'scene-ruins-shrine':'ruins');this.tiles=this.map.tiles;this.pos=this.map.start;this.hp=this.cfg.hp;this.potions=this.cfg.potions;this.light=this.cfg.light;this.turnLimit=Math.floor(this.level.turns*this.cfg.turn);if(this.sealCount){let from=this.map.start,walks=0;for(let to of [...this.map.seals.map(q=>q.i),this.map.exit]){walks+=flood(this.tiles,from).d.get(to);from=to}const slack={casual:[0,0,92,85,78,72],normal:[0,0,72,64,56,48],expert:[0,0,62,55,48,42]}[this.difficulty][i];this.turnLimit=Math.min(this.turnLimit,walks+this.level.enemies*2+this.level.boss*5+slack)}this.turns=0;this.score=0;this.keyCount=0;this.opened=0;this.runes=0;this.relics=0;this.kills=0;this.bossKills=0;this.disarmed=0;this.potionUses=0;this.lightUses=0;this.coins=0;this.seen=new Set();this.visited=new Set([this.pos]);this.walk=[];this.walkWait=0;this.pulse=false;this.msg='';this.msgT=0;this.fx=[];this.reveal(this.cfg.view)}
 begin(){if(this.selecting){this.selecting=false;notify(this,'轻点相邻方格前进；发光图标是可拾取物')}}
 reveal(r){let x=this.pos%N,y=Math.floor(this.pos/N);for(let yy=Math.max(0,y-r);yy<=Math.min(N-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(N-1,x+r);xx++)if(Math.abs(x-xx)+Math.abs(y-yy)<=r+1)this.seen.add(xx+yy*N)}
 hud(){if(this.selecting)return [{label:'探险地',value:(this.selected+1)+'/6',color:this.level.theme},{label:'森晶目标',value:this.level.relic},{label:'命灯',value:this.hp},{label:'模式',value:modeName[this.difficulty]}];return [{label:'生命',value:this.hp+'/'+this.cfg.hp,color:'#ffb5ae'},{label:'森晶',value:this.relics+'/'+this.level.relic,color:this.level.theme},{label:'机关',value:(this.runes+this.opened+this.seals)+'/'+(1+this.level.rune+this.sealCount),color:'#e8ca7e'},{label:'步数',value:this.turns+'/'+this.turnLimit,color:this.turns>this.turnLimit*.85?'#ffb5ae':'#aacbc5'}]}
 control(){if(this.selecting)return selectControls();return button('up','↑')+button('left','←')+button('down','↓')+button('right','→')+button('light','灯火 '+this.light,this.pulse,!this.light)+button('heal','药水 '+this.potions,false,!this.potions||this.hp===this.cfg.hp)}
 update(dt){if(this.done)return;dt=clamp(dt,0,.1);this.clock+=dt;this.msgT=Math.max(0,this.msgT-dt);this.fx=this.fx.filter(o=>(o.t-=dt)>0);if(this.walk.length&&!this.selecting){this.walkWait-=dt;if(this.walkWait<=0){let next=this.walk.shift();if(!this.step(next))this.walk=[];this.walkWait=.11}}}
 actDir(dx,dy){this.walk=[];let x=this.pos%N+dx,y=Math.floor(this.pos/N)+dy;if(x<0||x>=N||y<0||y>=N)return;this.step(x+y*N)}
 action(a){if(this.done)return;if(this.selecting){menuAction(this,a);return}if(a==='up')this.actDir(0,-1);if(a==='down')this.actDir(0,1);if(a==='left')this.actDir(-1,0);if(a==='right')this.actDir(1,0);if(a==='heal'&&this.potions&&this.hp<this.cfg.hp){this.walk=[];this.potions--;this.potionUses++;this.hp=Math.min(this.cfg.hp,this.hp+6);notify(this,'服下草药，恢复生命','heal');this.pulse=false}else if(a==='light'&&this.light){this.walk=[];this.pulse=!this.pulse;if(this.pulse)notify(this,'灯火就绪：点击相邻怪物或陷阱');else notify(this,'收起灯火')}}
 key(k,d){if(!d||this.done)return;if(this.selecting){if(k==='ArrowLeft')this.choose((this.selected+5)%6);if(k==='ArrowRight')this.choose((this.selected+1)%6);if(k==='Enter'||k===' ')this.begin();return}const a={ArrowUp:'up',w:'up',W:'up',ArrowLeft:'left',a:'left',A:'left',ArrowDown:'down',s:'down',S:'down',ArrowRight:'right',d:'right',D:'right',h:'heal',H:'heal',f:'light',F:'light'}[k];if(a)this.action(a)}
 pointer(type,x,y){if(type!=='down'||this.done)return;if(this.selecting){menuTap(this,x,y);return}this.walk=[];if(x<DX||x>=DX+N*S||y<DY||y>=DY+N*S)return;let i=Math.floor((x-DX)/S)+Math.floor((y-DY)/S)*N;if(neighbors(this.pos).includes(i)){this.step(i);return}if(!this.seen.has(i)||!this.tiles[i]){notify(this,'先探索近处的走廊');return}if(this.pulse){notify(this,'灯火只能用于相邻危机');return}
 let f=flood(this.tiles,this.pos,n=>this.visited.has(n)||n===i);let path=backtrack(f.prev,i).slice(1);if(path.length){this.walk=path;this.walkWait=0}else notify(this,'先逐格开辟通道')}
 fxAt(i,label,color){this.fx.push({i,text:label,color,t:.7})}
 turn(){this.turns++;if(this.turns>=this.turnLimit&& !this.done){this.finish(false,'灯火燃尽，尚未抵达归途');return false}return true}
 step(i){if(this.done||this.selecting||!neighbors(this.pos).includes(i)||!this.tiles[i])return false;const t=this.tiles[i];if(t.type==='gate'&&!this.opened){if(this.runes<this.level.rune||!this.keyCount||this.seals<this.sealCount){notify(this,this.seals<this.sealCount?'侧殿灵印尚未按顺序点亮':'需要钥匙与全部符文');return false}this.opened=1;this.keyCount--;this.tiles[i]={type:'floor'};this.score+=180;this.fxAt(i,'开门 +180',this.level.theme)}
 if(t.type==='enemy'){
  let dmg=2;if(this.pulse&&this.light){this.light--;this.lightUses++;this.pulse=false;dmg=4;this.fxAt(i,'灯火 -4','#ffdca2')}else this.fxAt(i,'-'+dmg,'#f4c6bb');
  t.hp-=dmg;
  if(t.hp>0){if(dmg===2){this.hp-=t.dmg;notify(this,'受到反击 -'+t.dmg,'hit')}else notify(this,'灯火灼伤怪物，无反击','hit');if(this.hp<=0){this.hp=0;this.finish(false,'生命耗尽，遗迹仍未解封');return false}this.turn();return false}
  this.kills++;if(t.kind==='boss'){this.bossKills++;this.score+=350;this.fxAt(i,'守护灵 +350','#ffd789')}else{this.score+=85;this.fxAt(i,'击退 +85','#d5f1b5')}this.tiles[i]={type:'floor'};notify(this,'击退了'+(t.kind==='boss'?'遗迹守护灵':'幽林怪物'),'collect');
 }else if(t.type==='trap'&&t.armed){if(this.pulse&&this.light){this.light--;this.lightUses++;this.pulse=false;this.disarmed++;this.score+=30;this.fxAt(i,'净化 +30','#b5f1d3');notify(this,'灯火净化了毒蕨','move')}else{this.hp-=2;this.fxAt(i,'毒蕨 -2','#ffb8a6');notify(this,'触发毒蕨，生命 -2','hit');if(this.hp<=0){this.hp=0;this.finish(false,'生命耗尽，未能穿越陷阱');return false}}this.tiles[i]={type:'floor'}}
 else if(t.type==='key'){this.keyCount++;this.score+=100;this.tiles[i]={type:'floor'};this.fxAt(i,'钥匙 +100','#f9ce86');notify(this,'取得古老石门钥匙','collect')}
 else if(t.type==='seal'){let next=this.map.seals[this.seals];if(next&&next.i===i){this.seals++;this.sealHistory.push(t.glyph);this.score+=85;this.tiles[i]={type:'floor'};this.fxAt(i,'灵印 +85',SEALS[t.glyph].col);notify(this,'点亮 '+SEALS[t.glyph].name+' 印 · '+this.seals+'/'+this.sealCount,'collect')}else{notify(this,'灵印顺序错误，下一枚：'+SEALS[next.glyph].name+' 印');this.fxAt(i,'顺序未到','#f4c1a1')}}
 else if(t.type==='rune'){this.runes++;this.score+=115;this.tiles[i]={type:'floor'};this.fxAt(i,'符文 +115','#abecf0');notify(this,'激活了一块符文','collect')}
 else if(t.type==='relic'){this.relics++;this.score+=190;this.tiles[i]={type:'floor'};this.fxAt(i,'森晶 +190',this.level.theme);notify(this,'收集到森晶 '+this.relics+'/'+this.level.relic,'collect')}
 else if(t.type==='potion'){this.potions++;this.score+=20;this.tiles[i]={type:'floor'};notify(this,'拾取一瓶草药','collect')}
 else if(t.type==='lantern'){this.light++;this.score+=20;this.tiles[i]={type:'floor'};notify(this,'补充一束灯火','collect')}
 else if(t.type==='coin'){this.coins++;this.score+=45;this.tiles[i]={type:'floor'};this.fxAt(i,'密藏 +45','#ffe6a3')}
 this.pos=i;this.visited.add(i);this.reveal(this.cfg.view);this.turns++;
 if(t.type==='exit'){
  const win=this.relics>=this.level.relic&&this.opened&&this.runes>=this.level.rune&&this.seals===this.sealCount&&this.bossKills>=this.level.boss;
  if(win){this.score+=230+this.hp*9+Math.max(0,this.turnLimit-this.turns)*2;this.finish(true);return true}
  notify(this,'归门未亮：缺少机关、森晶或首领目标');this.fxAt(i,'尚未完成','#ffc6a3')
 }
 if(this.turns>=this.turnLimit){this.finish(false,'灯火燃尽，尚未抵达归途');return false}
 return true;
 }
 finish(ok,reason=''){if(this.done)return;this.done=true;this.walk=[];this.api.end(adjustedScore(this),ok?'遗迹解封 · 安然归来':'森语余烬 · '+this.level.name,ok?'森晶与符文归位，归门已经被点亮。':reason||'未完成全部探索目标。',[['森晶',this.relics+'/'+this.level.relic],['机关',(this.opened+this.runes+this.seals)+'/'+(1+this.level.rune+this.sealCount)],['灵印',this.seals+'/'+this.sealCount],['击退怪物',this.kills],['守护灵',this.bossKills],['剩余生命',this.hp],['行动步数',this.turns]],{campaignQualified:!!ok,reason:ok?'':reason||'需要集齐森晶并打开归门'})}
 drawTile(c,t,x,y,i){
 const seen=this.seen.has(i),adj=neighbors(this.pos).includes(i);
 if(!seen){box(c,x+1,y+1,S-2,S-2,3,'#121c22','#31404435');if((i%3)===0)circle(c,x+26,y+14,2,'#5f87812a');return}
 if(!t){box(c,x+1,y+1,S-2,S-2,4,this.level.wall,'#72948128');line(c,x+4,y+11,x+S-4,y+11,'#111f20a0');line(c,x+4,y+26,x+S-4,y+26,'#14262685');line(c,x+19,y+2,x+19,y+11,'#14262685');line(c,x+11,y+12,x+11,y+25,'#14262685');return}
 const floor=this.visited.has(i)?this.level.ground:'#243b39';box(c,x+1,y+1,S-2,S-2,4,floor,adj?'#aee4bd89':'#759b7b30',adj?1.5:1);if(this.visited.has(i)&&i%5===1){circle(c,x+8,y+8,2,'#a9cc9035');circle(c,x+13,y+12,1.5,'#91bc7149')}
 x+=S/2;y+=S/2;
 if(t.type==='exit'){box(c,x-13,y-15,26,29,8,'#172a29','#ddf0b7',1.5);c.save();c.globalAlpha=.55+.3*Math.sin(this.clock*3);circle(c,x,y,7,this.level.theme);c.restore();txt(c,'门',x,y+10,10,'#142a29','center')}
 if(t.type==='relic')gem(c,x,y,12,this.level.theme);
 if(t.type==='key'){circle(c,x-6,y-5,6,null,'#f7d379',3);line(c,x-2,y,x+12,y+9,'#f7d379',3);line(c,x+7,y+5,x+11,y,'#f7d379',2.8)}
 if(t.type==='rune'){poly(c,[[x-10,y+10],[x,y-12],[x+10,y+10]],'#82d9d940','#bde9f6',1.4);txt(c,'✧',x,y+3,15,'#eaffff','center')}
 if(t.type==='seal'){let g=SEALS[t.glyph];circle(c,x,y,14,'#263b45',g.col,2);txt(c,g.name,x,y,16,g.col,'center','800');circle(c,x,y,17,null,g.col+'66',1.3)}
 if(t.type==='gate'){box(c,x-14,y-15,28,30,5,'#604c39','#e2c694',2);for(let j=-7;j<=7;j+=7)line(c,x+j,y-13,x+j,y+13,'#ad9066',2);circle(c,x+5,y,3,'#f9ce86')}
 if(t.type==='trap'){for(let j=0;j<5;j++){let q=j*TAU/5;poly(c,[[x,y],[x+Math.cos(q-.25)*9,y+Math.sin(q-.25)*9],[x+Math.cos(q)*16,y+Math.sin(q)*16]],'#cb849d','#f2b8e24d')}circle(c,x,y,4,'#f1b0cf')}
 if(t.type==='enemy'){const col=t.kind==='boss'?'#dfa16c':t.kind==='spore'?'#dd9cb7':t.kind==='stone'?'#b4c2c4':'#95c891';circle(c,x,y-1,t.kind==='boss'?15:12,'#172b29','#cde4af75');circle(c,x,y-1,t.kind==='boss'?11:9,col);circle(c,x-4,y-3,2,'#1b3027');circle(c,x+4,y-3,2,'#1b3027');if(t.kind==='boss'){poly(c,[[x-12,y-9],[x-14,y-17],[x-4,y-11]],'#eacb9c');poly(c,[[x+12,y-9],[x+14,y-17],[x+4,y-11]],'#eacb9c')}box(c,x-12,y+13,24,3,1,'#0d2426');box(c,x-12,y+13,24*clamp(t.hp/t.max,0,1),3,1,'#f5b0ac')}
 if(t.type==='potion'){box(c,x-6,y-9,12,17,4,'#efa1a6','#ffe0cb');box(c,x-3,y-13,6,5,1,'#d6d1a8');line(c,x-4,y+2,x+4,y+2,'#ffffff8c',2)}
 if(t.type==='lantern'){circle(c,x,y,12,'#ffe7a82b');box(c,x-6,y-8,12,16,3,'#dfbd75','#fff0b4');circle(c,x,y,4,'#ffe29d');line(c,x-3,y-11,x+3,y-11,'#dfe6b4',2)}
 if(t.type==='coin'){circle(c,x,y,9,'#d3a04d','#ffdc94',1.5);txt(c,'✦',x,y,12,'#fff4bf','center')}
 if(this.pos===i){c.save();circle(c,x,y,16,this.pulse?'#ffe8ab60':'#d0ffdc35');circle(c,x,y,13,'#e4eed9','#fbfff0',1.4);poly(c,[[x-11,y-2],[x-10,y-14],[x-1,y-7]],'#e0a76b','#fff0bf');poly(c,[[x+11,y-2],[x+10,y-14],[x+1,y-7]],'#e0a76b','#fff0bf');circle(c,x-4,y-1,2,'#394d46');circle(c,x+4,y-1,2,'#394d46');poly(c,[[x-4,y+5],[x+4,y+5],[x,y+9]],'#cf9b82');c.restore()}
 }
 draw(c){bg(c,this.image,'#2e483d','#13272b',.23);box(c,20,18,440,99,15,'#172d2ce9','#c0e8bd48');txt(c,'森语遗迹 · '+this.level.name,36,42,22,this.level.theme);txt(c,this.selecting?'选一处遗迹，踏入迷雾':('森晶 '+this.relics+'/'+this.level.relic+'   符文 '+this.runes+'/'+this.level.rune+'   石门 '+(this.opened?'已开':'未开')+'   '+(this.level.boss?'守护灵 '+this.bossKills+'/1':'')),36,69,13,'#dfead5');txt(c,'积分 '+adjustedScore(this),442,42,13,'#f2d7a0','right');box(c,36,91,408,8,4,'#29483e');box(c,36,91,408*clamp(1-this.turns/this.turnLimit,0,1),8,4,this.level.theme);if(!this.selecting&&this.sealCount){txt(c,'侧殿灵印顺序',23,122,11,'#e7f2d4');for(let j=0;j<this.map.seals.length;j++){let g=SEALS[this.map.seals[j].glyph],x=116+j*70;box(c,x,108,65,22,5,j<this.seals?'#3c6350':'#243c3c',g.col);txt(c,(j<this.seals?'✓ ':j===this.seals?'→ ':'')+g.name+'印',x+32,119,12,g.col,'center','800')}}
 if(this.selecting){menu(c,this,RST,'选择遗迹','随机迷宫 · 真实机关 · 收集森晶',this.level.theme,'探索');return}
 box(c,10,132,N*S+20,460,13,'#132727ed','#d5e5b549');for(let i=0;i<this.tiles.length;i++)this.drawTile(c,this.tiles[i],DX+(i%N)*S,DY+Math.floor(i/N)*S,i);
 for(const fx of this.fx){let x=DX+(fx.i%N+.5)*S,y=DY+(Math.floor(fx.i/N)+.5)*S-(.7-fx.t)*24;c.save();c.globalAlpha=clamp(fx.t*2,0,1);txt(c,fx.text,x,y,11,fx.color,'center');c.restore()}
 box(c,25,602,430,59,13,'#193430ec','#c4e5c340');txt(c,this.msgT>0?this.msg:this.sealCount?'按上方顺序探索侧殿灵印，再开石门':'先寻钥与符文，再收晶石并离开归门',240,623,12,this.msgT>0?'#f9e1ac':'#c5dece','center');txt(c,'灯火净化陷阱 / 灼伤怪物 · 药水回复 6 点生命',240,646,11,'#9bbfb1','center');
 }
}

// ===== 林间农场 =====
const CROPS=[
 {id:'carrot',name:'晨露萝卜',mark:'萝',seed:4,days:2,out:2,price:6,color:'#f0ac72',hardy:true},
 {id:'berry',name:'红莓',mark:'莓',seed:6,days:3,out:3,price:7,color:'#e8899e',hardy:true},
 {id:'tea',name:'青羽茶',mark:'茶',seed:7,days:3,out:2,price:11,color:'#b0db9c'},
 {id:'mushroom',name:'月菇',mark:'菇',seed:9,days:3,out:2,price:13,color:'#e2bf9b',hardy:true},
 {id:'pumpkin',name:'金灯南瓜',mark:'瓜',seed:12,days:4,out:3,price:14,color:'#ffd17b'}
];
const FT=[
 {name:'春芽起垄',brief:'春阳 · 两种作物',desc:'温和春季，萝卜与红莓的首批订单。',days:8,cash:65,water:6,labor:13,open:[0,1],orders:[[0,6],[1,6]],weather:['sun','sun','rain','sun'],goal:500},
 {name:'雨季订单',brief:'雨天 · 茶园',desc:'预判阵雨，种植茶树与萝卜。',days:10,cash:80,water:6,labor:13,open:[0,1,2],orders:[[0,8],[2,8]],weather:['rain','sun','rain','sun','sun'],goal:700},
 {name:'炽阳山田',brief:'旱热 · 果菇',desc:'炎热天气增加用水，供应红莓、月菇与萝卜。',days:12,cash:90,water:8,labor:14,open:[0,1,2,3],orders:[[1,9],[3,8],[0,6]],weather:['sun','heat','rain','heat','sun'],goal:1050},
 {name:'霜露收成',brief:'冷霜 · 耐寒',desc:'霜夜使娇嫩作物停长；筹划耐寒作物与茶、南瓜。',days:14,cash:105,water:8,labor:14,open:[0,1,2,3,4],orders:[[2,8],[4,9],[1,6]],weather:['sun','frost','rain','sun','frost','sun'],goal:1150},
 {name:'丰年集市',brief:'多样 · 丰收',desc:'主供金灯南瓜、月菇、茶叶，规划仓储与水车。',days:15,cash:112,water:8,labor:15,open:[0,1,2,3,4],orders:[[4,12],[3,10],[2,8]],weather:['sun','heat','sun','rain','frost','sun','rain'],goal:1500},
 {name:'林间盛宴',brief:'综合 · 四份大单',desc:'在混合天气与仓储压力下交付最后四份订单。',days:17,cash:128,water:9,labor:16,open:[0,1,2,3,4],orders:[[0,8],[1,9],[2,10],[4,15]],weather:['sun','heat','rain','frost','sun','heat','sun','rain'],goal:1950}
];
const FM={casual:{days:2,cash:20,water:2,labor:2},normal:{days:0,cash:0,water:0,labor:0},expert:{days:-1,cash:-10,water:-1,labor:-1}};
const WEATHER={sun:['晴朗','☀','#f8d789','正常生长'],rain:['阵雨','≋','#a7d9f0','全田自动浇灌'],heat:['酷热','☀','#f8b681','每格浇水消耗 2 水'],frost:['寒霜','❄','#c2ecf3','娇嫩作物暂停生长']};
const FW=4,FH=3,FX=34,FY=219,FS=103;
class GardenLife{
 constructor(api){this.api=api;this.difficulty=FM[api.difficulty]?api.difficulty:'normal';this.cfg=FM[this.difficulty];this.scenario=api.scenario&&api.scenario.stage?api.scenario:null;this.selected=this.scenario?clamp(this.scenario.stage-1,0,5):0;this.selecting=!this.scenario;this.image=art('gardenlife');this.done=false;this.clock=0;this.choose(this.selected)}
 choose(i){if(this.done)return;this.selected=i;this.level=FT[i];this.image=art(i>=4?'scene-gardenlife-orchard':i>=2?'scene-gardenlife-greenhouse':'gardenlife');this.soil=Array(FW*FH).fill(-1);this.rotationBonus=0;this.day=1;this.limit=this.level.days+this.cfg.days;this.cash=this.level.cash+this.cfg.cash;this.waterCap=this.level.water+this.cfg.water;this.laborCap=this.level.labor+this.cfg.labor;this.water=this.waterCap;this.labor=this.laborCap;this.stock=Array(CROPS.length).fill(0);this.orders=this.level.orders.map(([id,n])=>({id,need:n,done:0}));this.plots=Array(FW*FH).fill(null);this.crop=this.level.open[0];this.mode='plant';this.score=0;this.harvested=0;this.delivered=0;this.planted=0;this.sold=0;this.wheel=false;this.reserve=false;this.market=0;const shift=this.scenario?.quickPlay?this.scenario.seed%this.level.weather.length:this.scenario?0:Math.floor(Math.random()*this.level.weather.length);this.weather=[...this.level.weather.slice(shift),...this.level.weather.slice(0,shift)];this.msg='';this.msgT=0;this.fx=[]}
 begin(){if(!this.selecting)return;this.selecting=false;notify(this,'选择种子，在空田播种，浇水后点击次日') }
 weatherAt(d){return this.weather[(d-1)%this.weather.length]}
 dayWeather(){return this.weatherAt(this.day)}
 nextWeather(){return this.weatherAt(this.day+1)}
 hud(){if(this.selecting)return [{label:'农田',value:(this.selected+1)+'/6',color:'#f7d8a4'},{label:'初始金币',value:this.cash},{label:'季节',value:this.limit+' 天'},{label:'订单',value:this.orders.length}];let n=this.orders.filter(o=>o.done>=o.need).length;return [{label:'金币',value:this.cash,color:'#f9d799'},{label:'日程',value:this.day+'/'+this.limit,color:'#f4d5af'},{label:'水 / 劳力',value:this.water+' / '+this.labor,color:'#b5e3ce'},{label:'订单',value:n+'/'+this.orders.length,color:'#c7edb2'}]}
 control(){if(this.selecting)return selectControls();return button('plant','播种',this.mode==='plant')+button('water','浇水',this.mode==='water')+button('harvest','收获',this.mode==='harvest')+button('deliver','交付',false,!this.orders.some(o=>this.stock[o.id]>0&&o.done<o.need))+button('nextday','次日 ▶',true)}
 update(dt){if(this.done)return;dt=clamp(dt,0,.1);this.clock+=dt;this.msgT=Math.max(0,this.msgT-dt);this.fx=this.fx.filter(o=>(o.t-=dt)>0)}
 action(a){if(this.done)return;if(this.selecting){menuAction(this,a);return}if(a==='plant'||a==='water'||a==='harvest'){this.mode=a;notify(this,a==='plant'?'在空格播种':a==='water'?'点击缺水作物；雨天无需浇水':'点击成熟作物收获');return}if(a==='deliver')this.deliver();else if(a==='nextday')this.endDay();else if(a==='wheel')this.upgrade('wheel');else if(a==='reserve')this.upgrade('reserve');else if(a==='sell')this.sell()}
 key(k,d){if(!d||this.done)return;if(this.selecting){if(k==='ArrowLeft')this.choose((this.selected+5)%6);if(k==='ArrowRight')this.choose((this.selected+1)%6);if(k==='Enter'||k===' ')this.begin();return}let a={p:'plant',w:'water',h:'harvest',d:'deliver',n:'nextday',Enter:'nextday'}[k];if(a)this.action(a);if(/[1-5]/.test(k)&&k.length===1)this.pick(Number(k)-1)}
 pick(i){if(this.level.open.includes(i)){this.crop=i;this.mode='plant';notify(this,'选中 '+CROPS[i].name)}else notify(this,'本季尚未开放这种种子')}
 pointer(type,x,y){if(type!=='down'||this.done)return;if(this.selecting){menuTap(this,x,y);return}if(y>=120&&y<202&&x>=24&&x<456){let i=Math.floor((x-24)/86.4);this.pick(i);return}if(x>=FX&&x<FX+FW*FS&&y>=FY&&y<FY+FH*82){let i=Math.floor((x-FX)/FS)+Math.floor((y-FY)/82)*FW;this.cell(i);return}if(y>=598&&y<645){if(x>=25&&x<169)this.upgrade('wheel');else if(x<315&&x>=169)this.upgrade('reserve');else if(x<455&&x>=315)this.sell()}}
 cell(i){if(this.done||i<0||i>=this.plots.length)return false;let p=this.plots[i];if(this.mode==='plant')return this.plant(i,this.crop);if(this.mode==='water')return this.irrigate(i);if(this.mode==='harvest')return this.harvest(i);return false}
 plant(i,id){if(this.done||!Number.isInteger(i)||i<0||i>=this.plots.length||this.plots[i]||!this.level.open.includes(id)||this.labor<=0||this.cash<CROPS[id].seed){notify(this,'缺少空地、金币或劳力');return false}let c=CROPS[id];this.plots[i]={id,age:0,wet:this.dayWeather()==='rain',planted:this.day,rotated:this.selected>=2&&this.soil[i]>=0&&this.soil[i]!==id};this.cash-=c.seed;this.labor--;this.planted++;this.fx.push({i,text:this.plots[i].rotated?'轮作 +1':'播种',t:.75});return true}
 irrigate(i){let p=this.plots[i];if(this.done||!p||p.age>=CROPS[p.id].days||p.wet||this.dayWeather()==='rain')return false;let cost=this.dayWeather()==='heat'?2:1;if(this.water<cost||this.labor<=0){notify(this,'水量或劳力不足，等待明天');return false}this.water-=cost;this.labor--;p.wet=true;this.fx.push({i,text:'润泽',t:.7});return true}
 harvest(i){let p=this.plots[i];if(this.done||!p||p.age<CROPS[p.id].days||this.labor<=0){notify(this,'尚未成熟或今日劳力不足');return false}let crop=CROPS[p.id],qty=crop.out+(p.rotated?1:0);if(p.rotated)this.rotationBonus++;this.soil[i]=p.id;this.stock[p.id]+=qty;this.harvested+=qty;this.labor--;this.plots[i]=null;this.score+=qty*9;this.fx.push({i,text:'收获 +'+qty,t:.9});notify(this,crop.name+' ×'+qty,'collect');return true}
 deliver(){if(this.done)return false;let sent=0;for(let o of this.orders){let n=Math.min(o.need-o.done,this.stock[o.id]);if(n>0){o.done+=n;this.stock[o.id]-=n;this.cash+=n*(CROPS[o.id].price+3);this.score+=n*38;this.delivered+=n;sent+=n}}
 if(!sent){notify(this,'仓库中没有可交付的合同作物');return false}
 notify(this,'已交付 '+sent+' 份货物','collect');if(this.orders.every(o=>o.done>=o.need)){this.score+=230+Math.max(0,this.limit-this.day)*35;this.finish(true);return true}return true}
 sell(){if(this.done)return false;let n=0;for(let id=0;id<CROPS.length;id++){let o=this.orders.find(o=>o.id===id),available=Math.max(0,this.stock[id]-(o?Math.max(0,o.need-o.done):0));if(available){this.stock[id]-=available;this.cash+=available*CROPS[id].price;this.sold+=available;n+=available}}if(n){notify(this,'售出 '+n+' 份余货','collect');return true}notify(this,'订单所需库存已保护，无可售余货');return false}
 upgrade(which){if(this.done)return false;if(which==='wheel'){if(this.wheel||this.cash<24){notify(this,this.wheel?'水车已安装':'需要 24 金币');return false}this.cash-=24;this.wheel=true;this.waterCap+=3;this.water+=3;notify(this,'水车：每天多 3 水量','collect');return true}if(which==='reserve'){if(this.reserve||this.cash<26){notify(this,this.reserve?'已建立暖棚':'需要 26 金币');return false}this.cash-=26;this.reserve=true;notify(this,'暖棚：娇嫩作物霜天也可生长','collect');return true}return false}
 endDay(){if(this.done)return;const w=this.dayWeather();let grown=0;for(let p of this.plots){if(!p)continue;const crop=CROPS[p.id];if(p.age<crop.days&&(p.wet||w==='rain')&&(w!=='frost'||crop.hardy||this.reserve)){p.age++;grown++}p.wet=false}
 if(this.day>=this.limit){this.finish(false,'季节已经结束，尚有合同未完成');return}
 this.day++;this.water=this.waterCap;this.labor=this.laborCap;if(this.dayWeather()==='rain')for(let p of this.plots)if(p)p.wet=true;notify(this,'第 '+this.day+' 天 · '+WEATHER[this.dayWeather()][0]+'，'+grown+' 株生长','move')}
 finish(ok,reason=''){if(this.done)return;this.done=true;let q=this.orders.filter(o=>o.done>=o.need).length;this.api.end(adjustedScore(this),ok?'丰收谢礼 · 订单全清':'季末小结 · '+this.level.name,ok?'林间小农场已将每份合同准确送到客人手中。':reason,[['合同完成',q+'/'+this.orders.length],['交付作物',this.delivered],['收获总量',this.harvested],['季节用时',this.day+' / '+this.limit],['库存金币',this.cash],['售出余货',this.sold],['轮作额外收成',this.rotationBonus]],{campaignQualified:!!ok,reason:ok?'':reason||'必须完成全部农产订单'})}
 cropIcon(c,id,x,y,size,age=1){let crop=CROPS[id],s=size,scale=clamp(age,.25,1);c.save();c.translate(x,y);c.scale(scale,scale);
 if(id===0){poly(c,[[0,s*.72],[-s*.4,-s*.12],[s*.42,-s*.12]],crop.color,'#ffe1b1a0');line(c,0,-s*.08,-s*.35,-s*.65,'#96d99b',s*.16);line(c,0,0,s*.18,-s*.76,'#a2e5ae',s*.16)}
 if(id===1){for(let [dx,dy] of [[-.3,-.1],[.27,-.08],[0,.35]])circle(c,s*dx,s*dy,s*.32,crop.color,'#ffc2d4a0');poly(c,[[0,-s*.15],[-s*.3,-s*.7],[s*.12,-s*.55]],'#a4d89b')}
 if(id===2){line(c,0,s*.75,0,-s*.7,'#d2e6ae',s*.11);for(let j=0;j<3;j++){let yy=s*(.35-j*.4),q=j%2===0?1:-1;poly(c,[[0,yy],[q*s*.65,yy-s*.3],[q*s*.4,yy+s*.12]],crop.color,'#e1f4c070')}}
 if(id===3){box(c,-s*.18,-s*.05,s*.36,s*.8,s*.09,'#eee0c1');c.beginPath();c.arc(0,-s*.06,s*.66,PI,TAU);c.lineTo(-s*.66,-s*.06);c.closePath();c.fillStyle=crop.color;c.fill();circle(c,-s*.22,-s*.34,s*.12,'#fff6da');circle(c,s*.26,-s*.3,s*.1,'#fff0da')}
 if(id===4){for(let [dx,r] of [[-.35,.4],[.35,.4],[0,.5]])circle(c,s*dx,s*.12,s*r,crop.color,'#daa255');line(c,0,-s*.36,s*.1,-s*.65,'#a6d597',s*.15)}
 c.restore()}
 draw(c){bg(c,this.image,'#465746','#172f30',.27);box(c,22,16,436,91,14,'#193932ef','#cdebc540');txt(c,'林间农场 · '+this.level.name,35,40,21,'#e9e4b2');txt(c,'第 '+this.day+'/'+this.limit+' 天  '+WEATHER[this.dayWeather()][0]+' · 明日 '+WEATHER[this.nextWeather()][0],35,65,13,'#b8dfd0');txt(c,this.selecting?'选择农时':WEATHER[this.dayWeather()][3]+(this.selected>=2?' · 换种轮作 +1 收成':''),35,88,11,'#d9cfa9');txt(c,adjustedScore(this)+' 分',442,40,14,'#f6d09e','right');
 if(this.selecting){menu(c,this,FT,'选择农场季节','种子 · 天气预报 · 水与劳力 · 交付','#f3d69b','开耕');return}
 for(let i=0;i<CROPS.length;i++){let k=CROPS[i],x=24+i*86.4,on=this.crop===i,un=!this.level.open.includes(i);box(c,x+2,119,82.4,81,9,on?'#446251':'#213c3b',on?'#e8e7b2':'#b3d0bd45',on?1.8:1);c.save();c.globalAlpha=un?.38:1;this.cropIcon(c,i,x+43,140,15);txt(c,k.name,x+43,166,10,k.color,'center');txt(c,k.seed+'金 · '+k.days+'天',x+43,184,10,'#cce0d1','center');c.restore();if(un)txt(c,'未解锁',x+43,142,11,'#c9b6a5','center')}
 box(c,24,211,432,262,12,'#142d2de9','#d4e8bf47');for(let i=0;i<this.plots.length;i++){
  let x=FX+i%FW*FS,y=FY+Math.floor(i/FW)*82,p=this.plots[i],ready=p&&p.age>=CROPS[p.id].days;
  box(c,x+2,y+2,FS-7,76,8,p?(p.wet?'#426969':'#624d39'):'#413e32',ready?'#f0d889':p?'#cfbb853a':'#9d896440',ready?2:1);
  for(let j=0;j<3;j++)line(c,x+8,y+16+j*19,x+FS-14,y+20+j*19,p&&p.wet?'#89c8be32':'#c8ad7730',1.3);
  if(p){let crop=CROPS[p.id];this.cropIcon(c,p.id,x+FS/2-3,y+34,23,p.age/crop.days+.25);txt(c,ready?'待收获':p.wet?'已浇水':p.age+'/'+crop.days+'日'+(p.rotated?' +1':''),x+FS/2-3,y+62,10,ready?'#fce2a9':p.wet?'#b4f0dc':'#e8d2af','center');if(ready){circle(c,x+FS-17,y+14,6,'#ffd28b');txt(c,'✓',x+FS-17,y+14,11,'#354c37','center')}}
  else{txt(c,'+',x+FS/2-3,y+30,22,'#c5c09e56','center');txt(c,this.selected>=2&&this.soil[i]>=0?'前茬 '+CROPS[this.soil[i]].mark+(this.crop!==this.soil[i]?' · +1':''):'空田',x+FS/2-3,y+58,11,'#b5b292','center')}
 }
 for(const f of this.fx){let x=FX+f.i%FW*FS+FS/2,y=FY+Math.floor(f.i/FW)*82+24-(.9-f.t)*20;c.save();c.globalAlpha=clamp(f.t*2,0,1);txt(c,f.text,x,y,12,'#ffe1a4','center');c.restore()}
 box(c,24,482,432,104,12,'#193b37ed','#cce8bd40');txt(c,'合同与库存',36,499,13,'#e7e5ba');txt(c,'交付 '+this.delivered+' / '+this.orders.reduce((a,o)=>a+o.need,0),440,499,11,'#c5e1d1','right');
 let ow=408/this.orders.length;
 for(let j=0;j<this.orders.length;j++){let o=this.orders[j],crop=CROPS[o.id],x=36+j*ow;box(c,x,510,ow-4,53,8,'#29483d',o.done===o.need?'#caeba691':'#c2d4be32');txt(c,crop.name,x+(ow-4)/2,524,10,crop.color,'center');txt(c,o.done+'/'+o.need+'  仓'+this.stock[o.id],x+(ow-4)/2,540,11,'#e6e8c8','center');box(c,x+7,552,ow-18,4,2,'#172e2c');box(c,x+7,552,(ow-18)*o.done/o.need,4,2,'#d6e39d')}
 txt(c,'余货 '+this.stock.reduce((a,n)=>a+n,0)+' · 劳力 '+this.labor+'/'+this.laborCap+' · 水 '+this.water+'/'+this.waterCap,240,577,10,'#bddbd0','center');
 for(let [j,title,sub,on] of [[0,'水车',this.wheel?'已安装':'24金 / +3水',this.wheel],[1,'暖棚',this.reserve?'已建立':'26金 / 防霜',this.reserve],[2,'出售余货','保留合同库存',false]]){let x=25+j*143;box(c,x,598,139,47,9,on?'#3b6351':'#253e3a',on?'#d1ebad':'#a1cbb140');txt(c,title,x+69.5,611,13,'#eadfb8','center');txt(c,sub,x+69.5,633,10,'#b9dcca','center')}
 txt(c,this.msgT>0?this.msg:'成熟后收获并交付，季末前完成所有合同',240,664,11,this.msgT>0?'#fce5a9':'#a6c8ba','center');
 }
}
const api=g.ArcadeNew||(g.ArcadeNew={});api.ruins=Ruins;api.gardenlife=GardenLife;
if(typeof module!=='undefined'&&module.exports)module.exports={Ruins,GardenLife,RST,FT,CROPS,RM,FM,maze,neighbors,flood,backtrack,sealCandidates,SEALS};
})(typeof window!=='undefined'?window:globalThis);

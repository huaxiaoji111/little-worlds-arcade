/* 7.0 puzzle worlds: authored optical circuits, deductive codes and navigation. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,glyph,dist}=g.Frontier;
const key=(x,y)=>x+','+y,dirs=[[1,0],[0,1],[-1,0],[0,-1]];
// Each route starts outside the board, bends at each listed mirror, and exits at an edge.
// Distinct hand-authored circuits, not copies of an existing puzzle.
const PRISM=[
 [[-1,5],[2,5],[2,2],[8,2]],
 [[-1,6],[1,6],[1,1],[5,1],[5,4],[8,4]],
 [[-1,3],[2,3],[2,6],[6,6],[6,1],[8,1]],
 [[-1,6],[1,6],[1,2],[4,2],[4,5],[6,5],[6,0],[8,0]],
 [[-1,7],[2,7],[2,1],[5,1],[5,4],[3,4],[3,6],[7,6],[7,-1]],
 [[-1,7],[1,7],[1,1],[3,1],[3,5],[5,5],[5,2],[7,2],[7,6],[8,6]]
];
const PRISM_GEMS=[2,3,3,4,4,5],N=8,STEP=50,X=40,Y=155;
class Prism extends Game{
 constructor(api){super(api,'prism');this.boot()}
 setup(i){
  let route=PRISM[i];this.route=route;this.start=route[0];this.exit=route.at(-1);this.mirrors=new Map();this.block=new Set();this.gems=new Set();this.moves=0;this.hints=this.diff===0?4:this.diff===1?2:1;this.usedHints=0;this.cursor=[0,this.start[1]];this.mark=null;
  let visited=new Set(),candidates=[];
  for(let j=1;j<route.length;j++){
   let a=route[j-1],b=route[j],dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);let x=a[0]+dx,y=a[1]+dy;
   while(x!==b[0]||y!==b[1]){if(x>=0&&x<N&&y>=0&&y<N){visited.add(key(x,y));candidates.push(key(x,y))}x+=dx;y+=dy}
   if(j<route.length-1){let next=route[j+1],nx=Math.sign(next[0]-b[0]),ny=Math.sign(next[1]-b[1]),correct=nx===-dy&&ny===-dx?0:1;visited.add(key(...b));this.mirrors.set(key(...b),{orientation:correct^(this.random()<.8?1:0),correct,decoy:false})}
  }
  const distinct=[...new Set(candidates)].filter(k=>!this.mirrors.has(k));for(let j=0;j<PRISM_GEMS[i];j++){let p=distinct[Math.floor((j+.5)*distinct.length/PRISM_GEMS[i])];this.gems.add(p)}
  for(let j=0;j<2+i*2;j++){let off=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!visited.has(key(x,y)))off.push(key(x,y));if(!off.length)break;let k=off[Math.floor(this.random()*off.length)];visited.add(k);if(j%3===0)this.block.add(k);else this.mirrors.set(k,{orientation:this.random()<.5?0:1,decoy:true})}
  let real=[...this.mirrors.values()].filter(m=>!m.decoy);this.links=[];
  // Chapter 3 teaches immovable mirrors. Chapters 4+ add paired controls: either mirror rotates both.
  let lock=i>=2?(i>=4?2:1):0;for(let j=0;j<lock;j++){let m=real[(j*3+1)%real.length];m.locked=true;m.orientation=m.correct}
  let free=real.filter(m=>!m.locked),pairCount=i>=3?Math.min(Math.floor(free.length/2),i-2):0;
  for(let j=0;j<pairCount;j++){let a=free[j],b=free[free.length-1-j];a.link=b.link=j;this.links.push([a,b]);let flip=this.random()<.85?1:0;a.orientation=a.correct^flip;b.orientation=b.correct^flip}
  if(real.every(m=>m.orientation===m.correct)){let m=free[0];m.orientation^=1;if(m.link!==undefined)this.links[m.link].forEach(v=>{if(v!==m)v.orientation^=1})}
  this.budget=real.length+(this.diff===0?15:this.diff===1?9:5)+i;this.beam=this.trace();this.help=i>=3?'同色编号镜联动旋转 · 蓝锁镜不可转 · 点亮所有水晶':i>=2?'蓝锁镜不可转 · 沿光路找到可调整的镜片':'切换镜片斜向 · 点亮全部水晶并连接金色出口';
 }
 trace(){
  let [x,y]=this.start,dx=1,dy=0,path=[[x,y]],lit=new Set(),seen=new Set(),success=false;
  for(let i=0;i<N*N*4;i++){
   x+=dx;y+=dy;path.push([x,y]);
   if(x<0||x>=N||y<0||y>=N){success=x===this.exit[0]&&y===this.exit[1]&&lit.size===this.gems.size;break}
   let k=key(x,y),s=k+':'+dx+','+dy;if(seen.has(s)||this.block.has(k))break;seen.add(s);
   if(this.gems.has(k))lit.add(k);let m=this.mirrors.get(k);if(m){[dx,dy]=m.orientation?[dy,dx]:[-dy,-dx]}
  }return {path,lit,success}
 }
 turn(k){let m=this.mirrors.get(k);if(!m)return;if(m.locked){this.feedback('蓝锁镜固定 · 不消耗次数');return}this.moves++;if(m.link!==undefined)this.links[m.link].forEach(v=>v.orientation^=1);else m.orientation^=1;this.mark=null;this.beam=this.trace();this.api.sfx?.('turn');if(this.beam.success){this.burst(...this.point(this.exit));this.finish(true,1,Math.max(0,(this.budget-this.moves)*19+this.gems.size*55-this.usedHints*90),[['水晶',this.gems.size],['旋转',this.moves],['提示',this.usedHints]])}else if(this.moves>=this.budget)this.finish(false,this.beam.lit.size/this.gems.size,0,[['水晶',this.beam.lit.size+'/'+this.gems.size],['旋转',this.moves]],'旋转次数耗尽')}
 point(p){return [X+(p[0]+.5)*STEP,Y+(p[1]+.5)*STEP]}
 controls(){return btn('hint','提示 '+this.hints,false,this.hints===0)+btn('turn','旋转选中镜片',true)}
 command(a){if(a==='turn')this.turn(key(...this.cursor));if(a==='hint'&&this.hints>0){let m=[...this.mirrors].find(([,v])=>!v.decoy&&!v.locked&&v.orientation!==v.correct);if(m){this.mark=m[0];this.cursor=m[0].split(',').map(Number);this.hints--;this.usedHints++;this.feedback('发光镜片需要调整')}}}
 touch(t,x,y){if(t!=='down')return;let a=Math.floor((x-X)/STEP),b=Math.floor((y-Y)/STEP);if(a>=0&&a<N&&b>=0&&b<N){this.cursor=[a,b];this.turn(key(a,b))}}
 input(k,d){if(!d)return;const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];if(m)this.cursor=[clamp(this.cursor[0]+m[0],0,N-1),clamp(this.cursor[1]+m[1],0,N-1)];if(k==='Enter'||k===' ')this.command('turn');if(k==='h')this.command('hint')}
 stats(){return [stat('水晶',this.beam.lit.size+'/'+this.gems.size,this.beam.lit.size/this.gems.size,this.accent),stat('旋转',this.moves+'/'+this.budget,this.moves/this.budget,'#f4cc8b'),stat('出口',this.beam.success?'贯通':'未通'),stat('提示',this.hints)]}
 paint(c){
  txt(c,'星光入口',26,103,15,'#8ddcff');txt(c,'水晶回路',240,102,16,'#d8eafa','center');txt(c,'出口 ◆',454,103,15,'#ffd181','right');
  rect(c,X-5,Y-5,410,410,18,'#0d1826cc','#9bdfff44',1.5);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let k=key(x,y),px=X+x*STEP,py=Y+y*STEP;rect(c,px+2,py+2,46,46,9,(x+y)%2?'#192c40':'#1c3448',this.mark===k?'#ffda90':this.cursor.join(',')===k?this.accent+'99':'#48627855',this.mark===k?3:1)}
  let pts=this.beam.path.map(p=>this.point(p));c.save();c.shadowColor='#81dfff';c.shadowBlur=16;for(let j=1;j<pts.length;j++)line(c,...pts[j-1],...pts[j],'#79d9ff77',8);c.shadowBlur=0;for(let j=1;j<pts.length;j++)line(c,...pts[j-1],...pts[j],'#d6f8ff',2.8);c.restore();
  for(const k of this.block){let [x,y]=this.point(k.split(',').map(Number));rect(c,x-15,y-15,30,30,5,'#354357','#8292a6');line(c,x-9,y-8,x+8,y+8,'#52677b',3)}
  for(const k of this.gems){let [x,y]=this.point(k.split(',').map(Number)),on=this.beam.lit.has(k);if(on){dot(c,x,y,20,'#88eaff22');dot(c,x,y,15,'#88eaff44')}poly(c,[[x,y-15],[x+13,y],[x,y+15],[x-13,y]],on?'#aeffff':'#28475b',on?'#dbffff':'#688ca4',2)}
  for(const [k,m] of this.mirrors){let [x,y]=this.point(k.split(',').map(Number));dot(c,x,y,18,'#122336','#718eab');let d=m.orientation?1:-1,color=m.locked?'#76c9ff':m.link!==undefined?['#ffce88','#a3efbe','#f3b7f4'][m.link]:m.decoy?'#93bdd2':'#d4eeff';line(c,x-13,y-13*d,x+13,y+13*d,color,5);line(c,x-13,y-13*d-2,x+13,y+13*d-2,'#eafaff',1);if(m.locked||m.link!==undefined){dot(c,x+14,y-14,9,'#132333',color,1.3);txt(c,m.locked?'锁':m.link+1,x+14,y-14,11,color,'center')}}
  let [sx,sy]=this.point(this.start),[ex,ey]=this.point(this.exit);dot(c,sx,sy,13,'#abf2ff','#e9ffff',2);poly(c,[[ex,ey-14],[ex+12,ey],[ex,ey+14],[ex-12,ey]],'#f7cc78','#fff5bc',2);
  txt(c,'已点亮 '+this.beam.lit.size+' / '+this.gems.size,25,583,16,this.accent);bar(c,230,578,225,9,this.beam.lit.size/this.gems.size,this.accent);
 }
}
const SYMBOLS=['菱','圆','角','星','花','月'],COLORS=['#f693ae','#90dcff','#f7d58c','#bdacf9','#8fdfaa','#f4b3e1'];
const CIPHER=[[3,4,false],[4,5,false],[4,5,true],[4,6,true],[5,6,false],[5,6,true]];
function match(secret,guess){const s=[],q=[];let exact=0,near=0;for(let i=0;i<secret.length;i++){if(secret[i]===guess[i])exact++;else{s.push(secret[i]);q.push(guess[i])}}for(const v of q){let i=s.indexOf(v);if(i>=0){near++;s.splice(i,1)}}return{exact,near}}
class Cipher extends Game{
 constructor(api){super(api,'cipher');this.boot()}
 setup(i){const [size,count,repeat]=CIPHER[i];this.size=size;this.count=count;this.repeat=repeat;let bag=Array.from({length:count},(_,i)=>i);this.secret=[];while(this.secret.length<size){let j=Math.floor(this.random()*bag.length);this.secret.push(bag[j]);if(!repeat)bag.splice(j,1)}
  this.attempts=[];this.guess=[];this.best=0;this.max=10+(this.diff===0?2:this.diff===2?-1:0)+(i>=4?2:0);this.hintUsed=false;this.hint=null;this.fog=i>=3;this.lenses=this.fog?[3,2,1][this.diff]:0;this.clue=i>=4?{i:i===4?1:Math.floor(this.size/2),v:0}:null;if(this.clue)this.clue.v=this.secret[this.clue.i];this.help=this.fog?'金点精确；银雾只报告区间。透镜可查最后一行真实银点。':'金点 = 位置与符文正确 · 银点 = 符文正确但位置不同';if(this.fog)this.max+=2;
 }
 add(s){if(s<0||s>=this.count||this.guess.length>=this.size||!this.repeat&&this.guess.includes(s))return;this.guess.push(s);this.api.sfx?.('move')}
 submit(){if(this.guess.length!==this.size)return;let a=match(this.secret,this.guess);this.best=Math.max(this.best,a.exact+.3*a.near);this.attempts.push({guess:[...this.guess],exact:a.exact,near:this.fog?null:a.near,band:this.fog?Math.floor(a.near/2):null});this.guess=[];
  if(a.exact===this.size){this.finish(true,1,(this.max-this.attempts.length)*32+this.size*80-(this.hintUsed?150:0),[['符文位数',this.size],['猜测次数',this.attempts.length],['使用提示',this.hintUsed?'是':'否']]);return}
  if(this.attempts.length>=this.max){this.finish(false,this.best/this.size,0,[['正确密码',this.secret.map(v=>SYMBOLS[v]).join(' ')],['猜测次数',this.attempts.length]],'钟声走完 · 尝试次数耗尽');return}this.feedback('金点 '+a.exact+' · '+(this.fog?'银点 '+(2*Math.floor(a.near/2))+'–'+Math.min(this.size-a.exact,2*Math.floor(a.near/2)+1):'银点 '+a.near),'collect')
 }
 controls(){return btn('undo','退格',false,!this.guess.length)+btn('hint','提示',false,this.hintUsed||this.diff===2)+(this.fog?btn('lens','透镜 '+this.lenses,false,!this.lenses||!this.attempts.length||this.attempts.at(-1).near!==null):'')+btn('submit','破译',true,this.guess.length!==this.size)}
 command(a){if(a==='lens'&&this.lenses&&this.attempts.at(-1)?.near===null){let f=this.attempts.at(-1);f.near=match(this.secret,f.guess).near;this.lenses--;this.feedback('透镜解析 · 银点 '+f.near,'collect');return}if(a==='undo')this.guess.pop();else if(a==='submit')this.submit();else if(a==='hint'&&!this.hintUsed&&this.diff!==2){this.hintUsed=true;let i=Math.floor(this.size/2);this.hint={i,v:this.secret[i]};this.feedback('第 '+(i+1)+' 位是 '+SYMBOLS[this.secret[i]])}else if(/^s[0-5]$/.test(a))this.add(Number(a[1]))}
 touch(t,x,y){if(t!=='down')return;if(y>=537&&y<=596&&x>=18&&x<462){let i=Math.floor((x-18)/(444/this.count));this.add(i)}}
 input(k,d){if(!d)return;if(/^[1-6]$/.test(k))this.add(Number(k)-1);if(k==='Backspace')this.command('undo');if(k==='Enter'||k===' ')this.submit();if(k==='h')this.command('hint');if(k==='l')this.command('lens')}
 stats(){return[stat('尝试',this.attempts.length+'/'+this.max,this.attempts.length/this.max,'#e2bdff'),stat('符文',this.count),stat('位数',this.size),stat('规则',this.repeat?'可重复':'不重复')]}
 paint(c){
  rect(c,14,88,452,425,16,'#111c30e6','#9885bc55');
  txt(c,this.clue?'已知第 '+(this.clue.i+1)+' 位 '+SYMBOLS[this.clue.v]:'密码档案 '+this.size+' 位 · '+(this.repeat?'允许重复':'不可重复'),27,110,16,this.accent);txt(c,this.fog?'金 / 银雾':'金 / 银',451,110,13,'#c4d1de','right');
  let list=this.attempts,start=132,rowH=Math.min(35,Math.floor(326/this.max));
  for(let i=0;i<this.max;i++){let y=start+i*rowH,a=list[i],mid=y+(rowH-3)/2;rect(c,25,y,430,rowH-3,5,i%2?'#1e2a40':'#17253a');txt(c,a?String(i+1).padStart(2,'0'):'·',40,mid,11,'#91a2bd','center');
   for(let j=0;j<this.size;j++){let x=81+j*45;dot(c,x,mid,Math.min(12,rowH*.4),'#111c2c','#52677b');if(a)glyph(c,a.guess[j],x,mid,Math.min(9,rowH*.37),COLORS[a.guess[j]])}
   if(a){for(let j=0;j<a.exact;j++)dot(c,316+j*13,mid-4,3.8,'#ffd681');for(let j=0;j<(a.near??a.band*2);j++)dot(c,316+j*13,mid+4,3.8,'#bdd7e5');txt(c,a.exact+' / '+(a.near??(a.band*2+'–'+Math.min(this.size-a.exact,a.band*2+1))),447,mid,12,'#c9d9e7','right')}
  }
  let y=478;txt(c,'输入',27,y,14,'#c9d7ea');for(let j=0;j<this.size;j++){let x=86+j*59;rect(c,x-20,y-19,40,38,8,'#142639',j===this.guess.length?this.accent:'#526479',1.5);let v=this.guess[j];if(v!==undefined)glyph(c,v,x,y,13,COLORS[v]);else if(this.clue?.i===j)glyph(c,this.clue.v,x,y,10,'#9deac8');else if(this.hint?.i===j)glyph(c,this.hint.v,x,y,10,'#9a89b5');else txt(c,'·',x,y,17,'#57738b','center')}
  txt(c,'选择符文　键盘 1–'+this.count,20,525,13,'#b0c5d6');let w=444/this.count;for(let i=0;i<this.count;i++){let x=18+w*i,used=!this.repeat&&this.guess.includes(i);rect(c,x+3,539,w-6,58,11,used?'#182132':'#273951',used?'#49566b':COLORS[i]+'99');glyph(c,i,x+w/2,560,13,used?'#62758a':COLORS[i]);txt(c,i+1,x+w/2,585,11,'#9fb4c9','center')}
 }
}
// Island graph: perimeter fuel-efficient, shortcuts trade fuel for turns.
const PPOS=[[240,520],[120,484],[63,360],[85,220],[185,144],[320,155],[415,250],[414,380],[337,490],[240,330]];
const PNAMES=['港','杏岛','铃岛','松岛','月岛','金岛','羽岛','雾岛','霜岛','星岛'];
const TARGETS=[[1,3],[2,4,7],[5,3,1,8],[4,1,6,8],[8,2,7,4,6],[5,2,7,1,4,8]];
const POSTRULES=[{stations:[3,6],fuel:16,limit:13,one:[]},{stations:[4,7],fuel:16,limit:12,one:[]},{stations:[6,3],fuel:21,limit:14,one:[[0,1],[8,0]]},{stations:[1,6],fuel:19,limit:15,one:[[0,1],[1,4],[5,8]],deadline:4},{stations:[2,7,4],fuel:18,limit:17,one:[[8,0],[7,2],[4,9]],deadline:2,reserve:2},{stations:[2,7,1,4],fuel:20,limit:19,one:[[0,1],[8,0],[2,9],[9,4],[7,2],[5,8]],deadline:4,reserve:3}];
class Post extends Game{
 constructor(api){super(api,'post');this.boot()}
 setup(i){this.pos=0;this.cursor=0;this.required=new Set(TARGETS[i]);this.sent=new Set();this.edges=[];this.used=new Set();let rules=POSTRULES[i];this.refills=new Set(rules.stations);this.steps=0;this.ordered=i>=1;this.order=TARGETS[i];this.nextMail=0;this.deadline=rules.deadline?rules.deadline+(this.diff===0?1:0):null;this.reserve=rules.reserve||0;
  this.capacity=rules.fuel+(this.diff===0?4:this.diff===2?-2:0);this.fuel=this.capacity;this.limit=rules.limit+(this.diff===0?3:this.diff===2?-1:0);this.spent=0;
  for(let a=0;a<9;a++)this.edges.push([a,(a+1)%9,2+((a+i)%3===0?1:0)]);
  for(let a of [0,2,4,6,8])this.edges.push([a,9,4+(a+i)%3]);if(i>=3)this.edges.push([1,4,5],[5,8,5]);if(i>=4)this.edges.push([2,7,6]);for(let [a,b] of rules.one){let e=this.edges.find(e=>e[0]===a&&e[1]===b||e[0]===b&&e[1]===a);if(e){e[0]=a;e[1]=b;e[3]=true}}
  this.help=i>=3?'按编号投递 · 箭头单向 · 首单限时 · 绿岛仅补给一次':i>=2?'按编号投递 · 箭头航线单向 · 绿岛一次补满':i===1?'依照邮局编号送信 · 绿岛一次补满燃料':'点击相连岛屿航行 · 黄点邮局 · 绿岛补满燃料';
 }
 cost(a,b){return this.edges.find(e=>e[0]===a&&e[1]===b||!e[3]&&e[0]===b&&e[1]===a)?.[2]}
 neighbors(){return this.edges.filter(e=>e[0]===this.pos||!e[3]&&e[1]===this.pos).map(e=>e[0]===this.pos?e[1]:e[0])}
 go(b){let cost=this.cost(this.pos,b);if(!cost){this.feedback('请沿航线前往相邻小岛');return}if(this.fuel<cost){this.feedback('燃料不足 · 选择其他航线','hit');return}
  this.fuel-=cost;this.spent+=cost;this.steps++;this.pos=b;this.cursor=b;
  if(this.required.has(b)&&!this.sent.has(b)&&(!this.ordered||b===this.order[this.nextMail])){this.sent.add(b);this.nextMail++;this.burst(...PPOS[b],'#ffe39b');this.feedback('已投递 '+PNAMES[b],'collect')}else this.api.sfx?.('move');
  if(this.refills.has(b)&&!this.used.has(b)){this.used.add(b);this.fuel=this.capacity;this.feedback('补给完成 · 燃料已补满','bank')}
  if(this.deadline&&this.nextMail===0&&this.steps>=this.deadline){this.finish(false,0,0,[['航程',this.steps]],'首单逾期 · 重新规划航线');return}
  if(this.pos===0&&this.sent.size===this.required.size&&this.fuel>=this.reserve){this.finish(true,1,(this.limit-this.steps)*26+this.fuel*15+this.sent.size*65,[['投递',this.sent.size],['航行',this.steps+' 次'],['使用燃料',this.spent]])}
  else if(this.steps>=this.limit||!this.neighbors().some(n=>this.cost(b,n)<=this.fuel))this.finish(false,this.sent.size/this.required.size,0,[['投递',this.sent.size+'/'+this.required.size],['航行',this.steps+' 次']],'航行窗口或燃料耗尽 · 未能返港')
 }
 controls(){return btn('prevNode','‹ 选岛')+btn('nextNode','选岛 ›')+btn('travel','前往',true,!this.cost(this.pos,this.cursor)||this.fuel<this.cost(this.pos,this.cursor))}
 command(a){let n=this.neighbors();if(a==='travel')this.go(this.cursor);if(a==='nextNode'||a==='prevNode'){let i=n.indexOf(this.cursor);this.cursor=n[i<0?(a==='nextNode'?0:n.length-1):(i+(a==='nextNode'?1:n.length-1)+n.length)%n.length]}}
 input(k,d){if(!d)return;if(k==='ArrowLeft'||k==='ArrowUp')this.command('prevNode');else if(k==='ArrowRight'||k==='ArrowDown')this.command('nextNode');else if(k==='Enter'||k===' ')this.command('travel')}
 touch(t,x,y){if(t!=='down')return;let i=PPOS.findIndex(([a,b])=>Math.hypot(a-x,b-y)<32);if(i>=0&&i!==this.pos)this.go(i)}
 stats(){return[stat('信件',this.sent.size+'/'+this.required.size,this.sent.size/this.required.size,this.accent),stat('燃料',this.fuel+'/'+this.capacity,this.fuel/this.capacity,'#8ceabd'),stat('航程',this.steps+'/'+this.limit,this.steps/this.limit,'#cab9ff'),stat('下一站',this.ordered?PNAMES[this.order[this.nextMail]??0]:PNAMES[this.pos])]}
 paint(c){
  rect(c,14,88,452,509,20,'#10273ae0','#93cdd755');txt(c,'航海图',28,108,17,this.accent);txt(c,this.deadline&&this.nextMail===0?'首单 '+Math.max(0,this.deadline-this.steps)+' 步内':this.reserve?'返港须留 '+this.reserve+' 燃料':'线段数字为燃料消耗',451,109,13,'#b7d0da','right');
  for(let [a,b,cost,one] of this.edges){let p=PPOS[a],q=PPOS[b],active=a===this.pos||!one&&b===this.pos,f=active&&this.fuel>=cost;line(c,...p,...q,f?'#a5e9dd':'#597a8b',f?3:1.5);let x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;dot(c,x,y,10,'#142839','#567584');txt(c,cost,x,y,12,f?'#beffdb':'#a4b5c3','center');if(one){let dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,ax=x+ux*21,ay=y+uy*21;poly(c,[[ax+ux*7,ay+uy*7],[ax-ux*6-uy*6,ay-uy*6+ux*6],[ax-ux*6+uy*6,ay-uy*6-ux*6]],'#ffb68b')}}
  PPOS.forEach(([x,y],i)=>{let cur=i===this.pos,t=this.required.has(i),got=this.sent.has(i),station=this.refills.has(i)&&!this.used.has(i);let color=cur?'#effaff':got?'#88d8ac':t?'#ffd991':station?'#8df3cb':'#9dc4e4';if(cur||this.cursor===i)dot(c,x,y,31,color+'22',color,2);dot(c,x,y,23,'#203d4d',color,2);txt(c,i===0?'港':got?'达':t?(this.ordered?this.order.indexOf(i)+1:'邮'):station?'补':'·',x,y-3,22,color,'center');txt(c,PNAMES[i]+(station?' +':''),x,y+31,12,'#d3e5ec','center')});
  txt(c,this.ordered?'下一站：'+PNAMES[this.order[this.nextMail]??0]+' · 依序投递':'投递后务必回港',240,573,15,this.accent,'center')
 }
}
Object.assign(g.ArcadeNew,{prism:Prism,cipher:Cipher,post:Post});
g.FrontierPuzzle={match,PRISM,CIPHER,PPOS,TARGETS,POSTRULES};
})(typeof window==='undefined'?globalThis:window);

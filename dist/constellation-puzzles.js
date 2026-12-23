/* Four original puzzle worlds, generated with constructive solutions. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,dist,TAU,glyph}=g.Frontier;
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
const dirs=[[0,-1],[-1,0],[0,1],[1,0]],arrows=['↑','←','↓','→'],keys=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
function neighbors(n,w,h){const x=n%w,y=Math.floor(n/w);return dirs.map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>a>=0&&a<w&&b>=0&&b<h).map(([a,b])=>b*w+a)}
function route(r,w,h,len){
 // Search a simple edge trail. The known trail certifies a solution, but the visible graph is unordered.
 let start=Math.floor(r()*w*h),path=[start],used=new Set(),tries=0;
 function dfs(){if(path.length===len+1)return true;if(++tries>150000)return false;
  let a=path.at(-1),candidates=shuffle(neighbors(a,w,h),r).filter(b=>!used.has(edge(a,b)));
  for(const b of candidates){let k=edge(a,b);used.add(k);path.push(b);if(dfs())return true;path.pop();used.delete(k)}return false
 }
 if(!dfs())return Array.from({length:Math.min(len+1,w*h)},(_,i)=>{let y=Math.floor(i/w),x=i%w;return y*w+(y%2?w-1-x:x)});
 return path;
}
class Constella extends Game{
 constructor(api){super(api,'constella');this.loadSprites('star-node');this.boot()}
 setup(i){
  this.cols=i<3?4:5;this.rows=4;this.path=route(this.random,this.cols,this.rows,[8,11,14,16,19,22][i]);
  this.edges=this.path.slice(1).map((b,j)=>[this.path[j],b]);
  this.nodes=[...new Set(this.path)].sort((a,b)=>a-b);this.points=Object.fromEntries(this.nodes.map(k=>[k,{x:52+(k%this.cols)*(376/(this.cols-1)),y:185+Math.floor(k/this.cols)*110}]));
  this.degree=Object.fromEntries(this.nodes.map(n=>[n,this.edges.filter(e=>e.includes(n)).length]));
  this.odd=this.nodes.filter(n=>this.degree[n]%2);this.trail=[];this.used=new Set();this.directed=new Map();this.start=i>=2?this.path[0]:null;
  if(i>=2)for(let [j,[a,b]] of shuffle(this.edges.map((e,j)=>[j,e]),this.random).slice(0,[0,0,3,5,7,10][i]+this.diff))this.directed.set(edge(a,b),a);
  let visited=[...new Set(this.path)].slice(1);this.runes=i>=3?Array.from({length:Math.min(i-1,visited.length)},(_,j)=>visited[Math.floor((j+1)*visited.length/i)]):[];
  this.runes=[...new Set(this.runes.filter(n=>n!==undefined))];this.cursor=this.start??this.odd[0]??this.nodes[0];this.undoLeft=[9,5,2][this.diff]+(i<2?2:0);this.rewinds=0;
  this.help=i>=3?'从起点出发，遵循箭头。首次经过星印须按 ①②③… 顺序；撤回可恢复星印。':i>=2?'从 START 出发，星轨仅可走一次，金色箭头不能逆行。':'选择起点，再连接相邻星点 · 星轨不可重复 · 可撤销最近一步';
 }
 get current(){return this.trail.at(-1)}
 get runeProgress(){return this.runes.filter(n=>this.trail.includes(n)).length}
 options(){if(!this.trail.length)return this.start!==null?[this.start]:this.odd.length?this.odd:this.nodes;
  return this.edges.filter(e=>e.includes(this.current)&&!this.used.has(edge(...e))&&(!this.directed.has(edge(...e))||this.directed.get(edge(...e))===this.current)).map(e=>e.find(n=>n!==this.current)).filter(n=>!this.runes.includes(n)||this.trail.includes(n)||n===this.runes[this.runeProgress])}
 select(n){
  if(!this.nodes.includes(n)||this.done)return;
  if(!this.trail.length){if(!this.options().includes(n)){this.feedback(this.start!==null?'请从标记起点出发':'奇数度星点才是有效起点','hit');return}this.trail.push(n);this.cursor=n;this.feedback('开始绘制星座');return}
  if(!this.options().includes(n)){this.feedback('该星轨已走过、逆向，或星印顺序不符');return}
  const a=this.current;this.trail.push(n);this.used.add(edge(a,n));this.cursor=n;this.burst(this.points[n].x,this.points[n].y,this.accent,8);this.api.sfx?.('collect');
  if(this.used.size===this.edges.length)this.finish(true,1,600-this.rewinds*35,[['点亮星轨',this.used.size],['撤销次数',this.rewinds]]);
  else if(!this.options().length){if(this.undoLeft===0)this.finish(false,this.used.size/this.edges.length,0,[['点亮星轨',this.used.size]],'星弦走入死路，撤销次数用尽');else this.feedback('星轨中断 · 撤回一步再尝试','hit')}
 }
 undo(){if(!this.undoLeft||this.trail.length<2)return;let b=this.trail.pop(),a=this.current;this.used.delete(edge(a,b));this.undoLeft--;this.rewinds++;this.cursor=a;this.feedback('已撤回星弦')}
 controls(){return btn('undo','撤销 '+this.undoLeft,false,!this.undoLeft||this.trail.length<2)+btn('choose','连接选中星点',true)+btn('nextNode','选择下一星点')}
 command(a){if(a==='undo')this.undo();else if(a==='choose')this.select(this.cursor);else if(a==='nextNode'){let list=this.options();if(list.length)this.cursor=list[(list.indexOf(this.cursor)+1)%list.length]}}
 touch(t,x,y){if(t!=='down')return;let n=this.nodes.reduce((a,b)=>dist({x,y},this.points[b])<dist({x,y},this.points[a])?b:a);if(dist({x,y},this.points[n])<42)this.select(n)}
 input(k,d){if(!d)return;if(k==='Enter'||k===' ')this.select(this.cursor);else if(k==='Backspace'||k==='z')this.undo();else if(keys.includes(k)){let d=dirs[keys.indexOf(k)],a=this.points[this.cursor],list=this.nodes.filter(n=>n!==this.cursor&&((this.points[n].x-a.x)*d[0]+(this.points[n].y-a.y)*d[1])>0);if(list.length)this.cursor=list.sort((n,m)=>dist(a,this.points[n])-dist(a,this.points[m]))[0]}}
 stats(){return [stat('星轨',this.used.size+'/'+this.edges.length,this.used.size/this.edges.length,this.accent),stat('撤销',this.undoLeft),stat('可选星点',this.options().length),...(this.runes.length?[stat('星印',this.runeProgress+'/'+this.runes.length)]:[])]}
 paint(c){
  rect(c,15,90,450,510,20,'#13263a95','#91c7e477');
  txt(c,'星弦 '+this.used.size+' / '+this.edges.length,30,115,19,this.accent);txt(c,'撤销 '+this.undoLeft,450,115,15,'#d2dff2','right');bar(c,29,136,422,8,this.used.size/this.edges.length,this.accent);
  const opt=new Set(this.options());for(const [a,b] of this.edges){let A=this.points[a],B=this.points[b],on=this.used.has(edge(a,b));if(on)line(c,A.x,A.y,B.x,B.y,'#ffdc9470',10);line(c,A.x,A.y,B.x,B.y,on?'#ffe3a1':a===this.current||b===this.current?'#afdcf5':'#54758e',on?3:2);if(!on&&this.directed.has(edge(a,b))){let from=this.directed.get(edge(a,b))===a?A:B,to=from===A?B:A,m={x:(from.x+to.x)/2,y:(from.y+to.y)/2},dx=(to.x-from.x)/dist(from,to),dy=(to.y-from.y)/dist(from,to);poly(c,[[m.x+dx*12,m.y+dy*12],[m.x-dx*8-dy*7,m.y-dy*8+dx*7],[m.x-dx*8+dy*7,m.y-dy*8-dx*7]],'#ffca79','#4e3827',1)}}
  for(const n of this.nodes){const p=this.points[n],active=n===this.current,cursor=n===this.cursor,valid=opt.has(n),odd=this.odd.includes(n);dot(c,p.x,p.y,23,active?'#f3c87b50':valid?'#82c2ee39':'#11253ccb',cursor?'#fff2bc':valid?'#c7f2ff':odd?'#f0b990':'#5b8396',cursor?2.5:1.3);if(!this.sprite(c,'star-node',p.x,p.y,active?41:28,active?41:28))glyph(c,3,p.x,p.y,11,active?'#ffdda5':'#8ecbff');txt(c,this.start===n?'START':this.runes.includes(n)?'印 '+(this.runes.indexOf(n)+1)+(this.trail.includes(n)?' ✓':''):this.degree[n],p.x,p.y+31,this.start===n?10:12,this.runes.includes(n)?'#ffd992':'#bcd8e8','center')}
  txt(c,this.runes.length?'星印 '+this.runeProgress+'/'+this.runes.length+' · '+(this.runeProgress<this.runes.length?'下一枚 '+(this.runeProgress+1):'完成所有星轨'):this.trail.length?'沿未使用星轨连接':this.start!==null?'从 START 出发':'选择 '+(this.odd.length?'金边奇数度星点':'任意星点')+' 开始',240,574,14,'#e1eaf5','center')
 }
}
function affected(n,w,diagonal=new Set()){if(!diagonal.has(n))return [n,...neighbors(n,w,w)];let x=n%w,y=Math.floor(n/w);return [n,...[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>[x+a,y+b]).filter(([a,b])=>a>=0&&b>=0&&a<w&&b<w).map(([a,b])=>b*w+a)]}
function lightsSolve(board,w,diagonal=new Set(),locked=new Set()){
 const n=w*w,columns=Array.from({length:n},(_,j)=>locked.has(j)?[]:affected(j,w,diagonal)),A=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>j===n?+board[i]:+columns[j].includes(i)));
 let piv=[],row=0;for(let j=0;j<n;j++){let p=A.findIndex((a,i)=>i>=row&&a[j]);if(p<0)continue;[A[p],A[row]]=[A[row],A[p]];for(let i=0;i<n;i++)if(i!==row&&A[i][j])for(let k=j;k<=n;k++)A[i][k]^=A[row][k];piv.push(j);row++}
 if(A.slice(row).some(a=>a[n]))return null;
 let out=Array(n).fill(0);for(let i=piv.length-1;i>=0;i--){let j=piv[i],v=A[i][n];for(let k=j+1;k<n;k++)v^=A[i][k]&out[k];out[j]=v}return out.flatMap((v,j)=>v?[j]:[])
}
class Lantern extends Game{
 constructor(api){super(api,'lantern');this.loadSprites('lantern-spirit');this.boot()}
 setup(i){this.w=[4,4,5,5,5,6][i];this.board=Array(this.w*this.w).fill(0);let order=shuffle(this.board.map((_,j)=>j),this.random);this.diagonal=new Set(i>=2?order.slice(0,[0,0,3,5,8,12][i]):[]);this.locked=new Set(i>=3?order.slice(-[0,0,0,2,4,6][i]):[]);this.scramble=shuffle(order.filter(j=>!this.locked.has(j)),this.random).slice(0,[5,7,9,11,13,16][i]+this.diff);for(const j of this.scramble)this.flip(j);if(!this.board.some(Boolean)){let j=order.find(j=>!this.locked.has(j));this.flip(j);this.scramble.push(j)}this.optimal=lightsSolve(this.board,this.w,this.diagonal,this.locked);this.budget=this.optimal.length+[Math.max(10,12-i),Math.max(5,8-i),Math.max(2,5-i)][this.diff];this.moves=0;this.history=[];this.hints=[4,2,0][this.diff];this.hintAt=-1;this.cursor=order.find(j=>!this.locked.has(j));this.help=i>=3?'× 灯翻转斜角；锁灯不可按，但会被相邻机关翻转。全部熄灭。':i>=2?'＋ 翻转正交，× 翻转斜角；注意不同灯印。':'点击一格，改变自身及上下左右灯态 · 熄灭所有灯即完成'}
 flip(n){for(const k of affected(n,this.w,this.diagonal))this.board[k]^=1}
 press(n){if(n<0||n>=this.board.length||this.done)return;if(this.locked.has(n)){this.feedback('锁灯不可直接按');return}this.flip(n);this.cursor=n;this.history.push(n);this.hintAt=-1;this.moves++;let {x,y}=this.pos(n);this.burst(x,y,this.board[n]?'#ffe3a8':'#b496f0',8);this.api.sfx?.('turn');this.check()}
 check(){let lit=this.board.filter(Boolean).length;if(!lit)this.finish(true,1,Math.max(0,(this.budget-this.moves)*25+this.hints*40),[['剩余步数',this.budget-this.moves],['翻转',this.moves]]);else if(this.moves>=this.budget)this.finish(false,1-lit/this.board.length,0,[['剩余灯',lit]],'步数已用尽')}
 undo(){if(this.history.length&&this.moves<this.budget){this.flip(this.history.pop());this.moves++;this.hintAt=-1;this.check()}}
 pos(n){let s=400/this.w;return{x:40+s*(n%this.w+.5),y:172+s*(Math.floor(n/this.w)+.5),s}}
 controls(){return btn('undo','撤销（耗一步）',false,!this.history.length)+btn('flip','翻转',true)+btn('hint','提示 '+this.hints,false,!this.hints)}
 command(a){if(a==='flip')this.press(this.cursor);else if(a==='undo')this.undo();else if(a==='hint'&&this.hints){this.hints--;this.hintAt=lightsSolve(this.board,this.w,this.diagonal,this.locked)?.[0]??-1;this.feedback('发光边框是一步可行翻转')}}
 touch(t,x,y){if(t!=='down'||x<40||x>=440||y<172||y>=572)return;this.press(Math.floor((y-172)*this.w/400)*this.w+Math.floor((x-40)*this.w/400))}
 input(k,d){if(!d)return;if(keys.includes(k)){let v=dirs[keys.indexOf(k)],x=this.cursor%this.w+v[0],y=Math.floor(this.cursor/this.w)+v[1];if(x>=0&&x<this.w&&y>=0&&y<this.w)this.cursor=y*this.w+x}else if(k===' '||k==='Enter')this.press(this.cursor);else if(k==='Backspace'||k==='z')this.undo();else if(k==='h')this.command('hint')}
 stats(){return [stat('灯火',this.board.filter(Boolean).length+'/'+this.board.length),stat('剩余步数',this.budget-this.moves,1-this.moves/this.budget,this.accent),stat('提示',this.hints)]}
 paint(c){let lit=this.board.filter(Boolean).length;rect(c,15,90,450,510,20,'#221d3299','#e2be875c');txt(c,'待熄灭 '+lit+' 盏灯',29,118,18,this.accent);txt(c,'剩余 '+(this.budget-this.moves)+' 步',451,118,15,'#e9dfdb','right');bar(c,29,140,422,8,1-lit/this.board.length,this.accent);
  for(let n=0;n<this.board.length;n++){let {x,y,s}=this.pos(n),on=this.board[n],hint=n===this.hintAt,sel=n===this.cursor;rect(c,x-s/2+3,y-s/2+3,s-6,s-6,9,on?'#7a5634bd':'#192538dc',hint?'#f9e99c':sel?'#d7e5ff':on?'#edb675':'#5a6978',hint||sel?2.8:1);if(on){dot(c,x,y,s*.36,'#ffce7a32');if(!this.sprite(c,'lantern-spirit',x,y,s*.77,s*.77))glyph(c,3,x,y,s*.3,'#ffdb8b')}else{dot(c,x,y,s*.19,'#314657','#73869c',1.2);txt(c,'·',x,y,17,'#8d9caf','center')}let mark=this.locked.has(n)?'锁':this.diagonal.has(n)?'×':'+';rect(c,x+s*.22-10,y-s*.38,21,19,5,this.locked.has(n)?'#744950':'#152b3b','#d4d9c780');txt(c,mark,x+s*.22,y-s*.38+9,13,this.locked.has(n)?'#ffd1cc':'#ffefb7','center')}
 }
}
const CM=8,inside=n=>n>=0&&n<CM*CM,step=(n,d)=>{let x=n%CM+dirs[d][0],y=Math.floor(n/CM)+dirs[d][1];return x>=0&&x<CM&&y>=0&&y<CM?y*CM+x:-1};
function paths(start,boxes,walls){let todo=[start],m=new Map([[start,[]]]);for(let a of todo)for(let d=0;d<4;d++){let b=step(a,d);if(b<0||walls.has(b)||boxes.has(b)||m.has(b))continue;m.set(b,[...m.get(a),d]);todo.push(b)}return m}
function cargoLayout(r,i,diff){
 const walls=new Set();for(let n=0;n<64;n++)if(n%8===0||n%8===7||Math.floor(n/8)===0||Math.floor(n/8)===7)walls.add(n);
 const patterns=[[],[27],[28,35],[26,38],[27,36,43],[27,36,43,38]];for(const n of patterns[i])walls.add(n);
 const targets=[10,12,14,18].slice(0,[2,2,3,3,4,4][i]),targetSet=new Set(targets);
 const md=(a,b)=>Math.abs(a%8-b%8)+Math.abs(Math.floor(a/8)-Math.floor(b/8));
 const lower=ids=>{const loc=[...ids].sort((a,b)=>a[1]-b[1]).map(x=>x[0]);if(i>=2)return loc.reduce((s,p,j)=>s+md(p,targets[j]),0);
  return Math.min(md(loc[0],targets[0])+md(loc[1],targets[1]),md(loc[0],targets[1])+md(loc[1],targets[0]))};
 // Never reward extra inverse walking alone. Select by admissible push-distance and number of displaced crates.
 let best=null,threshold=[3,6,9,12,15,20][i]+diff;
 for(let trial=0;trial<12;trial++){
 let boxes=new Set(targets),ids=new Map(targets.map((n,j)=>[n,j])),player=54,reverse=[],pushEnergy=0,seen=new Set();
 const state=(map,p)=>[...map].sort((a,b)=>a[1]-b[1]).map(x=>x[0]).join(',')+':'+p;
 seen.add(state(ids,player));
 for(let turn=0;turn<10+i*5+diff*3;turn++){
  let reachable=paths(player,boxes,walls),opts=[];
  for(let b of boxes)for(let d=0;d<4;d++){let p=step(b,d),q=step(p,d);if(p<0||q<0||walls.has(q)||boxes.has(q)||!reachable.has(p))continue;
   let id=ids.get(b),next=new Map(ids);next.delete(b);next.set(p,id);let k=state(next,q);if(seen.has(k))continue;
   let dist0=md(b,targets[id]),dist1=md(p,targets[id]),score=(dist1-dist0)*3.5+(dist0===0?4:0)+r()*2.9-.03*reachable.get(p).length;
   opts.push({b,p,q,d,score,path:reachable.get(p),id,next,k})
  }
  if(!opts.length)break;opts.sort((a,b)=>b.score-a.score);let z=opts[0];reverse.push(...z.path,z.d);player=z.q;boxes.delete(z.b);boxes.add(z.p);ids=z.next;seen.add(z.k);pushEnergy+=i>=4&&z.id%2===1?2:1;
  const lb=lower(ids),displaced=[...ids].filter(([p,j])=>i>=2?p!==targets[j]:!targetSet.has(p)).length,metric=lb*4+displaced*2+Math.min(12,reverse.length*.04);
  if(!best||metric>best.metric){best={walls,targets:targetSet,targetIds:new Map(targets.map((n,j)=>[n,j])),boxIds:new Map(ids),boxes:new Set(boxes),player,solution:reverse.slice().reverse().map(d=>(d+2)%4),pushEnergy,metric,lowerBound:lb,displaced}}
  if(lb>=threshold&&displaced===targets.length)break;
 }
 if(best&&best.lowerBound>=threshold&&best.displaced===targets.length)break;
 }
 if(!best)throw Error('cargo generator found no reversible push');
 return best;
}

class Cargo extends Game{
 constructor(api){super(api,'cargo');this.loadSprites('moss-courier','moss-crate');this.boot()}
 setup(i){Object.assign(this,cargoLayout(this.random,i,this.diff));this.moves=0;this.pushes=0;this.energy=0;this.labeled=i>=2;this.heavy=i>=4;this.history=[];this.budget=this.solution.length+[32,20,10][this.diff];this.energyLimit=this.pushEnergy+[10,5,2][this.diff];this.help=this.heavy?'编号箱只认同号货位。偶数号重箱每推花2体力；移动与推箱体力均有限。':this.labeled?'编号箱只认相同编号货位；木箱只能推，点击空地自动寻路。':'方向键或触摸相邻格移动 · 点击空格自动寻路 · 木箱只能向前推'}
 get placed(){return [...this.boxes].filter(n=>this.targets.has(n)&&(!this.labeled||this.boxIds.get(n)===this.targetIds.get(n))).length}
 cost(id){return this.heavy&&id%2===1?2:1}
 move(d){let n=step(this.player,d);if(n<0||this.walls.has(n))return false;let b=-1;if(this.boxes.has(n)){b=step(n,d);if(b<0||this.walls.has(b)||this.boxes.has(b)){this.feedback('木箱被阻挡','hit');return false}if(this.heavy&&this.energy+this.cost(this.boxIds.get(n))>this.energyLimit){this.feedback('推箱体力不足，可撤回但占用移动步数');return false}}
  this.history.push({player:this.player,from:n,to:b});this.player=n;this.moves++;if(b>=0){let id=this.boxIds.get(n);this.boxIds.delete(n);this.boxIds.set(b,id);this.energy+=this.cost(id);this.boxes.delete(n);this.boxes.add(b);this.pushes++;if(this.targets.has(b)&&(!this.labeled||id===this.targetIds.get(b))){let p=this.pos(b);this.burst(p.x,p.y,'#caefab',10);this.api.sfx?.('collect')}else this.api.sfx?.('move')}this.check();return true
 }
 check(){if(this.placed===this.targets.size)this.finish(true,1,(this.budget-this.moves)*14+this.pushes*3,[['木箱到位',this.placed],['移动',this.moves],['推箱',this.pushes]]);else if(this.moves>=this.budget)this.finish(false,this.placed/this.targets.size,0,[['木箱到位',this.placed]],'搬运步数耗尽')}
 undo(){let h=this.history.pop();if(!h)return;this.player=h.player;if(h.to>=0){let id=this.boxIds.get(h.to);this.boxIds.delete(h.to);this.boxIds.set(h.from,id);this.energy-=this.cost(id);this.boxes.delete(h.to);this.boxes.add(h.from);this.pushes=Math.max(0,this.pushes-1)}this.moves++;this.check()}
 pos(n){return {x:24+54*(n%8)+27,y:152+54*Math.floor(n/8)+27}}
 controls(){return dirs.map((_,d)=>btn('m'+d,arrows[d])).join('')+btn('undo','撤销',false,!this.history.length)}
 command(a){if(/^m[0-3]$/.test(a))this.move(+a[1]);else if(a==='undo')this.undo()}
 input(k,d){if(!d)return;let n=keys.indexOf(k);if(n>=0)this.move(n);else if(k==='z'||k==='Backspace')this.undo()}
 touch(t,x,y){if(t!=='down'||x<24||x>=456||y<152||y>=584)return;let n=Math.floor((y-152)/54)*8+Math.floor((x-24)/54),d=dirs.findIndex((_,i)=>step(this.player,i)===n);if(d>=0)this.move(d);else if(!this.walls.has(n)&&!this.boxes.has(n)){let p=paths(this.player,this.boxes,this.walls).get(n);if(p)for(const v of p){if(this.done)break;this.move(v)}}}
 stats(){return [stat('到位',this.placed+'/'+this.targets.size,this.placed/this.targets.size,this.accent),stat('步数',this.budget-this.moves),stat('推箱',this.pushes),...(this.heavy?[stat('体力',this.energyLimit-this.energy)]:[])]}
 paint(c){rect(c,15,90,450,510,20,'#172c2ea2','#a4d9a46b');txt(c,'仓位 '+this.placed+' / '+this.targets.size,29,118,18,this.accent);txt(c,'剩余 '+(this.budget-this.moves)+' 步',450,118,16,'#dcf0de','right');if(this.heavy)txt(c,'推箱体力 '+(this.energyLimit-this.energy)+' / '+this.energyLimit,240,140,12,'#ffdca9','center');
  for(let n=0;n<64;n++){let {x,y}=this.pos(n),wall=this.walls.has(n),target=this.targets.has(n),box=this.boxes.has(n);rect(c,x-25,y-25,50,50,7,wall?'#27463d':target?'#88a96738':'#132c2fd7',target?'#c4e8a4':'#436556',target?2:1);
   if(wall){for(let j=0;j<3;j++)line(c,x-19,y-14+j*14,x+19,y-14+j*14,'#4c6c5a',2)}
   else if(target){dot(c,x,y,17,'#7ca86c29','#caeca5',2);if(this.labeled)txt(c,this.targetIds.get(n)+1,x,y,22,'#d8f1a6','center',800);else glyph(c,3,x,y,9,'#d8f1a6')}
   if(box){if(!this.sprite(c,'moss-crate',x,y,47,47))rect(c,x-18,y-18,36,36,6,'#996b44','#f2ce97',2);if(target&&(!this.labeled||this.boxIds.get(n)===this.targetIds.get(n)))dot(c,x+18,y-17,6,'#9ee59d','#e7ffda');if(this.labeled){dot(c,x,y,12,'#23333a','#ffdfa7');txt(c,this.boxIds.get(n)+1,x,y,15,'#ffe4af','center',800);if(this.heavy&&this.cost(this.boxIds.get(n))===2)txt(c,'重',x+18,y+17,10,'#fff3cc','center')}}
   if(n===this.player){if(!this.sprite(c,'moss-courier',x,y,51,51))dot(c,x,y,18,'#e5e4a8','#e1ffce',2)}
  }}
}
const COLORS=['#e890bd','#72c8df','#f0cf87','#98d5ad','#bba3e8','#ef9f8e'];
function rotate(b,w,type,index,delta,pins=new Set()){let cells=Array.from({length:w},(_,j)=>type==='r'?index*w+j:j*w+index).filter(n=>!pins.has(n)),v=cells.map(n=>b[n]);if(cells.length>1)cells.forEach((n,j)=>b[n]=v[(j-delta+cells.length)%cells.length]);return b}
class Weave extends Game {
 constructor(api){super(api,'weave');this.loadSprites('loom-shuttle');this.boot()}
 setup(i){this.w=[3,4,4,4,5,5][i];this.target=Array.from({length:this.w*this.w},(_,j)=>((Math.floor(j/this.w)*2+j%this.w+(j%this.w===Math.floor(j/this.w)?1:0)+i)%Math.min(6,this.w+1)));this.board=this.target.slice();
  const all=this.board.map((_,j)=>j);this.pins=new Set(i>=1?shuffle(all,this.random).slice(0,[0,1,2,3,4,5][i]):[]);this.gears=new Map();let lines=shuffle(['r','c'].flatMap(t=>Array.from({length:this.w},(_,j)=>t+j)),this.random);if(i>=3)for(let k of lines.slice(0,[0,0,0,2,4,6][i]))this.gears.set(k,this.random()<.5?-1:1);
  let opts=lines.flatMap(k=>[-1,1].filter(d=>this.allowed(k[0],+k[1],-d)).map(d=>[k[0],+k[1],d]));this.scramble=[];for(let j=0;j<5+i*2+this.diff;j++){let cand=opts.filter(a=>{let b=this.scramble.at(-1);return !b||b[0]!==a[0]||b[1]!==a[1]});let a=cand[Math.floor(this.random()*cand.length)];rotate(this.board,this.w,...a,this.pins);this.scramble.push(a)}if(this.matches()===this.board.length){let a=opts.find(a=>{let b=this.board.slice();rotate(b,this.w,...a,this.pins);return b.some((v,j)=>v!==this.board[j])});rotate(this.board,this.w,...a,this.pins);this.scramble.push(a)}
  this.moves=0;this.history=[];this.budget=this.scramble.length+[12,7,3][this.diff];this.sel=0;this.type='r';this.help=i>=3?'锁点保持不动，其余格循环；单向齿轮只允许亮起箭头。复原目标织锦。':i>=1?'锁点不动，其他格循环移位；操作箭头让图案与目标一致。':'点击织锦两侧/上下箭头旋转行列 · 与上方目标图案完全一致'}
 allowed(t,n,d){return (!this.gears.has(t+n)||this.gears.get(t+n)===d)&&Array.from({length:this.w},(_,j)=>t==='r'?n*this.w+j:j*this.w+n).filter(x=>!this.pins.has(x)).length>1}
 matches(){return this.board.reduce((n,k,j)=>n+(k===this.target[j]),0)}
 rotate(t,n,d){if(n<0||n>=this.w||this.done)return;if(!this.allowed(t,n,d)){this.feedback('锁点或单向齿轮阻止这次转动');return}rotate(this.board,this.w,t,n,d,this.pins);this.history.push([t,n,d]);this.type=t;this.sel=n;this.moves++;this.api.sfx?.('turn');this.check()}
 check(){let m=this.matches();if(m===this.board.length)this.finish(true,1,(this.budget-this.moves)*35,[['吻合',m],['转动',this.moves]]);else if(this.moves>=this.budget)this.finish(false,m/this.board.length,0,[['吻合',m]],'织锦调整步数用尽')}
 undo(){let p=this.history.pop();if(p){this.revise();rotate(this.board,this.w,p[0],p[1],-p[2],this.pins);this.moves++;this.check()}}
 controls(){return btn('mode',this.type==='r'?'行模式':'列模式')+btn('index','选 '+(this.sel+1))+btn('left','−',false,!this.allowed(this.type,this.sel,-1))+btn('right','＋',true,!this.allowed(this.type,this.sel,1))+btn('undo','撤销',false,!this.history.length)}
 command(a){if(a==='mode')this.type=this.type==='r'?'c':'r';if(a==='index')this.sel=(this.sel+1)%this.w;else if(a==='left'||a==='right')this.rotate(this.type,this.sel,a==='left'?-1:1);else if(a==='undo')this.undo()}
 input(k,d){if(!d)return;if(k==='ArrowUp')this.sel=(this.sel+this.w-1)%this.w;else if(k==='ArrowDown')this.sel=(this.sel+1)%this.w;else if(k==='ArrowLeft')this.command('left');else if(k==='ArrowRight')this.command('right');else if(k===' ')this.command('mode');else if(k==='z'||k==='Backspace')this.undo()}
 touch(t,x,y){if(t!=='down')return;let s=320/this.w,nx=Math.floor((x-80)/s),ny=Math.floor((y-258)/s);if(ny>=0&&ny<this.w&&x>25&&x<80)this.rotate('r',ny,-1);else if(ny>=0&&ny<this.w&&x>=400&&x<455)this.rotate('r',ny,1);else if(nx>=0&&nx<this.w&&y>222&&y<258)this.rotate('c',nx,-1);else if(nx>=0&&nx<this.w&&y>=578&&y<611)this.rotate('c',nx,1)}
 stats(){return [stat('吻合',this.matches()+'/'+this.board.length,this.matches()/this.board.length,this.accent),stat('步数',this.budget-this.moves),stat('选中',(this.type==='r'?'行 ':'列 ')+(this.sel+1))]}
 paint(c){rect(c,15,90,450,510,18,'#231d369c','#c6a2df68');txt(c,'目标织锦',27,117,18,this.accent);txt(c,'剩余 '+(this.budget-this.moves)+' 步',453,117,15,'#f0d6ed','right');let ss=90/this.w;for(let j=0;j<this.target.length;j++)rect(c,195+j%this.w*ss,130+Math.floor(j/this.w)*ss,ss-2,ss-2,3,COLORS[this.target[j]]);this.sprite(c,'loom-shuttle',70,184,72,57);txt(c,'吻合 '+this.matches()+'/'+this.board.length,444,187,14,'#eadcf3','right');
  let s=320/this.w;for(let j=0;j<this.board.length;j++){let x=80+j%this.w*s,y=258+Math.floor(j/this.w)*s;rect(c,x+2,y+2,s-4,s-4,8,COLORS[this.board[j]],'#ffe8db88');if(this.pins.has(j)){rect(c,x+s/2-14,y+s/2-10,28,20,6,'#28364c','#ffdf9b');txt(c,'锁',x+s/2,y+s/2,13,'#fff0b4','center')}else if(this.board[j]===this.target[j]){dot(c,x+s-9,y+9,3,'#fff5b9');}}
  for(let j=0;j<this.w;j++){let a=80+(j+.5)*s,b=258+(j+.5)*s,rr=this.type==='r'&&this.sel===j,cc=this.type==='c'&&this.sel===j;for(let [x,y,l,sel,t,d]of [[52,b,'‹',rr,'r',-1],[428,b,'›',rr,'r',1],[a,240,'↑',cc,'c',-1],[a,594,'↓',cc,'c',1]]){let ok=this.allowed(t,j,d);rect(c,x-20,y-15,40,30,9,ok?(sel?'#775787':'#283448'):'#202534',ok?'#bca2d5':'#54566b');txt(c,ok?l:'×',x,y,23,ok?'#f6e5f7':'#89849a','center')}}
 }
}
Object.assign(g.ArcadeNew,{constella:Constella,lantern:Lantern,cargo:Cargo,weave:Weave});g.ConstellationPuzzle={edge,route,lightsSolve,rotate,cargoLayout,step,paths};
})(typeof window==='undefined'?globalThis:window);

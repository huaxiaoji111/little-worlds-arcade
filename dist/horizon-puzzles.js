/* 9.0 · five constructive, independently playable puzzle worlds. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,dist,TAU}=g.Frontier;
const D=[[0,-1],[-1,0],[0,1],[1,0]],K=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'],A=['↑','←','↓','→'];
function shuffle(arr,r){arr=arr.slice();for(let i=arr.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
const seq=n=>Array.from({length:n},(_,i)=>i);
function adjacent(n,d,w,h=w){let x=n%w+D[d][0],y=Math.floor(n/w)+D[d][1];return x>=0&&x<w&&y>=0&&y<h?y*w+x:-1}
function graph(w,h){let edges=[];for(let a=0;a<w*h;a++)for(let d of [2,3]){let b=adjacent(a,d,w,h);if(b>=0)edges.push([a,b])}return edges}
function tree(edges,n,random){let p=seq(n),find=a=>{while(p[a]!==a)a=p[a];return a},out=[];for(let e of shuffle(seq(edges.length),random)){let [a,b]=edges[e],x=find(a),y=find(b);if(x!==y){p[x]=y;out.push(e)}}return out}
function pane(c,col){rect(c,15,95,450,505,20,'#132236b5',col+'88')}
function label(c,left,right,accent){txt(c,left,30,118,18,accent);txt(c,right,450,118,15,'#e8eff8','right')}
function gridPos(n,w,originX,originY,size){return {x:originX+(n%w+.5)*size,y:originY+(Math.floor(n/w)+.5)*size}}
function cellAt(x,y,w,h,ox,oy,s){let cx=Math.floor((x-ox)/s),cy=Math.floor((y-oy)/s);return cx>=0&&cx<w&&cy>=0&&cy<h?cy*w+cx:-1}
function keyMove(n,k,w,h=w){let d=K.indexOf(k);if(d<0)return n;let p=adjacent(n,d,w,h);return p<0?n:p}
function validFinish(game,ok,ratio,bonus,more,reason){game.finish(ok,ratio,bonus,more,reason)}
class Bridges extends Game{
 constructor(api){super(api,'bridges');this.loadSprites('island-node','bridge-fox');this.boot()}
 setup(i){
  this.w=[2,3,3,3,4,4][i];this.n=this.w*this.w;this.edges=graph(this.w,this.w);this.required=Array(this.n).fill(0);this.solution=Array(this.edges.length).fill(0);
  const t=new Set(tree(this.edges,this.n,this.random));
  for(let j=0;j<this.edges.length;j++){let v=t.has(j)?1:0;if(!v&&this.random()<.13+i*.06)v=1;if(v&&this.random()<.16+i*.045+this.diff*.06)v=2;this.solution[j]=v;for(let n of this.edges[j])this.required[n]+=v}
  this.capacity=Array(this.edges.length).fill(2);this.fixed=new Set();let order=shuffle(seq(this.edges.length),this.random);
  if(i>=2)for(let j of order.filter(j=>this.solution[j]===0).slice(0,[0,0,1,2,3,4][i]))this.capacity[j]=0;
  if(i>=3)for(let j of order.filter(j=>this.solution[j]<=1&&this.capacity[j]>0).slice(0,i+this.diff))this.capacity[j]=1;
  if(i>=4)for(let j of order.filter(j=>this.solution[j]>0).slice(0,i-2))this.fixed.add(j);
  this.links=this.solution.map((v,j)=>this.fixed.has(j)?v:0);this.hints=[5,3,1][this.diff];this.moves=0;this.budget=this.solution.reduce((a,b,j)=>a+(this.fixed.has(j)?0:b),0)+[24,12,6][this.diff];this.sel=-1;this.cursor=0;this.edgeCursor=order.find(j=>this.capacity[j]&&!this.fixed.has(j))??0;this.help=i>=4?'金锁桥不可拆，窄桥限1，暗红禁线不可建。所有岛连通且灯数吻合。':i>=2?'红叉禁建；窄桥只可搭1条。匹配每岛灯数且全域连通。':'点选两座正交相邻岛屿 · 单桥 / 双桥 / 拆除 · 所有岛连通';
 }
 pos(n){return {x:65+(n%this.w)*350/(this.w-1),y:182+Math.floor(n/this.w)*365/(this.w-1)}}
 edge(n,m){return this.edges.findIndex(([a,b])=>a===n&&b===m||b===n&&a===m)}
 get counts(){let out=Array(this.n).fill(0);for(let j=0;j<this.edges.length;j++)for(let n of this.edges[j])out[n]+=this.links[j];return out}
 get matching(){return this.counts.filter((x,i)=>x===this.required[i]).length}
 connected(){let set=new Set([0]),queue=[0];for(let a of queue)for(let [j,e] of this.edges.entries())if(this.links[j]&&e.includes(a)){let b=e.find(x=>x!==a);if(!set.has(b)){set.add(b);queue.push(b)}}return set.size===this.n}
 flip(j){if(j<0||j>=this.links.length||this.done)return;if(this.fixed.has(j)||!this.capacity[j]){this.feedback(this.fixed.has(j)?'固定桥不可拆':'此处禁建');return}this.links[j]=(this.links[j]+1)%(this.capacity[j]+1);this.edgeCursor=j;this.moves++;this.api.sfx?.('move');this.check()}
 check(){if(this.matching===this.n&&this.connected())validFinish(this,true,1,Math.max(0,900-this.moves*14-(6-this.hints)*20),[['连通岛屿',this.n],['架桥操作',this.moves]]);else if(this.moves>=this.budget)validFinish(this,false,this.matching/this.n,0,[['匹配',this.matching]],'架桥操作预算用尽')}
 select(n){if(n<0)return;this.cursor=n;if(this.sel<0){this.sel=n;return}let e=this.edge(this.sel,n);if(e>=0){this.flip(e);this.sel=-1}else this.sel=this.sel===n?-1:n}
 controls(){return btn('edge','下一线路')+btn('flip','切换桥梁',true,this.fixed.has(this.edgeCursor)||!this.capacity[this.edgeCursor])+btn('hint','提示 '+this.hints,false,!this.hints)}
 command(a){if(a==='edge'){for(let k=1;k<=this.edges.length;k++){let j=(this.edgeCursor+k)%this.edges.length;if(this.capacity[j]&&!this.fixed.has(j)){this.edgeCursor=j;break}}};if(a==='flip')this.flip(this.edgeCursor);if(a==='hint'&&this.hints){let j=this.links.findIndex((v,j)=>v!==this.solution[j]);if(j>=0){this.hints--;this.edgeCursor=j;this.feedback('发光线路需要调整')}}}
 touch(t,x,y){if(t!=='down')return;let n=seq(this.n).sort((a,b)=>dist(this.pos(a),{x,y})-dist(this.pos(b),{x,y}))[0];if(dist(this.pos(n),{x,y})<37){this.select(n);return}let best=this.edges.map(([a,b],j)=>{let p=this.pos(a),q=this.pos(b);return {j,d:dist({x,y},{x:(p.x+q.x)/2,y:(p.y+q.y)/2})}}).sort((a,b)=>a.d-b.d)[0];if(best.d<25)this.flip(best.j)}
 input(k,down){if(!down)return;if(K.includes(k))this.cursor=keyMove(this.cursor,k,this.w);else if(k==='Enter'||k===' ')this.select(this.cursor)}
 stats(){return [stat('匹配岛屿',this.matching+'/'+this.n,this.matching/this.n,this.accent),stat('剩余操作',Math.max(0,this.budget-this.moves)),stat('全域连通',this.connected()?'是':'否')]}
 paint(c){pane(c,this.accent);label(c,'岛灯 '+this.matching+'/'+this.n,'预算 '+(this.budget-this.moves),this.accent);bar(c,30,136,420,7,this.matching/this.n,this.accent);
  for(let [j,[a,b]] of this.edges.entries()){let p=this.pos(a),q=this.pos(b),v=this.links[j],sel=j===this.edgeCursor,col=sel?'#fff1bf':v?'#b7edda':'#536d895f';let dx=p.y===q.y?0:6,dy=p.x===q.x?0:6;line(c,p.x,p.y,q.x,q.y,this.capacity[j]===0?'#935569':this.fixed.has(j)?'#ffc97d':col,sel?4:v?4:1.5);if(v===2){line(c,p.x+dx,p.y+dy,q.x+dx,q.y+dy,'#e8e5ab',3);line(c,p.x-dx,p.y-dy,q.x-dx,q.y-dy,'#e8e5ab',3)}let mx=(p.x+q.x)/2,my=(p.y+q.y)/2;if(this.capacity[j]!==2||this.fixed.has(j)){dot(c,mx,my,10,this.fixed.has(j)?'#734e34':'#253944');txt(c,this.fixed.has(j)?'锁':this.capacity[j]===0?'×':'1',mx,my,12,this.capacity[j]===0?'#ffc0bd':'#ffe6ad','center',800)}}
  let counts=this.counts;for(let n=0;n<this.n;n++){let p=this.pos(n),ok=counts[n]===this.required[n];dot(c,p.x,p.y,27,ok?'#2c705b':'#1b4050',this.sel===n||this.cursor===n?'#fff2b1':ok?'#affad1':'#7cb7bd',2);this.sprite(c,'island-node',p.x,p.y-8,40,35);dot(c,p.x,p.y+9,13,'#152536e8');txt(c,counts[n]+'/'+this.required[n],p.x,p.y+9,14,ok?'#e2ffc8':'#fff0ce','center',800)}
  this.sprite(c,'bridge-fox',63,575,38,38);txt(c,this.level>=2?'× 禁建 · 1 窄桥 · 锁 固定':'岛灯匹配且全域连通即成功',252,575,14,'#c6e8e5','center')
 }
}
function sudokuAllowed(board,n,bh,bw,p,v,cages=[]){let row=Math.floor(p/n),col=p%n;for(let j=0;j<n;j++){if(j!==col&&board[row*n+j]===v)return false;if(j!==row&&board[j*n+col]===v)return false}
 let y=Math.floor(row/bh)*bh,x=Math.floor(col/bw)*bw;for(let r=y;r<y+bh;r++)for(let c=x;c<x+bw;c++){let j=r*n+c;if(j!==p&&board[j]===v)return false}
 let cage=cages.find(k=>k.cells.includes(p));if(cage){let sum=v,empty=0,used=new Set([v]);for(let q of cage.cells){if(q===p)continue;let z=board[q];if(!z){empty++;continue}if(used.has(z))return false;used.add(z);sum+=z}let pool=seq(n).map(x=>x+1).filter(x=>!used.has(x));if(pool.length<empty||sum+pool.slice(0,empty).reduce((a,b)=>a+b,0)>cage.sum||sum+pool.slice(pool.length-empty).reduce((a,b)=>a+b,0)<cage.sum)return false}return true}
function sudokuCount(src,n,bh,bw,cap=2,cages=[]){const board=src.slice();let count=0;function dfs(){if(count>=cap)return;let pos=-1,opts=null;for(let p=0;p<board.length;p++)if(!board[p]){let here=seq(n).map(x=>x+1).filter(v=>sudokuAllowed(board,n,bh,bw,p,v,cages));if(!here.length)return;if(!opts||here.length<opts.length){pos=p;opts=here;if(here.length===1)break}}if(pos<0){count++;return}for(let v of opts){board[pos]=v;dfs();board[pos]=0;if(count>=cap)return}}dfs();return count}
class Sudoku extends Game{
 constructor(api){super(api,'sudoku');this.loadSprites('sudoku-owl','star-glyph');this.boot()}
 setup(i){this.w=i<2?4:i<4?6:9;let n=this.w;this.bh=i<2?2:i<4?2:3;this.bw=n/this.bh;
  let rows=shuffle(seq(n/this.bh),this.random).flatMap(g=>shuffle(seq(this.bh),this.random).map(x=>g*this.bh+x)),cols=shuffle(seq(n/this.bw),this.random).flatMap(g=>shuffle(seq(this.bw),this.random).map(x=>g*this.bw+x)),nums=shuffle(seq(n).map(x=>x+1),this.random);
  this.solution=rows.flatMap(r=>cols.map(c=>nums[(r*this.bw+Math.floor(r/this.bh)+c)%n]));
  this.cages=[];if(i>=3){let used=new Set();for(let q of shuffle(seq(n*n),this.random)){if(this.cages.length>=[0,0,0,4,6,9][i])break;if(used.has(q))continue;let p=shuffle(seq(4),this.random).map(d=>adjacent(q,d,n)).find(p=>p>=0&&!used.has(p));if(p===undefined)continue;let cells=[q,p].sort((a,b)=>a-b);if(i>=5){let r=shuffle(seq(4),this.random).map(d=>adjacent(p,d,n)).find(r=>r>=0&&!used.has(r)&&r!==q&&this.solution[r]!==this.solution[q]&&this.solution[r]!==this.solution[p]);if(r!==undefined)cells.push(r)}cells.forEach(x=>used.add(x));this.cages.push({cells,sum:cells.reduce((a,b)=>a+this.solution[b],0),label:String.fromCharCode(65+this.cages.length)})}}
  this.board=this.solution.slice();let target=Math.min(n*n-4,[6,9,16,23,42,51][i]+this.diff*2),removed=0;
  for(let p of shuffle(seq(n*n),this.random)){if(removed>=target)break;let keep=this.board[p];this.board[p]=0;if(sudokuCount(this.board,n,this.bh,this.bw,2,this.cages)===1)removed++;else this.board[p]=keep}
  this.given=this.board.slice();this.cursor=this.board.indexOf(0);this.hints=[5,3,1][this.diff];this.moves=0;this.history=[];this.notes=Array.from({length:n*n},()=>new Set());this.noteMode=false;this.help=i>=3?'行列宫不重复。同字母组内数字也不重复且总和等于标注。草稿可记候选数。':'选择空格填数字 · 行列宫不重复 · 草稿可记录候选数';
 }
 get filled(){return this.board.filter(Boolean).length}
 get correct(){return this.board.filter((v,j)=>v&&sudokuAllowed(this.board,this.w,this.bh,this.bw,j,v,this.cages)).length}
 set(n,v){if(n<0||this.given[n]||v<0||v>this.w||this.done)return;if(this.noteMode&&v){if(this.board[n])return;this.history.push([n,this.board[n],new Set(this.notes[n])]);if(this.notes[n].has(v))this.notes[n].delete(v);else this.notes[n].add(v);return}if(this.board[n]===v&&(!this.notes[n].size||v!==0))return;this.history.push([n,this.board[n],new Set(this.notes[n])]);this.board[n]=v;this.notes[n].clear();this.moves++;this.api.sfx?.('move');if(this.correct===this.board.length)validFinish(this,true,1,Math.max(0,950-this.moves*7-(6-this.hints)*25),[['填写格数',this.moves],['剩余提示',this.hints]])}
 controls(){return btn('notes',this.noteMode?'草稿开':'草稿关',this.noteMode)+btn('clear','清除')+btn('undo','撤销',false,!this.history.length)+btn('hint','提示 '+this.hints,true,!this.hints)}
 command(a){if(a==='notes')this.noteMode=!this.noteMode;else if(/^n[1-9]$/.test(a))this.set(this.cursor,Number(a[1]));else if(a==='clear')this.set(this.cursor,0);else if(a==='undo'&&this.history.length){let [p,v,notes]=this.history.pop();this.board[p]=v;this.notes[p]=notes||new Set();this.cursor=p}else if(a==='hint'&&this.hints){let p=this.cursor;if(this.given[p]||this.board[p]===this.solution[p])p=this.board.findIndex((v,j)=>v!==this.solution[j]);if(p>=0){this.hints--;this.cursor=p;let mode=this.noteMode;this.noteMode=false;this.set(p,this.solution[p]);this.noteMode=mode}}}
 get size(){return 396/this.w}
 pos(n){return gridPos(n,this.w,42,157,this.size)}
 touch(t,x,y){if(t!=='down')return;let n=cellAt(x,y,this.w,this.w,42,157,this.size);if(n>=0)this.cursor=n;else if(y>=558&&y<596&&x>=25&&x<455){let v=Math.floor((x-25)/(430/this.w))+1;this.set(this.cursor,v)}}
 input(k,d){if(!d)return;if(K.includes(k))this.cursor=keyMove(this.cursor,k,this.w);else if(/^[1-9]$/.test(k))this.set(this.cursor,+k);else if(k==='Backspace'||k==='Delete')this.set(this.cursor,0);else if(k==='n')this.command('notes')}
 stats(){return [stat('有效数字',this.correct+'/'+this.board.length,this.correct/this.board.length,this.accent),stat('填写',this.filled+'/'+this.board.length),stat('提示',this.hints),stat('模式',this.noteMode?'草稿':'填写')]}
 paint(c){pane(c,this.accent);label(c,'星纹 '+this.correct+'/'+this.board.length,'宫 '+this.bh+'×'+this.bw,this.accent);let n=this.w,s=this.size,a=this.cursor,ar=Math.floor(a/n),ac=a%n;
  for(let j=0;j<n*n;j++){let p=this.pos(j),given=this.given[j],v=this.board[j],bad=v&&!sudokuAllowed(this.board,n,this.bh,this.bw,j,v,this.cages),select=j===a,near=Math.floor(j/n)===ar||j%n===ac;rect(c,p.x-s/2+1,p.y-s/2+1,s-2,s-2,5,select?'#47657e':bad?'#693845':given?'#263c55':near?'#24374c':'#182b40',select?'#fff1ab':bad?'#f38f97':'#45627a',select?2:1);if(v){if(given&&n<9)this.sprite(c,'star-glyph',p.x,p.y,Math.min(s*.74,52),Math.min(s*.74,52));txt(c,v,p.x,p.y+2,Math.min(30,s*.56),given?'#f7dca7':bad?'#ffc0c0':'#d7edff','center',800)}else if(this.notes[j].size){for(let v of this.notes[j]){let z=v-1;txt(c,v,p.x+(z%3-1)*s*.26,p.y+(Math.floor(z/3)-1)*s*.24+4,Math.max(10,s*.20),'#b5e2f4','center',500)}}let cage=this.cages.find(k=>k.cells.includes(j));if(cage){let col=['#ffc77f','#9ed7c0','#c5b2ff','#e6a6bb','#9dd9f9','#e6e39e','#b9d58f','#d6a9df','#f2b698'][cage.label.charCodeAt(0)-65];rect(c,p.x-s/2+2,p.y-s/2+2,s-4,s-4,5,null,col,1.2);rect(c,p.x-s/2+2,p.y-s/2+2,Math.min(27,s*.63),12,3,'#19283b');txt(c,cage.label+cage.sum,p.x-s/2+4,p.y-s/2+8,11,col)}}
  for(let j=0;j<=n;j++){if(j%this.bw===0)line(c,42+j*s,157,42+j*s,553,'#b3caed',2.5);if(j%this.bh===0)line(c,42,157+j*s,438,157+j*s,'#b3caed',2.5)}
  let k=430/n;for(let j=0;j<n;j++){let x=25+j*k;rect(c,x+2,558,k-4,37,7,'#354866','#7b9fc0');txt(c,j+1,x+k/2,576,Math.min(20,k*.54),'#edf9ff','center',800)}this.sprite(c,'sudoku-owl',445,119,38,38)
 }
}
class Slide extends Game{
 constructor(api){super(api,'slide');this.loadSprites('slide-tile','artisan-rabbit');this.boot()}
 setup(i){this.w=i<3?3:4;let n=this.w*this.w,order=seq(n);if(i>=4){order=[];for(let r=0;r<this.w;r++)for(let c=0;c<this.w;c++)order.push(r*this.w+(r%2?this.w-1-c:c));let last=order.indexOf(n-1);order.splice(last,1);order.push(n-1)}this.target=Array(n).fill(0);order.forEach((q,j)=>this.target[q]=(j+1)%n);
  this.fixed=new Set(i===2?[0]:i>=3?[0,this.w-1,...(i>=5?[this.w*(this.w-1)]:[])]:[]);this.closed=new Set();const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;if(i>=5)this.closed.add(edgeKey(5,6));
  let best=null,count=[9,16,25,24,36,48][i]+this.diff*4;for(let attempt=0;attempt<12;attempt++){this.board=this.target.slice();this.blank=n-1;let path=[],prev=-1;for(let j=0;j<count;j++){let opts=seq(4).filter(d=>this.canSlide(adjacent(this.blank,d,this.w))&&d!==prev);if(!opts.length)opts=seq(4).filter(d=>this.canSlide(adjacent(this.blank,d,this.w)));if(!opts.length)break;let d=opts[Math.floor(this.random()*opts.length)];this.raw(adjacent(this.blank,d,this.w));path.push(d);prev=(d+2)%4}let distance=this.board.reduce((a,v,j)=>{let k=this.target.indexOf(v);return a+(v?Math.abs(j%this.w-k%this.w)+Math.abs(Math.floor(j/this.w)-Math.floor(k/this.w)):0)},0);if(!best||distance>best.distance)best={board:this.board.slice(),blank:this.blank,path,distance};if(distance>=[6,10,12,15,20,24][i])break}
  this.board=best.board;this.blank=best.blank;this.scramble=best.path;if(this.correct===n){let d=seq(4).find(d=>this.canSlide(adjacent(this.blank,d,this.w)));this.raw(adjacent(this.blank,d,this.w));this.scramble.push(d)}
  this.solution=this.scramble.slice().reverse().map(d=>(d+2)%4);this.history=[];this.moves=0;this.budget=this.solution.length+[48,26,12][this.diff];this.help=i>=4?'按每格角标的目标数字归位 · 锁定块不能动'+(i>=5?' · 红色隔栏不能穿越':'')+' · 空位最后':i>=2?'锁定块不能动 · 数字顺序归位 · 空位最后':'点击空位相邻方块 · 依数字从左上到右下排列 · 空位最后';
 }
 canSlide(n){return n>=0&&!this.fixed.has(n)&&seq(4).some(d=>adjacent(this.blank,d,this.w)===n)&&!this.closed.has(n<this.blank?n+':'+this.blank:this.blank+':'+n)}
 raw(n){[this.board[this.blank],this.board[n]]=[this.board[n],this.board[this.blank]];this.blank=n}
 get correct(){return this.board.filter((x,i)=>x===this.target[i]).length}
 move(n){if(this.done||!this.canSlide(n)){if(n>=0&&(this.fixed.has(n)||this.closed.has(n<this.blank?n+':'+this.blank:this.blank+':'+n)))this.feedback('锁定块或隔栏不可通过');return;}this.history.push(this.blank);this.raw(n);this.moves++;this.api.sfx?.('move');this.check()}
 check(){if(this.correct===this.board.length)validFinish(this,true,1,Math.max(0,950-this.moves*10),[['使用步数',this.moves]]);else if(this.moves>=this.budget)validFinish(this,false,this.correct/this.board.length,0,[['复原方块',this.correct]],'移动预算用尽')}
 controls(){return A.map((v,i)=>btn('d'+i,v,false,!this.canSlide(adjacent(this.blank,i,this.w)))).join('')+btn('undo','撤销',false,!this.history.length)}
 command(a){if(/^d[0-3]$/.test(a))this.move(adjacent(this.blank,+a[1],this.w));else if(a==='undo'&&this.history.length){this.revise();this.raw(this.history.pop());this.moves++;this.check()}}
 get size(){return 400/this.w}
 pos(n){return gridPos(n,this.w,40,163,this.size)}
 touch(t,x,y){if(t==='down'){let n=cellAt(x,y,this.w,this.w,40,163,this.size);if(n>=0)this.move(n)}}
 input(k,d){if(!d)return;if(K.includes(k))this.command('d'+K.indexOf(k));else if(k==='Backspace'||k==='z')this.command('undo')}
 stats(){return [stat('归位',this.correct+'/'+this.board.length,this.correct/this.board.length,this.accent),stat('剩余步数',this.budget-this.moves),stat('星匣',this.w+'×'+this.w)]}
 paint(c){pane(c,this.accent);label(c,'归位 '+this.correct+'/'+this.board.length,'剩余 '+(this.budget-this.moves),this.accent);let s=this.size;for(let j=0;j<this.board.length;j++){let p=this.pos(j),v=this.board[j],ok=v===this.target[j];rect(c,p.x-s/2+3,p.y-s/2+3,s-6,s-6,11,v?ok?'#597467':'#805431':'#152337',ok?'#b9f4b9':'#dbb077',v?2:1);if(v){this.sprite(c,'slide-tile',p.x,p.y,s*.89,s*.89);dot(c,p.x,p.y,Math.min(22,s*.24),'#243044e8',ok?'#bbffb6':'#ffdc94');txt(c,v,p.x,p.y,Math.min(34,s*.33),'#fff3d6','center',800)}else txt(c,'空',p.x,p.y,21,'#6f92b3','center');if(this.fixed.has(j)){rect(c,p.x-s/2+7,p.y-s/2+7,28,18,5,'#273947','#ffedaf');txt(c,'锁',p.x-s/2+21,p.y-s/2+16,12,'#ffedaf','center')}if(this.level>=4)txt(c,'位 '+(this.target[j]||'空'),p.x+s/2-9,p.y+s/2-12,12,'#fbe8ba','right')}for(let k of this.closed){let [a,b]=k.split(':').map(Number),p=this.pos(a),q=this.pos(b),x=(p.x+q.x)/2,y=(p.y+q.y)/2;line(c,x,y-s*.39,x,y+s*.39,'#f28e8e',5)}
  this.sprite(c,'artisan-rabbit',66,581,42,42);txt(c,this.level>=4?'目标看各格右下角数字':'数字顺序正确即可开启星匣',240,581,14,'#f8dab4','center')
 }
}
function dualNext(a,b,d,n,wall1,wall2,mode=0,phase=0){let p=adjacent(a,d,n),map=mode===0?[0,3,2,1]:mode===1?[2,1,0,3]:mode===2?[3,0,1,2]:phase?[2,1,0,3]:[0,3,2,1],q=adjacent(b,map[d],n);return [p>=0&&!wall1.has(p)?p:a,q>=0&&!wall2.has(q)?q:b]}
function dualRoutes(n,wall1,wall2,startA,startB,mode=0,runes=[],initialPhase=0,initialFlags=0){let max=n*n,first=[startA,startB,initialPhase,initialFlags],key=z=>z.join(','),m=new Map([[key(first),[]]]),q=[first];for(let v of q){let [a,b,phase,flags]=v;for(let d of seq(4)){let [x,y]=dualNext(a,b,d,n,wall1,wall2,mode,phase);if(x===a&&y===b)continue;let nextFlags=flags|(runes[0]===x?1:0)|(runes[1]===y?2:0),z=[x,y,mode===3?1-phase:0,nextFlags],k=key(z);if(!m.has(k)){m.set(k,[...m.get(key(v)),d]);q.push(z)}}}return m}
class Maze extends Game{
 constructor(api){super(api,'maze');this.loadSprites('moon-white','moon-purple');this.boot()}
 setup(i){this.w=[4,4,5,5,6,6][i];let n=this.w*this.w;this.left=0;this.right=this.w-1;this.phase=0;this.flags=0;this.modeRule=i<2?0:i===2?1:i===3?2:3;this.runes=[];
  let wallCount=2+i+this.diff,opts1=seq(n).filter(x=>x!==this.left),opts2=seq(n).filter(x=>x!==this.right),best=null;
  const minimum=[5,8,11,14,17,22][i]+this.diff;
  // Generate multiple visible boards and grade by exact joint-state shortest path, not by random-walk length.
  for(let trial=0;trial<12;trial++){
   let wall1=new Set(shuffle(opts1,this.random).slice(0,wallCount)),wall2=new Set(shuffle(opts2,this.random).slice(0,wallCount)),runes=[];
   if(i>=5){let r1=shuffle(opts1.filter(q=>!wall1.has(q)),this.random),r2=shuffle(opts2.filter(q=>!wall2.has(q)),this.random);runes=[r1[0],r2[0]]}
   let routes=dualRoutes(this.w,wall1,wall2,this.left,this.right,this.modeRule,runes);
   let candidates=[...routes].map(([v,p])=>[v.split(',').map(Number),p]).filter(([v,p])=>v[0]!==this.left&&v[1]!==this.right&&p.length>2&&(!runes.length||(v[3]===3&&v[0]!==runes[0]&&v[1]!==runes[1])));
   candidates.sort((a,b)=>b[1].length-a[1].length);let eligible=candidates.filter(a=>a[1].length>=minimum&&a[1].length<=minimum+2);
   let c=eligible.length?eligible[Math.floor(this.random()*eligible.length)]:candidates[0];if(!c)continue;
   let candidate={wall1,wall2,runes,goal1:c[0][0],goal2:c[0][1],solution:c[1]};let gap=a=>Math.max(0,minimum-a, a-minimum-2);if(!best||gap(c[1].length)<gap(best.solution.length)||gap(c[1].length)===gap(best.solution.length)&&c[1].length>best.solution.length)best=candidate;if(eligible.length){best=candidate;break}
  }
  if(!best){let wall1=new Set(),wall2=new Set(),runes=i>=5?[this.w,this.w*2-1]:[],routes=dualRoutes(this.w,wall1,wall2,this.left,this.right,this.modeRule,runes);
   let candidates=[...routes].map(([v,p])=>[v.split(',').map(Number),p]).filter(([v,p])=>p.length>2&&(!runes.length||v[3]===3)).sort((a,b)=>b[1].length-a[1].length),c=candidates[0];best={wall1,wall2,runes,goal1:c[0][0],goal2:c[0][1],solution:c[1]}}
  Object.assign(this,best);
  this.moves=0;this.limit=this.solution.length+[24,12,6][this.diff];this.history=[];this.help=i>=5?'每步切换镜像轴 · 先收集两个符印，再同时到门。':i>=4?'每次成功移动切换横向/纵向镜像。留意当前方向。':i===3?'紫月顺时针转向：↑ 对应 →。同时到门。':i===2?'紫月上下颠倒，左右同步。同时到门。':'白月←→ 与紫月→← 镜像 · 上下同步 · 让两个月灵同时到达月门';
 }
 move(d){let [a,b]=dualNext(this.left,this.right,d,this.w,this.wall1,this.wall2,this.modeRule,this.phase);if(a===this.left&&b===this.right)return;this.history.push([this.left,this.right,this.phase,this.flags]);this.left=a;this.right=b;if(this.modeRule===3)this.phase=1-this.phase;if(a===this.runes[0])this.flags|=1;if(b===this.runes[1])this.flags|=2;this.moves++;this.api.sfx?.('move');this.check()}
 check(){if(this.left===this.goal1&&this.right===this.goal2&&(!this.runes.length||this.flags===3))validFinish(this,true,1,Math.max(0,1000-this.moves*18),[['同步移动',this.moves],['符印',this.runes.length?2:0]]);else if(this.moves>=this.limit)validFinish(this,false,.25+(this.left===this.goal1?.25:0)+(this.right===this.goal2?.25:0),0,[['剩余月门',2-Number(this.left===this.goal1)-Number(this.right===this.goal2)]],'月门移动预算用尽')}

 controls(){return A.map((v,i)=>btn('d'+i,v)).join('')+btn('undo','撤销',false,!this.history.length)}
 command(a){if(/^d[0-3]$/.test(a))this.move(+a[1]);else if(a==='undo'&&this.history.length){this.revise();[this.left,this.right,this.phase,this.flags]=this.history.pop();this.moves++;this.check()}}
 touch(t,x,y){if(t!=='down'||y<490||y>587)return;let dir=Math.floor((x-26)/107);if(dir>=0&&dir<4)this.move(dir)}
 input(k,d){if(d&&K.includes(k))this.move(K.indexOf(k))}
 stats(){return [stat('白月',this.left===this.goal1?'已到达':'旅途中'),stat('紫月',this.right===this.goal2?'已到达':'旅途中'),stat('剩余移动',this.limit-this.moves),...(this.runes.length?[stat('符印',((this.flags&1?1:0)+(this.flags&2?1:0))+'/2')]:[])]}
 paint(c){pane(c,this.accent);label(c,['横向镜像','纵向镜像','顺时针转向',this.phase?'纵向镜像 · 交替':'横向镜像 · 交替'][this.modeRule],'剩余 '+(this.limit-this.moves),this.accent);let s=202/this.w;
  for(let side=0;side<2;side++){let x0=28+side*222,walls=side?this.wall2:this.wall1,pos=side?this.right:this.left,goal=side?this.goal2:this.goal1,col=side?'#caa8ff':'#e7edff';txt(c,side?'紫月 · '+(['横镜','纵镜','转向',this.phase?'纵镜':'横镜'][this.modeRule]):'白月 · 正向',x0+101,165,15,col,'center');
   for(let n=0;n<this.w*this.w;n++){let p=gridPos(n,this.w,x0,187,s);rect(c,p.x-s/2+1,p.y-s/2+1,s-2,s-2,5,walls.has(n)?'#3b3358':goal===n?'#415d67':'#22354d',goal===n?'#ffebae':'#6d80a67e',goal===n?2:1);if(walls.has(n)){line(c,p.x-s*.22,p.y+s*.19,p.x+s*.22,p.y-s*.19,'#7b72a6',3)}if(goal===n)dot(c,p.x,p.y,s*.26,null,'#ffe2a3',2);if(this.runes[side]===n&&!(this.flags&(1<<side))){dot(c,p.x,p.y,s*.22,'#eac56b');txt(c,'印',p.x,p.y,Math.min(14,s*.38),'#3e2a41','center')}if(pos===n){if(!this.sprite(c,side?'moon-purple':'moon-white',p.x,p.y,s*.94,s*.94))dot(c,p.x,p.y,s*.26,col)}}}
  let map=this.modeRule===0?[0,3,2,1]:this.modeRule===1?[2,1,0,3]:this.modeRule===2?[3,0,1,2]:this.phase?[2,1,0,3]:[0,3,2,1];txt(c,'白 '+A.join('  ')+'     紫 '+map.map(d=>A[d]).join('  '),240,424,17,'#e3c8ff','center');wrap(c,this.runes.length?'符印 '+((this.flags&1?1:0)+(this.flags&2?1:0))+'/2 · 两侧收集后再同时到达月门。':'借助单侧墙壁调整相对位置，两个月灵同时停在发光月门。',39,452,402,15,'#c8d8f1',21,2);
  A.forEach((v,i)=>{rect(c,27+i*107,503,100,76,12,'#344567','#8b9dc2');txt(c,v,77+i*107,541,29,'#e9ecff','center')})
 }
}
class Balance extends Game{
 constructor(api){super(api,'balance');this.loadSprites('amber-gem','gold-scale');this.boot()}
 setup(i){this.d=i<2?2:i<4?3:4;this.arms=i>=4?[1,2,4,5]:i>=2?[1,2,4]:[1,2];let left=seq(this.d).map(()=>2+Math.floor(this.random()*6)),right=left.slice();
  // Change the first two masses while keeping exact torque for both arrays. Later leverage arms are nonuniform.
  if(right[0]<=6&&right[1]>=2){right[0]+=2;right[1]-=1}else if(right[0]>=4&&right[1]<=7){right[0]-=2;right[1]+=1}
  if(i>=4&&right[0]<=4&&right[2]>=2){right[0]+=4;right[2]-=1}
  this.target=left.reduce((a,b,j)=>a+b*this.arms[j],0);this.massGoal=i>=4?[left.reduce((a,b)=>a+b,0),right.reduce((a,b)=>a+b,0)]:null;
  let raw=[...left,...right].map((mass,slot)=>({mass,slot,seal:i>=3&&slot%3===1?Math.floor(slot/this.d):null,fragile:i>=5&&slot%this.d===0}));this.gems=shuffle(raw,this.random);this.solution=seq(this.d*2).map(j=>this.gems.findIndex(x=>x.slot===j));this.slots=Array(this.d*2).fill(-1);this.sel=0;this.slotCursor=0;this.moves=0;this.budget=this.d*2+[30,16,8][this.diff]+(i<2?4:0);this.help=i>=4?'左右质量和力矩都要匹配 · 金银封印仅能放指定侧 · 易碎近轴 · 留意操作预算':i>=3?'不等力臂 · 封印宝石只能放指定侧 · 操作次数有限':i>=2?'距轴数字是实际力臂 · 观察力矩与操作预算':'选择宝石 → 点击空槽 · 两侧力矩等于目标 · 可取回';
 }
 allowed(gem,j){return (gem.seal===null||gem.seal===Math.floor(j/this.d))&&(!gem.fragile||j%this.d===0)}
 get mass(){let t=[0,0];for(let j=0;j<this.slots.length;j++)if(this.slots[j]>=0)t[Math.floor(j/this.d)]+=this.gems[this.slots[j]].mass;return t}
 check(){let t=this.torque,m=this.mass;if(this.used.size===this.slots.length&&t.every(x=>x===this.target)&&(!this.massGoal||m.every((v,i)=>v===this.massGoal[i]))){validFinish(this,true,1,Math.max(0,950-this.moves*22),[['左力矩',t[0]],['右力矩',t[1]],['操作',this.moves]]);return}if(this.moves>=this.budget)validFinish(this,false,this.used.size/this.slots.length,0,[['操作',this.moves]],'操作预算用完，天平尚未满足全部目标')}
 get torque(){let t=[0,0];for(let j=0;j<this.slots.length;j++)if(this.slots[j]>=0)t[Math.floor(j/this.d)]+=this.gems[this.slots[j]].mass*this.arms[j%this.d];return t}
 get used(){return new Set(this.slots.filter(x=>x>=0))}
 gemPos(j){return {x:58+(j%4)*121,y:477+Math.floor(j/4)*73}}
 slotPos(j){let side=Math.floor(j/this.d),i=j%this.d;return {x:240+(side?1:-1)*(47+i*48),y:273}}
 choose(j){if(j>=0&&j<this.gems.length&&!this.used.has(j))this.sel=j}
 place(j){if(j<0||j>=this.slots.length)return;this.slotCursor=j;if(this.slots[j]>=0){this.sel=this.slots[j];this.slots[j]=-1;this.moves++;this.check();return}if(this.used.has(this.sel))return;if(!this.allowed(this.gems[this.sel],j)){this.feedback('封印或易碎限制 · 请选择其他槽位');return}this.slots[j]=this.sel;this.moves++;this.api.sfx?.('move');let next=seq(this.gems.length).find(x=>!this.used.has(x));if(next!==undefined)this.sel=next;this.check()}
 controls(){return btn('gem','切换宝石')+btn('slot','切换槽位')+btn('place','放入 / 取回',true)+btn('reset','清空')}
 command(a){if(a==='gem'){for(let i=1;i<=this.gems.length;i++){let n=(this.sel+i)%this.gems.length;if(!this.used.has(n)){this.sel=n;break}}}else if(a==='slot')this.slotCursor=(this.slotCursor+1)%this.slots.length;else if(a==='place')this.place(this.slotCursor);else if(a==='reset'){this.slots.fill(-1);this.moves++;this.check()}}
 touch(t,x,y){if(t!=='down')return;for(let j=0;j<this.slots.length;j++)if(dist(this.slotPos(j),{x,y})<29){this.place(j);return}for(let j=0;j<this.gems.length;j++)if(dist(this.gemPos(j),{x,y})<34){this.choose(j);return}}
 input(k,d){if(!d)return;if(k==='ArrowLeft'||k==='ArrowRight')this.command('slot');else if(k==='ArrowUp'||k==='ArrowDown')this.command('gem');else if(k==='Enter'||k===' ')this.command('place')}
 stats(){let t=this.torque;return [stat('左力矩',t[0]+'/'+this.target,t[0]/this.target,this.accent),stat('右力矩',t[1]+'/'+this.target,t[1]/this.target,this.accent),stat('宝石',this.used.size+'/'+this.gems.length),stat('操作',this.moves+'/'+this.budget,this.moves/this.budget)]}
 paint(c){pane(c,this.accent);let t=this.torque;label(c,'平衡目标 '+this.target,t[0]+' ∶ '+t[1],this.accent);this.sprite(c,'gold-scale',240,209,110,111);
  line(c,35,310,445,310,'#e8bd80',5);poly(c,[[240,306],[210,369],[270,369]],'#976e4b','#f5ce8b');line(c,35,311,445,311,'#fff0bc',1);
  for(let j=0;j<this.slots.length;j++){let p=this.slotPos(j),v=this.slots[j];rect(c,p.x-22,p.y-24,44,48,9,v>=0?'#725539':'#25364c',j===this.slotCursor?'#fff4be':'#b99268');if(v>=0){this.sprite(c,'amber-gem',p.x,p.y,36,36);txt(c,this.gems[v].mass,p.x,p.y,17,'#fff8e4','center',800)}txt(c,this.arms[j%this.d],p.x,p.y+36,13,'#f4deae','center')}
  rect(c,28,375,424,46,10,'#273b4a');txt(c,'左 '+t[0]+' / '+this.target+(this.massGoal?' · 质量 '+this.mass[0]+'/'+this.massGoal[0]:''),120,398,this.massGoal?13:17,t[0]===this.target?'#acf4c0':'#f9e1aa','center');txt(c,'右 '+t[1]+' / '+this.target+(this.massGoal?' · 质量 '+this.mass[1]+'/'+this.massGoal[1]:''),360,398,this.massGoal?13:17,t[1]===this.target?'#acf4c0':'#f9e1aa','center');
  for(let j=0;j<this.gems.length;j++){let p=this.gemPos(j),used=this.used.has(j);rect(c,p.x-38,p.y-31,76,62,10,used?'#26313c':'#593d47',this.sel===j&&!used?'#ffedb3':'#846b7b',this.sel===j&&!used?2.5:1);if(!used){this.sprite(c,'amber-gem',p.x-12,p.y,41,41);txt(c,this.gems[j].mass,p.x+15,p.y-6,20,'#ffe8cd','center',800);let gem=this.gems[j];if(gem.seal!==null||gem.fragile)txt(c,(gem.seal===null?'':gem.seal?'右':'左')+(gem.fragile?'近轴':''),p.x,p.y+20,10,'#fce5b0','center')}else txt(c,'已用',p.x,p.y,13,'#88969b','center')}
 }
}
g.Horizon={D,K,A,seq,shuffle,adjacent,graph,tree,pane,label,gridPos,cellAt,keyMove,sudokuAllowed,sudokuCount,dualRoutes};
Object.assign(g.ArcadeNew||(g.ArcadeNew={}),{bridges:Bridges,sudoku:Sudoku,slide:Slide,maze:Maze,balance:Balance});
})(window);

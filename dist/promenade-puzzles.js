/*! 11.0 · constructive puzzles. All generators retain a legal witness. */
(function(g){
'use strict';
const D=g.Dream,{Game,rect,dot,line,txt,btn,stat,seq,shuffle,rand,neighbors,move,KEYS,layout,at,pos,panel,header,cell,button}=D;
const palette=['#f9ce8f','#8fdadf','#d5b1ef','#a9dfa1','#f5a7b7','#9bbbf5'];
function flip(a,j,n){for(let k of [j,...neighbors(j,n)])a[k]=1-a[k]}
class Luminaries extends Game{
 constructor(api){super(api,'luminaries');this.loadSprites('moth-lantern','amber-lamp');this.boot()}
 setup(i){this.n=[4,5,5,6,6,7][i];this.board=Array(this.n*this.n).fill(1);this.solution=shuffle(seq(this.board.length),this.random).slice(0,[5,9,12,15,19,24][i]+this.diff*2);for(let j of this.solution)flip(this.board,j,this.n);if(this.board.every(Boolean)){this.solution.push(0);flip(this.board,0,this.n)}this.hist=[];this.moves=0;this.limit=this.solution.length+[25,15,8][this.diff];this.cursor=0;this.grid=layout(this.n,this.n,28,158,424,392);this.help='点灯会同时翻转上下左右邻灯 · 全部点亮 · 撤销可回退'}
 get lit(){return this.board.reduce((a,b)=>a+b,0)}
 choose(j){if(j<0||j>=this.board.length||this.done)return;this.cursor=j;this.moves++;this.hist.push(j);flip(this.board,j,this.n);if(this.lit===this.board.length)this.finish(true,1,1000-this.moves*12,[['长明灯',this.lit],['翻灯',this.moves]]);else if(this.moves>=this.limit)this.finish(false,this.lit/this.board.length,0,[['已亮',this.lit]],'翻灯预算耗尽')}
 controls(){return btn('light','翻灯',true)+btn('undo','撤销',false,!this.hist.length)}
 command(a){if(a==='light')this.choose(this.cursor);if(a==='undo'&&this.hist.length){this.cursor=this.hist.pop();flip(this.board,this.cursor,this.n);this.moves--;this.feedback('已撤回翻灯')}}
 touch(t,x,y){if(t==='down')this.choose(at(this.grid,x,y))}
 input(k,d){if(!d)return;if(KEYS.includes(k))this.cursor=move(this.cursor,k,this.n);if(k===' '||k==='Enter')this.choose(this.cursor)}
 stats(){return [stat('长明灯',this.lit+'/'+this.board.length,this.lit/this.board.length,this.accent),stat('剩余',this.limit-this.moves),stat('矩阵',this.n+'×'+this.n)]}
 paint(c){panel(c,this.accent);header(c,'暖灯回廊','剩余 '+(this.limit-this.moves),this.accent,this.lit/this.board.length);let l=this.grid;for(let j=0;j<this.board.length;j++){let v=this.board[j],p=cell(c,l,j,v?'#806638':'#22394b',j===this.cursor?'#fff4c0':v?'#f4cf8f':'#596e83',8,j===this.cursor?2:1);if(v){dot(c,p.x,p.y,l.s*.29,'#dba35a');this.sprite(c,'amber-lamp',p.x,p.y,l.s*.88,l.s*.88)}else{dot(c,p.x,p.y,l.s*.22,'#142632','#668095',2);txt(c,'○',p.x,p.y,l.s*.37,'#7791a3','center')}}this.sprite(c,'moth-lantern',54,573,50,50);txt(c,'翻转当前格及四邻 · 全灯长明',260,575,14,'#ffe0ac','center')}
}
function snake(w,h,r){let a=[];let transpose=r()<.5;let aW=transpose?h:w,aH=transpose?w:h,fx=r()<.5,fy=r()<.5;for(let row=0;row<aH;row++)for(let j=0;j<aW;j++){let col=row%2?aW-1-j:j,x=transpose?row:col,y=transpose?col:row;if(fx)x=w-1-x;if(fy)y=h-1-y;a.push(y*w+x)}if(r()<.5)a.reverse();return a}
class CrystalPath extends Game{
 constructor(api){super(api,'crystalpath');this.loadSprites('crystal-drop','crystal-valve');this.boot()}
 setup(i){this.w=[4,5,5,6,6,7][i];this.h=[4,4,5,5,6,6][i];let whole=snake(this.w,this.h,this.random),trim=2+rand(this.random,2+i%3);this.solution=whole.slice(rand(this.random,2),whole.length-trim);this.open=new Set(this.solution);this.start=this.solution[0];this.exit=this.solution.at(-1);let k=3+Math.floor(i/2)+this.diff;this.checkpoints=this.solution.filter((_,j)=>j>0&&j<this.solution.length-1&&Math.floor(j*k/(this.solution.length-1))!==Math.floor((j-1)*k/(this.solution.length-1)));this.path=[this.start];this.dragId=null;this.cursor=this.start;this.grid=layout(this.w,this.h,28,160,424,396);this.moves=0;this.limit=this.solution.length*[5,4,3][this.diff];this.help='从泉眼出发，编号晶阀依次经过，全部开放格覆盖后到终点。点上一格回退。'}
 get next(){return this.checkpoints.find(v=>!this.path.includes(v))}
 choose(j){if(this.done||!this.open.has(j))return;this.cursor=j;let last=this.path.at(-1);if(j===this.path.at(-2)){this.path.pop();this.moves++;this.feedback('回退一段水渠')}else if(!neighbors(last,this.w,this.h).includes(j)||this.path.includes(j)){return}else if(this.checkpoints.includes(j)&&j!==this.next){this.feedback('须依编号经过晶阀','hit');return}else if(j===this.exit&&this.path.length!==this.open.size-1){this.feedback('还需覆盖其他通水格','hit');return}else{this.path.push(j);this.moves++;this.api.sfx?.('move')}
 if(this.path.length===this.open.size&&this.path.at(-1)===this.exit)this.finish(true,1,Math.max(0,1000-this.moves*7),[['巡渠',this.path.length],['晶阀',this.checkpoints.length]]);else if(this.moves>=this.limit)this.finish(false,this.path.length/this.open.size,0,[['已覆盖',this.path.length]],'铺渠预算耗尽')}
 controls(){return btn('extend','铺渠／回退',true)+btn('undo','退一格',false,this.path.length<=1)}
 command(a){if(a==='extend')this.choose(this.cursor);if(a==='undo'&&this.path.length>1)this.choose(this.path.at(-2))}
 touch(t,x,y,id){if(t==='down'&&this.dragId===null)this.dragId=id;if((t==='down'||t==='move')&&this.dragId===id){let j=at(this.grid,x,y);if(j!==this.path.at(-1))this.choose(j)}if((t==='up'||t==='cancel')&&this.dragId===id)this.dragId=null}
 input(k,d){if(!d)return;if(KEYS.includes(k))this.cursor=move(this.cursor,k,this.w,this.h);if(k===' '||k==='Enter')this.choose(this.cursor)}
 stats(){return [stat('水渠',this.path.length+'/'+this.open.size,this.path.length/this.open.size,this.accent),stat('下一阀',this.next===undefined?'出口':this.checkpoints.indexOf(this.next)+1),stat('剩余',this.limit-this.moves)]}
 paint(c){panel(c,this.accent);header(c,'晶泉巡渠','剩余 '+(this.limit-this.moves),this.accent,this.path.length/this.open.size);let l=this.grid;for(let j=0;j<this.w*this.h;j++){let open=this.open.has(j),p=cell(c,l,j,!open?'#18232f':this.path.includes(j)?'#255e72':'#293c52',j===this.cursor?'#fbf0ad':open?'#7a9cb9':'#384553',7,j===this.cursor?2:1);if(!open)txt(c,'◆',p.x,p.y,l.s*.32,'#526478','center')}
 for(let j=1;j<this.path.length;j++){let a=pos(l,this.path[j-1]),b=pos(l,this.path[j]);line(c,a.x,a.y,b.x,b.y,'#b0f3ff',Math.max(5,l.s*.13))}
 for(let j of [this.start,...this.checkpoints,this.exit]){let p=pos(l,j);this.sprite(c,j===this.start?'crystal-drop':'crystal-valve',p.x,p.y,l.s*.76,l.s*.76);let label=j===this.start?'泉':j===this.exit?'终':this.checkpoints.indexOf(j)+1;dot(c,p.x,p.y+l.s*.24,Math.max(9,l.s*.18),'#163345','#bceaf0');txt(c,label,p.x,p.y+l.s*.24,Math.max(12,l.s*.26),'#fff9dc','center',900)}
 let p=pos(l,this.path.at(-1));dot(c,p.x,p.y,l.s*.10,'#fff3a8');txt(c,'覆盖全部通水格 · 编号阀依次通过',240,578,14,'#b9e9ef','center')}
}
class InkSum extends Game{
 constructor(api){super(api,'inksum');this.loadSprites('ink-spirit','ink-seal');this.boot()}
 setup(i){this.n=[4,5,5,6,6,7][i];let n=this.n;this.values=seq(n*n).map(()=>1+rand(this.random,5+this.diff+i%2));this.solution=seq(n*n).map(()=>this.random()<.52?1:0);for(let y=0;y<n;y++)if(!this.solution.slice(y*n,y*n+n).some(Boolean))this.solution[y*n+rand(this.random,n)]=1;for(let x=0;x<n;x++)if(!seq(n).some(y=>this.solution[y*n+x]))this.solution[rand(this.random,n)*n+x]=1;[this.rows,this.cols]=this.sums(this.solution);this.board=Array(n*n).fill(0);this.hist=[];this.moves=0;this.limit=n*n*[5,4,3][this.diff];this.cursor=0;this.grid=layout(n,n,25,162,360,366);this.help='右侧、下方为 当前和 / 目标和 · 选择数字使全部行列和准确'}
 sums(a){let n=this.n,r=Array(n).fill(0),c=Array(n).fill(0);for(let j=0;j<a.length;j++)if(a[j]){r[Math.floor(j/n)]+=this.values[j];c[j%n]+=this.values[j]}return [r,c]}
 get matches(){let [r,c]=this.sums(this.board);return r.filter((v,j)=>v===this.rows[j]).length+c.filter((v,j)=>v===this.cols[j]).length}
 choose(j){if(this.done||j<0||j>=this.board.length)return;this.cursor=j;this.hist.push(j);this.board[j]^=1;this.moves++;if(this.matches===2*this.n)this.finish(true,1,Math.max(0,980-this.moves*6),[['匹配线索',this.matches],['选格',this.moves]]);else if(this.moves>=this.limit)this.finish(false,this.matches/(2*this.n),0,[['匹配线索',this.matches]],'墨格操作耗尽')}
 controls(){return btn('select','选中／取消',true)+btn('undo','撤销',false,!this.hist.length)}
 command(a){if(a==='select')this.choose(this.cursor);if(a==='undo'&&this.hist.length){this.cursor=this.hist.pop();this.board[this.cursor]^=1;this.moves--;this.feedback('已撤回墨印')}}
 touch(t,x,y){if(t==='down')this.choose(at(this.grid,x,y))}
 input(k,d){if(!d)return;if(KEYS.includes(k))this.cursor=move(this.cursor,k,this.n);if(k===' '||k==='Enter')this.choose(this.cursor)}
 stats(){return [stat('匹配线索',this.matches+'/'+2*this.n,this.matches/(2*this.n),this.accent),stat('余步',this.limit-this.moves),stat('墨格',this.n+'×'+this.n)]}
 paint(c){panel(c,this.accent);header(c,'墨格寻和','匹配 '+this.matches+'/'+2*this.n,this.accent);let l=this.grid,[r,s]=this.sums(this.board),n=this.n;for(let j=0;j<this.board.length;j++){let on=this.board[j],p=cell(c,l,j,on?'#bd9867':'#2f3948',j===this.cursor?'#fff1c6':on?'#ffe6ae':'#627384',4,j===this.cursor?2:1);txt(c,this.values[j],p.x,p.y,Math.min(26,l.s*.43),on?'#1e2d37':'#f2e3cc','center',900)}
 for(let j=0;j<n;j++){let p=pos(l,j*n),q=pos(l,j+(n-1)*n);let a=r[j]===this.rows[j],b=s[j]===this.cols[j];txt(c,r[j]+'/'+this.rows[j],l.x+l.w*l.s+9,p.y,14,a?'#b1efba':r[j]>this.rows[j]?'#ffacaa':'#f3dbc5','left',700);txt(c,s[j]+'/'+this.cols[j],q.x,l.y+l.h*l.s+18,Math.min(14,l.s*.26),b?'#b1efba':s[j]>this.cols[j]?'#ffacaa':'#f3dbc5','center',700)}this.sprite(c,'ink-spirit',49,578,46,46);this.sprite(c,'ink-seal',430,578,37,37);txt(c,'绿色＝相等 · 红色＝超额',258,577,14,'#f7dfc4','center')}
}
function spin(a,n,j,d){let b=[j,j+1,j+n+1,j+n],v=b.map(k=>a[k]);for(let k=0;k<4;k++)a[b[(k+d+4)%4]]=v[k]}
class MirrorLoom extends Game{
 constructor(api){super(api,'mirrorloom');this.loadSprites('gold-mirror','teal-prism');this.boot()}
 setup(i){this.n=[3,4,4,5,5,6][i];let n=this.n,k=3+Math.floor(i/2);this.target=seq(n*n).map(j=>(Math.floor(j/n)*2+j%n)%k);if(this.random()<.5)this.target.reverse();this.board=this.target.slice();let anchors=seq(n*n).filter(j=>j%n<n-1&&Math.floor(j/n)<n-1),scramble=[];for(let t=0;t<[4,7,10,12,16,20][i]+this.diff*2;t++){let j=anchors[rand(this.random,anchors.length)],d=this.random()<.5?1:-1;spin(this.board,n,j,d);scramble.push([j,-d])}if(this.board.every((v,j)=>v===this.target[j])){spin(this.board,n,0,1);scramble.push([0,-1])}this.solution=scramble.reverse();this.cursor=0;this.dir=1;this.hist=[];this.moves=0;this.limit=this.solution.length+[32,20,12][this.diff];this.grid=layout(n,n,25,287,430,265);this.help='目标在上方 · 点左上角选择四格镜阵 · 按旋转键 · 两种转向可切换'}
 get matched(){return this.board.filter((v,j)=>v===this.target[j]).length}
 valid(j){return Number.isInteger(j)&&j>=0&&j%this.n<this.n-1&&Math.floor(j/this.n)<this.n-1}
 turn(d){if(this.done||!this.valid(this.cursor))return;spin(this.board,this.n,this.cursor,d);this.hist.push([this.cursor,-d]);this.moves++;if(this.matched===this.board.length)this.finish(true,1,Math.max(0,1000-this.moves*10),[['复原镜格',this.matched],['旋转',this.moves]]);else if(this.moves>=this.limit)this.finish(false,this.matched/this.board.length,0,[['匹配',this.matched]],'转纹预算耗尽')}
 controls(){return btn('cw','顺时针 ↻',true)+btn('ccw','逆时针 ↺')+btn('undo','撤销',false,!this.hist.length)}
 command(a){if(a==='cw')this.turn(1);if(a==='ccw')this.turn(-1);if(a==='undo'&&this.hist.length){let [j,d]=this.hist.pop();this.cursor=j;spin(this.board,this.n,j,d);this.moves--;this.feedback('已撤回转纹')}}
 touch(t,x,y){if(t==='down'){let j=at(this.grid,x,y);if(this.valid(j))this.cursor=j}}
 input(k,d){if(!d)return;if(KEYS.includes(k)){let j=move(this.cursor,k,this.n);if(this.valid(j))this.cursor=j}if(k===' '||k==='Enter')this.turn(1);if(k==='q')this.turn(-1)}
 stats(){return [stat('匹配',this.matched+'/'+this.board.length,this.matched/this.board.length,this.accent),stat('余步',this.limit-this.moves),stat('镜阵',this.n+'×'+this.n)]}
 paint(c){panel(c,this.accent);header(c,'目标镜纹','余步 '+(this.limit-this.moves),this.accent,this.matched/this.board.length);let l=layout(this.n,this.n,170,150,140,126);for(let j=0;j<this.target.length;j++){let p=cell(c,l,j,palette[this.target[j]],'#263747',2);txt(c,this.target[j]+1,p.x,p.y,Math.min(15,l.s*.46),'#223244','center',900)}this.sprite(c,'gold-mirror',90,209,82,82);this.sprite(c,'teal-prism',389,209,72,72);l=this.grid;let sel=[this.cursor,this.cursor+1,this.cursor+this.n,this.cursor+this.n+1];for(let j=0;j<this.board.length;j++){let v=this.board[j],p=cell(c,l,j,palette[v],sel.includes(j)?'#fff9dc':'#354965',5,sel.includes(j)?3:1);txt(c,v+1,p.x,p.y,l.s*.43,'#263447','center',900);if(v===this.target[j])dot(c,p.x+l.s*.25,p.y-l.s*.25,3,'#356d51')}txt(c,'选中高亮四格后 ↻ / ↺',240,578,15,'#e8d9fa','center')}
}
Object.assign(g.ArcadeNew,{luminaries:Luminaries,crystalpath:CrystalPath,inksum:InkSum,mirrorloom:MirrorLoom});g.PromenadePuzzle={flip,snake,spin};
})(window);

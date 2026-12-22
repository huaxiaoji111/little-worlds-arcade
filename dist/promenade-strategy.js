/*! 11.0 · inventory, resource conversion and allocation. */
(function(g){
'use strict';
const D=g.Dream,{Game,rect,dot,line,txt,btn,stat,seq,shuffle,rand,layout,at,pos,panel,header,cell,hit,button}=D;
const cols=['#f8c992','#b6dff1','#aad8ac','#e7b4ec','#f3adae','#a9b6f5'];
class Parcels extends Game{
 constructor(api){super(api,'parcels');this.loadSprites('snow-raccoon','snow-parcel');this.boot()}
 setup(i){this.n=[3,3,3,4,4,4][i];this.total=[6,8,9,10,12,14][i];this.cap=Math.ceil(this.total/(this.n-1))+1;this.stacks=seq(this.n).map(()=>[]);for(let v=this.total;v>0;v--)this.stacks[(v-1)%(this.n-1)].push(v);this.scramble=[];for(let j=0;j<5+i*3+this.diff*2;j++){let from=shuffle(seq(this.n).filter(a=>this.stacks[a].length),this.random)[0],to=shuffle(seq(this.n).filter(a=>a!==from&&this.stacks[a].length<this.cap),this.random)[0];if(to===undefined)continue;this.stacks[to].push(this.stacks[from].pop());this.scramble.unshift([to,from])}this.next=1;this.sel=-1;this.cursor=0;this.hist=[];this.moves=0;this.limit=this.scramble.length+this.total+[16,10,5][this.diff];this.help='点邮栈选顶包 → 点另一栈搬运，或点投递。只可按 1、2、3… 顺序交付。'}
 undo(){if(!this.hist.length)return;let h=this.hist.pop();if(h[1]===-1){this.next--;this.stacks[h[0]].push(this.next)}else this.stacks[h[0]].push(this.stacks[h[1]].pop());this.moves--;this.sel=-1;this.feedback('撤回运输')}
 pick(j){if(j<0||j>=this.n||this.done)return;this.cursor=j;if(this.sel<0){if(this.stacks[j].length)this.sel=j;return}if(this.sel===j){this.sel=-1;return}if(this.stacks[j].length>=this.cap){this.feedback('邮栈已满','hit');return}let a=this.sel;this.stacks[j].push(this.stacks[a].pop());this.hist.push([a,j]);this.sel=-1;this.moves++;this.check()}
 send(){if(this.sel<0||this.done)return;let a=this.sel;if(this.stacks[a].at(-1)!==this.next){this.feedback('下一封需投递 '+this.next,'hit');return}this.stacks[a].pop();this.hist.push([a,-1]);this.sel=-1;this.next++;this.moves++;this.check()}
 check(){if(this.next>this.total)this.finish(true,1,Math.max(0,1000-this.moves*10),[['投递',this.total],['搬运/投递',this.moves]]);else if(this.moves>=this.limit)this.finish(false,(this.next-1)/this.total,0,[['投递',this.next-1]],'邮栈操作耗尽')}
 controls(){return btn('pick','选栈／搬运')+btn('send','投递 '+this.next,true,this.sel<0)+btn('undo','撤销',false,!this.hist.length)}
 command(a){if(a==='pick')this.pick(this.cursor);if(a==='send')this.send();if(a==='undo')this.undo()}
 touch(t,x,y){if(t!=='down')return;if(hit(x,y,28,190,424,323))this.pick(Math.floor((x-28)*this.n/424));else if(hit(x,y,70,535,340,55))this.send()}
 input(k,d){if(!d)return;if(k==='ArrowLeft')this.cursor=(this.cursor+this.n-1)%this.n;if(k==='ArrowRight')this.cursor=(this.cursor+1)%this.n;if(k===' '||k==='Enter')this.pick(this.cursor);if(k==='ArrowDown')this.send()}
 stats(){return [stat('下一封',this.next),stat('已投递',(this.next-1)+'/'+this.total,(this.next-1)/this.total,this.accent),stat('剩余操作',this.limit-this.moves)]}
 paint(c){panel(c,this.accent);header(c,'雪岭邮栈','剩余 '+(this.limit-this.moves),this.accent,(this.next-1)/this.total);this.sprite(c,'snow-raccoon',58,164,46,46);txt(c,'下一封邮包  № '+this.next,240,164,18,'#d5eefd','center');let w=424/this.n,h=Math.min(47,270/this.cap);for(let j=0;j<this.n;j++){let x=28+j*w;rect(c,x+3,190,w-6,323,13,this.sel===j?'#3b5870':'#182a3d',j===this.cursor?'#fff2b8':'#769bb0',this.sel===j?3:1);txt(c,'栈 '+(j+1)+'  '+this.stacks[j].length+'/'+this.cap,x+w/2,210,12,'#d1e2f2','center');for(let [k,v] of this.stacks[j].entries()){let y=488-k*h;rect(c,x+10,y-h/2,w-20,h-3,8,cols[v%cols.length],this.sel===j&&k===this.stacks[j].length-1?'#fffbd2':'#435b76',2);this.sprite(c,'snow-parcel',x+w*.28,y,h*.73,h*.73);txt(c,v,x+w*.65,y,17,'#203243','center',900)}}button(c,70,535,340,55,'投递下一封 · '+this.next,this.accent,this.sel>=0)}
}
const materials=['矿砂','海藻','净水','潮合金','晶核'], recipes=[
 {label:'洗矿',cost:[2,0,0,0,0],gain:[0,0,1,1,0]},
 {label:'蒸藻',cost:[0,2,0,0,0],gain:[0,0,3,0,0]},
 {label:'聚晶',cost:[0,0,2,1,0],gain:[0,0,0,0,1]},
 {label:'复炉',cost:[1,0,1,0,0],gain:[0,0,0,2,0]},
 {label:'回收',cost:[0,1,0,1,0],gain:[1,0,2,0,0]}
];
function applyRecipe(stock,j){let r=recipes[j];if(!r||r.cost.some((v,k)=>v>stock[k]))return null;return stock.map((v,k)=>v-r.cost[k]+r.gain[k])}
class TideForge extends Game{
 constructor(api){super(api,'tideforge');this.loadSprites('tide-gear','coral-machine');this.boot()}
 setup(i){let crystal=2+i,alloy=2+Math.floor(i/2),wash=crystal+alloy,steam=Math.ceil((2*crystal+2-wash)/3);steam=Math.max(1,steam);this.stock=[wash*2+rand(this.random,3),steam*2+rand(this.random,3),0,0,0];this.initial=this.stock.slice();this.plan=[...Array(wash).fill(0),...Array(steam).fill(1),...Array(crystal).fill(2)];let witness=this.plan.reduce((s,j)=>applyRecipe(s,j),this.stock);this.target=[0,0,Math.min(3,witness[2]),alloy,crystal];this.moves=0;this.limit=this.plan.length+[5,3,1][this.diff];this.hist=[];this.cursor=0;this.help='每次执行一张配方卡。净水、潮合金、晶核三项库存同时达到契约。'}
 get ready(){return this.target.filter((v,j)=>j>=2&&this.stock[j]>=v).length}
 use(j){if(this.done)return;let out=applyRecipe(this.stock,j);if(!out){this.feedback('原料库存不足','hit');return}this.hist.push(this.stock);this.stock=out;this.moves++;this.cursor=j;this.feedback('执行 '+recipes[j].label);if(this.ready===3)this.finish(true,1,Math.max(0,1000-this.moves*20),[['晶核',this.stock[4]],['潮合金',this.stock[3]],['步骤',this.moves]]);else if(this.moves>=this.limit)this.finish(false,this.ready/3,0,[['完成契约',this.ready]],'炉心操作耗尽')}
 controls(){return btn('use','执行选中配方',true)+btn('undo','撤销',false,!this.hist.length)}
 command(a){if(a==='use')this.use(this.cursor);if(a==='undo'&&this.hist.length){this.stock=this.hist.pop();this.moves--;this.feedback('撤回配方')}}
 touch(t,x,y){if(t==='down'&&hit(x,y,30,280,420,288)){let j=Math.floor((y-280)/56);if(j<recipes.length)this.use(j)}}
 input(k,d){if(!d)return;if(k==='ArrowUp')this.cursor=(this.cursor+4)%5;if(k==='ArrowDown')this.cursor=(this.cursor+1)%5;if(k===' '||k==='Enter')this.use(this.cursor);if(/^[1-5]$/.test(k))this.use(+k-1)}
 stats(){return [stat('契约',this.ready+'/3',this.ready/3,this.accent),stat('晶核',this.stock[4]+'/'+this.target[4]),stat('余步',this.limit-this.moves)]}
 paint(c){panel(c,this.accent);header(c,'潮汐精炼','余步 '+(this.limit-this.moves),this.accent,this.ready/3);for(let j=0;j<5;j++){let x=29+j*85;rect(c,x,157,79,100,9,'#243a48',cols[j]);txt(c,materials[j],x+39.5,173,13,cols[j],'center');txt(c,this.stock[j],x+39.5,201,25,'#f1f6f7','center',900);txt(c,j<2?'原料':'目标 '+this.target[j],x+39.5,236,12,j>=2&&this.stock[j]>=this.target[j]?'#b8f2ba':'#a9bfd0','center')}
 recipes.forEach((r,j)=>{let y=280+j*56,can=!!applyRecipe(this.stock,j);rect(c,30,y,420,50,8,j===this.cursor?'#35566b':'#1a2c3c',can?this.accent:'#586771',j===this.cursor?2:1);txt(c,(j+1)+' '+r.label,41,y+13,15,can?'#e6f5f3':'#87949b');let fmt=a=>a.flatMap((v,k)=>v?[materials[k]+v]:[]).join('＋');txt(c,fmt(r.cost)+' → '+fmt(r.gain),41,y+34,14,can?'#bce8db':'#8899a5');this.sprite(c,j%2?'coral-machine':'tide-gear',427,y+25,39,39)});txt(c,'点配方即执行 · 可撤回',240,578,14,'#c6eee1','center')}
}
function norm(points){let a=Math.min(...points.map(p=>p[0])),b=Math.min(...points.map(p=>p[1]));return points.map(([x,y])=>[x-a,y-b]).sort((p,q)=>p[1]-q[1]||p[0]-q[0])}
function rotate(points){return norm(points.map(([x,y])=>[-y,x]))}
function shapeKey(a){return JSON.stringify(norm(a))}
class Orchard extends Game{
 constructor(api){super(api,'orchard');this.loadSprites('orchard-hedgehog','apple-crate');this.boot()}
 setup(i){this.w=[4,5,5,6,6,7][i];this.h=[4,4,5,5,6,6][i];this.n=[4,5,6,7,8,9][i];let path=g.PromenadePuzzle.snake(this.w,this.h,this.random);let count=this.n*3+Math.floor(i/2);let offset=rand(this.random,2);path=path.slice(offset,offset+count); // contiguous subset
 // Deterministically partition a serpentine path into connected 2-4 cell pieces.
 this.open=new Set(path);let chunks=[],cursor=0;for(let j=0;j<this.n;j++){let remaining=path.length-cursor,groups=this.n-j,size=j===this.n-1?remaining:Math.max(2,remaining-4*(groups-1),Math.min(4,remaining-2*(groups-1),Math.floor(remaining/groups)+(this.random()<.30?1:0)));chunks.push(path.slice(cursor,cursor+size));cursor+=size}
 this.pieces=shuffle(chunks,this.random).map((cells,j)=>{let pts=cells.map(n=>[n%this.w,Math.floor(n/this.w)]),shape=norm(pts),rot=rand(this.random,4);let base=shape;for(let k=0;k<rot;k++)base=rotate(base);return {base,shape:base,sol:shape,anchor:Math.min(...pts.map(p=>p[1]))*this.w+Math.min(...pts.map(p=>p[0])),placed:null,color:cols[j%6]}});this.pieces.forEach(p=>{if(!p.shape.length)throw Error('empty basket')});this.board=Array(this.w*this.h).fill(-1);this.sel=0;this.removeMode=false;this.cursor=0;this.moves=0;this.limit=this.n*[12,9,7][this.diff];this.grid=layout(this.w,this.h,28,151,424,276);this.help='选下方篮 → 旋转 → 点目标左上角。篮不可重叠或落空；取回模式可移除已放篮。'}
 get covered(){return this.board.filter(v=>v>=0).length}
 select(j){if(j>=0&&j<this.pieces.length&&!this.pieces[j].placed){this.sel=j;this.removeMode=false}}
 cells(j){let p=this.pieces[this.sel];if(!p||p.placed||j<0||j>=this.board.length)return null;let x=j%this.w,y=Math.floor(j/this.w),a=p.shape.map(([dx,dy])=>x+dx<this.w&&y+dy<this.h?(y+dy)*this.w+x+dx:-1);return a.every(v=>this.open.has(v)&&this.board[v]<0)?a:null}
 choose(j){if(this.done||j<0||j>=this.board.length)return;this.cursor=j;let fit=this.removeMode?null:this.cells(j);if(!fit&&this.board[j]>=0){let i=this.board[j],p=this.pieces[i];for(let k of p.placed)this.board[k]=-1;p.placed=null;this.sel=i;this.removeMode=false;this.moves++;this.feedback('收回采收篮')}else{let a=fit;if(!a){this.feedback('篮形与果园不符','hit');return}for(let k of a)this.board[k]=this.sel;this.pieces[this.sel].placed=a;this.sel=this.pieces.findIndex(p=>!p.placed);this.moves++}if(this.covered===this.open.size)this.finish(true,1,Math.max(0,1000-this.moves*20),[['果实',this.covered],['采收篮',this.n]]);else if(this.moves>=this.limit)this.finish(false,this.covered/this.open.size,0,[['采收',this.covered]],'采收预算耗尽')}
 controls(){return btn('rotate','旋转 ↻',true,this.sel<0)+btn('next','下一个篮')+btn('remove','取回模式',this.removeMode)+btn('place','确认落篮／取回')}
 command(a){if(a==='remove')this.removeMode=!this.removeMode;if(a==='rotate'&&this.sel>=0)this.pieces[this.sel].shape=rotate(this.pieces[this.sel].shape);if(a==='next'){for(let i=1;i<=this.n;i++){let j=(this.sel+i+this.n)%this.n;if(!this.pieces[j].placed){this.sel=j;this.removeMode=false;break}}}if(a==='place')this.choose(this.cursor)}
 touch(t,x,y){if(t!=='down')return;let j=at(this.grid,x,y);if(j>=0)this.choose(j);else if(hit(x,y,29,439,421,152))this.select(Math.floor((x-29)/84)+Math.floor((y-439)/75)*5)}
 input(k,d){if(!d)return;if(D.KEYS.includes(k))this.cursor=D.move(this.cursor,k,this.w,this.h);if(k===' '||k==='Enter')this.choose(this.cursor);if(k==='r')this.command('rotate')}
 stats(){return [stat('采收',this.covered+'/'+this.open.size,this.covered/this.open.size,this.accent),stat('篮组',this.pieces.filter(p=>p.placed).length+'/'+this.n),stat('余步',this.limit-this.moves)]}
 paint(c){panel(c,this.accent);header(c,'果园拼篮','剩余 '+(this.limit-this.moves),this.accent,this.covered/this.open.size);let l=this.grid,preview=(this.removeMode?[]:this.cells(this.cursor))||[];for(let j=0;j<this.board.length;j++){let v=this.board[j],on=this.open.has(j),p=cell(c,l,j,v>=0?this.pieces[v].color:on?'#355647':'#1a2938',j===this.cursor||preview.includes(j)?'#fff2b8':on?'#8eac86':'#354858',6,j===this.cursor?2:1);if(v>=0)txt(c,v+1,p.x,p.y,l.s*.34,'#263944','center',900);else if(on)this.sprite(c,'apple-crate',p.x,p.y,l.s*.8,l.s*.8)}
 this.pieces.forEach((p,i)=>{let x=29+i%5*84,y=439+Math.floor(i/5)*75;rect(c,x+2,y+2,80,70,9,this.sel===i?'#40584f':'#223544',this.sel===i?'#fff2ba':'#779b89',this.sel===i?2:1);txt(c,p.placed?'✓':i+1,x+12,y+12,12,p.placed?'#b3e8ad':'#dbe9e4');let w=Math.max(...p.shape.map(q=>q[0]))+1,h=Math.max(...p.shape.map(q=>q[1]))+1,z=Math.min(17,56/w,45/h);for(let [dx,dy] of p.shape)rect(c,x+42-w*z/2+dx*z,y+42-h*z/2+dy*z,z-1,z-1,3,p.placed?'#697973':p.color)});this.sprite(c,'orchard-hedgehog',419,584,32,32)}
}
const tastes=['甜','鲜','香','脆'],dishNames=['蜜果汤','香焗果','鲜菇饼','脆甜派','暖香羹','青果盘','金丝酥','云莓汤'];
class Banquet extends Game{
 constructor(api){super(api,'banquet');this.loadSprites('dragon-chef','dragon-soup','dragon-dish');this.boot()}
 setup(i){this.n=[4,5,6,7,8,9][i];this.dishes=seq(8).map((j)=>({flavors:[j%4,(j+1+Math.floor(j/4))%4],temp:1+rand(this.random,3),stock:0}));let list=seq(this.n).map(()=>rand(this.random,8));this.guests=shuffle(list,this.random).map(j=>{let d=this.dishes[j];d.stock++;return {flavors:d.flavors.slice(),lo:Math.max(1,d.temp-(this.diff===0?1:0)),hi:Math.min(3,d.temp+(this.diff<2?1:0)),assigned:-1,solution:j}});for(let j=0;j<[5,3,1][this.diff];j++)this.dishes[rand(this.random,8)].stock++;this.initial=this.dishes.map(d=>d.stock);this.sel=0;this.cursor=0;this.moves=0;this.limit=this.n*[6,5,4][this.diff];this.help='选下面菜品 → 点一位客人。两种口味都匹配、热度范围合适且有库存才能上菜；已上菜可取回。'}
 get count(){return this.guests.filter(q=>q.assigned>=0).length}
 fits(q,d){return q.flavors.every(f=>d.flavors.includes(f))&&d.temp>=q.lo&&d.temp<=q.hi}
 serve(j){if(this.done||j<0||j>=this.n)return;this.cursor=j;let q=this.guests[j];if(q.assigned>=0){this.dishes[q.assigned].stock++;this.sel=q.assigned;q.assigned=-1;this.moves++;this.feedback('取回菜品')}else{let d=this.dishes[this.sel];if(!d.stock||!this.fits(q,d)){this.feedback(!d.stock?'库存不足':'口味或温度不合','hit');return}q.assigned=this.sel;d.stock--;this.moves++;this.feedback('客人满意')}if(this.count===this.n)this.finish(true,1,Math.max(0,1000-this.moves*20),[['宾客',this.count],['上菜操作',this.moves]]);else if(this.moves>=this.limit)this.finish(false,this.count/this.n,0,[['满意',this.count]],'宴席操作耗尽')}
 controls(){return btn('dish','下一道菜')+btn('serve','上菜／取回',true)}
 command(a){if(a==='dish')this.sel=(this.sel+1)%8;if(a==='serve')this.serve(this.cursor)}
 touch(t,x,y){if(t!=='down')return;if(hit(x,y,28,153,424,282)){let j=Math.floor((x-28)/141.333)+Math.floor((y-153)/94)*3;this.serve(j)}else if(hit(x,y,28,444,424,150)){let j=Math.floor((x-28)/106)+Math.floor((y-444)/75)*4;if(j<8)this.sel=j}}
 input(k,d){if(!d)return;if(k==='ArrowLeft')this.cursor=(this.cursor+this.n-1)%this.n;if(k==='ArrowRight')this.cursor=(this.cursor+1)%this.n;if(k===' '||k==='Enter')this.serve(this.cursor);if(/^[1-8]$/.test(k))this.sel=+k-1}
 stats(){return [stat('满意宾客',this.count+'/'+this.n,this.count/this.n,this.accent),stat('选中',dishNames[this.sel]),stat('余步',this.limit-this.moves)]}
 paint(c){panel(c,this.accent);header(c,'龙宴席间','余步 '+(this.limit-this.moves),this.accent,this.count/this.n);this.guests.forEach((q,j)=>{let x=28+j%3*141.333,y=153+Math.floor(j/3)*94,ok=q.assigned>=0;rect(c,x+3,y+2,135,90,9,ok?'#37594b':'#2c364a',this.cursor===j?'#fff2bd':ok?'#a8d9a8':'#a18da8',this.cursor===j?2:1);this.sprite(c,'dragon-chef',x+29,y+28,45,45);txt(c,'宾客 '+(j+1),x+53,y+17,12,'#f3d3d8');txt(c,q.flavors.map(f=>tastes[f]).join('＋'),x+53,y+37,15,'#ffdfad');txt(c,'温 '+q.lo+'–'+q.hi,x+12,y+72,12,'#d2e0ee');if(ok)txt(c,'✓ '+dishNames[q.assigned],x+70,y+72,12,'#b5eac3')});
 this.dishes.forEach((d,j)=>{let x=28+j%4*106,y=444+Math.floor(j/4)*75;rect(c,x+2,y+2,102,70,9,this.sel===j?'#5e435b':'#233448',this.sel===j?'#ffe8b6':'#927995',this.sel===j?2:1);txt(c,dishNames[j],x+52,y+14,14,'#ffe1dd','center');this.sprite(c,j%2?'dragon-dish':'dragon-soup',x+20,y+39,32,32);txt(c,'×'+d.stock,x+44,y+35,14,d.stock?'#fff3b6':'#8c98a4');txt(c,d.flavors.map(f=>tastes[f]).join('+')+' 温'+d.temp,x+10,y+60,13,'#dec7df')})}
}
Object.assign(g.ArcadeNew,{parcels:Parcels,tideforge:TideForge,orchard:Orchard,banquet:Banquet});g.PromenadeStrategy={recipes,applyRecipe,norm,rotate,shapeKey};
})(window);

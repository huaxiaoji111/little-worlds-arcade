/*! Original fictional craft games. UI-independent game rules. */
(function(g){
'use strict';
const F=g.StarForge,{clamp,rng,pick,range}=F;
const DIRS=['↑','→','↓','←'],SYMS=['●','◆','▲','■'],mod=(x,m)=>((x%m)+m)%m;
const near=(a,b,n)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n))===1;
class Station{
 constructor(t,finish,notify=()=>{}){this.t=t;this.tier=t.tier||0;this.r=rng(t.seed);this.finish=finish;this.notify=notify;this.done=false;this.time=0;this.points=0;this.fx=[];this.message='';this.messageTime=0;this.i=0}
 update(dt){if(this.done||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(.1,dt);this.time+=dt;this.messageTime=Math.max(0,this.messageTime-dt);this.fx=this.fx.filter(p=>(p.life-=dt)>0);this.tick(dt)}
 say(s,type='move'){this.message=s;this.messageTime=2;this.notify(type)}
 end(score){if(this.done)return;this.done=true;this.score=clamp(Math.round(score),0,100);this.notify(this.score>=75?'win':'hit');this.finish(this.score)}
 hit(x,y,col='#ffd694'){for(let i=0;i<10;i++){let a=i*Math.PI*.2;this.fx.push({x,y,dx:Math.cos(a),dy:Math.sin(a),life:.6,col})}}
 key(k,d){if(!d)return;const list=this.buttons().filter(b=>!b.disabled);if(k==='Enter'||k===' '){let b=list.find(x=>x.primary)||list[0];if(b)this.command(b.id)}else if(/^\d$/.test(k)){let b=list[Number(k)-1];if(b)this.command(b.id)}}
 tick(){} pointer(){} model(){return {title:this.title,desc:this.desc,subtitle:'完成挑战',progress:0,bars:[],buttons:this.buttons()}} buttons(){return []}command(){}
}
class Smelt extends Station{
 constructor(...a){super(...a);this.kind='smelt';this.title='熔晶调律';this.desc='调整虚拟能量并锁定目标段。用有限操作换取高精准度。';this.count=5+this.tier;this.v=45;this.target=range(this.count).map(()=>10+Math.floor(this.r()*9)*10);this.actions=0;this.budget=this.target.reduce((sum,v,i)=>sum+Math.abs(v-(i?this.target[i-1]:45))/5,0)+8;this.records=[]}
 command(id){if(this.done)return;if(id==='plus'||id==='minus'){if(this.actions>=this.budget)return;let n=clamp(this.v+(id==='plus'?5:-5),0,100);if(n!==this.v){this.v=n;this.actions++;this.say('能量 '+this.v)}}else if(id==='pulse'){let e=Math.abs(this.v-this.target[this.i]),s=Math.max(0,100-e*5);this.records.push(s);this.hit(240,350,s>=80?'#ffd694':'#85baf8');this.say(s>=95?'完美共鸣':s>=70?'稳定熔晶':'共鸣偏离',s>=80?'collect':'hit');this.i++;if(this.i===this.count){this.end(this.records.reduce((a,b)=>a+b,0)/this.count);return}}}
 buttons(){return [{id:'minus',label:'− 能量',disabled:this.v===0||this.actions>=this.budget},{id:'pulse',label:'锁定脉冲',primary:true},{id:'plus',label:'+ 能量',disabled:this.v===100||this.actions>=this.budget}]}
 model(){return {...super.model(),subtitle:'脉冲 '+(this.i+1)+' / '+this.count,progress:this.i/this.count,bars:[{label:'共鸣能量',value:this.v,target:this.target[this.i],band:8},{label:'操作余量',value:100*(this.budget-this.actions)/this.budget}],values:this.target,records:this.records}}
 key(k,d){if(!d)return;if(k==='ArrowRight'||k==='ArrowUp')this.command('plus');else if(k==='ArrowLeft'||k==='ArrowDown')this.command('minus');else super.key(k,d)}
}
class Hammer extends Station{
 constructor(...a){super(...a);this.kind='hammer';this.title='节拍锻形';this.desc='点击指定光点，再在移动光针进入金色区域时敲击。每次落锤都算数。';this.count=6+this.tier*2;this.pattern=range(this.count).map(()=>({spot:Math.floor(this.r()*4),center:25+Math.floor(this.r()*51)}));this.spot=0;this.cursor=0;this.records=[];this.phase=this.r();this.speed=.48+this.tier*.08}
 tick(dt){this.phase=mod(this.phase+dt*this.speed,2);this.cursor=100*(this.phase<1?this.phase:2-this.phase)}
 command(id){if(this.done)return;if(/^spot[0-3]$/.test(id)){this.spot=Number(id.at(-1));return}if(id==='strike'){let q=this.pattern[this.i],error=Math.abs(this.cursor-q.center),s=Math.max(0,100-error*(3+this.tier*.3)-(this.spot!==q.spot?45:0));this.records.push(s);this.hit(132+(this.spot%2)*216,250+Math.floor(this.spot/2)*120,s>=75?'#ffd694':'#ff9c8c');this.say(s>=92?'金色落锤':s>=65?'命中':'偏击',s>=75?'collect':'hit');this.i++;if(this.i===this.count)this.end(this.records.reduce((a,b)=>a+b,0)/this.count)}}
 buttons(){return [...range(4).map(i=>({id:'spot'+i,label:'锻点 '+(i+1),selected:this.spot===i})),{id:'strike',label:'落锤',primary:true}]}
 pointer(type,x,y){if(type==='down'&&y>=190&&y<440){let i=(x>240?1:0)+(y>=310?2:0);this.command('spot'+i)}}
 model(){let q=this.pattern[Math.min(this.i,this.count-1)];return {...super.model(),subtitle:'第 '+(this.i+1)+' 锤 / '+this.count,progress:this.i/this.count,bars:[{label:'时机',value:this.cursor,target:q.center,band:13-this.tier*2}],spot:this.spot,goalSpot:q.spot,records:this.records}}
 key(k,d){if(!d)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){this.command('spot'+({ArrowLeft:0,ArrowRight:1,ArrowUp:2,ArrowDown:3}[k]));return}super.key(k,d)}
}
class Quench extends Station{
 constructor(...a){super(...a);this.kind='quench';this.title='淬灵双律';this.desc='双阀改变两个符文，顺逆转可抵消。将双指标调到目标后锁定。';this.n=5+this.tier;this.v=[0,0];this.count=3+this.tier;this.targets=[];let v=[0,0];for(let i=0;i<this.count;i++){for(let j=0;j<3+this.tier;j++){let a=pick(this.r,[[1,2],[-1,-2],[2,1],[-2,-1]]);v=[mod(v[0]+a[0],this.n),mod(v[1]+a[1],this.n)]}this.targets.push(v.slice())}this.records=[];this.moves=0;this.limit=this.count*this.n*3}
 apply(dx,dy){this.v=[mod(this.v[0]+dx,this.n),mod(this.v[1]+dy,this.n)]}
 command(id){if(this.done)return;let a={a:[1,2],ar:[-1,-2],b:[2,1],br:[-2,-1]}[id];if(a&&this.moves<this.limit){this.moves++;this.apply(...a);return}if(id==='lock'){let q=this.targets[this.i],e=this.v.reduce((s,x,j)=>s+Math.min(mod(x-q[j],this.n),mod(q[j]-x,this.n)),0),r=clamp(100-e*25,0,100);this.records.push(r);this.say(r===100?'双律共鸣':'符文存在偏差',r===100?'collect':'hit');this.i++;if(this.i===this.count)this.end(this.records.reduce((a,b)=>a+b,0)/this.count)}}
 buttons(){return [{id:'ar',label:'A −',disabled:this.moves>=this.limit},{id:'a',label:'A ＋',disabled:this.moves>=this.limit},{id:'br',label:'B −',disabled:this.moves>=this.limit},{id:'b',label:'B ＋',disabled:this.moves>=this.limit},{id:'lock',label:'双律锁定',primary:true}]}
 model(){let t=this.targets[Math.min(this.i,this.count-1)];return {...super.model(),subtitle:'调律 '+(this.i+1)+' / '+this.count+' · 操作 '+(this.limit-this.moves),progress:this.i/this.count,bars:[{label:'阳纹',value:this.v[0]*100/(this.n-1),target:t[0]*100/(this.n-1),band:4},{label:'月纹',value:this.v[1]*100/(this.n-1),target:t[1]*100/(this.n-1),band:4}],v:this.v,target:t,n:this.n,records:this.records}}
}
class Polish extends Station{
 constructor(...a){super(...a);this.kind='polish';this.title='光纹磨饰';this.desc='沿显示的方向划过光纹，或使用方向按钮。短划无效，错向会扣品质。';this.count=6+this.tier;this.pattern=range(this.count).map(()=>Math.floor(this.r()*4));this.records=[];this.drag=null}
 stroke(dir,quality=100){let q=this.pattern[this.i],s=dir===q?quality:20;this.records.push(s);this.say(s>=85?'镜面光泽':s>=60?'均匀光泽':'光纹偏向',s>=80?'collect':'hit');this.hit(240,285,s>=75?'#d5efff':'#ffb7a7');this.i++;if(this.i===this.count)this.end(this.records.reduce((a,b)=>a+b,0)/this.count)}
 pointer(t,x,y,id){if(this.done)return;if(t==='down'&&y>160&&y<500)this.drag={x,y,id};if(t==='cancel'&&this.drag?.id===id)this.drag=null;if(t==='up'&&this.drag?.id===id){let a=this.drag;this.drag=null;let dx=x-a.x,dy=y-a.y,n=Math.hypot(dx,dy);if(n<26)return;let dir=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0,alignment=Math.max(Math.abs(dx),Math.abs(dy))/n;this.stroke(dir,clamp(100-(1-alignment)*130-Math.max(0,78-n)*.5,50,100))}}
 command(id){if(!this.done&&/^dir[0-3]$/.test(id))this.stroke(Number(id.at(-1)),100)}
 buttons(){return DIRS.map((v,i)=>({id:'dir'+i,label:v+' 光纹'}))}
 model(){return {...super.model(),subtitle:'光纹 '+(this.i+1)+' / '+this.count,progress:this.i/this.count,direction:this.pattern[this.i],records:this.records}}
 key(k,d){if(!d)return;let i=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(k);if(i>=0)this.command('dir'+i);else super.key(k,d)}
}
class Assemble extends Station{
 constructor(...a){super(...a);this.kind='assemble';this.title='组装镶嵌';this.desc='三处配件槽需要正确颜色与朝向。选零件、旋转后装入；错误会降低评级。';this.parts=range(6).map(i=>({id:i,type:i%4,rot:Math.floor(this.r()*4)}));let pool=this.parts.slice();this.goals=range(3).map(()=>{let v=pool.splice(Math.floor(this.r()*pool.length),1)[0];return {type:v.type,rot:Math.floor(this.r()*4)}});this.used=new Set;this.sel=0;this.rot=this.parts[0].rot;this.moves=0;this.wrong=0}
 command(id){if(this.done)return;if(/^part[0-5]$/.test(id)){let v=Number(id.at(-1));if(!this.used.has(v)){this.sel=v;this.rot=this.parts[v].rot}return}if(id==='rotate'){this.rot=(this.rot+1)%4;this.moves++;return}if(id==='mount'){let q=this.goals[this.i],s=this.parts[this.sel];if(this.used.has(this.sel)||s.type!==q.type||this.rot!==q.rot){this.wrong++;this.say('配件或朝向不吻合','hit');if(this.wrong>=5)this.end(this.i*24);return}this.used.add(this.sel);this.i++;this.say('镶嵌完成','collect');if(this.i===3){this.end(Math.max(50,100-this.wrong*13-Math.max(0,this.moves-9)*2));return}let v=this.parts.find(x=>!this.used.has(x.id));this.sel=v.id;this.rot=v.rot}}
 pointer(t,x,y){if(t==='down'&&y>=300&&y<488&&x>=32&&x<452){let j=Math.floor((x-32)/140)+3*Math.floor((y-300)/94);if(j>=0&&j<6)this.command('part'+j)}}
 buttons(){return [...this.parts.map(p=>({id:'part'+p.id,label:'部件 '+(p.id+1),selected:p.id===this.sel,disabled:this.used.has(p.id)})),{id:'rotate',label:'旋转配件'},{id:'mount',label:'镶嵌',primary:true}]}
 model(){return {...super.model(),subtitle:'插槽 '+(this.i+1)+'/3 · 错装 '+this.wrong+'/5',progress:this.i/3,parts:this.parts,goals:this.goals,selected:this.sel,rot:this.rot,used:[...this.used]}}
}
function makePath(n,count,r){let start=Math.floor(r()*n*n),path=[start],done=false;function dfs(){if(path.length===count)return true;let opts=range(n*n).filter(i=>!path.includes(i)&&near(i,path.at(-1),n));while(opts.length){let p=opts.splice(Math.floor(r()*opts.length),1)[0];path.push(p);if(dfs())return true;path.pop()}return false}if(dfs())return path;return range(n*n).map(i=>Math.floor(i/n)*n+(Math.floor(i/n)%2?n-1-i%n:i%n)).slice(0,count)}
class Enchant extends Station{
 constructor(...a){super(...a);this.kind='enchant';this.title='星纹引导';this.desc='依照上方符号序列连接相邻符文，不可重复。同色可能有多条路径。';this.n=this.tier>=2?4:3;this.count=5+this.tier;this.solution=makePath(this.n,this.count,this.r);this.board=range(this.n*this.n).map(()=>Math.floor(this.r()*4));this.goal=this.solution.map(j=>this.board[j]);this.path=[];this.wrong=0;this.sel=0}
 command(id){if(this.done)return;if(id==='undo'){if(this.path.length){this.path.pop();this.wrong++}return}if(id==='reset'){this.wrong+=this.path.length;this.path=[];return}if(/^cell\d+$/.test(id)){let j=Number(id.slice(4));if(j<0||j>=this.board.length)return;if(this.path.includes(j)||this.path.length&&!near(j,this.path.at(-1),this.n)||this.board[j]!==this.goal[this.path.length]){this.wrong++;this.say('不相邻、重复或符纹不匹配','hit');if(this.wrong>=9)this.end(this.path.length/this.count*65);return}this.path.push(j);this.sel=j;this.say('符文连接','collect');if(this.path.length===this.count)this.end(Math.max(60,100-this.wrong*6))}}
 pointer(t,x,y){if(t==='down'){let j=Math.floor((x-45)/(390/this.n))+this.n*Math.floor((y-185)/(318/this.n)),xx=Math.floor((x-45)/(390/this.n)),yy=Math.floor((y-185)/(318/this.n));if(xx>=0&&xx<this.n&&yy>=0&&yy<this.n)this.command('cell'+j)}}
 buttons(){return [{id:'undo',label:'撤销符文',disabled:!this.path.length},{id:'reset',label:'重连',disabled:!this.path.length},{id:'cell'+this.sel,label:'选中符文',primary:true}]}
 model(){return {...super.model(),subtitle:'符文 '+this.path.length+'/'+this.count+' · 偏差 '+this.wrong,progress:this.path.length/this.count,board:this.board,goal:this.goal,path:this.path,n:this.n,sel:this.sel}}
 key(k,d){if(!d)return;let dd={ArrowUp:-this.n,ArrowDown:this.n,ArrowLeft:-1,ArrowRight:1}[k];if(dd!==undefined){this.sel=clamp(this.sel+dd,0,this.board.length-1);return}super.key(k,d)}
}
class Mine extends Station{
 constructor(...a){super(...a);this.kind='mine';this.title='矿脉巡采';this.desc='点击当前指定矿色，同类相邻矿格会连锁清除。四次巡采，选大矿团更高效。';this.n=5;this.count=4;this.board=range(25).map(()=>Math.floor(this.r()*4));this.goal=pick(this.r,this.board);this.gathered=0;this.sel=0}
 group(j){let type=this.board[j],seen=new Set([j]),q=[j];while(q.length){let v=q.pop();for(let k=0;k<25;k++)if(!seen.has(k)&&near(v,k,5)&&this.board[k]===type){seen.add(k);q.push(k)}}return [...seen]}
 command(id){if(this.done||!/^cell\d+$/.test(id))return;let j=Number(id.slice(4));if(j<0||j>=25)return;let a=this.group(j),correct=this.board[j]===this.goal;this.gathered+=correct?Math.min(6,a.length+2):0;for(let b of a)this.board[b]=Math.floor(this.r()*4);this.i++;this.goal=pick(this.r,this.board);this.say(correct?'获取 '+a.length+' 格矿脉':'未命中指定矿色',correct?'collect':'hit');if(this.i>=this.count)this.end(Math.min(100,this.gathered/16*100))}
 pointer(t,x,y){if(t==='down'){let col=Math.floor((x-45)/78),row=Math.floor((y-185)/63.6);if(col>=0&&col<5&&row>=0&&row<5)this.command('cell'+(row*5+col))}}
 key(k,d){if(!d)return;let dd={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[k];if(dd!==undefined){this.sel=clamp(this.sel+dd,0,24);return}super.key(k,d)}
 buttons(){return [{id:'cell'+this.sel,label:'采集选中矿格',primary:true}]}
 model(){return {...super.model(),subtitle:'巡采 '+(this.i+1)+'/4 · 矿脉 '+this.gathered,progress:this.i/4,board:this.board,goal:[this.goal],path:[],n:5,sel:this.sel}}
}
class Test extends Station{
 constructor(...a){super(...a);this.kind='test';this.title=this.t.mode==='pact-test'?'守门星兽试炼':'装备回响试炼';this.desc='在对应护纹亮起时击中目标色，光针进金区后触发。属性会扩大窗口并提高容错。';this.count=this.t.mode==='pact-test'?12:8+this.tier;this.pattern=range(this.count).map(()=>({spot:Math.floor(this.r()*4),center:20+Math.floor(this.r()*61)}));this.spot=0;this.cursor=50;this.phase=this.r();this.speed=.48+this.tier*.09-Math.min(.15,(this.t.grace||0)/650);this.width=12+Math.min(18,(this.t.guard||0)/6);this.hp=3+Math.floor((this.t.guard||0)/45);this.records=[]}
 tick(dt){this.phase=mod(this.phase+dt*this.speed,2);this.cursor=100*(this.phase<1?this.phase:2-this.phase)}
 command(id){if(this.done)return;if(/^spot[0-3]$/.test(id)){this.spot=Number(id.at(-1));return}if(id==='strike'){let q=this.pattern[this.i],e=Math.abs(this.cursor-q.center),s=clamp(100-e*100/this.width+(this.t.force||0)*.22-(this.spot!==q.spot?65:0),0,100);if(s<35)this.hp--;this.records.push(s);this.i++;this.say(s>=80?'护纹破除':'回响不足',s>=75?'collect':'hit');if(this.hp<=0){this.end(this.records.reduce((a,b)=>a+b,0)/this.count*.6);return}if(this.i>=this.count)this.end(this.records.reduce((a,b)=>a+b,0)/this.count)}}
 pointer(t,x,y){if(t==='down'&&y>=190&&y<440)this.command('spot'+((x>240?1:0)+(y>=310?2:0)))}
 buttons(){return [...range(4).map(i=>({id:'spot'+i,label:'护纹 '+(i+1),selected:this.spot===i})),{id:'strike',label:'释放回响',primary:true}]}
 model(){let q=this.pattern[Math.min(this.i,this.count-1)];return {...super.model(),subtitle:'护纹 '+(this.i+1)+'/'+this.count+' · 防护 '+this.hp,progress:this.i/this.count,bars:[{label:'回响时机',value:this.cursor,target:q.center,band:this.width}],spot:this.spot,goalSpot:q.spot,records:this.records}}
 key(k,d){if(!d)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))this.command('spot'+({ArrowLeft:0,ArrowRight:1,ArrowUp:2,ArrowDown:3}[k]));else super.key(k,d)}
}
const CLASSES={smelt:Smelt,hammer:Hammer,quench:Quench,polish:Polish,assemble:Assemble,enchant:Enchant,mine:Mine,test:Test,'pact-test':Test};
function make(t,fn,notify){let k=t.mode||F.STATIONS[t.index]?.[0],C=CLASSES[k];if(!C)throw Error('invalid station');return new C(t,fn,notify)}
g.ForgeStations={make,CLASSES,SYMS,DIRS,near,mod};
})(typeof window!=='undefined'?window:globalThis);

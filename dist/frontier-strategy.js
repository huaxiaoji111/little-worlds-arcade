/* 7.0 turn-based worlds: excavation, a living ecosystem and hex territory. */
(function(g){
'use strict';
const {Game,clamp,rect,dot,line,poly,txt,wrap,bar,btn,stat,hex,glyph,cover}=g.Frontier;
const MROUTE=[[3,0],[3,1],[3,2],[2,2],[1,2],[1,3],[2,3],[3,3],[4,3],[5,3],[5,4],[4,4],[3,4],[2,4],[1,4],[1,5],[2,5],[3,5],[4,5],[5,5],[5,6]];
const MNEED=[4,7,10,13,16,20],MX=37,MY=126,MS=58,MN=7;
const ORE={rock:{name:'岩',col:'#697c93',icon:'岩',cost:2,heat:7,ore:0},hard:{name:'黑曜',col:'#b6adc8',icon:'曜',cost:4,heat:15,ore:0},ore:{name:'晶砂',col:'#ffc68d',icon:'矿',cost:3,heat:10,ore:2},rich:{name:'星晶',col:'#fd9ad9',icon:'晶',cost:4,heat:13,ore:3},ice:{name:'冰晶',col:'#9deaff',icon:'冰',cost:2,heat:-23,ore:0},battery:{name:'能量',col:'#b5f3a2',icon:'电',cost:2,heat:4,ore:0},relic:{name:'遗物',col:'#ffdfa1',icon:'遗',cost:3,heat:9,ore:2},steam:{name:'蒸汽',col:'#ffa4a2',icon:'汽',cost:2,heat:25,ore:0},wall:{name:'断层',col:'#7e7b9a',icon:'断',cost:Infinity,heat:0,ore:0}};
class Mine extends Game{
 constructor(api){super(api,'mine');this.loadSprites('rover');this.boot()}
 setup(i){this.need=MNEED[i];this.max=40+i*5+(this.diff===0?10:this.diff===2?-5:0);this.energy=this.max;this.heat=0;this.ore=0;this.relics=0;this.relicNeed=i>=2?(i>=4?2:1):0;this.dug=0;this.moves=0;this.player=[3,0];this.cursor=[3,0];this.rows=[];
  for(let y=0;y<MN;y++){let a=[];for(let x=0;x<MN;x++){let r=this.random();let type=i>=3&&r<.12?'wall':i>=4&&r>=.12&&r<.23?'steam':r<.34?'rock':r<.51?'hard':r<.74?'ore':r<.84?'rich':r<.93?'ice':'battery';a.push({type,open:false})}this.rows.push(a)}
  // A guaranteed rich vein with alternating energy and ice. Other visible deposits may offer shorter routes.
  // Alternate authored vein orientation, with an additional zig-zag geometry to teach route reading.
  let route=(i>=2&&i%2===0?MROUTE.map(([x,y])=>[6-x,y]):MROUTE.map(v=>v.slice()));
  if(i>=3){let top=[[3,0],[4,0],[5,0],[5,1],[4,1],[3,1],[2,1],[1,1],[1,2],[2,2],[3,2],[4,2],[5,2],[5,3],[4,3],[3,3],[2,3],[1,3],[1,4],[2,4],[3,4],[4,4],[5,4]];route=(i%2===0?top.map(([x,y])=>[6-x,y]):top)}
  if(!this.scenario&&this.random()<.5)route=route.map(([x,y])=>[6-x,y]);this.veinRoute=route;
  route.forEach(([x,y],j)=>{let type=j===0?'rock':j%6===4?'ice':j%7===5?'battery':j%3===0?'rich':'ore';if(this.relicNeed&&j===3||this.relicNeed===2&&j===9)type='relic';if(i>=4&&j===7)type='steam';if(i>=3&&j===11)type='battery';this.rows[y][x]={type,open:j===0}});
  this.help=i>=4?'采矿与遗物双配额 · 蒸汽格热量剧增 · 断层不可挖':i>=3?'采矿和遗物均达标 · 断层不可挖 · 返井结算':i>=2?'寻找遗物和矿砂 · 两个目标都需要达标后回井':'相邻格才可移动 · 冰晶降温，能量石补电 · 回井结算';
 }
 at(x,y){return x>=0&&x<MN&&y>=0&&y<MN?this.rows[y][x]:null}
 home(){return this.player[0]===3&&this.player[1]===0}
 move(x,y){let p=this.player,t=this.at(x,y);if(!t||Math.abs(x-p[0])+Math.abs(y-p[1])!==1)return;let data=ORE[t.type],cost=t.open?1:data.cost;if(t.type==='wall'){this.feedback('断层不可钻穿');return}if(this.energy<cost){this.feedback('剩余能源不足','hit');return}
  this.energy-=cost;this.moves++;this.player=[x,y];this.cursor=[x,y];
  if(!t.open){t.open=true;this.dug++;this.heat=clamp(this.heat+data.heat+(this.diff===2&&data.heat>0?2:0),0,100);this.ore+=data.ore;if(t.type==='relic')this.relics++;if(t.type==='battery')this.energy=Math.min(this.max,this.energy+13);
   if(data.ore){this.burst(MX+x*MS+MS/2,MY+y*MS+MS/2,data.col);this.feedback('开采 '+data.ore+' 单位星砂','collect')}else this.api.sfx?.('move');
  }else this.heat=Math.max(0,this.heat-2);
  if(this.heat>=100){this.finish(false,this.ore/this.need,0,this.results(),'钻头过热 · 未能安全返回');return}
  if(this.home()&&this.ore>=this.need&&this.relics>=this.relicNeed){this.finish(true,1,this.energy*5+this.ore*18+Math.max(0,80-this.heat)*2,this.results());return}
  if(this.energy<=0||!this.hasEnergyMove())this.finish(false,this.ore/this.need,0,this.results(),'电量耗尽 · 无法返回升降井')
 }
 hasEnergyMove(){let [x,y]=this.player;return [[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{let t=this.at(x+a,y+b);return t&&(t.open?1:ORE[t.type].cost)<=this.energy})}
 results(){return [['矿石',this.ore+'/'+this.need],['能源',this.energy],['遗物',this.relics+'/'+this.relicNeed],['开采',this.dug+' 格'],['移动',this.moves+' 次']]}
 controls(){return btn('vent','冷却 -24℃',false,this.energy<3||this.heat===0)+btn('withdraw','返井结算',true,!this.home()||this.ore===0)}
 command(a){if(a==='vent'&&this.energy>=3&&this.heat>0){this.energy-=3;this.heat=Math.max(0,this.heat-24);this.feedback('主动冷却完成','bank');if(!this.hasEnergyMove())this.finish(false,this.ore/this.need,0,this.results(),'冷却后能源不足')}if(a==='withdraw'&&this.home()&&this.ore>0)this.finish(this.ore>=this.need&&this.relics>=this.relicNeed,this.ore/this.need,this.energy*5+this.ore*18,this.results(),'安全撤离 · 尚未完成采集配额')}
 touch(t,x,y){if(t==='down')this.move(Math.floor((x-MX)/MS),Math.floor((y-MY)/MS))}
 input(k,d){if(!d)return;let m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[k];if(m)this.move(this.player[0]+m[0],this.player[1]+m[1]);else if(k===' ')this.command('vent');else if(k==='Enter')this.command('withdraw')}
 stats(){return [stat('矿石',this.ore+'/'+this.need,this.ore/this.need,'#f8c385'),stat('能源',this.energy+'/'+this.max,this.energy/this.max,'#b6efab'),stat('热量',this.heat+'℃',this.heat/100,'#ff937b'),this.relicNeed?stat('遗物',this.relics+'/'+this.relicNeed):stat('挖掘',this.dug)]}
 paint(c){
  txt(c,'矿层剖面',25,100,16,this.accent);txt(c,this.relicNeed?'遗物 '+this.relics+'/'+this.relicNeed+' · ↑ 返井':'↑ 返井',454,100,14,'#b6f2d2','right');
  for(let y=0;y<MN;y++)for(let x=0;x<MN;x++){let t=this.rows[y][x],px=MX+x*MS,py=MY+y*MS,data=ORE[t.type],near=Math.abs(x-this.player[0])+Math.abs(y-this.player[1])===1;
   rect(c,px+2,py+2,54,54,9,t.open?'#173b42':data.col+'23',near?'#f7e6bc':t.open?'#408478':'#7c8caa55',near?2:1);
   if(x===3&&y===0){txt(c,'井',px+29,py+24,22,'#b2fada','center');txt(c,'升降井',px+29,py+44,10,'#b6dacf','center')}
   else if(!t.open){txt(c,data.icon,px+29,py+21,25,data.col,'center');txt(c,data.ore?'矿 '+data.ore:data.name,px+29,py+42,11,'#d4dce7','center')}
   else {dot(c,px+29,py+29,3,'#79abaf')}
   if(x===this.player[0]&&y===this.player[1]){dot(c,px+29,py+29,21,'#1c2f40','#ffe5a8',3);if(!this.sprite(c,'rover',px+29,py+29,40,45)){poly(c,[[px+29,py+12],[px+45,py+37],[px+13,py+37]],'#ffd585','#fff1be');dot(c,px+29,py+27,6,'#4c7292')}}
  }
  rect(c,17,544,446,53,12,'#101e2bdc','#81939e44');txt(c,'热量',28,560,13,'#fdab94');bar(c,79,555,365,10,this.heat/100,this.heat>=75?'#ff786b':'#f5bb88');txt(c,'能源',28,583,13,'#b6e9ac');bar(c,79,578,365,10,this.energy/this.max,'#a2e8ba');
 }
}
// Parameters: initial coral, fish, water, algae; targets; maximum tides; pollution pressure.
const CORAL=[
 [25,22,58,37,54,32,69,45,6,2],
 [24,21,49,64,55,35,68,38,8,3],
 [16,27,67,38,68,40,72,36,8,2],
 [29,20,46,46,65,44,73,40,10,5],
 [22,16,48,68,72,49,74,33,10,4],
 [17,13,44,70,78,53,78,30,12,5]
];
const OPS=[['clean','清藻','#9ddfb7','✧'],['plant','种珊瑚','#ffadbb','❋'],['fish','引鱼','#a7dfff','◈'],['filter','净水','#b4d1ff','≋']];
function ecosystemStep(v,pressure,mode,season){
 let {coral,fish,water,algae}=v;const stress=pressure+(mode===2?1:mode===0?-1:0)+(season%4===3?2:0);
 // Fish graze algae, algae compete with coral; coral shelters fish and produces healthier water.
 let A=algae+7-Math.floor(fish/10)-Math.floor(water/30)+Math.max(0,stress-2);
 let W=water+Math.floor(coral/12)-Math.floor(algae/17)-stress;
 let C=coral+(water>=55?3:-4)+(algae<=38?3:algae>=65?-5:0);
 let F=fish+(water>=60&&coral>=40?4:water<38?-5:0)-(algae<9?1:0);
 return {coral:clamp(C,0,100),fish:clamp(F,0,100),water:clamp(W,0,100),algae:clamp(A,0,100)}
}
function applyEco(v,op){let n={...v};if(op==='clean'){n.algae-=25;n.water+=4}else if(op==='plant'){n.coral+=14;n.water-=3}else if(op==='fish'){n.fish+=13;n.algae-=6}else if(op==='filter'){n.water+=19;n.algae-=3}for(let k of Object.keys(n))n[k]=clamp(n[k],0,100);return n}
class Coral extends Game{
 constructor(api){super(api,'coral');this.loadSprites('fish-leaf','fish-silver','fish-fire');this.boot()}
 setup(i){let [coral,fish,water,algae,c,f,w,a,max,p]=CORAL[i];this.v={coral,fish,water,algae};this.target={coral:c,fish:f,water:w,algae:a};this.limit=max+(this.diff===0?2:0);this.pressure=p;this.tide=0;this.apmax=this.diff===0?4:3;this.ap=this.apmax;this.steady=0;this.actions=0;this.usedOps={};this.storms=i>=2;this.saturation=i>=3;this.preparation=i>=3;this.events=i>=2?Array.from({length:this.limit},(_,j)=>['平潮','浑潮','热潮','藻潮'][(j*(i>=4?3:1)+i)%4]):[];this.help='每潮分配行动点；推进后生态自然变化 · 连续两潮达标即通关';if(this.storms)this.help='看下潮预报，提前维持生态'+(this.saturation?' · 同潮重复收益减半':'')+' · 风险潮需应急罩 · 连续两潮达标'}
 nextEvent(t=this.tide+1){return this.events[t-1]||'平潮'}
 needShield(t=this.tide+1){let event=this.nextEvent(t);return this.preparation&&(this.level>=4?event!=='平潮':event==='热潮')}
 safeTide(used=this.usedOps,t=this.tide+1){return !this.needShield(t)||!!used.shield}
 predict(v=this.v,t=this.tide+1,used=this.usedOps){let n=ecosystemStep(v,this.pressure,this.diff,t);if(!used.shield)switch(this.nextEvent(t)){case '浑潮':n.water-=8;break;case '热潮':n.coral-=6;n.water-=3;break;case '藻潮':n.algae+=10;break}for(let k in n)n[k]=clamp(n[k],0,100);return n}
 operation(v,op,used=this.usedOps){if(op==='shield')return {...v};let n=applyEco(v,op);if(this.saturation&&(used[op]||0)>=1){for(let k in n)n[k]=Math.round((v[k]+n[k])/2)}return n}
 good(v=this.v){return v.coral>=this.target.coral&&v.fish>=this.target.fish&&v.water>=this.target.water&&v.algae<=this.target.algae}
 progress(){return (Math.min(1,this.v.coral/this.target.coral)+Math.min(1,this.v.fish/this.target.fish)+Math.min(1,this.v.water/this.target.water)+Math.min(1,(100-this.v.algae)/(100-this.target.algae)))/4}
 controls(){return OPS.map(([id,name])=>btn(id,name,false,this.ap===0)).join('')+(this.preparation?btn('shield',this.usedOps.shield?'已布应急罩':'应急罩',!!this.usedOps.shield,!this.ap||!!this.usedOps.shield):'')+btn('tide','推进潮汐',true)}
 command(op){if(op==='shield'&&this.preparation&&this.ap>0&&!this.usedOps.shield){this.ap--;this.actions++;this.usedOps.shield=1;this.feedback('应急罩已部署 · 将抵御下一潮天气','bank');return}if(op==='tide'){this.tide++;let safe=this.safeTide(this.usedOps,this.tide);this.v=this.predict(this.v,this.tide);this.ap=this.apmax;this.usedOps={};this.steady=this.good()&&safe?this.steady+1:0;this.feedback(!safe?'风险潮未防护 · 连续稳定中断':this.good()?'生态达标 · '+this.steady+'/2 潮':'潮汐 '+this.tide+' · 生态已更新','bank');
   if(this.steady>=2)this.finish(true,1,(this.limit-this.tide)*50+this.v.coral*2+this.v.fish+this.v.water*2+(100-this.v.algae),this.results());
   else if(this.tide>=this.limit||this.v.coral===0&&this.v.water===0)this.finish(false,this.progress(),0,this.results(),'潮汐结束 · 生态尚未连续两潮达标');return}
  if(this.ap>0&&OPS.some(x=>x[0]===op)){this.v=this.operation(this.v,op);this.usedOps[op]=(this.usedOps[op]||0)+1;this.ap--;this.actions++;this.feedback(OPS.find(x=>x[0]===op)[1]+' · 剩余 '+this.ap+' 行动点','collect')}
 }
 results(){return [['珊瑚',this.v.coral],['鱼群',this.v.fish],['水质',this.v.water],['藻类',this.v.algae],['潮汐',this.tide+'/'+this.limit]]}
 stats(){return[stat('珊瑚',this.v.coral+'/'+this.target.coral,this.v.coral/100,'#ffb5c3'),stat('水质',this.v.water+'/'+this.target.water,this.v.water/100,'#96dcff'),stat('潮汐',this.tide+'/'+this.limit,this.tide/this.limit,this.accent),stat('行动',this.ap+'/'+this.apmax)]}
 input(k,d){if(!d)return;if(/^[1-4]$/.test(k))this.command(OPS[Number(k)-1][0]);else if(k==='5')this.command('shield');else if(k==='Enter'||k===' ')this.command('tide')}
 touch(t,x,y){if(t!=='down')return;if(y>=476&&y<=533&&x>=18&&x<462)this.command(OPS[Math.floor((x-18)/111)][0]);else if(y>=544&&y<=598)this.command('tide')}
 paint(c){
  rect(c,15,88,450,274,17,'#0c3040dd','#9bdcf477');
  // Animated fish and branching coral provide visual feedback proportional to the ecosystem meters.
  c.save();c.beginPath();c.rect(17,90,446,269);c.clip();
  const grad=c.createLinearGradient(0,91,0,360);grad.addColorStop(0,this.v.water>60?'#205871':'#405d5c');grad.addColorStop(1,'#102a3a');c.fillStyle=grad;c.fillRect(17,90,446,269);cover(c,this.scene,.70);
  for(let j=0;j<12;j++){let x=(j*73+Math.sin(this.time*.32+j)*20)%446+17;line(c,x,91,x+34,355,'#e5ffd20b',6)}
  for(let j=0;j<Math.ceil(this.v.algae/7);j++){let x=18+(j*37)%444,h=24+(j*13)%37;for(let k=0;k<3;k++)line(c,x+k*5,353,x+Math.sin(this.time+j+k)*11,353-h,'#75b48c90',4)}
  for(let j=0;j<Math.ceil(this.v.coral/8);j++){let x=37+(j*79)%405,y=354,h=30+(j*29)%84,col=['#ed9ab1','#ffd298','#bbacff'][j%3];line(c,x,y,x,y-h,col,7);for(let k=0;k<3;k++){let yy=y-h*(.4+k*.2);line(c,x,yy,x+(k%2?-1:1)*(16+k*4),yy-18,col,5);dot(c,x+(k%2?-1:1)*(16+k*4),yy-18,4,col)}dot(c,x,y-h,5,col)}
  for(let j=0;j<Math.ceil(this.v.fish/8);j++){let x=20+((j*79+this.time*(13+j%3*5))%444),y=143+(j*41)%138+Math.sin(this.time*1.6+j)*11;let col=['#ffce8f','#9ce9fd','#b9f0c7'][j%3];c.save();c.translate(x,y);if(this.sprite(c,['fish-leaf','fish-silver','fish-fire'][j%3],0,0,40,27)){c.restore();continue}c.beginPath();c.ellipse(0,0,13,6,0,0,Math.PI*2);c.fillStyle=col;c.fill();poly(c,[[-9,0],[-19,-7],[-19,7]],col);dot(c,7,-1,1.7,'#203647');c.restore()}
  c.restore();rect(c,23,98,170,29,9,'#091d2cbe');txt(c,this.good()?'生态达标 · '+this.steady+'/2 潮':'珊瑚避风湾',33,113,13,this.accent);if(this.storms){rect(c,215,98,240,29,9,'#091d2cbe');txt(c,'下潮：'+this.nextEvent()+(this.needShield()?(this.usedOps.shield?' · 已防护':' · 需防护'):''),444,113,13,'#ffe0af','right')}
  let vals=[['珊瑚','coral','#ffb6c7'],['鱼群','fish','#9bdefc'],['水质','water','#a4ecc9'],['藻类','algae','#dfce91']];
  vals.forEach(([l,k,col],i)=>{let x=20+(i%2)*224,y=373+Math.floor(i/2)*48;rect(c,x,y,216,42,10,'#152a3a','#64859944');let ok=k==='algae'?this.v[k]<=this.target[k]:this.v[k]>=this.target[k];txt(c,l,x+10,y+12,13,col);txt(c,this.v[k]+(k==='algae'?' ≤ ':' ≥ ')+this.target[k]+(ok?'  ✓':''),x+205,y+12,12,ok?'#a9f5c2':'#c3d2df','right');bar(c,x+10,y+27,196,6,this.v[k]/100,col)});
  OPS.forEach(([id,name,col,icon],i)=>{let x=18+i*111;rect(c,x+3,476,105,57,10,this.ap?'#263d4a':'#15252d',this.ap?col+'aa':'#43575a');glyph(c,i===0?3:i===1?4:i===2?0:1,x+55,492,10,col);txt(c,(i+1)+' '+name+(this.saturation&&this.usedOps[id]?' ½':''),x+55,517,12,'#e0edf3','center')});
  rect(c,18,544,444,54,12,this.accent);txt(c,'推进潮汐 · '+this.ap+' 行动点剩余',240,571,18,'#17353f','center',800);
 }
}
const ad=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
const AROCK=[[],[[0,0],[1,-1]],[[0,0],[-1,1],[1,0]],[[0,-1],[0,0],[0,1],[1,-2],[-1,2]],[[0,0],[1,-1],[-1,1],[2,-2],[-2,2],[1,1],[-1,-1]],[[0,-2],[0,0],[0,2],[2,-1],[-2,1],[1,1],[-1,-1],[1,-2],[-1,2]]];
class Amber extends Game{
 constructor(api){super(api,'amber');this.loadSprites('gold','violet');this.boot()}
 setup(i){this.radius=i<2?3:4;this.roundLimit=[12,13,14,15,16,17][i];this.round=0;this.turn=1;this.selected=-1;this.cursor=0;this.aiTime=0;this.cells=[];
  let rocks=AROCK[i];for(let q=-this.radius;q<=this.radius;q++)for(let r=-this.radius;r<=this.radius;r++)if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=this.radius){let horn=rocks.some(([a,b])=>a===q&&b===r),sz=this.radius===3?32:27;this.cells.push({q,r,x:240+Math.sqrt(3)*sz*(q+r*.5),y:340+sz*1.5*r,rock:horn})}
  this.board=this.cells.map(({q,r,rock})=>rock?-1:q===-this.radius&&r===0||q===0&&r===-this.radius||q===-this.radius&&r===this.radius||this.diff===0&&q===-this.radius+1&&r===0?1:q===this.radius&&r===0||q===0&&r===this.radius?2:0);
  this.cursor=this.board.indexOf(1);this.passes=0;let towerPlans=[[],[],[[0,1]],[[0,-2],[0,2]],[[0,-2],[2,0],[-2,2]],[[0,-1],[0,1],[2,0],[-2,0]]];this.towers=new Set(towerPlans[i].map(([q,r])=>this.cells.findIndex(c=>c.q===q&&c.r===r&&!c.rock)).filter(j=>j>=0));this.towerWeight=i>=4?4:3;this.help=this.towers.size?'王印塔每座额外 '+this.towerWeight+' 分 · 控制塔位及周边，按总领地分获胜':'相邻落地复制 · 隔一格跃迁 · 转化着陆点周围敌棋';
 }
 legal(board=this.board,who=1){let moves=[];for(let a=0;a<board.length;a++)if(board[a]===who)for(let b=0;b<board.length;b++)if(board[b]===0){let d=ad(this.cells[a],this.cells[b]);if(d===1||d===2)moves.push({a,b,d})}return moves}
 playBoard(board,m,who){let n=board.slice();if(m.d===2)n[m.a]=0;n[m.b]=who;for(let i=0;i<n.length;i++)if(n[i]===3-who&&ad(this.cells[i],this.cells[m.b])===1)n[i]=who;return n}
 tally(b=this.board){return [b.filter(v=>v===1).length,b.filter(v=>v===2).length]}
 points(b=this.board){let score=this.tally(b);for(let i of this.towers){let v=b[i];if(v===1||v===2)score[v-1]+=this.towerWeight}return score}
 val(b,who){let [a,o]=this.points(b);let score=who===1?a-o:o-a;let mob=this.legal(b,who).length-this.legal(b,3-who).length;return score*6+mob*.025}
 choose(who,level=this.diff){let candidates=this.legal(this.board,who).map(m=>({m,board:this.playBoard(this.board,m,who)}));if(!candidates.length)return null;
  for(let a of candidates)a.v=this.val(a.board,who)+(level===0?this.random()*12:level===1?this.random()*3:0);
  candidates.sort((a,b)=>b.v-a.v);
  if(level===2){let top=candidates.slice(0,10);for(let a of top){let worst=a.v;for(let m of this.legal(a.board,3-who))worst=Math.min(worst,this.val(this.playBoard(a.board,m,3-who),who));a.v=who===2?worst*.40+a.v*.60:worst*.80+a.v*.20}top.sort((a,b)=>b.v-a.v);return top[0].m}return candidates[0].m
 }
 check(){let [a,b]=this.points(),full=!this.board.includes(0);if(a===0||b===0||full||this.round>=this.roundLimit||this.passes>=2){this.finish(a>b,a/(Math.max(1,a+b)),0+Math.max(0,a-b)*16+a*10,[['我方领地分',a],['守塔灵领地分',b],['轮次',this.round]],a===b?'双方平局 · 再试一次':'守塔灵占据更多领地');return true}return false}
 move(a,b){if(this.turn!==1||this.done)return;let m=this.legal(this.board,1).find(v=>v.a===a&&v.b===b);if(!m)return;this.board=this.playBoard(this.board,m,1);this.selected=-1;this.passes=0;this.burst(this.cells[b].x,this.cells[b].y,this.accent,9);this.api.sfx?.('collect');if(!this.check()){this.turn=2;this.aiTime=.4}}
 pass(){if(this.turn!==1||this.legal(this.board,1).length)return;this.passes++;this.turn=2;this.aiTime=.35;this.feedback('无合法落点 · 跳过本回合')}
 tick(dt){if(this.turn===1){if(!this.legal(this.board,1).length)this.pass();return}this.aiTime-=dt;if(this.aiTime>0)return;let m=this.choose(2);if(m){this.board=this.playBoard(this.board,m,2);this.passes=0;this.burst(this.cells[m.b].x,this.cells[m.b].y,'#c2b4fa',8);this.api.sfx?.('move')}else this.passes++;this.round++;this.turn=1;this.selected=-1;if(!this.check())this.feedback(m?'守塔灵已落子 · 轮到你':'守塔灵无棋可走')}
 select(i){if(this.turn!==1||i<0)return;this.cursor=i;if(this.board[i]===1){this.selected=i;this.api.sfx?.('move')}else if(this.selected>=0&&this.board[i]===0)this.move(this.selected,i)}
 input(k,d){if(!d)return;let a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];if(a){let p=this.cells[this.cursor];let i=this.cells.findIndex(z=>z.q===p.q+a[0]&&z.r===p.r+a[1]);if(i>=0)this.cursor=i}else if(k==='Enter'||k===' ')this.select(this.cursor);else if(k==='Backspace')this.selected=-1}
 controls(){return btn('cancel','取消选中',false,this.selected<0)+btn('choose','选中 / 落子',true,this.turn!==1)+btn('pass','跳过',false,this.turn!==1||this.legal(this.board,1).length>0)}
 command(a){if(a==='cancel')this.selected=-1;if(a==='choose')this.select(this.cursor);if(a==='pass')this.pass()}
 touch(t,x,y){if(t!=='down')return;let nearest=-1,d=30;this.cells.forEach((p,i)=>{let l=Math.hypot(x-p.x,y-p.y);if(l<d){d=l;nearest=i}});this.select(nearest)}
 stats(){let [a,b]=this.points();return [stat('我方',a,a/Math.max(1,a+b),'#ffcc87'),stat('守塔',b,b/Math.max(1,a+b),'#c3b3ff'),stat('轮次',this.round+'/'+this.roundLimit,this.round/this.roundLimit,this.accent),stat('回合',this.turn===1?'我方':'对手')]}
 paint(c){
  rect(c,14,88,452,508,19,'#14243ab9','#8c789c66');let [a,b]=this.points();glyph(c,3,37,112,9,'#ffd58a');txt(c,a,54,112,19,'#ffd58a');txt(c,this.turn===1?'你的回合':'守塔灵思考中…',240,112,15,this.turn===1?'#fff0ba':'#d4c7ff','center');glyph(c,0,441,112,9,'#c5b3ff');txt(c,b,425,112,19,'#c5b3ff','right');
  const size=this.radius===3?30:25,moves=this.selected>=0?new Map(this.legal(this.board,1).filter(m=>m.a===this.selected).map(m=>[m.b,m])):new Map();
  this.cells.forEach((p,i)=>{let v=this.board[i],col=v===1?'#ffd58f':v===2?'#bcb0f4':v===-1?'#5b677a':'#58738b',m=moves.get(i);hex(c,p.x,p.y,size,m?'#37544d':v===-1?'#3b4358':'#25364c',i===this.selected?'#fff8be':i===this.cursor?'#e2e9e9':m?'#a6e6c0':col+'88',i===this.selected||m?2.5:1);if(this.towers.has(i)){dot(c,p.x,p.y,size*.83,null,'#ffdc83',2);txt(c,'+'+this.towerWeight,p.x,p.y-size*.55,10,'#ffdc83','center')}
   if(v===1||v===2){dot(c,p.x,p.y,size*.56,col+'33',col,2);if(!this.sprite(c,v===1?'gold':'violet',p.x,p.y,size*1.35,size*1.35))glyph(c,v===1?3:0,p.x,p.y,11,col)}else if(v===-1){poly(c,[[p.x-9,p.y+7],[p.x-5,p.y-9],[p.x+11,p.y-7],[p.x+9,p.y+9]],'#667589','#8c9bad');}else if(m){txt(c,m.d===1?'+':'↗',p.x,p.y,22,'#a6e6c0','center')}
  });
  bar(c,28,554,424,11,a/Math.max(1,a+b),'#fbd188','#b5a2e8');txt(c,this.towers.size?'金环：王印塔 · 额外 '+this.towerWeight+' 分':'金色：我方      紫色：守塔灵',240,580,14,'#d0dbe8','center');
 }
}
Object.assign(g.ArcadeNew,{mine:Mine,coral:Coral,amber:Amber});
g.FrontierStrategy={MROUTE,MNEED,CORAL,OPS,ecosystemStep,applyEco,ad};
})(typeof window==='undefined'?globalThis:window);

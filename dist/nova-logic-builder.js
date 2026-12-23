(function(g){
'use strict';
const W=480,H=680,TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const MODE=a=>['casual','normal','expert'].includes(a.difficulty)?a.difficulty:'normal';
const STAGE=a=>a.scenario&&Number.isInteger(+a.scenario.stage)?clamp(+a.scenario.stage,1,6):0;
function rand(seed){let x=(seed>>>0)||139;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function box(c,x,y,w,h,r=8,fill='#172b38',stroke='',lw=1){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function txt(c,t,x,y,z=14,col='#e4edf0',align='left',bold=false){c.font=(bold?'700':'500')+' '+z+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(String(t),x,y)}
function circ(c,x,y,r,col,stroke=''){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();if(stroke){c.lineWidth=1.5;c.strokeStyle=stroke;c.stroke()}}
function line(c,x,y,x2,y2,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
function diamond(c,x,y,r,col,stroke){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke()}}
function art(k){if(typeof Image==='undefined')return null;let im=new Image();im.src=g.ARCADE_IMAGES&&g.ARCADE_IMAGES[k]||k+'.webp';return im}
function back(c,im,a,b,opacity=.13){let grad=c.createLinearGradient(0,0,460,680);grad.addColorStop(0,a);grad.addColorStop(1,b);c.fillStyle=grad;c.fillRect(0,0,W,H);if(im&&im.complete&&im.naturalWidth){let s=Math.max(W/im.naturalWidth,H/im.naturalHeight);c.save();c.globalAlpha=opacity;c.drawImage(im,(W-s*im.naturalWidth)/2,(H-s*im.naturalHeight)/2,s*im.naturalWidth,s*im.naturalHeight);c.restore()}}
const btn=(a,t,ok=true,on=false)=>'<button class="ctrl'+(on?' selected':'')+'" data-action="'+a+'" '+(ok?'':'disabled')+' style="min-width:0;padding:9px 4px;font-size:12px;flex:1">'+t+'</button>';
const baseCols=['#7ac9d8','#e7b26d','#d5a4e4','#92d2ab'],stationNames=['青','橙','紫','绿'];
const copy=o=>JSON.parse(JSON.stringify(o));
// Each level has a layered railway network. Each locomotive must reach its designated
// station in queue order; later ones must pass a designated signal tower and platform window.
// A turnout changes which actual outgoing rail is connected, signals stop cars.
const RAIL=[
 {name:'晨星始发',desc:'三座色彩月台 · 熟悉道岔',lanes:3,cols:5,num:3,base:8,gates:0,check:0,blocks:.09,goal:600},
 {name:'双站会车',desc:'四班联运 · 不能抢占同一格',lanes:3,cols:6,num:4,base:10,gates:0,check:1,blocks:.16,goal:820},
 {name:'月港换线',desc:'四条轨道 · 星塔检查点',lanes:4,cols:6,num:5,base:11,gates:1,check:2,blocks:.19,goal:1020},
 {name:'风雪闭塞',desc:'封闭侧轨 · 首班双塔验证',lanes:4,cols:6,num:5,base:12,gates:3,check:3,dual:1,stops:0,blocks:.22,goal:1020},
 {name:'星门调车',desc:'六班远征 · 双塔及停车检验',lanes:4,cols:7,num:6,base:17,gates:4,check:4,dual:3,stops:2,blocks:.24,goal:1240},
 {name:'银河总调度',desc:'七班列车 · 双塔、停靠及时窗',lanes:4,cols:7,num:7,base:19,gates:5,check:5,dual:5,stops:3,blocks:.26,goal:1440}
];
function choose(a,r){return a[Math.floor(r()*a.length)]}
function railMap(spec,seed){
 let r=rand(seed),{lanes:L,cols:C,num:N}=spec,B=C-1;
 const trains=[],mandatory=Array.from({length:B},()=>Array.from({length:L},()=>new Set()));
 for(let j=0;j<N;j++){
  let start=j%L,plan=[start];for(let c=1;c<C;c++){let candidates=[plan[c-1]-1,plan[c-1],plan[c-1]+1].filter(v=>v>=0&&v<L);let v=choose(candidates,r);if(c===C-1&&v===start&&candidates.length>1)v=choose(candidates.filter(x=>x!==v),r);plan.push(v);}
  if(j===0&&plan[B]===start){let n=clamp(start+1,0,L-1);plan[B]=Math.abs(n-plan[B-1])<=1?n:plan[B]}
  for(let c=0;c<B;c++)mandatory[c][plan[c]].add(plan[c+1]);
  let via=j<spec.check?{col:Math.min(B-1,2+j%Math.max(1,B-2)),lane:0,hold:false}:null;
  if(via)via.lane=plan[via.col];
  let checkpoints=via?[via]:[];
  if(j<(spec.dual||0)){
    let col=via.col<B-1?via.col+1:via.col-1;checkpoints.push({col,lane:plan[col],hold:false});checkpoints.sort((a,b)=>a.col-b.col);
    if(j<(spec.stops||0))checkpoints.at(-1).hold=true;
  }
  // Alternating heterogeneous odd/even platform windows, rather than all
  // gated trains accidentally using the same parity.
  let gate=j<spec.gates?((B+j+Math.floor(j/2))%2):null;
  trains.push({id:j,src:start,dest:plan[B],via:checkpoints[0]||null,checkpoints,gate,plan});
 }
 let edges=Array.from({length:B},(_,c)=>Array.from({length:L},(_,l)=>{
  let cand=[l-1,l,l+1].filter(v=>v>=0&&v<L),out=cand.filter(v=>mandatory[c][l].has(v)||v===l||r()>spec.blocks);
  if(!out.length)out=[l];return out;
 }));
 let switches=edges.map(col=>col.map(out=>Math.floor(r()*out.length)));let t=trains[0];if(edges[0][t.src].length>1&&edges[0][t.src][switches[0][t.src]]===t.plan[1])switches[0][t.src]=(switches[0][t.src]+1)%edges[0][t.src].length;
 return {trains,edges,switches};
}
class Rail{
 constructor(api){
  this.api=api;this.mode=MODE(api);this.scenario=STAGE(api);this.bg=art('rail');this.seed=(Math.random()*4294967295)>>>0;this.r=rand(this.seed);this.stage=this.scenario||1;this.total=0;this.completed=0;this.state=this.scenario?'play':'choose';this.ended=false;this.clock=0;this.note='';
  this.begin(this.stage);if(!this.scenario)this.state='choose';
 }
 begin(i){
  this.stage=clamp(i,1,6);this.spec=RAIL[this.stage-1];let M=railMap(this.spec,this.scenario?2921+this.stage*873:Math.floor(this.r()*4294967295));
  this.trains=M.trains;this.edges=M.edges;this.sw=M.switches;
  this.signals=Array.from({length:this.spec.cols-1},()=>Array(this.spec.lanes).fill(true));
  this.turn=0;this.deadline=this.spec.base+({casual:4,normal:2,expert:0}[this.mode]);
  this.queued=0;this.delivered=0;this.active=[];this.incidents=0;this.safety=this.mode==='casual'?4:this.mode==='normal'?3:2;this.undoLeft=this.mode==='casual'?3:this.mode==='normal'?2:1;this.undos=0;this.history=[];
  this.tool='switch';this.preview=-1;this.cursor=[0,0];this.note=this.spec.stops?'双塔按序 · 停靠塔需红灯停车一拍':'先发车，点击道岔改变轨道，再推进一拍';this.flash=[];this.fx=0;this.state='play';this.blockRewind=false;this.api.sfx('move');
 }
 hud(){return [{label:'列车交付',value:(this.state==='choose'?0:this.delivered)+'/'+this.spec.num,color:'#8ee2bf',pct:this.delivered/this.spec.num},{label:'调度时隙',value:this.turn+'/'+this.deadline,pct:this.turn/this.deadline,color:'#ffcb8f'},{label:'远征评分',value:this.total,color:'#beadee'},{label:'安全余量',value:this.safety,color:'#96d0df'}]}
 control(){if(this.ended)return '';if(this.state==='choose')return btn('prev','‹ 地图')+btn('next','地图 ›')+btn('start','开始调度',true,true);
  if(this.state==='between')return btn('nextworld','下一站',true,true)+btn('finish','结算');
  return btn('dispatch','发车 '+(this.spec.num-this.queued),this.canDispatch(),true)+btn('tick','推进一拍',this.active.length>0||this.queued<this.spec.num,true)+btn('mode',this.tool==='signal'?'信号模式':'道岔模式',true,this.tool==='signal')+btn('undo','撤回 '+this.undoLeft,this.history.length>0&&this.undoLeft>0);
 }
 canDispatch(){if(this.state!=='play'||this.queued>=this.trains.length)return false;let t=this.trains[this.queued];return !this.active.some(a=>a.col===0&&a.lane===t.src);}
 dispatch(){if(!this.canDispatch()){this.note='入口占用，请推进后再发车';this.api.toast(this.note);return false}let t=this.trains[this.queued];this.active.push({id:t.id,col:0,lane:t.src,progress:0,pending:false,checked:!t.checkpoints.length,prevCol:0,prevLane:t.src});this.queued++;this.preview=t.id;this.note='#'+(t.id+1)+' 发车：前往'+stationNames[t.dest]+'月台'+(t.checkpoints.length?'，经 '+t.checkpoints.length+' 座星塔':'');this.api.sfx('move');return true}
 setSwitch(col,lane,dst=null){if(this.state!=='play'||col<0||col>=this.edges.length||lane<0||lane>=this.spec.lanes)return false;let opts=this.edges[col][lane];let next=dst===null?(this.sw[col][lane]+1)%opts.length:opts.indexOf(dst);if(next<0)return false;this.sw[col][lane]=next;this.note='道岔 '+(col+1)+'·'+(lane+1)+' → '+(opts[next]+1)+'号轨';this.api.sfx('turn');return true}
 signal(col,lane,v){if(this.state!=='play'||col<0||col>=this.signals.length||lane<0||lane>=this.spec.lanes)return false;this.signals[col][lane]=v===undefined?!this.signals[col][lane]:!!v;this.note='信号 '+(col+1)+'·'+(lane+1)+' '+(this.signals[col][lane]?'已放行':'停车等待');this.api.sfx('turn');return true}
 snapshot(){return {turn:this.turn,queued:this.queued,delivered:this.delivered,active:copy(this.active),sw:copy(this.sw),signals:copy(this.signals),preview:this.preview}}
 restore(s){for(let k of ['turn','queued','delivered','active','sw','signals','preview'])this[k]=copy(s[k]);this.fx=0;this.flash=[];}
 undo(){if(this.state!=='play'||!this.history.length||this.undoLeft<=0)return false;let s=this.history.pop();this.undoLeft--;this.undos++;this.restore(s);this.note='已回到上一拍，重新规划路线';this.api.sfx('move');return true}
 invalid(note,spots){this.incidents++;this.safety--;this.flash=spots;this.fx=1.15;this.note=note+'，本拍已自动回滚';this.api.sfx('hit');this.api.toast(this.note);if(this.safety<=0)this.finish(false,this.delivered*140,'安全余量用尽，调度失败');return false;}
 tick(){
  if(this.state!=='play'||this.ended)return false;let turn=this.turn+1,violation=null;let next=this.active.map(a=>{let p={...a,prevCol:a.col,prevLane:a.lane},t=this.trains[a.id],green=this.signals[a.col][a.lane];
    if(p.pending){if(green){violation=violation||['检验塔需关闭信号停车一拍',[[a.col,a.lane]]]}else{p.pending=false;p.progress++}}
    else if(green){p.col++;p.lane=this.edges[a.col][a.lane][this.sw[a.col][a.lane]];let q=t.checkpoints[p.progress];
      if(q&&p.col===q.col){if(p.lane!==q.lane)violation=violation||['列车漏过第 '+(p.progress+1)+' 座指定星塔',[[p.col,p.lane]]];else if(q.hold)p.pending=true;else p.progress++}
    }
    p.checked=p.progress===t.checkpoints.length;return p});
  if(violation)return this.invalid(...violation);
  next.sort((a,b)=>a.id-b.id);
  // Collision applies to occupied nodes and rails crossing between the same columns.
  for(let i=0;i<next.length;i++)for(let j=i+1;j<next.length;j++){
   let a=next[i],b=next[j];if(a.col===b.col&&a.lane===b.lane)return this.invalid('列车冲突：两班占用同一格',[[a.col,a.lane]]);
   if(a.prevCol===b.prevCol&&a.col===b.col&&a.col!==a.prevCol&&(a.prevLane-b.prevLane)*(a.lane-b.lane)<0)return this.invalid('列车交叉：道岔轨道冲突',[[a.prevCol,a.prevLane],[b.prevCol,b.prevLane]]);
  }
  let delivered=this.delivered,arr=[];for(let a of next){let t=this.trains[a.id];if(a.col===this.spec.cols-1){if(a.id!==delivered)return this.invalid('到站顺序错误，应先交付 #'+(delivered+1),[[a.col,a.lane]]);
   if(a.lane!==t.dest)return this.invalid('错误月台：#'+(t.id+1)+' 应到 '+stationNames[t.dest]+'站',[[a.col,a.lane]]);
   if(!a.checked||a.pending)return this.invalid('列车未完成全部星塔检验',[[a.col,a.lane]]);
   if(t.gate!==null&&turn%2!==t.gate)return this.invalid('月台时隙未开放：使用信号等待一拍',[[a.col,a.lane]]);
   arr.push(a);delivered++;
  }}
  this.history.push(this.snapshot());if(this.history.length>30)this.history.shift();
  this.turn=turn;this.active=next.filter(a=>a.col<this.spec.cols-1);this.delivered=delivered;this.flash=arr.map(a=>[a.col,a.lane]);this.fx=arr.length?1:.25;
  if(arr.length){this.preview=this.active.length?this.active[0].id:-1;this.note='安全到站 '+arr.map(a=>'#'+(a.id+1)).join('、');this.api.sfx('bank')}else this.api.sfx('move');
  if(delivered===this.spec.num){let gain=this.mapScore();this.total+=gain;this.completed++;if(this.scenario||this.completed>=6)this.finish(true,0,'调度目标全部完成');else{this.state='between';this.note='星轨通关 · '+gain+' 分';this.api.sfx('win')}return true;}
  if(this.turn>=this.deadline){this.finish(false,this.delivered*140,'调度时隙耗尽，尚有列车未到站');}
  return true;
 }
 mapScore(){return this.delivered*230+Math.max(0,this.deadline-this.turn)*25+this.safety*18+Math.max(0,3-this.undos)*15+({casual:0,normal:45,expert:90}[this.mode]);}
 finish(ok,extra=0,reason=''){if(this.ended)return;this.ended=true;this.state='ended';this.total+=extra;this.api.end(this.total,ok?'星轨通行 · 完美到站':'铁路调度 · 结算',reason,[['通关线路',this.completed+(this.scenario?'/1':'/6')],['本图到站',this.delivered+'/'+this.spec.num],['运行拍数',this.turn],['调度事件',this.incidents],['撤回次数',this.undos]],{campaignQualified:!!ok,reason:ok?'':reason});}
 action(a){if(this.ended)return;if(this.state==='choose'){if(a==='prev'||a==='next'){this.begin(1+(this.stage-1+(a==='prev'?5:1))%6);this.state='choose'}else if(a==='start'){this.begin(this.stage)}return}
  if(this.state==='between'){if(a==='nextworld')this.begin(1+this.stage%6);else if(a==='finish')this.finish(false,0,'已结束自由调度');return}
  if(a==='dispatch')this.dispatch();else if(a==='tick')this.tick();else if(a==='mode'){this.tool=this.tool==='signal'?'switch':'signal';this.note=this.tool==='signal'?'信号模式：点击节点可停止或放行':'道岔模式：点击节点循环换向';this.api.sfx('turn')}else if(a==='undo')this.undo();
 }
 geom(){return {x:42,y:215,dx:396/(this.spec.cols-1),dy:this.spec.lanes===3?88:68}}
 node(col,lane){let q=this.geom();return [q.x+q.dx*col,q.y+q.dy*lane]}
 pick(col,lane){if(col>=this.edges.length||col<0||lane<0||lane>=this.spec.lanes)return;this.cursor=[col,lane];if(this.tool==='signal')this.signal(col,lane);else this.setSwitch(col,lane);}
 pointer(type,x,y){if(type!=='down'||this.ended)return;if(this.state==='choose'){if(y>=173&&y<473){let i=Math.floor((y-173)/100)*2+(x>240?1:0);if(i>=0&&i<6){this.begin(i+1);this.state='choose'}}else if(y>=514&&y<594)this.action('start');return}
  if(this.state==='between'){if(y>470&&y<546)this.action('nextworld');return}
  if(y>=96&&y<=163){let i=Math.floor((x-18)/((444)/this.spec.num));if(i>=0&&i<this.spec.num){this.preview=this.preview===i?-1:i;this.api.sfx('move')}return}
  let p=this.geom();let col=Math.round((x-p.x)/p.dx),lane=Math.round((y-p.y)/p.dy);if(col>=0&&col<this.spec.cols-1&&lane>=0&&lane<this.spec.lanes&&Math.abs(x-this.node(col,lane)[0])<28&&Math.abs(y-this.node(col,lane)[1])<31)this.pick(col,lane);
  if(y>=540&&y<=587){if(x<130)this.action('dispatch');else if(x<246)this.action('tick');else if(x<360)this.action('mode');else this.action('undo')}
 }
 key(k,d){if(!d||this.ended)return;if(this.state==='choose'&&(k==='ArrowLeft'||k==='ArrowRight'))return this.action(k==='ArrowLeft'?'prev':'next');if(this.state==='choose'&&[' ','Enter'].includes(k))return this.action('start');if(this.state!=='play')return;
  if(k==='ArrowLeft')this.cursor[0]=Math.max(0,this.cursor[0]-1);else if(k==='ArrowRight')this.cursor[0]=Math.min(this.spec.cols-2,this.cursor[0]+1);else if(k==='ArrowUp')this.cursor[1]=Math.max(0,this.cursor[1]-1);else if(k==='ArrowDown')this.cursor[1]=Math.min(this.spec.lanes-1,this.cursor[1]+1);else if(k==='Enter')this.pick(...this.cursor);else if(k===' ')this.tick();else if(k.toLowerCase()==='d')this.dispatch();else if(k.toLowerCase()==='s')this.action('mode');else if(k.toLowerCase()==='z')this.undo();
 }
 update(dt){this.clock+=dt;this.fx=Math.max(0,this.fx-dt*2)}
 routePreview(){let t=this.trains[this.preview],a=this.active.find(v=>v.id===this.preview);if(!t||t.id<this.delivered)return {path:[],ok:false};let col=a?a.col:0,lane=a?a.lane:t.src,progress=a?a.progress:0,path=[[col,lane]],arrival=this.turn+this.spec.cols-1-col,pending=a?.pending||false;
   if(pending){arrival++;progress++}
   while(col<this.spec.cols-1){if(!this.signals[col][lane]&&!(pending&&col===a.col&&lane===a.lane))return {path,ok:false,hold:true};lane=this.edges[col][lane][this.sw[col][lane]];col++;path.push([col,lane]);let q=t.checkpoints[progress];if(q&&q.col===col&&q.lane===lane){progress++;if(q.hold)arrival++}}
   let routeOk=lane===t.dest&&progress===t.checkpoints.length,gateOk=t.gate===null||arrival%2===t.gate;return {path,ok:routeOk&&gateOk,routeOk,gateOk,arrival,pending};
 }
 draw(c){
  back(c,this.bg,'#101c2c','#0e2e3a');box(c,13,13,454,72,13,'#102331ed','#365c70');txt(c,'星轨列车站 / '+this.spec.name,25,34,21,'#e1cd9f','left',true);txt(c,this.spec.desc,25,59,13,'#b9d6de');txt(c,this.mode==='casual'?'轻松':this.mode==='expert'?'专家':'标准',449,55,13,'#f0d3aa','right');
  if(this.state==='choose'){
   box(c,14,104,452,510,16,'#101f30ef','#547785');txt(c,'选择铁路挑战',240,136,22,'#e7d4ae','center',true);txt(c,'逐章增加双塔、停车检验、会车及时窗规则',240,157,12,'#8fb4ce','center');
   for(let i=0;i<6;i++){let x=25+(i%2)*222,y=173+Math.floor(i/2)*100,z=RAIL[i];box(c,x,y,207,86,10,i===this.stage-1?'#334b55':'#1c3042',i===this.stage-1?'#dfbf86':'#365769');txt(c,'0'+(i+1)+' · '+z.name,x+10,y+19,16,'#f6e4bd','left',true);txt(c,z.num+'班 / '+z.lanes+'轨 / '+z.cols+'节',x+10,y+45,13,'#9edee2');txt(c,z.check?'检查点 '+z.check+' · 时窗 '+z.gates:'基础交通调度',x+10,y+66,11,'#b8c7da');}
   box(c,55,520,370,66,14,'#d6b97b');txt(c,'发车 · 开始'+this.spec.name,240,552,21,'#172a37','center',true);txt(c,'自由模式可连续体验六条铁路',240,607,12,'#c7c7cb','center');return;
  }
  box(c,15,93,450,75,11,'#152a3bcc','#335062');txt(c,'列车序列 · 点击查看路线',25,107,11,'#abc7d7');let cw=444/this.spec.num;
  for(let j=0;j<this.spec.num;j++){
   let t=this.trains[j],x=18+j*cw,arr=j<this.delivered,entered=j<this.queued,bg=arr?'#25483e':entered?'#27415a':'#1b2e40';
   box(c,x+2,120,cw-4,42,6,bg,this.preview===j?'#ffd89a':arr?'#76c7aa':'#406075',this.preview===j?1.8:1);
   txt(c,arr?'✓'+(j+1):'#'+(j+1)+'→'+stationNames[t.dest],x+cw/2,130,12,arr?'#9be8bd':baseCols[t.dest],'center',true);
   let extra=t.checkpoints.length===1?'塔'+(t.via.col+1)+'·'+(t.via.lane+1):t.checkpoints.length>1?'双塔'+(t.checkpoints.some(q=>q.hold)?'停':''):'直达';if(t.gate!==null)extra+=' '+(t.gate?'奇':'偶');
   txt(c,extra,x+cw/2,148,11,'#b5c9d4','center');
  }
  box(c,12,179,456,345,14,'#112633f0','#39586c',1.5);let q=this.geom(),last=this.spec.cols-1;
  for(let l=0;l<this.spec.lanes;l++){let y=q.y+l*q.dy;box(c,24,y-23,428,46,9,l%2?'#182e3b':'#162a39');txt(c,l+1,21,y-30,11,'#7796a8','center');}
  for(let col=0;col<last;col++){txt(c,col+1,this.node(col,0)[0],190,10,'#9aaec0','center');for(let l=0;l<this.spec.lanes;l++){
   let [x,y]=this.node(col,l),opts=this.edges[col][l];for(let v of opts){let [a,b]=this.node(col+1,v);line(c,x,y,a,b,'#334c5b',4);line(c,x,y,a,b,'#57717b71',1)}
   let v=opts[this.sw[col][l]],z=this.node(col+1,v);line(c,x,y,...z,this.signals[col][l]?'#799eab':'#a45454',3.4);
  }}
  let prev=this.routePreview();if(prev.path.length){for(let i=1;i<prev.path.length;i++){let a=this.node(...prev.path[i-1]),b=this.node(...prev.path[i]);line(c,...a,...b,prev.ok?'#8ee0c8bb':'#f4c580aa',5.5)}}
  for(let l=0;l<this.spec.lanes;l++){let [x,y]=this.node(last,l);box(c,x-20,y-23,42,46,8,'#203a4a',baseCols[l],2);circ(c,x,y-4,9,baseCols[l]);txt(c,stationNames[l]+'站',x,y+15,11,baseCols[l],'center',true);}
  for(let col=0;col<last;col++)for(let l=0;l<this.spec.lanes;l++){
   let [x,y]=this.node(col,l),a=this.active.find(t=>t.col===col&&t.lane===l),ok=this.signals[col][l],sel=this.cursor[0]===col&&this.cursor[1]===l;
   circ(c,x,y,sel?14:12,sel?'#334759':'#152937',sel?'#ffc976':'#658c97');let d=this.edges[col][l][this.sw[col][l]]-l;
   if(d===0){line(c,x-5,y,x+6,y,ok?'#a5d7d0':'#f09884',2);line(c,x+1,y-4,x+6,y,ok?'#a5d7d0':'#f09884',1.5);}
   else{line(c,x-5,y,x+6,y+d*7,ok?'#a5d7d0':'#f09884',2);line(c,x+1,y+d*8,x+6,y+d*7,ok?'#a5d7d0':'#f09884',2)}
   circ(c,x+11,y-13,3.7,ok?'#82e3a9':'#e87973');
   if(a){let t=this.trains[a.id];box(c,x-17,y-10,34,21,5,baseCols[t.dest],'#f5f2d7',1.3);line(c,x+6,y-7,x+6,y+8,'#2a4654',2);txt(c,a.pending?'停':a.id+1,x-5,y,12,a.pending?'#9b2b27':'#17303c','center',true);}
  }
  let t=this.trains[this.preview];if(t&&this.preview>=this.delivered){let a=this.active.find(x=>x.id===t.id);for(let [i,q] of t.checkpoints.entries()){let [x,y]=this.node(q.col,q.lane),done=a&&a.progress>i;diamond(c,x,y-24,12,done?'#8bcba6':q.hold?'#df9986':'#bfa66a','#f6dfab');txt(c,done?'✓':q.hold?'停':i+1,x,y-24,10,'#172937','center',true)}}
  if(this.fx>0){for(let [col,l] of this.flash){let [x,y]=this.node(col,l);c.save();c.globalAlpha=clamp(this.fx,0,1);circ(c,x,y,21,'#eac09460','#ffdeae');c.restore()}}
  let info=t&&this.preview>=this.delivered?'#'+(t.id+1)+' → '+stationNames[t.dest]+'站'+(t.checkpoints.length?' · '+t.checkpoints.map(q=>(q.col+1)+'·'+(q.lane+1)+(q.hold?'停':'')).join('→'):'')+(t.gate!==null?' · '+(t.gate?'奇数':'偶数')+'拍到站':'')+(prev.pending?' · 红灯停车':prev.hold?' · 等信号':prev.routeOk?' · 预计'+prev.arrival+'拍':' · 路径需调整'):'点击车票查看已连通的路线';
  txt(c,info,240,505,12,prev.ok?'#92e4bc':'#d4d9cf','center'); 
  const tools=[['发车','dispatch'],['推进一拍','tick'],[this.tool==='signal'?'信号':'道岔','mode'],['撤回 '+this.undoLeft,'undo']];for(let i=0;i<4;i++){let x=18+i*113;box(c,x,540,107,45,8,i===2&&this.tool==='signal'?'#594143':'#213d4e','#537480');txt(c,tools[i][0],x+53.5,562,15,i===2?'#f5d0a1':'#e6edf1','center',true)}
  txt(c,this.spec.stops?'金塔按序经过 · 红塔需关信号停 1 拍 · 完成显示 ✓':'青线=路径/时窗正确 · 金线=需调整 · 红灯=停车',240,600,12,'#a3bcc6','center');box(c,17,619,446,42,8,'#172e3b','#446578');txt(c,this.note,240,640,13,'#f3d6a9','center');
  if(this.state==='between'){c.fillStyle='#06131dd9';c.fillRect(0,0,W,H);box(c,44,220,392,326,18,'#183746','#d5bd83',1.7);txt(c,'✓ 调度完成',240,274,30,'#9de4bd','center',true);txt(c,this.total+' 分 · '+this.completed+'/6 条线路',240,331,18,'#e7d0a2','center');txt(c,'下一站将迎来新的列车队列',240,382,14,'#c8dce0','center');box(c,83,470,314,62,12,'#d4b97f');txt(c,'前往下一站',240,502,20,'#1c3040','center',true)}
 }
}
// Nonograms: row/column candidate masks are exhaustively generated by each run clue.
// Alternating candidate propagation proves uniqueness whenever every cell is forced.
const MOS=[
 {name:'暖灯小屋',desc:'小格图案 · 熟悉数字逻辑',n:6,goal:340,pattern:[
 '001100','011110','111111','011110','010010','011110']},
 {name:'晨露花苞',desc:'花枝图案 · 灵活标记空白',n:7,goal:470,pattern:[
 '0011100','0111110','1110111','0111110','0010100','0011100','0001000']},
 {name:'月下飞鸟',desc:'翼影轮廓 · 首次左右分区数',n:8,goal:610,pattern:[
 '00001100','00011110','00111111','11111100','01111000','00101000','01101000','01000100']},
 {name:'灯塔微光',desc:'分区数与连续段交错',n:9,goal:770,pattern:[
 '000010000','001111100','000111000','000101000','001111100','001010100','011111110','011010110','111111111']},
 {name:'星环博物',desc:'环状结构 · 上下分区数',n:10,goal:960,pattern:[
 '0000110000','0011111100','0111001110','0110110110','1101111011','1101111011','0110110110','0111001110','0011111100','0000110000']},
 {name:'梦境星图',desc:'十二格大图 · 双轴混合推理',n:12,goal:1380,pattern:[
 '000001100000','000111111000','001100000100','011000000010','110000001110','110001111100','110011111000','110011110000','011001100000','001100000000','000111111000','000001100000']}
];
function runs(a){let out=[],n=0;for(let x of a){if(x)n++;else if(n){out.push(n);n=0}}if(n)out.push(n);return out;}
function clues(a){let n=a.length;return {row:a.map(r=>runs(r)),col:Array.from({length:n},(_,i)=>runs(a.map(r=>r[i])))}}
const masksCache=new Map();
function masks(n,clue){let key=n+'/'+clue.join(','),found=masksCache.get(key);if(found)return found;
 let out=[],suffix=Array(clue.length+1).fill(0);for(let i=clue.length-1;i>=0;i--)suffix[i]=suffix[i+1]+clue[i]+(i===clue.length-1?0:1);
 function rec(i,pos,m){if(i===clue.length){out.push(m);return;}let len=clue[i],max=n-suffix[i];for(let j=pos;j<=max;j++)rec(i+1,j+len+1,m|(((1<<len)-1)<<j))}
 rec(0,0,0);masksCache.set(key,out);return out;
}

const splitMaskCache=new Map();
function splitCounts(a){let half=Math.floor(a.length/2);return [a.slice(0,half).reduce((t,v)=>t+(v?1:0),0),a.slice(half).reduce((t,v)=>t+(v?1:0),0)]}
function lineOptions(n,run,split){
 if(Array.isArray(run))return masks(n,run);
 let key=n+'/'+(split?split.join(','):'any'),found=splitMaskCache.get(key);if(found)return found;
 let out=[];for(let m=0;m<(1<<n);m++){if(!split){out.push(m);continue}let v=splitCounts(Array.from({length:n},(_,i)=>m>>i&1));if(v[0]===split[0]&&v[1]===split[1])out.push(m)}
 splitMaskCache.set(key,out);return out;
}
function lineMatches(a,h,axis,i){let run=h[axis][i],s=h[axis+'Split']?.[i];if(Array.isArray(run))return runs(a).join(',')===run.join(',');return !s||splitCounts(a).join(',')===s.join(',')}
function logicalSolve(n,h,initial=null){
 let rows=h.row.map((r,i)=>lineOptions(n,r,h.rowSplit?.[i]).slice()),cols=h.col.map((r,i)=>lineOptions(n,r,h.colSplit?.[i]).slice()),a=initial?initial.map(row=>row.slice()):Array.from({length:n},()=>Array(n).fill(-1)),changed=true,rounds=0;
 while(changed&&rounds++<n*n+1){changed=false;
  for(let axis=0;axis<2;axis++){let sets=axis?cols:rows;for(let i=0;i<n;i++){
   let prior=sets[i],next=prior.filter(m=>{for(let j=0;j<n;j++){let v=axis?a[j][i]:a[i][j];if(v>=0&&v!==(m>>j&1))return false;}return true;});
   sets[i]=next;if(!next.length)return {ok:false,solved:false,rounds};
   let all=next.reduce((s,m)=>s&m,(1<<n)-1),any=next.reduce((s,m)=>s|m,0);
   for(let j=0;j<n;j++){let v=(all>>j&1)?1:(any>>j&1)?-1:0;if(v>=0){let r=axis?j:i,k=axis?i:j;if(a[r][k]===-1){a[r][k]=v;changed=true;}else if(a[r][k]!==v)return {ok:false,solved:false,rounds};}}
  }}
 }
 return {ok:true,solved:a.every(r=>r.every(v=>v>=0)),grid:a,rounds}
}
// Exact count up to two; a second full legal arrangement is a concrete
// witness that the removed split signal contributes necessary information.
function countMosaic(n,h,limit=2){let count=0,nodes=0;function search(grid){
 if(count>=limit||nodes++>2500)return;let r=logicalSolve(n,h,grid);if(!r.ok)return;if(r.solved){count++;return}
 let y=r.grid.findIndex(row=>row.includes(-1)),x=r.grid[y].indexOf(-1);
 for(let v of [0,1]){let next=r.grid.map(a=>a.slice());next[y][x]=v;search(next);if(count>=limit)return}
 }search(null);return {count,nodes,complete:nodes<=2500||count>=limit}}
function rotate(a){return a[0].map((_,i)=>a.map(r=>r[i]).reverse())}
const baseUnique=new Map();
function transform(a,r){a=a.map(row=>row.slice());let turns=Math.floor(r()*4);for(let i=0;i<turns;i++)a=rotate(a);if(r()<.5)a=a.map(row=>row.slice().reverse());return a;}
// Split-ink clues specify the number of filled tiles in each half of a
// line, not run lengths. Advanced chapters mix both evidence types and
// the generator proves that their combination is uniquely inferable.
function hybridize(p,spec,seed,mode){
 let n=spec.n,stage=MOS.indexOf(spec),r=rand(seed^0x8867fe21),h={row:p.hints.row.map(a=>a.slice()),col:p.hints.col.map(a=>a.slice()),rowSplit:Array(n).fill(null),colSplit:Array(n).fill(null)};
 if(stage<2)return {...p,hints:h,splitCount:0,neededSplitCount:0};
 let rowTarget=[0,0,1,2,2,3][stage]+(mode==='expert'&&stage>=3?1:0),colTarget=[0,0,0,0,1,2][stage],targets={row:rowTarget,col:colTarget};
 if(mode==='casual'&&stage>=3)targets.row=Math.max(1,rowTarget-1);
 const bits=(axis,j)=>axis==='row'?p.solution[j]:p.solution.map(a=>a[j]);
 let added=[];
 // Prefer evidence whose removal stalls public logic propagation, then use
 // redundant split lines only if the stage target requires them.
 for(let axis of ['row','col']){
  let order=Array.from({length:n},(_,i)=>i).map(i=>({i,k:r()})).sort((a,b)=>a.k-b.k).map(o=>o.i),done=0;
  for(let strict of [true,false])for(let i of order){
   if(done>=targets[axis])break;if(h[axis][i]===null)continue;
   let old=h[axis][i],split=splitCounts(bits(axis,i));h[axis][i]=null;h[axis+'Split'][i]=split;
   let sol=logicalSolve(n,h);if(!sol.ok||!sol.solved){h[axis][i]=old;h[axis+'Split'][i]=null;continue}
   if(strict){h[axis+'Split'][i]=null;let without=logicalSolve(n,h);h[axis+'Split'][i]=split;if(without.solved){h[axis][i]=old;h[axis+'Split'][i]=null;continue}}
   added.push({axis,i});done++;
  }
 }
 let result=logicalSolve(n,h);if(!result.ok||!result.solved||JSON.stringify(result.grid)!==JSON.stringify(p.solution))throw Error('Invalid split-ink reconstruction');
 let needed=0;
 for(let {axis,i} of added){let split=h[axis+'Split'][i];h[axis+'Split'][i]=null;if(!logicalSolve(n,h).solved&&countMosaic(n,h,2).count===2)needed++;h[axis+'Split'][i]=split}
 return {...p,hints:h,rounds:result.rounds,splitCount:added.length,neededSplitCount:needed,splitTarget:targets.row+targets.col};
}
function genMosaic(spec,seed,free=false,mode='normal'){
 const n=spec.n,r=rand(seed),original=spec.pattern.map(s=>s.split('').map(Number)),make=a=>{let h=clues(a),sol=logicalSolve(n,h);return sol.ok&&sol.solved&&JSON.stringify(sol.grid)===JSON.stringify(a)?{solution:a,hints:h,rounds:sol.rounds}:null};
 if(!baseUnique.has(spec.name)){let p=make(original);let r0=rand(n*129301);
  for(let i=0;!p&&i<500;i++){let a=original.map(row=>row.slice()),edits=1+Math.floor(i/15)%Math.min(10,n);for(let j=0;j<edits;j++){let y=Math.floor(r0()*n),x=Math.floor(r0()*n);a[y][x]=1-a[y][x];}p=make(a)}
  if(!p){let a=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>Number(x<=y)));p=make(a)}
  if(!p)throw Error('No unique puzzle for '+spec.name);baseUnique.set(spec.name,p.solution)
 }
 let base=baseUnique.get(spec.name),stage=MOS.indexOf(spec);
 const viable=p=>p&&p.splitCount===(p.splitTarget||0)&&(stage<2||p.neededSplitCount>=(stage===5?2:1));
 const edit=(a,edits)=>{a=a.map(row=>row.slice());for(let j=0;j<edits;j++){let y=Math.floor(r()*n),x=Math.floor(r()*n);a[y][x]=1-a[y][x]}return a};
 if(!free){let p=hybridize(make(base),spec,seed,mode);if(viable(p))return p}
 // A split clue is mandatory, not decorative: accept advanced puzzles only
 // when the exact public solver finds at least two solutions without one of
 // the split statements. Try small silhouette variations before fallback.
 for(let i=0;i<180;i++){
  let edits=1+Math.floor(r()*(stage===3?Math.min(n+4,14):Math.max(2,Math.floor(n/2))))+(i>40?2:0);
  let a=edit(free?transform(base,r):base,edits),q=make(a);if(!q)continue;let p=hybridize(q,spec,(seed+i*104729)>>>0,mode);if(viable(p))return p;
 }
 if(free)return genMosaic(spec,100+stage+1,false,mode);
 throw Error('No essential hybrid clue puzzle for '+spec.name+' / '+mode);
}
class Mosaic{
 constructor(api){
  this.api=api;this.mode=MODE(api);this.scenario=STAGE(api);this.bg=art('mosaic');this.seed=(Math.random()*4294967295)>>>0;this.r=rand(this.seed);this.total=0;this.completed=0;this.stage=this.scenario||1;this.ended=false;this.clock=0;this.state='play';this.begin(this.stage);if(!this.scenario)this.state='choose';
 }
 begin(i){
  this.stage=clamp(i,1,6);this.spec=MOS[this.stage-1];this.bg=art(this.stage>=5?'scene-mosaic-cathedral':this.stage>=3?'scene-mosaic-workshop':'mosaic');this.puzzle=genMosaic(this.spec,this.api.scenario?.quickPlay?this.api.scenario.seed:this.scenario?100+this.stage:Math.floor(this.r()*4294967295),!this.scenario,this.mode);this.n=this.spec.n;this.grid=Array.from({length:this.n},()=>Array(this.n).fill(0));this.locked=Array.from({length:this.n},()=>Array(this.n).fill(false));this.cursor=[0,0];this.brush='fill';this.hints=this.mode==='casual'?5:this.mode==='expert'?2:3;this.mistakes=this.mode==='casual'?4:this.mode==='expert'?2:3;this.hintsUsed=0;this.wrong=0;this.moves=0;this.undoStack=[];this.pointerId=null;this.paintValue=0;this.state='play';this.note=this.puzzle.splitCount?'分区数为左右/上下半区填充总数（非连续段）':'填色为实心，排除为 ×；只需确定正确实心格';this.pulse=0;this.badRows=[];this.badCols=[];this.api.sfx('move');
 }
 cells(){let n=0,fill=0;for(let y=0;y<this.n;y++)for(let x=0;x<this.n;x++){if(this.grid[y][x])n++;if(this.grid[y][x]===1)fill++}return {n,fill}}
 hud(){let {n,fill}=this.cells();return [{label:'图案进度',value:fill+' 格',color:'#bce5cb',pct:n/(this.n*this.n)},{label:'拼画积分',value:this.total,color:'#cfa6e3'},{label:'提示',value:this.hints,color:'#f7cc8b'},{label:'可检错误',value:this.mistakes,color:'#8ed2e0'}]}
 control(){if(this.ended)return '';if(this.state==='choose')return btn('prev','‹ 画卷')+btn('next','画卷 ›')+btn('start','进入拼画',true,true);if(this.state==='between')return btn('nextworld','继续图集',true,true)+btn('finish','结算');
  return btn('brush',this.brush==='fill'?'填色':this.brush==='cross'?'排除 ×':'擦除',true,true)+btn('undo','撤销',this.undoStack.length>0)+btn('hint','提示 '+this.hints,this.hints>0)+btn('submit','提交图案',this.cells().fill>0,true);
 }
 snap(){this.undoStack.push(copy(this.grid));if(this.undoStack.length>70)this.undoStack.shift();}
 undo(){if(this.state!=='play'||!this.undoStack.length)return;let old=this.undoStack.pop();for(let y=0;y<this.n;y++)for(let x=0;x<this.n;x++)if(!this.locked[y][x])this.grid[y][x]=old[y][x];this.pointerId=null;this.note='已撤销上一笔';this.api.sfx('turn')}
 brushChange(){this.brush=this.brush==='fill'?'cross':this.brush==='cross'?'erase':'fill';this.note=({fill:'填色模式：点击或拖动填实',cross:'排除模式：标记不应填色的格子',erase:'擦除模式：恢复空白'})[this.brush];this.api.sfx('turn')}
 desired(y,x){let a=this.grid[y][x];return this.brush==='erase'?0:this.brush==='fill'?(a===1?0:1):(a===-1?0:-1)}
 paint(y,x,v){if(y<0||y>=this.n||x<0||x>=this.n||this.locked[y][x]||this.grid[y][x]===v)return false;this.grid[y][x]=v;this.cursor=[y,x];this.moves++;this.badRows=[];this.badCols=[];return true}
 pick(y,x){if(y<0||y>=this.n||x<0||x>=this.n||this.locked[y][x])return false;this.snap();return this.paint(y,x,this.desired(y,x));}
 hint(){if(this.state!=='play'||this.hints<=0)return;let options=[];for(let y=0;y<this.n;y++)for(let x=0;x<this.n;x++)if(!this.locked[y][x]&&((this.grid[y][x]===1)!==Boolean(this.puzzle.solution[y][x])||(!this.grid[y][x]&&this.puzzle.solution[y][x]===1)))options.push([y,x]);
  if(!options.length){this.api.toast('填色已正确，点击提交即可');return}
  // A hint guarantees an actual correction; prioritize filling a currently missing target.
  options.sort((a,b)=>this.puzzle.solution[b[0]][b[1]]-this.puzzle.solution[a[0]][a[1]]);
  let [y,x]=options[0];this.grid[y][x]=this.puzzle.solution[y][x]===1?1:-1;this.locked[y][x]=true;this.hints--;this.hintsUsed++;this.pointerId=null;this.note='已锁定 '+(y+1)+'行 '+(x+1)+'列';this.api.sfx('bank');
 }
 score(){return this.n*this.n*11+Math.max(0,this.hints)*12+this.mistakes*16+({casual:0,normal:30,expert:60}[this.mode]);}
 submit(){if(this.state!=='play'||this.ended||!this.cells().fill)return false;
  let ok=this.grid.every((r,y)=>r.every((v,x)=>(v===1)===Boolean(this.puzzle.solution[y][x])));
  if(!ok){this.mistakes--;this.wrong++;this.badRows=[];this.badCols=[];let h=this.puzzle.hints;
   for(let y=0;y<this.n;y++)if(!lineMatches(this.grid[y].map(v=>v===1),h,'row',y))this.badRows.push(y);
   for(let x=0;x<this.n;x++)if(!lineMatches(this.grid.map(q=>q[x]===1),h,'col',x))this.badCols.push(x);
   this.note='有线索尚未吻合：红色数字需要复查';this.pulse=1.8;this.api.sfx('hit');if(this.mistakes<=0)this.finish(false,'错误检验次数用尽');return false;
  }
  let gain=this.score();this.total+=gain;this.completed++;this.note='图案完整 · '+gain+' 分';this.api.sfx('win');if(this.scenario||this.completed>=6)this.finish(true,'图案已正确揭示');else this.state='between';return true;
 }
 finish(ok,reason){if(this.ended)return;this.state='ended';this.ended=true;this.api.end(this.total,ok?'梦境拼画 · 成功揭晓':'梦境拼画 · 结算',reason,[['完成图案',this.completed+(this.scenario?'/1':'/6')],['本图尺寸',this.n+'×'+this.n],['修改笔数',this.moves],['援助使用',this.hintsUsed],['错误检验',this.wrong]],{campaignQualified:!!ok,reason:ok?'':reason});}
 action(a){if(this.ended)return;if(this.state==='choose'){if(a==='prev'||a==='next'){this.begin(1+(this.stage-1+(a==='prev'?5:1))%6);this.state='choose'}else if(a==='start')this.begin(this.stage);return}
  if(this.state==='between'){if(a==='nextworld')this.begin(1+this.stage%6);else if(a==='finish')this.finish(false,'已保存本轮拼画进展');return}
  if(a==='brush')this.brushChange();else if(a==='undo')this.undo();else if(a==='hint')this.hint();else if(a==='submit')this.submit();else if(a==='fill'||a==='cross'||a==='erase'){this.brush=a;this.note=({fill:'填色模式',cross:'排除模式',erase:'擦除模式'})[a];this.api.sfx('turn');}
 }
 geom(){let step=Math.min(44,Math.floor(338/this.n)),x=121+(338-step*this.n)/2,y=216;return {step,x,y};}
 pos(x,y){let p=this.geom();return [Math.floor((y-p.y)/p.step),Math.floor((x-p.x)/p.step)]}
 pointer(type,x,y,id=0){
  if(this.ended)return;if(this.state==='choose'){if(type==='down'){if(y>=164&&y<464){let i=Math.floor((y-164)/100)*2+(x>240?1:0);if(i>=0&&i<6){this.begin(i+1);this.state='choose'}}else if(y>=518&&y<=592)this.action('start');}return;}
  if(this.state==='between'){if(type==='down'&&y>=472&&y<=544)this.action('nextworld');return;}
  if(type==='up'||type==='cancel'){if(id===this.pointerId){this.pointerId=null;this.lastCell=null;}return;}
  if(type==='down'&&y>=575&&y<621){let i=Math.floor((x-17)/90);if(i>=0&&i<5)this.action(['fill','cross','erase','hint','submit'][i]);return;}
  let [r,col]=this.pos(x,y);if(r<0||r>=this.n||col<0||col>=this.n)return;
  if(type==='down'){if(this.pointerId!==null)return;this.pointerId=id;this.lastCell=[r,col];this.paintValue=this.desired(r,col);this.snap();if(this.paint(r,col,this.paintValue))this.api.sfx('turn');}
  else if(type==='move'&&this.pointerId===id){
   // Interpolate skipped cells during a rapid touch drag (first brush value applies to full gesture).
   let [r0,c0]=this.lastCell||[r,col],steps=Math.max(Math.abs(r-r0),Math.abs(col-c0),1);
   for(let i=1;i<=steps;i++)this.paint(Math.round(r0+(r-r0)*i/steps),Math.round(c0+(col-c0)*i/steps),this.paintValue);
   this.lastCell=[r,col];
  }
 }
 key(k,d){if(!d||this.ended)return;if(this.state==='choose'&&(k==='ArrowLeft'||k==='ArrowRight'))return this.action(k==='ArrowLeft'?'prev':'next');if(this.state==='choose'&&[' ','Enter'].includes(k))return this.action('start');if(this.state!=='play')return;
  let [r,c]=this.cursor;if(k==='ArrowLeft')c--;else if(k==='ArrowRight')c++;else if(k==='ArrowUp')r--;else if(k==='ArrowDown')r++;else if(k===' ')this.pick(r,c);else if(k==='Enter')this.submit();else if(k.toLowerCase()==='x')this.action('cross');else if(k.toLowerCase()==='f')this.action('fill');else if(k.toLowerCase()==='z')this.undo();else if(k.toLowerCase()==='h')this.hint();this.cursor=[clamp(r,0,this.n-1),clamp(c,0,this.n-1)];
 }
 update(dt){this.clock+=dt;this.pulse=Math.max(0,this.pulse-dt);}
 draw(c){
  back(c,this.bg,'#251f3f','#183346',.30);box(c,13,13,454,76,13,'#252943ee','#706c95');txt(c,'梦境拼画 / '+this.spec.name,25,35,21,'#f2d7b8','left',true);txt(c,this.spec.desc,25,61,13,'#c9c8de');txt(c,this.n+'×'+this.n,448,59,17,'#b6e5d6','right',true);
  if(this.state==='choose'){
   box(c,14,102,452,523,16,'#24283fee','#7c86a0');txt(c,'选择梦境画卷',240,133,23,'#efddcc','center',true);txt(c,'自由图集每次生成逻辑唯一的不同图案',240,153,12,'#c0c8d7','center');
   for(let i=0;i<6;i++){let x=25+(i%2)*222,y=164+Math.floor(i/2)*100,z=MOS[i];box(c,x,y,207,86,10,i===this.stage-1?'#454660':'#2e354b',i===this.stage-1?'#e7c8a5':'#636d88');txt(c,'0'+(i+1)+' · '+z.name,x+10,y+24,16,'#f5e4da','left',true);txt(c,z.n+'×'+z.n+' 逻辑画布',x+10,y+51,13,'#b9e3d2');txt(c,z.desc.split(' · ')[0],x+10,y+70,12,'#c2b9dd')}
   box(c,54,518,372,68,14,'#d5abc8');txt(c,'揭开 · '+this.spec.name,240,551,22,'#30273e','center',true);txt(c,'支持拖动涂色，允许任意撤销一笔',240,606,13,'#c9c6d8','center');return;
  }
  const {step,x,y}=this.geom(),N=this.n,HN=step*N,h=this.puzzle.hints;
  box(c,15,95,450,40,10,'#2b3a52','#65738e');txt(c,'填色 = 亮色方格 · × = 确定空白',240,108,14,'#d9ebef','center',true);txt(c,this.puzzle.splitCount?'金色分区数：行左│右 / 列上│下（填色总数）':'上方列线索 / 左方行线索；连续段之间至少空一格',240,126,12,this.puzzle.splitCount?'#f0d59b':'#b7c9de','center');
  box(c,13,137,454,y+HN-137+9,13,'#26394c','#617a87');
  let numSize=this.n>10?12:this.n>8?13:15,hs=this.n>10?13:16;
  for(let r=0;r<N;r++){let sr=lineMatches(this.grid[r].map(v=>v===1),h,'row',r),bad=this.badRows.includes(r),split=h.rowSplit?.[r];let y0=y+r*step;
   if(sr)box(c,20,y0+2,x-25,step-4,4,'#3b655950');else if(bad)box(c,20,y0+2,x-25,step-4,4,'#9b5e5e40');
   if(split){box(c,x-53,y0+2,47,step-4,4,'#605335',sr?'#99dbac':bad?'#ff999b':'#dbb76e');txt(c,split.join('│'),x-29,y0+step/2,numSize,sr?'#a5efb8':bad?'#ffaaaa':'#ffe0a1','center',true)}else{let ar=h.row[r].length?h.row[r]:[0];for(let i=0;i<ar.length;i++){txt(c,ar[i],x-11-(ar.length-1-i)*hs,y0+step/2,numSize,sr?'#94dbb0':bad?'#ff999b':'#e6e7ef','center',true);}}
  }
  for(let col=0;col<N;col++){let sc=lineMatches(this.grid.map(r=>r[col]===1),h,'col',col),bad=this.badCols.includes(col),split=h.colSplit?.[col];let x0=x+col*step;
   if(sc)box(c,x0+2,140,step-4,y-143,4,'#3b655950');else if(bad)box(c,x0+2,140,step-4,y-143,4,'#9b5e5e40');
   if(split){box(c,x0+2,y-46,step-4,42,4,'#605335',sc?'#99dbac':bad?'#ff999b':'#dbb76e');txt(c,split[0],x0+step/2,y-34,numSize,'#ffe0a1','center',true);line(c,x0+5,y-23,x0+step-5,y-23,'#e1c481',1);txt(c,split[1],x0+step/2,y-13,numSize,'#ffe0a1','center',true)}else{let a=h.col[col].length?h.col[col]:[0];for(let i=0;i<a.length;i++)txt(c,a[i],x0+step/2,y-10-(a.length-1-i)*hs,numSize,sc?'#94dbb0':bad?'#ff999b':'#e6e7ef','center',true);}
  }
  for(let r=0;r<N;r++)for(let col=0;col<N;col++){
   let v=this.grid[r][col],x0=x+col*step,y0=y+r*step,locked=this.locked[r][col];box(c,x0+1.2,y0+1.2,step-2.4,step-2.4,Math.min(5,step/5),v===1?'#83c5c0':v===-1?'#344b60':'#172c3d',v===1?'#d2ece4':v===-1?'#56667e':'#4e6474');
   if(v===1){let grad=c.createLinearGradient(x0,y0,x0+step,y0+step);grad.addColorStop(0,'#c8eee0');grad.addColorStop(1,'#529aab');c.fillStyle=grad;c.fillRect(x0+4,y0+4,step-8,step-8);}
   else if(v===-1){line(c,x0+step*.29,y0+step*.29,x0+step*.71,y0+step*.71,'#8095b1',2);line(c,x0+step*.71,y0+step*.29,x0+step*.29,y0+step*.71,'#8095b1',2);}
   if(locked)diamond(c,x0+step-5,y0+5,3,'#fff0ab');
   if(this.cursor[0]===r&&this.cursor[1]===col){c.strokeStyle='#eac488';c.lineWidth=2;c.strokeRect(x0+1,y0+1,step-2,step-2);}
  }
  for(let i=5;i<N;i+=5){line(c,x+i*step,y,x+i*step,y+HN,'#9fa2b3',2.1);line(c,x,y+i*step,x+HN,y+i*step,'#9fa2b3',2.1)}
  if(this.puzzle.splitCount){let mid=Math.floor(N/2);line(c,x+mid*step,y,x+mid*step,y+HN,'#eace83',2.7);if(h.colSplit.some(Boolean))line(c,x,y+mid*step,x+HN,y+mid*step,'#eace83',2.7)}
  txt(c,'提示 '+this.hints+' · '+this.cells().fill+' 格已填色'+(this.puzzle.splitCount?' · 金线分区':' · 锐角光点为锁定格'),240,558,12,'#c4c7d9','center');
  let labels=['填色','排除 ×','擦除','提示 '+this.hints,'提交'];for(let i=0;i<5;i++){let bx=17+i*90,active=['fill','cross','erase'][i]===this.brush;box(c,bx,575,84,44,8,active?'#9ecfc6':'#39445d',active?'#e0f5e7':'#7a86a1');txt(c,labels[i],bx+42,597,14,active?'#213c49':'#e3e2f0','center',true);}
  box(c,16,632,448,34,8,'#2b3b52','#637991');txt(c,this.note,240,649,12.5,'#f0d2ba','center');
  if(this.state==='between'){
   c.fillStyle='#151a2bdd';c.fillRect(0,0,W,H);box(c,45,159,390,391,17,'#35475b','#d3b7c7',1.5);txt(c,'✓ 梦境已揭晓',240,195,25,'#a8e6c5','center',true);
   let z=Math.min(16,190/N),ox=240-N*z/2,oy=242;for(let r=0;r<N;r++)for(let col=0;col<N;col++)if(this.puzzle.solution[r][col])box(c,ox+col*z,oy+r*z,z-1,z-1,2,'#9ce1cf');
   txt(c,this.total+' 分 · 完成 '+this.completed+'/6 幅',240,450,17,'#f2d8bc','center',true);box(c,88,472,304,70,13,'#a9d7c1');txt(c,'解锁下一幅画',240,507,21,'#293c4c','center',true)
  }
 }
}
g.ArcadeNew=g.ArcadeNew||{};Object.assign(g.ArcadeNew,{rail:Rail,mosaic:Mosaic});
if(typeof module==='object')module.exports={Rail,Mosaic,RAIL,MOS,railMap,genMosaic,clues,runs,masks,logicalSolve,splitCounts,lineMatches,countMosaic};
})(typeof window==='undefined'?globalThis:window);

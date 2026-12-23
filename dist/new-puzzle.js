(function(g){
'use strict';
const W=480,H=680,clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const SCEN=api=>api&&api.scenario&&Number.isInteger(+api.scenario.stage)?clamp(+api.scenario.stage,1,6):0;
const MODE=api=>api&&['casual','normal','expert'].includes(api.difficulty)?api.difficulty:'normal';
function round(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function box(c,x,y,w,h,r,fill,stroke,sw=1.2){round(c,x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function txt(c,s,x,y,size=16,col='#e7ecf2',align='left',weight=500){c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y)}
function circle(c,x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke()}}
function line(c,x,y,x2,y2,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
function poly(c,pts,fill,stroke){c.beginPath();c.moveTo(...pts[0]);for(let p of pts.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke()}}
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rng(seed){let s=(seed>>>0)||193;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function capture(k){if(typeof Image==='undefined')return null;let im=new Image();im.src=g.ARCADE_IMAGES&&g.ARCADE_IMAGES[k]||k+'.webp';return im}
function background(c,im,a,b,opacity=.12){let gg=c.createLinearGradient(0,0,450,680);gg.addColorStop(0,a);gg.addColorStop(1,b);c.fillStyle=gg;c.fillRect(0,0,W,H);if(im&&im.complete&&im.naturalWidth){let s=Math.max(W/im.naturalWidth,H/im.naturalHeight);c.save();c.globalAlpha=opacity;c.drawImage(im,(W-s*im.naturalWidth)/2,(H-s*im.naturalHeight)/2,s*im.naturalWidth,s*im.naturalHeight);c.restore()}}
const button=(a,label,on=true,active=false)=>'<button class="ctrl'+(active?' selected':'')+'" data-action="'+a+'" '+(on?'':'disabled')+' style="min-width:0;padding:9px 7px;font-size:13px;flex:1">'+label+'</button>';
const DET_CASES=[
 {name:'码头失窃',rooms:['货棚','渔台','灯塔','渡口','船坞','瞭塔'],names:['灰狐','白鲸','夜鸦','银雀','红鲤','墨鹿'],n:4,count:1,col:'#b8e4db'},
 {name:'钟楼密信',rooms:['门厅','齿轮','钟盘','顶台','书室','礼堂'],names:['木鸮','蓝蝶','雪兔','雾猫','赤狐','银貂'],n:4,count:2,col:'#f8d598'},
 {name:'画廊幻影',rooms:['油画','雕室','藏库','镜厅','花廊','内庭'],names:['白鹭','黑猫','星雀','银鹿','青蛇','灰狐'],n:5,count:2,col:'#c4b5fc'},
 {name:'雨夜列车',rooms:['车头','餐车','花厅','卧铺','行李','尾厢'],names:['金鱼','紫蝶','蓝鸦','雪狐','灯猫','灰兔'],n:6,count:2,col:'#83caff'},
 {name:'月馆谜案',rooms:['庭院','藏书','琴房','茶室','花厅','钟阁'],names:['月兔','白鹿','星狐','灰燕','红鸟','青猫'],n:5,count:3,col:'#a4dcad'},
 {name:'沉星档案',rooms:['入口','磁台','星图','档案','密库','观台'],names:['金鸦','银狼','白鲸','蓝鹭','青鹿','紫猫'],n:6,count:3,col:'#f5cd8e'}
];
const PERMS={};
function perm(n){if(PERMS[n])return PERMS[n];let out=[],a=[];function f(mask){if(a.length===n){out.push(a.slice());return}for(let i=0;i<n;i++)if(!(mask>>i&1)){a.push(i);f(mask|1<<i);a.pop()}}f(0);return PERMS[n]=out}
// Every clue is a predicate over a permutation. Solver filtering ensures one, not merely plausible, arrangement.
function genDeduction(n,names,rooms,r,mode){
 let target=shuffle(Array.from({length:n},(_,i)=>i),r),cl=[];
 const add=(kind,text,test)=>cl.push({kind,text,test});
 for(let i=0;i<n;i++){
  let a=names[i],p=target[i];
  for(let j=0;j<n;j++)if(j!==p)add('not',a+' 不在 '+rooms[j],s=>s[i]!==j);
  for(let j=p+1;j<n;j++)add('either',a+' 在 '+rooms[p]+' 或 '+rooms[j],s=>s[i]===p||s[i]===j);
  for(let j=0;j<p;j++)add('either',a+' 在 '+rooms[j]+' 或 '+rooms[p],s=>s[i]===j||s[i]===p);
  if(p===0||p===n-1)add('edge',a+' 位于两端之一',s=>s[i]===0||s[i]===n-1);
  for(let j=i+1;j<n;j++){
   let b=names[j],q=target[j],d=q-p,ab=Math.abs(d);
   let before=d>0?i:j,after=d>0?j:i;
   add('order',names[before]+' 在 '+names[after]+' 左侧',s=>s[before]<s[after]);
   if(ab===1){add('adj',a+' 与 '+b+' 相邻',s=>Math.abs(s[i]-s[j])===1);add('offset',names[before]+' 紧挨 '+names[after]+' 的左侧',s=>s[after]-s[before]===1)}
   else{add('apart',a+' 与 '+b+' 不相邻',s=>Math.abs(s[i]-s[j])>1);add('gap',a+' 与 '+b+' 之间隔 '+(ab-1)+' 间',s=>Math.abs(s[i]-s[j])===ab)}
  }
 }
 // Prefer rich relational clues, and remove redundancies; no answer transcribed.
 let pool=shuffle(cl,r),remaining=perm(n).slice(),chosen=[];
 while(remaining.length>1){let options=[],freq={};for(let q of chosen)freq[q.kind]=(freq[q.kind]||0)+1;
  for(let q of pool){let k=0;for(let s of remaining)if(q.test(s))k++;if(k===remaining.length||!k)continue;
   let ratio=k/remaining.length;let targetRatio=mode==='casual'?.31:mode==='expert'?.62:.46;
   // Keep meaningful deductions instead of giant lists of "not in" clues.
   let score=Math.abs(ratio-targetRatio)+.065*(freq[q.kind]||0)+(q.kind==='not'?.12:0)+(q.kind==='either'?.04:0)+r()*.11;
   options.push({q,score});
  }
  if(!options.length)break;options.sort((a,b)=>a.score-b.score);
  let item=options[0].q;chosen.push(item);remaining=remaining.filter(s=>item.test(s));pool=pool.filter(q=>q!==item)
 }
 if(remaining.length!==1){for(let i=0;i<n-1&&remaining.length>1;i++){let j=target[i],q={kind:'direct',text:names[i]+' 留在 '+rooms[j],test:s=>s[i]===j};chosen.push(q);remaining=remaining.filter(q.test)}}
 for(let i=chosen.length-1;i>=0;i--){let rest=chosen.filter((_,j)=>j!==i);if(perm(n).filter(s=>rest.every(q=>q.test(s))).length===1)chosen=rest}
 chosen=shuffle(chosen,r);
 return {solution:target,clues:chosen,pool:cl,solutions:perm(n).filter(s=>chosen.every(q=>q.test(s))).length}
}

// Later investigations have a provable, non-redundant witness rule. Every witness
// group contains exactly one false statement. The reliable evidence alone must
// allow multiple assignments, and each witness group must be necessary.
function witnessStatements(n,names,rooms){
 let out=[],add=(text,test)=>out.push({text,test});
 for(let i=0;i<n;i++){
  let a=names[i];for(let j=0;j<n;j++){add(a+' 在 '+rooms[j],s=>s[i]===j);add(a+' 不在 '+rooms[j],s=>s[i]!==j)}
  add(a+' 位于两端之一',s=>s[i]===0||s[i]===n-1);add(a+' 不在两端',s=>s[i]!==0&&s[i]!==n-1);
  for(let j=0;j<n;j++)for(let k=j+1;k<n;k++){add(a+' 在 '+rooms[j]+' 或 '+rooms[k],s=>s[i]===j||s[i]===k);add(a+' 不在 '+rooms[j]+' 也不在 '+rooms[k],s=>s[i]!==j&&s[i]!==k)}
  for(let j=i+1;j<n;j++){
   let b=names[j];for(let [x,y] of [[i,j],[j,i]]){add(names[x]+' 在 '+names[y]+' 左侧',s=>s[x]<s[y]);add(names[x]+' 紧挨 '+names[y]+' 的左侧',s=>s[y]-s[x]===1)}
   add(a+' 与 '+b+' 相邻',s=>Math.abs(s[i]-s[j])===1);add(a+' 与 '+b+' 不相邻',s=>Math.abs(s[i]-s[j])>1);
   for(let d=2;d<n;d++){add(a+' 与 '+b+' 之间隔 '+(d-1)+' 间',s=>Math.abs(s[i]-s[j])===d);add(a+' 与 '+b+' 并非隔 '+(d-1)+' 间',s=>Math.abs(s[i]-s[j])!==d)}
  }
 }
 return out;
}
function witnessCase(base,n,names,rooms,r,groupSizes){
 if(!groupSizes.length)return {...base,groups:[],clues:base.clues.map(q=>({...q,group:-1}))};
 const all=perm(n),target=base.solution,sh=shuffle(base.clues,r),removed=sh.slice(0,groupSizes.length),trusted=sh.slice(groupSizes.length);
 const candidates=all.filter(s=>trusted.every(q=>q.test(s)));
 if(candidates.length<=1||removed.length!==groupSizes.length||!trusted.length)return null;
 const admit=(group,s)=>group.filter(q=>!q.test(s)).length===1;
 const enough=groups=>groups.every((_,i)=>candidates.filter(s=>groups.every((g,j)=>j===i||admit(g,s))).length>1);
 const pool=witnessStatements(n,names,rooms).filter(q=>!sh.some(x=>x.text===q.text));
 // True and false testimony come from the very same statement vocabulary:
 // no special prefix, wording, position or colour reveals a lie.
 const ambiguous=q=>candidates.some(s=>q.test(s))&&candidates.some(s=>!q.test(s));
 const pos=pool.filter(q=>q.test(target)&&ambiguous(q)),neg=pool.filter(q=>!q.test(target)&&ambiguous(q));
 let groups=null;
 for(let attempt=0;attempt<220&&!groups;attempt++){
   let remaining=candidates,trial=[],used=new Set();
   for(let [i,size] of groupSizes.entries()){
     let positive=shuffle([...pos,...removed].filter(q=>!used.has(q.text)),r).slice(0,size-1);
     const negatives=neg.filter(q=>!used.has(q.text));
     if(positive.length!==size-1||!negatives.length)break;
     let group=shuffle([...positive,negatives[Math.floor(r()*negatives.length)]],r),next=remaining.filter(s=>admit(group,s));
     if(next.length>=remaining.length||next.length<1||i<groupSizes.length-1&&next.length<2||i===groupSizes.length-1&&next.length!==1)break;
     group.forEach(q=>used.add(q.text));trial.push(group);remaining=next;
   }
   if(trial.length===groupSizes.length&&remaining.length===1&&enough(trial))groups=trial;
 }
 // Constructive fallback: use each indispensable removed clue and evidence
 // already logically entailed/contradicted by the trusted statements. Each
 // individual witness group is still essential to determine the case.
 if(!groups){
   let yes=shuffle(pool.filter(q=>candidates.every(s=>q.test(s))),r),no=shuffle(pool.filter(q=>candidates.every(s=>!q.test(s))),r);
   if(yes.length<groupSizes.reduce((t,x)=>t+x-2,0)||no.length<groupSizes.length)return null;
   groups=groupSizes.map((size,i)=>shuffle([removed[i],no.pop(),...yes.splice(0,size-2)],r));
 }
 if(candidates.filter(s=>groups.every(g=>admit(g,s))).length!==1||!enough(groups))return null;
 let clueList=shuffle([...trusted.map(q=>({...q,group:-1})),...groups.flatMap((group,i)=>group.map(q=>({...q,group:i})))],r);
 let falseIds=groups.map((_,i)=>clueList.findIndex(q=>q.group===i&&!q.test(target)));
 return {solution:target,clues:clueList,groups:groupSizes.slice(),falseIds,solutions:1,reliableCandidates:candidates.length};
}
function buildInvestigation(n,names,rooms,r,mode,stage){
 let sizes=stage<3?[]:stage===3?[2]:stage===4?[3]:stage===5?[mode==='casual'?3:4]:[mode==='expert'?4:3,mode==='casual'?3:4];
 for(let i=0;i<28;i++){let p=witnessCase(genDeduction(n,names,rooms,r,mode),n,names,rooms,r,sizes);if(p)return p}
 throw Error('Unable to construct unique witness investigation');
}
class Detective{
 constructor(api){this.api=api;this.mode=MODE(api);this.scenario=SCEN(api);this.score=0;this.num=0;this.solved=0;this.totalHints=0;this.totalWrong=0;this.ended=false;this.page=0;this.mark=false;this.time=0;this.flash=0;this.note='';this.seed=Number.isInteger(api.seed)?api.seed>>>0:this.scenario?(Math.imul(this.scenario,0x9e3779b9)^0x7b728d21)>>>0:(Math.random()*4294967295)>>>0;this.rand=rng(this.seed);this.bg=capture('detective');this.nCases=this.scenario?DET_CASES[this.scenario-1].count:6;this.freeThemes=[...shuffle([0,1],this.rand),...shuffle([2,4],this.rand),...shuffle([3,5],this.rand)];this.state='case';this.startCase()}
 startCase(){this.num++;let base=this.scenario?this.scenario-1:this.freeThemes[(this.num-1)%6];this.theme=DET_CASES[base];this.n=this.theme.n;this.bg=capture(base===3?'scene-detective-rail':base>=2?'scene-detective-gallery':'detective');
  this.names=shuffle(this.theme.names,this.rand).slice(0,this.n);let offset=this.scenario?0:Math.floor(this.rand()*this.theme.rooms.length);this.rooms=Array.from({length:this.n},(_,i)=>this.theme.rooms[(offset+i)%this.theme.rooms.length]);
  this.problem=buildInvestigation(this.n,this.names,this.rooms,this.rand,this.mode,base+1);this.accused=Array(this.problem.groups.length).fill(-1);this.evidenceFocus=0;
  this.assign=Array(this.n).fill(-1);this.cross=Array.from({length:this.n},()=>Array(this.n).fill(false));this.locked=new Set();
  this.mistakes=this.mode==='casual'?4:this.mode==='expert'?2:3;this.hints=this.mode==='casual'?3:this.mode==='expert'?1:2;
  this.page=0;this.mark=false;this.state='case';this.sel=[0,0];this.note=this.accused.length?'每组证词恰有一假 · 点证词标记嫌疑':'每人对应一个位置，按左到右顺序推理';this.api.sfx('move')
 }
 hud(){return [{label:'案件进度',value:this.solved+'/'+this.nCases,color:'#efc47b'},{label:'推理积分',value:this.score,color:'#a8ece5',pct:this.solved/this.nCases},{label:'可犯错误',value:this.mistakes,color:'#ffa79a'},{label:'调查援助',value:this.hints,color:'#f1ce97'}]}
 control(){if(this.state==='case')return button('mark',this.mark?'排除模式':'分配模式',true,this.mark)+button('hint','提示 '+this.hints,this.hints>0)+button('clear','清空标记')+button('submit','提交推理',this.assign.every(x=>x!==-1)&&this.accused.every(i=>i>=0),true);
  if(this.state==='between')return button('next','调查下一案',true,true)+(!this.scenario?button('finish','结算'):'' );
  return ''
 }
 action(a){if(this.ended)return;
  if(this.state==='between'){if(a==='next')this.startCase();if(a==='finish'&&!this.scenario)this.finish(false);return}
  if(this.state!=='case')return;
  if(a==='mark'){this.mark=!this.mark;this.note=this.mark?'点击格子标记「× 不可能」':'点击格子确认「✓ 人物所在位置」';this.api.sfx('turn')}
  else if(a==='hint')this.hint();else if(a==='clear'){for(let i=0;i<this.n;i++)if(!this.locked.has(i)){this.assign[i]=-1;this.cross[i].fill(false)}this.accused.fill(-1);this.note='已清空未锁定的分配、排除与证词标记';this.api.sfx('turn')}
  else if(a==='submit')this.submit();else if(/^evidence[0-9]+$/.test(a))this.accuse(+a.slice(8));else if(a==='prevpage'||a==='nextpage'){this.page=clamp(this.page+(a==='prevpage'?-1:1),0,Math.ceil(this.problem.clues.length/3)-1);this.evidenceFocus=this.page*3;this.api.sfx('move')}
 }
 accuse(j){if(this.ended||this.state!=='case'||!Number.isInteger(j))return false;let q=this.problem.clues[j];if(!q||q.group<0)return false;this.evidenceFocus=j;this.accused[q.group]=this.accused[q.group]===j?-1:j;this.note=this.accused[q.group]===j?'证人 '+String.fromCharCode(65+q.group)+'：怀疑证词 '+(j+1):'已撤回证词 '+(j+1)+' 的标记';this.api.sfx('turn');return true}
 pick(row,col){
  if(this.state!=='case'||row<0||row>=this.n||col<0||col>=this.n)return;
  this.sel=[row,col];if(this.locked.has(row))return this.api.toast('此证据已锁定');
  if(this.mark){if(this.assign[row]===col){this.assign[row]=-1;this.cross[row][col]=true}else this.cross[row][col]=!this.cross[row][col];this.note=this.names[row]+(this.cross[row][col]?' 不可能在 ':' 已解除排除 ')+this.rooms[col];this.api.sfx('turn');return}
  if(this.assign[row]===col){this.assign[row]=-1;this.note='已撤销 '+this.names[row]+' 的位置';this.api.sfx('turn');return}
  let other=this.assign.indexOf(col);if(other!==-1&&this.locked.has(other))return this.api.toast(this.rooms[col]+' 的证据已锁定');
  if(other!==-1)this.assign[other]=-1;
  this.assign[row]=col;this.cross[row][col]=false;this.note=this.names[row]+' → '+this.rooms[col];this.api.sfx('move');
 }
 hint(){if(!this.hints)return;let row=this.assign.findIndex((a,i)=>a!==this.problem.solution[i]&&!this.locked.has(i));
  if(row<0){let group=this.accused.findIndex((v,i)=>v!==this.problem.falseIds?.[i]);if(group>=0){this.hints--;this.totalHints++;this.accused[group]=this.problem.falseIds[group];this.page=Math.floor(this.accused[group]/3);this.evidenceFocus=this.accused[group];this.note='调查证据：证词 '+(this.accused[group]+1)+' 为假';this.api.sfx('bank');return}this.api.toast('所有位置和证词已经正确，提交即可。');return}
  let col=this.problem.solution[row],other=this.assign.indexOf(col);if(other!==-1&&other!==row)this.assign[other]=-1;
  this.hints--;this.totalHints++;this.assign[row]=col;this.cross[row][col]=false;this.locked.add(row);
  this.note='调查证据：'+this.names[row]+' 确实在 '+this.rooms[col];this.api.sfx('bank')
 }
 submit(){if(this.state!=='case'||this.ended||this.assign.some(x=>x<0))return;
  if(this.accused.some(j=>j<0)){this.note='请先在每组证词中标记一项假证词';return false}
  let wrong=this.assign.some((x,i)=>x!==this.problem.solution[i])||this.accused.some((j,i)=>j!==this.problem.falseIds[i]);
  if(wrong){this.mistakes--;this.totalWrong++;this.flash=.8;this.note='目前分配与至少一条证据冲突，请继续核对';this.api.sfx('hit');this.api.toast('推理尚不正确，剩余 '+this.mistakes+' 次错误');if(this.mistakes<=0)this.finish(false);return}
  let gain=this.n*100+60+(this.mode==='expert'?100:this.mode==='normal'?50:0)+15*this.hints+20*this.mistakes;
  this.score+=gain;this.solved++;this.api.sfx('win');this.note='证据链闭合！侦探推理正确 +'+gain;this.flash=.7;
  if(this.solved===this.nCases)this.finish(true);else this.state='between'
 }
 finish(win){if(this.ended)return;this.ended=true;this.state='ended';this.api.end(this.score,win?'证据链闭合':'案件结算',win?'所有目标案件的人员位置与假证词均已查明。':'本轮调查结束，已完成案件的积分保留。',[['正确结案',this.solved+'/'+this.nCases],['使用援助',this.totalHints],['错误提交',this.totalWrong]],{campaignQualified:win&&this.solved===this.nCases})}
 geom(){let step=Math.min(48,284/this.n),x=167+(284-this.n*step)/2,y=328;return {step,x,y}}
 pointer(type,x,y){if(type!=='down'||this.ended)return;if(this.state==='between'){if(x>=88&&x<=392&&y>=460&&y<=506)this.startCase();return}
  if(this.state!=='case')return;
  if(y>=89&&y<=121){if(x<84)this.action('prevpage');if(x>396)this.action('nextpage');return}
  if(y>=135&&y<236&&x>=31&&x<=449){let j=Math.floor((y-135)/36);if(j<3&&y-135-j*36<29)this.accuse(this.page*3+j);return}
  if(y>=254&&y<=300&&x>16&&x<464){if(x<240)this.action('mark');else this.action('clear');return}
  let p=this.geom(),r=Math.floor((y-p.y)/p.step),col=Math.floor((x-p.x)/p.step);if(r>=0&&r<this.n&&col>=0&&col<this.n)this.pick(r,col)
 }
 key(k,d){if(!d||this.ended)return;if(k==='ArrowLeft')this.sel[1]=clamp(this.sel[1]-1,0,this.n-1);else if(k==='ArrowRight')this.sel[1]=clamp(this.sel[1]+1,0,this.n-1);else if(k==='ArrowUp')this.sel[0]=clamp(this.sel[0]-1,0,this.n-1);else if(k==='ArrowDown')this.sel[0]=clamp(this.sel[0]+1,0,this.n-1);else if(k==='Enter'||k===' '){if(this.state==='between')this.startCase();else this.pick(...this.sel)}else if(k==='m'||k==='M')this.action('mark');else if(k==='h'||k==='H')this.action('hint');else if(k==='PageUp')this.action('prevpage');else if(k==='PageDown')this.action('nextpage');else if(/^[1-3]$/.test(k))this.accuse(this.page*3+(+k-1))}
 update(dt){this.time+=dt;this.flash=Math.max(0,this.flash-dt)}
 draw(c){background(c,this.bg,'#151e27','#0d1726',.31);let accent=this.theme.col;
  box(c,18,14,444,61,12,'#132b38','#465e62');txt(c,this.theme.name,31,36,23,accent,'left',800);txt(c,'第 '+this.num+' 案 / '+this.nCases+(this.accused.length?' · 证人证词每组恰有一假':' · 每条证据都是真实的'),32,61,13,'#c4d4dc');
  box(c,18,86,444,163,15,'#1b2b3b','#606c69');
  box(c,26,92,52,30,8,'#263e4b','#708888');txt(c,'‹',52,106,24,'#f5e7c8','center',800);box(c,402,92,52,30,8,'#263e4b','#708888');txt(c,'›',428,106,24,'#f5e7c8','center',800);
  txt(c,'调查手册 · '+(this.page+1)+'/'+Math.ceil(this.problem.clues.length/3),241,106,17,accent,'center',800);
  for(let j=0;j<3;j++){let k=this.page*3+j,q=this.problem.clues[k];if(!q)continue;let y=135+j*36,w=q.group>=0,marked=w&&this.accused[q.group]===k,label=w?'证'+String.fromCharCode(65+q.group):'实';box(c,31,y,418,29,6,marked?'#684442':w?'#39394a':j%2?'#263645':'#233442',marked?'#ffbd87':w?'#8b799f':null);box(c,35,y+4,42,21,5,marked?'#b66a53':w?'#605075':'#334e54');txt(c,label+' '+(k+1),56,y+15,11,'#fff1d5','center',700);txt(c,q.text,83,y+15,Math.min(15,Math.floor(320/Math.max(q.text.length,1))),'#f0f5f7');if(w)txt(c,marked?'×':'?',437,y+15,15,marked?'#ffd7b2':'#cfbcf2','center',800)}
  txt(c,this.accused.length?'实 = 可靠 · 证A/B = 每组一假 · 点击标错 '+this.accused.filter(i=>i>=0).length+'/'+this.accused.length:'位置按左 → 右排序，证据链有且仅有一个解',240,240,11,'#a3b9c3','center');
  box(c,18,261,444,38,9,'#203143','#536a74');txt(c,this.mark?'× 排除模式':'✓ 分配模式',127,280,17,this.mark?'#f9ba9f':accent,'center',700);line(c,240,269,240,292,'#829098');txt(c,'清空标记',351,280,16,'#cfdbe8','center',700)
  let p=this.geom(),step=p.step;for(let j=0;j<this.n;j++)txt(c,this.rooms[j],p.x+step*j+step/2,315,14,'#f0d7a3','center',700);
  for(let i=0;i<this.n;i++){let y=p.y+i*step;box(c,18,y+2,132,step-4,8,i%2?'#243441':'#1b2c3a');circle(c,35,y+step/2,9,this.locked.has(i)?'#a7d9b1':'#405668');txt(c,this.locked.has(i)?'锁':'·',35,y+step/2,10,'#18382d','center',800);txt(c,this.names[i],53,y+step/2,18,'#e7f1f2','left',700);
   for(let j=0;j<this.n;j++){let x=p.x+j*step,chosen=this.assign[i]===j,m=this.cross[i][j],focused=this.sel[0]===i&&this.sel[1]===j,fill=chosen?'#396658':m?'#3b3040':'#203241',stroke=focused?accent:chosen?'#9ef0c2':'#465963';box(c,x+2,y+2,step-4,step-4,7,fill,stroke,focused?2.8:1.2);
    if(chosen)txt(c,'✓',x+step/2,y+step/2,25,'#b0f7cc','center',800);else if(m)txt(c,'×',x+step/2,y+step/2,22,'#f3a7a7','center',600);else txt(c,'·',x+step/2,y+step/2,18,'#566b7c','center');
   }
  }
  let cardY=p.y+this.n*p.step+8;box(c,18,cardY,444,Math.max(59,653-cardY),12,'#22313e','#506771');txt(c,'线索记录  '+this.assign.filter(x=>x!==-1).length+'/'+this.n+' 已分配',32,cardY+18,16,accent,'left',800);txt(c,this.note.slice(0,28),32,cardY+43,14,this.flash&&this.mistakes? '#f5d6b3':'#dbe5e8');
  if(this.flash>0){c.save();c.globalAlpha=Math.min(.25,this.flash*.2);c.fillStyle=this.note.includes('正确')?'#7dd6b0':'#ed8284';c.fillRect(0,0,W,H);c.restore()}
  if(this.state==='between'){c.fillStyle='#081320c9';c.fillRect(0,0,W,H);box(c,38,204,404,321,24,'#203747',accent,2);circle(c,240,263,33,'#416d61',accent);txt(c,'✓',240,260,42,'#d0ffe4','center',800);txt(c,'案件 '+this.num+' 解决！',240,322,31,accent,'center',800);txt(c,'已结案 '+this.solved+'/'+this.nCases+' · '+this.score+' 积分',240,364,19,'#d3e5e5','center');txt(c,'下一案将提供全新的证据组合',240,409,16,'#adc5cf','center');box(c,88,460,304,46,12,'#467960',accent);txt(c,'调查下一案  ›',240,483,20,'#f7ffee','center',800)}
 }
}

// Starbound tactical encounters: walls and cover are visible, reachability from BFS is exact.
const MAPS=[
 {name:'前哨清剿',goal:'击退全部敌军',obj:'clear',turnLimit:13,walls:[[3,2],[3,4]],cover:[[1,3],[5,3],[2,2],[4,4]],foes:[['raider',5,1],['raider',5,5],['archer',6,3]]},
 {name:'密林救援',goal:'触及救援信标，再将任一队员送到撤离点',obj:'rescue',turnLimit:15,walls:[[2,1],[3,1],[3,2],[3,4],[4,4],[4,5]],cover:[[2,3],[5,2],[1,5],[5,4]],beacons:[[6,1]],exit:[0,5],foes:[['raider',5,1],['archer',5,3],['raider',6,4]]},
 {name:'晶塔防线',goal:'保护晶塔，坚持 5 轮敌军进攻',obj:'defend',turnLimit:5,walls:[[2,0],[2,6],[4,2],[4,4]],cover:[[1,2],[1,4],[3,3],[5,3]],crystal:[1,3],foes:[['raider',5,1],['raider',5,5],['archer',6,3]],reinforce:[['raider',6,0,3],['raider',6,6,4]]},
 {name:'陨石峡谷',goal:'击败陨星统领 · 注意红色危险格',obj:'boss',turnLimit:15,walls:[[2,1],[2,2],[3,4],[4,4],[4,5]],cover:[[1,4],[3,3],[5,2],[5,5]],hazard:[[3,2],[4,3],[2,4],[5,4]],foes:[['guard',5,0],['captain',6,3],['archer',6,6]]},
 {name:'王庭远征',goal:'激活两个旧王印，并击退所有敌军',obj:'seal',turnLimit:17,walls:[[3,0],[3,2],[3,4],[3,6]],cover:[[2,1],[2,5],[5,2],[5,4]],beacons:[[6,0],[6,6]],foes:[['raider',4,1],['raider',4,5],['archer',6,2],['guard',6,4]]},
 {name:'终焉裂隙',goal:'击破裂隙君主和全体守卫',obj:'clear',turnLimit:17,walls:[[2,0],[2,2],[2,4],[2,6],[4,1],[4,5]],cover:[[1,1],[1,5],[3,3],[5,3]],hazard:[[3,2],[3,4],[5,1],[5,5]],foes:[['raider',4,0],['raider',4,6],['archer',5,2],['guard',6,5],['lord',6,3]]}
];
const HERO=[
 {id:'sentinel',name:'盾骑',icon:'盾',hp:14,atk:4,range:1,move:3,skill:'护盾',desc:'护盾：阻挡接下来 4 点伤害',col:'#efc785'},
 {id:'ranger',name:'星射',icon:'弓',hp:10,atk:3,range:3,move:3,skill:'穿星箭',desc:'穿星箭：额外 +2 伤害，距离 +1',col:'#90e5d2'},
 {id:'mage',name:'灵术',icon:'星',hp:10,atk:3,range:2,move:2,skill:'灵光术',desc:'灵光术：治愈同伴 5 HP 或爆裂敌人',col:'#d0bcff'}
];
const FOE={
 raider:{name:'巡兵',icon:'刃',hp:5,atk:2,range:1,move:2,col:'#fca78c'},
 archer:{name:'暗射',icon:'矢',hp:5,atk:2,range:3,move:2,col:'#ff9baf'},
 guard:{name:'重卫',icon:'甲',hp:8,atk:3,range:1,move:2,col:'#f4b37d'},
 captain:{name:'陨星统领',icon:'冠',hp:15,atk:3,range:2,move:2,col:'#ef87a3',boss:true},
 lord:{name:'裂隙君主',icon:'皇',hp:19,atk:4,range:2,move:2,col:'#eab1ff',boss:true}
};
const cellKey=(x,y)=>x+','+y,inside=(x,y)=>x>=0&&x<7&&y>=0&&y<7,near=(x,y)=>[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>inside(a,b));
class Tactics{
 constructor(api){this.api=api;this.mode=MODE(api);this.scenario=SCEN(api);this.bg=capture('tactics');this.score=0;this.clears=0;this.totalKills=0;this.totalRounds=0;this.ended=false;this.time=0;this.float=[];this.note='';this.mapIndex=this.scenario?this.scenario-1:0;this.routeLength=this.scenario?1:3;this.perks={vital:0,might:0,swift:0};this.state=this.scenario?'battle':'select';this.round=1;this.enemies=[];this.heroes=[];this.beacons=[];this.selected=0;this.crystal=null;this.map=MAPS[this.mapIndex];if(this.scenario)this.beginBattle(this.mapIndex)}
 startFree(){if(this.scenario||this.state!=='select')return;this.beginBattle(this.mapIndex)}
 makeHero(i){let p=HERO[i],bonus=this.mode==='casual'?3:this.mode==='expert'?-1:0,hp=p.hp+bonus+this.perks.vital*3;return{...p,id:p.id,x:0,y:[2,3,4][i],hp,maxHP:hp,atk:p.atk+this.perks.might,move:p.move+this.perks.swift,acted:false,moved:false,charges:this.mode==='casual'?3:2,shield:0,guard:false,side:'ally'}}
 makeFoe(s,id){let [name,x,y]=s,t=FOE[name],hp=t.hp+(this.mode==='casual'?-1:this.mode==='expert'?1:0),atk=t.atk+(this.mode==='expert'&&t.boss?1:0);return {...t,id:'e'+id,kind:name,x,y,hp,maxHP:hp,atk,side:'foe'}}
 beginBattle(index){this.mapIndex=(index+6)%6;this.map=MAPS[this.mapIndex];this.bg=capture(this.mapIndex>=2?'scene-tactics-bridge':'tactics');this.round=1;this.state='battle';this.walls=new Set(this.map.walls.map(([x,y])=>cellKey(x,y)));this.cover=new Set(this.map.cover.map(([x,y])=>cellKey(x,y)));this.hazards=new Set((this.map.hazard||[]).map(([x,y])=>cellKey(x,y)));this.beacons=(this.map.beacons||[]).map(([x,y])=>({x,y,active:false}));this.exit=this.map.exit?{x:this.map.exit[0],y:this.map.exit[1]}:null;this.crystal=this.map.crystal?{x:this.map.crystal[0],y:this.map.crystal[1],hp:this.mode==='expert'?13:17,maxHP:this.mode==='expert'?13:17,side:'crystal',id:'crystal'}:null;
  this.heroes=HERO.map((_,i)=>this.makeHero(i));if(this.crystal)this.heroes[1].y=1;
  this.enemies=this.map.foes.map((s,i)=>this.makeFoe(s,i));this.selected=0;this.skill=false;this.note='选择队员，移动与攻击都各有一次机会';this.float=[];this.battleKills=0;this.reinforce=(this.map.reinforce||[]).slice();this.battleDamage=0;this.guardHits=0;this.api.sfx('start')
 }
 alive(list){return list.filter(a=>a.hp>0)}
 living(){return [...this.alive(this.heroes),...this.alive(this.enemies),...(this.crystal&&this.crystal.hp>0?[this.crystal]:[])]}
 unit(x,y){return this.living().find(a=>a.x===x&&a.y===y)}
 blocked(x,y,skip){return !inside(x,y)||this.walls.has(cellKey(x,y))||this.living().some(u=>u!==skip&&u.x===x&&u.y===y)}
 paths(u,range){let key=cellKey(u.x,u.y),q=[{x:u.x,y:u.y,d:0}],seen=new Map([[key,0]]);for(let a of q){if(a.d>=range)continue;for(let [x,y] of near(a.x,a.y)){let k=cellKey(x,y);if(seen.has(k)||this.blocked(x,y,u))continue;seen.set(k,a.d+1);q.push({x,y,d:a.d+1,prior:a})}}return q}
 // Bresenham line: wall or crystal blocks beams through intermediate tiles, target cover reduces ranged damage.
 los(a,b){let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,e=dx+dy;while(x!==b.x||y!==b.y){let e2=e*2;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}if(x===b.x&&y===b.y)break;if(this.walls.has(cellKey(x,y))||this.crystal&&this.crystal.hp>0&&this.crystal.x===x&&this.crystal.y===y)return false}return true}
 canHit(a,b,range=a.range){return a&&b&&a.hp>0&&b.hp>0&&dist(a,b)>0&&dist(a,b)<=range&&this.los(a,b)}
 active(){return this.heroes[this.selected]}
 select(i){if(this.heroes[i]&&this.heroes[i].hp>0){this.selected=i;this.skill=false;this.note=this.heroes[i].name+' 已就位';this.api.sfx('move')}}
 move(u,x,y){if(this.state!=='battle'||this.ended||!u||u.side!=='ally'||u.hp<=0||u.moved)return false;let s=this.paths(u,u.move).find(p=>p.x===x&&p.y===y&&p.d>0);if(!s)return false;u.x=x;u.y=y;u.moved=true;this.skill=false;this.activateBeacons(u);this.note=u.name+' 移动就位';this.api.sfx('move');this.check();return true}
 activateBeacons(u){for(let b of this.beacons)if(!b.active&&u.x===b.x&&u.y===b.y){b.active=true;this.note='信标已激活！';this.api.sfx('bank')}}
 damage(a,b,power,ignoreCover=false){if(b.hp<=0)return 0;let p=Math.max(1,power-(dist(a,b)>1&&!ignoreCover&&this.cover.has(cellKey(b.x,b.y))?1:0));if(b.shield){let absor=Math.min(p,b.shield);b.shield-=absor;p-=absor}let dmg=Math.min(b.hp,p);b.hp-=dmg;if(b.side==='ally'||b.side==='crystal')this.battleDamage+=dmg;this.float.push({x:b.x,y:b.y,life:1.05,text:dmg?'-'+dmg:'格挡',col:b.side==='foe'?'#fce0a0':'#ffa9a1'});
  if(b.hp<=0&&b.side==='foe'){this.score+=b.boss?210:85;this.totalKills++;this.battleKills++;this.api.sfx('collect')}else this.api.sfx('hit');
  return dmg
 }
 attack(u,b,special=false){if(this.state!=='battle'||this.ended||!u||!b||u.side!=='ally'||u.hp<=0||u.acted||b.side!=='foe'||b.hp<=0)return false;
  const range=u.range+(special&&u.id==='ranger'?1:0);if(!this.canHit(u,b,range)||special&&u.charges<=0||special&&u.id==='sentinel')return false;
  u.acted=true;this.skill=false;if(special)u.charges--;
  let bonus=special&&u.id==='ranger'?2:0;this.damage(u,b,u.atk+bonus,special&&u.id==='ranger');
  if(special&&u.id==='mage'){for(let e of this.alive(this.enemies))if(e!==b&&dist(e,b)===1)this.damage(u,e,2,true)}
  this.note=u.name+' '+(special?u.skill:'攻击')+' 成功';this.check();return true
 }
 useSkill(){let u=this.active();if(!u||u.hp<=0||u.acted||!u.charges)return;
  if(u.id==='sentinel'){u.acted=true;u.charges--;u.shield=Math.max(u.shield,4);this.note='盾骑激活四点护盾';this.api.sfx('boost');this.skill=false}
  else{this.skill=!this.skill;this.note=this.skill?(u.id==='ranger'?'选择敌人：距离 +1，伤害 +2，穿透掩体':'点击同伴治愈 5 HP，或攻击敌人并溅射'):'技能瞄准取消';this.api.sfx('turn')}
 }
 heal(u,b){if(!u||u.id!=='mage'||!this.skill||u.acted||!u.charges||!b||b.side!=='ally'||b.hp<=0||dist(u,b)>3||(u!==b&&!this.los(u,b))||b.hp===b.maxHP)return false;
  u.acted=true;u.charges--;this.skill=false;let heal=Math.min(5,b.maxHP-b.hp);b.hp+=heal;this.float.push({x:b.x,y:b.y,life:1.05,text:'+'+heal,col:'#a6f5cf'});this.api.sfx('bank');this.note=u.name+' 治愈 '+b.name;return true
 }
 selectNext(){for(let j=1;j<=this.heroes.length;j++){let i=(this.selected+j)%this.heroes.length;if(this.heroes[i].hp>0){this.select(i);return}}}
 // Guard commits the remaining action and movement. One reaction per round,
 // resolves before an enemy strikes, and still respects line of sight/cover.
 guard(){let u=this.active();if(this.mapIndex<2||this.state!=='battle'||this.ended||!u||u.hp<=0||u.acted)return false;u.guard=true;u.acted=true;u.moved=true;this.skill=false;this.note=u.name+' 架势：先制截击进入射程的敌人';this.api.sfx('turn');return true}
 react(e){if(e.hp<=0)return;for(let h of this.alive(this.heroes)){if(!h.guard||!this.canHit(h,e))continue;h.guard=false;this.damage(h,e,Math.max(1,Math.ceil(h.atk*.75)));this.guardHits++;this.note=h.name+' 截击生效';if(e.hp<=0)break}}
 enemyAct(e){if(e.hp<=0)return;let targets=this.alive(this.heroes);if(this.crystal&&this.crystal.hp>0)targets=[this.crystal,...targets];if(!targets.length)return;
  const priority=(p,t)=>Math.max(0,dist(p,t)-e.range)*12+dist(p,t)*.8+(t.side==='crystal'?-5:0)+(t.side==='ally'?t.hp/t.maxHP*.8:0);
  let immediate=targets.filter(t=>this.canHit(e,t)).sort((a,b)=>priority(e,a)-priority(e,b));
  if(!immediate.length){
   // Plan a route to a legal firing/striking cell rather than greedily pressing against walls.
   let full=this.paths(e,48),best=null,bestScore=1e6;
   for(let p of full){let projected={...e,x:p.x,y:p.y};for(let t of targets){if(!this.canHit(projected,t))continue;let cost=p.d*4+priority(p,t)-(e.range>1&&this.cover.has(cellKey(p.x,p.y))?0.6:0);if(cost<bestScore){bestScore=cost;best=p}}}
   if(best){while(best.d>e.move)best=best.prior;e.x=best.x;e.y=best.y}
   else{for(let p of full){if(p.d>e.move)continue;let cost=Math.min(...targets.map(t=>priority(p,t)))-.25*p.d;if(cost<bestScore){bestScore=cost;best=p}}if(best){e.x=best.x;e.y=best.y}}
   immediate=targets.filter(t=>this.canHit(e,t)).sort((a,b)=>priority(e,a)-priority(e,b))
  }
  this.react(e);if(e.hp>0&&immediate.length)this.damage(e,immediate[0],e.atk)
 }
 endTurn(){if(this.state!=='battle'||this.ended)return;this.skill=false;this.totalRounds++;
  for(let e of this.enemies){if(this.state!=='battle')return;this.enemyAct(e);if(this.check())return;if(this.alive(this.heroes).length===0||this.crystal&&this.crystal.hp<=0){this.finish(false);return}}
  // The red tiles telegraph impact throughout round 3, 6, ...; damage occurs only after enemy movement.
  if(this.hazards.size&&this.round%3===0){for(let a of this.living()){if(this.hazards.has(cellKey(a.x,a.y)))this.damage({x:a.x,y:a.y},a,2,true)}}
  for(let s of this.reinforce.slice()){if(s[3]===this.round){let [,x,y]=s;if(this.blocked(x,y,null)){let p=Array.from({length:49},(_,i)=>[i%7,Math.floor(i/7)]).filter(([xx,yy])=>!this.blocked(xx,yy,null)).sort((a,b)=>(Math.abs(x-a[0])+Math.abs(y-a[1]))-(Math.abs(x-b[0])+Math.abs(y-b[1])))[0];if(p)[x,y]=p}if(!this.blocked(x,y,null)){this.enemies.push(this.makeFoe([s[0],x,y],this.enemies.length));this.note='增援从边缘进入'}this.reinforce.splice(this.reinforce.indexOf(s),1)}}
  if(this.map.obj==='defend'&&this.round>=this.map.turnLimit&&this.crystal.hp>0&&this.alive(this.heroes).length){this.win();return}
  if(this.check())return;
  if(this.round>=this.map.turnLimit){this.finish(false);return}this.round++;for(let h of this.heroes){h.moved=false;h.acted=false;h.guard=false}if(!this.active()||this.active().hp<=0)this.selectNext();this.note='第 '+this.round+' 轮 · 队员行动力已刷新';this.api.sfx('turn')
 }
 check(){if(this.state!=='battle'||this.ended)return true;if(!this.alive(this.heroes).length||this.crystal&&this.crystal.hp<=0){this.finish(false);return true}
  let killed=this.alive(this.enemies).length===0,completed=this.beacons.every(b=>b.active),win=false;
  if(this.map.obj==='clear')win=killed;else if(this.map.obj==='rescue')win=completed&&this.alive(this.heroes).some(h=>h.x===this.exit.x&&h.y===this.exit.y);
  else if(this.map.obj==='boss')win=!this.alive(this.enemies).some(e=>e.boss);else if(this.map.obj==='seal')win=killed&&completed;
  if(win){this.win();return true}return false
 }
 win(){if(this.state!=='battle'||this.ended)return;this.clears++;let reward=460+this.mapIndex*130+this.alive(this.heroes).length*70+Math.max(0,this.map.turnLimit-this.round)*16+(this.mode==='expert'?120:this.mode==='casual'?0:60);if(this.crystal)reward+=this.crystal.hp*10;this.score+=reward;this.api.sfx('win');this.note='胜利！目标奖励 '+reward;this.skill=false;if(this.clears>=this.routeLength)this.finish(true);else this.state='upgrade'}
 finish(win){if(this.ended)return;this.ended=true;this.state='ended';this.api.end(this.score,win?'远征告捷':'棋旅结算',win?'全部目标达成，星穹远征结束。':'战役结束，本轮战果仍可获得成长奖励。',[['完成战役',this.clears+'/'+this.routeLength],['击退敌军',this.totalKills],['行动轮数',this.totalRounds],['先制截击',this.guardHits]],{campaignQualified:win&&this.clears>=this.routeLength})}
 upgrade(k){if(this.state!=='upgrade')return;if(this.perks[k]===undefined)return;this.perks[k]++;this.api.sfx('bank');this.beginBattle(this.mapIndex+1)}
 hud(){return [{label:'战役',value:Math.min(this.clears+1,this.routeLength)+'/'+this.routeLength,color:'#ead397'},{label:'回合',value:''+this.round+'/'+this.map.turnLimit,color:'#b6d3f4'},{label:'总分',value:this.score,color:'#f6d39c'},{label:'队员',value:this.alive(this.heroes).length+'/3',color:'#99eed8'}]}
 control(){if(this.state==='select')return button('prev','‹ 地图')+button('next','地图 ›')+button('begin','开始远征',true,true);if(this.state==='upgrade')return button('vital','强化生命')+button('might','强化伤害')+button('swift','强化移动')+button('finish','结算');
  if(this.state!=='battle')return '';let u=this.active();return button('nextHero','切换队员')+button('skill',u?u.skill+' '+u.charges:'技能',u&&!u.acted&&u.charges>0,this.skill)+(this.mapIndex>=2?button('guard',u?.guard?'警戒中':'警戒截击',u&&!u.acted,!!u?.guard):'')+button('endturn','结束回合',true,true)
 }
 action(a){if(this.ended)return;if(this.state==='select'){if(a==='prev'||a==='next'){this.mapIndex=(this.mapIndex+(a==='prev'?5:1))%6;this.map=MAPS[this.mapIndex];this.api.sfx('move')}if(a==='begin')this.startFree();return}
  if(this.state==='upgrade'){if(a==='finish')this.finish(false);else this.upgrade(a);return}
  if(a==='nextHero')this.selectNext();if(a==='skill')this.useSkill();if(a==='guard')this.guard();if(a==='endturn')this.endTurn()
 }
 pointer(type,x,y){if(type!=='down'||this.ended)return;
  if(this.state==='select'){if(x>=28&&x<=452&&y>=115&&y<520){let i=Math.floor((y-115)/69);if(i>=0&&i<6&&(y-115)%69<60){this.mapIndex=i;this.map=MAPS[i];this.api.sfx('move')}}else if(x>=55&&x<=425&&y>=553&&y<=611)this.startFree();return}
  if(this.state==='upgrade'){if(x>=61&&x<=419&&y>=278&&y<442&&(y-278)%58<48){let k=Math.floor((y-278)/58);this.upgrade(['vital','might','swift'][k])}return}
  let bx=Math.floor((x-30)/60),by=Math.floor((y-123)/60);if(!inside(bx,by))return;let u=this.active(),b=this.unit(bx,by);if(!u||u.hp<=0)return;
  if(b&&b.side==='ally'){if(!this.heal(u,b))this.select(this.heroes.indexOf(b));return}
  if(b&&b.side==='foe'){if(!this.attack(u,b,this.skill))this.api.toast(u.acted?'本轮攻击已使用':'目标超出射程或被石墙挡住');return}
  if(b&&b.side==='crystal'){this.api.toast('晶塔需要保护，无法进入');return}if(!b&&!this.move(u,bx,by))this.api.toast(u.moved?'本轮移动已使用':'无法抵达此格')
 }
 key(k,d){if(!d||this.ended)return;if(k==='Enter'||k===' '){if(this.state==='select')this.startFree();else if(this.state==='battle')this.endTurn();return}if(k==='Tab'||k==='n'||k==='N')this.action('nextHero');if(k==='s'||k==='S')this.action('skill');if(k==='g'||k==='G')this.action('guard');if(this.state==='select'&&(k==='ArrowLeft'||k==='ArrowRight'))this.action(k==='ArrowLeft'?'prev':'next')}
 update(dt){this.time+=dt;for(let f of this.float)f.life-=dt;this.float=this.float.filter(f=>f.life>0)}
 draw(c){background(c,this.bg,'#13222f','#111d31');box(c,18,14,444,93,15,'#172e42','#6b8295');txt(c,this.map.name,32,37,24,'#f4d49a','left',800);txt(c,this.map.goal,33,64,15,'#e5eef5');let obj=this.map.obj==='defend'?'晶塔 HP '+(this.crystal?this.crystal.hp:'—')+' · 坚守 5 轮':this.beacons.length?'信标 '+this.beacons.filter(b=>b.active).length+'/'+this.beacons.length:'剩余敌军 '+this.alive(this.enemies).length;
  txt(c,obj+'    ·    '+(this.state==='battle'?'我方行动':'星穹棋旅'),33,89,13,'#b5d6df');
  if(this.state==='select'){for(let i=0;i<6;i++){let m=MAPS[i],yy=115+i*69,sel=i===this.mapIndex;box(c,28,yy,424,60,10,sel?'#344d5b':'#223548',sel?'#eccc8c':'#5b788d',sel?2:1);txt(c,String(i+1).padStart(2,'0'),47,yy+18,16,'#a5cfdd','center',700);txt(c,m.name,72,yy+18,20,sel?'#f5d797':'#d5e8ed','left',700);txt(c,m.goal,72,yy+43,13,'#aebfcd');if(sel)txt(c,'✓',425,yy+21,20,'#f6d997','center',800)}
   box(c,55,553,370,58,12,'#8b7750','#f5d99d',2);txt(c,'开始三战远征',240,575,23,'#fff3d2','center',800);txt(c,'自由模式 · 胜利后选强化，三张地图连战',240,630,15,'#bed0d9','center');return
  }
  if(this.state==='upgrade'){box(c,34,157,412,448,22,'#1d3449','#d4c198',2);circle(c,240,211,34,'#4e6a65','#dfd49c');txt(c,'✦',240,211,38,'#e9d699','center',700);txt(c,'第 '+this.clears+' 场胜利',240,255,23,'#eee2b2','center',800);[['护符 · 生命上限 +3','vital'],['锐晶 · 基础攻击 +1','might'],['疾风 · 移动范围 +1','swift']].forEach((a,i)=>{let y=278+i*58;box(c,61,y,358,48,8,'#354e60','#a4c6ca');txt(c,a[0],240,y+24,18,'#e1eff0','center',800)});txt(c,'所有队员恢复生命，次数重置后进入下一战',240,492,14,'#c2d6db','center');txt(c,'累计积分 '+this.score,240,535,21,'#f5d79e','center',700);return}
  if(!this.heroes.length)return;let s=this.active(),moving=s&&!s.moved?new Set(this.paths(s,s.move).filter(p=>p.d>0).map(p=>cellKey(p.x,p.y))):new Set();
  for(let y=0;y<7;y++)for(let x=0;x<7;x++){
   let k=cellKey(x,y),xx=30+x*60,yy=123+y*60,isWall=this.walls.has(k),cv=this.cover.has(k),haz=this.hazards.has(k),hot=haz&&this.round%3===0;
   let fill=isWall?'#324959':cv?'#2c5153':haz?(hot?'#603b45':'#463847'):((x+y)%2?'#1b3043':'#20384b');
   box(c,xx+2,yy+2,56,56,8,fill,moving.has(k)?'#8ee3dc':hot?'#f39183':'#496478',moving.has(k)?2:1);
   if(isWall){poly(c,[[xx+9,yy+17],[xx+28,yy+8],[xx+51,yy+16],[xx+45,yy+48],[xx+14,yy+48]],'#607483','#8da0a8');line(c,xx+18,yy+26,xx+42,yy+26,'#374e60',2);line(c,xx+26,yy+10,xx+26,yy+49,'#385566',2)}
   else if(cv){for(let j=0;j<3;j++)line(c,xx+13+j*15,yy+12,xx+9+j*15,yy+49,'#72aa91',3)}
   else if(moving.has(k)){circle(c,xx+30,yy+30,5,'#9ae7d6')}
   if(hot){txt(c,'!',xx+47,yy+13,17,'#ffb6a9','center',800)}
  }
  for(let b of this.beacons){let x=60+b.x*60,y=153+b.y*60;circle(c,x,y,19,b.active?'#426e54':'#715c3d',b.active?'#acf5ba':'#f4d195');txt(c,b.active?'✓':'✦',x,y,23,b.active?'#b7ffce':'#ffebbb','center',800)}
  if(this.exit){let x=60+this.exit.x*60,y=153+this.exit.y*60;box(c,x-18,y-18,36,36,7,'#4e6453','#ace8ab');txt(c,'撤',x,y,20,'#c0fbd0','center',700)}
  if(this.crystal&&this.crystal.hp>0){let a=this.crystal,x=60+a.x*60,y=153+a.y*60;poly(c,[[x,y-20],[x+17,y],[x,y+20],[x-17,y]],'#a5e1f1','#e4ffff');txt(c,a.hp,x,y+1,13,'#172d3c','center',800)}
  for(let a of [...this.heroes,...this.enemies]){let x=60+a.x*60,y=153+a.y*60;if(a.hp<=0){continue}if(a.guard){circle(c,x,y,26,'#e5b55c','#fce5b6',2)}let isHero=a.side==='ally',selected=a===s,targetable=a.side==='foe'&&s&&!s.acted&&this.canHit(s,a,s.range+(this.skill&&s.id==='ranger'?1:0));circle(c,x,y-2,22,isHero?'#29495d':'#4a3142',selected?'#f9dfa4':targetable?'#ffae8b':a.col);if(selected||targetable){c.save();c.lineWidth=2.5;c.strokeStyle=selected?'#f9dfa4':'#ffae8b';c.beginPath();c.arc(x,y-2,24,0,Math.PI*2);c.stroke();c.restore()}txt(c,a.icon,x,y-3,24,a.col,'center',800);
   box(c,x-21,y+20,42,5,2,'#142339');box(c,x-21,y+20,42*a.hp/a.maxHP,5,2,isHero?'#8ae6b4':'#ff9a95');txt(c,a.hp,x+18,y-18,11,'#fff4dc','center',800);if(isHero){let info=(a.moved?'':'移')+(a.acted?'':'攻');txt(c,info||'—',x,y+12,10,'#b6eff1','center',800);if(a.shield)txt(c,'◈'+a.shield,x-17,y-18,10,'#e8e4a2','center',700)}
  }
  for(let f of this.float){txt(c,f.text,60+f.x*60,153+f.y*60-(1.05-f.life)*38,20,f.col,'center',800)}
  box(c,18,553,444,103,14,'#1e3348','#617a91');if(s&&s.hp>0){txt(c,s.name+'  '+s.hp+'/'+s.maxHP+' HP  ·  攻 '+s.atk+' / 距 '+s.range,32,576,19,s.col,'left',800);txt(c,'移动 '+(s.moved?'已用':'可用')+'   攻击 '+(s.acted?'已用':'可用')+'   技能 '+s.charges+' 次',32,601,14,'#d6e6ec');txt(c,this.skill?s.desc:this.note,32,627,14,this.skill?'#f4d8a0':'#b3d2db')}else txt(c,this.note,31,590,17,'#e8d2bd');
  txt(c,this.mapIndex>=2?'警戒：消耗攻/移 · 敌方行动时先制截击':'石墙阻挡  ·  掩体减远伤  ·  青格可移动 / 红圈可攻击',240,669,11,'#a3b9ca','center');
 }
}
g.ArcadeNew=Object.assign(g.ArcadeNew||{},{detective:Detective,tactics:Tactics});
})(typeof window==='undefined'?globalThis:window);

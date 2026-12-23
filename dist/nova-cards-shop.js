(function(g){
'use strict';
const W=480,H=680,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),tau=Math.PI*2;
const mode=api=>['casual','normal','expert'].includes(api&&api.difficulty)?api.difficulty:'normal';
const stage=api=>api&&api.scenario&&Number.isInteger(+api.scenario.stage)?clamp(+api.scenario.stage,1,6):0;
const inBox=(x,y,l,t,w,h)=>x>=l&&x<=l+w&&y>=t&&y<=t+h;
function rng(seed){let x=(seed|0)||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}}
function shuffled(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function box(c,x,y,w,h,r,fill,stroke,sw=1){r=Math.max(1,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function txt(c,s,x,y,size=14,col='#f2f1e9',align='left',weight=600){c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(String(s),x,y)}
function circle(c,x,y,r,fill,stroke,lw=1.3){c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function poly(c,pts,fill,stroke,sw=1){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function line(c,x,y,x2,y2,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
function art(k){if(typeof Image==='undefined')return null;let im=new Image();im.src=(g.ARCADE_IMAGES&&g.ARCADE_IMAGES[k])||k+'.webp';return im}
function bg(c,im,a,b,alpha=.19){const gr=c.createLinearGradient(0,0,W,H);gr.addColorStop(0,a);gr.addColorStop(1,b);c.fillStyle=gr;c.fillRect(0,0,W,H);if(im&&im.complete&&im.naturalWidth){let s=Math.max(W/im.naturalWidth,H/im.naturalHeight);c.save();c.globalAlpha=alpha;c.drawImage(im,(W-im.naturalWidth*s)/2,(H-im.naturalHeight*s)/2,im.naturalWidth*s,im.naturalHeight*s);c.restore()}}
const btn=(a,label,on=true,selected=false)=>'<button class="ctrl'+(selected?' good':'')+'" data-action="'+a+'"'+(!on?' disabled':'')+' style="min-width:0;flex:1;padding:8px 4px;font-size:12px">'+label+'</button>';
const playSound=(api,t)=>{if(api.sfx)api.sfx(t)};
function rectText(c,label,x,y,w,h,col,active=true){box(c,x,y,w,h,8,active?col+'26':'#182938',active?col:'#627384',active?1.6:1);txt(c,label,x+w/2,y+h/2,14,active?col:'#aab3bf','center')}
function meter(c,x,y,w,h,value,col){box(c,x,y,w,h,h/2,'#1e2b42');if(value>0)box(c,x,y,w*clamp(value,0,1),h,h/2,col)}
function iconGem(c,x,y,r,color){poly(c,[[x,y-r],[x+r*.67,y-r*.2],[x+r*.48,y+r*.6],[x,y+r],[x-r*.48,y+r*.6],[x-r*.67,y-r*.2]],color,'#ffffffaa');poly(c,[[x,y-r],[x,y+r],[x-r*.67,y-r*.2]],'#ffffff29');line(c,x-r*.67,y-r*.2,x+r*.67,y-r*.2,'#ffffff6c',1)}
// -------- STAR SPIRIT CARDS --------
// A compact original deck builder: no rewards from blocking/turn spam; only damage and battle objectives.
const CARD={
 strike:{name:'星矛',kind:'攻',cost:1,dmg:9,c:'#ffc18e',note:'直接造成伤害'},
 guard:{name:'苍盾',kind:'护',cost:1,block:9,c:'#94d9ee',note:'本回合抵挡伤害'},
 twin:{name:'双羽',kind:'攻',cost:1,dmg:5,hits:2,c:'#f6d891',note:'连续两次攻击'},
 comet:{name:'彗星',kind:'攻',cost:2,dmg:21,c:'#f0b7ff',note:'高能量重击'},
 frost:{name:'霜锁',kind:'术',cost:1,dmg:5,weak:2,c:'#a5d6f7',note:'虚弱：敌伤下降35%'},
 flare:{name:'萤火',kind:'攻',cost:0,dmg:4,exhaust:true,c:'#ffd673',note:'每战仅能使用一次'},
 thorn:{name:'夜蔓',kind:'术',cost:1,dmg:4,burn:4,c:'#abd9b7',note:'每轮燃伤后递减1'},
 lens:{name:'星镜',kind:'术',cost:1,mark:2,draw:2,c:'#d8b3f9',note:'标记强化下两次攻击'},
 ward:{name:'月壁',kind:'护',cost:2,block:18,carry:5,c:'#a1d5ff',note:'下回合保留部分盾'},
 wind:{name:'风息',kind:'术',cost:1,draw:2,energy:1,c:'#90e4d1',note:'抽牌并返还能量'},
 heal:{name:'复苏',kind:'愈',cost:1,heal:8,exhaust:true,c:'#b4ed94',note:'每战恢复一次'},
 prism:{name:'虹刃',kind:'攻',cost:2,dmg:14,mark:2,burn:2,c:'#f9a8b8',note:'伤害、标记、燃伤'},
 pulse:{name:'环流',kind:'护',cost:1,block:7,dmg:6,c:'#9ae1ef',note:'同时攻击与护甲'},
 aurora:{name:'极光',kind:'攻',cost:2,dmg:24,weak:1,c:'#ffe4b8',note:'重击并削弱敌方'}
};
function getCard(entry){const p=CARD[entry.id],l=entry.level||0;return {...p,level:l,dmg:p.dmg?p.dmg+l*(p.hits?2:3):0,block:p.block?p.block+3*l:0,heal:p.heal?p.heal+3*l:0,burn:p.burn?p.burn+l:0,mark:p.mark?p.mark+(l>1?1:0):0,carry:p.carry?p.carry+l*2:0}}
const ENEMY={
 moth:{name:'虚空星蛾',hp:37,c:'#b9a1f0',shape:'moth',pattern:[{atk:7},{guard:6,atk:4},{atk:10}]},
 shell:{name:'月岩卫士',hp:54,c:'#a9cce1',shape:'shell',pattern:[{guard:9,atk:6},{atk:11},{guard:12},{atk:14}]},
 moss:{name:'雾蔓巨灵',hp:62,c:'#a7e0a4',shape:'moss',pattern:[{atk:7,toxin:2},{guard:8,atk:5},{atk:13},{toxin:3,atk:7}]},
 twins:{name:'双星械灵',hp:83,c:'#f3bf96',shape:'twins',pattern:[{atk:6,hits:2},{guard:10},{atk:7,hits:2},{atk:14}]},
 sun:{name:'日蚀裁决者',hp:96,c:'#ffb48b',shape:'sun',pattern:[{atk:11,guard:5},{atk:16},{guard:10,clean:true},{atk:9,hits:2,toxin:2}]},
 king:{name:'苍穹之冠',hp:125,c:'#e9c0ff',shape:'king',pattern:[{atk:12,toxin:2},{guard:12,atk:8},{atk:10,hits:2},{clean:true,guard:12},{atk:22}]}
};
const CARD_STAGES=[
 {name:'星萤初试',desc:'击败虚空星蛾，熟悉能量与护甲',battles:['moth'],maxturn:15,accent:'#afccff'},
 {name:'碎月护城',desc:'击败星蛾与月岩卫士，学会升级牌组',battles:['moth','shell'],maxturn:16,accent:'#a6dce7'},
 {name:'毒雾回廊',desc:'连胜雾蔓与护卫，处理侵蚀伤害',battles:['moss','shell'],maxturn:17,accent:'#a2e1b4'},
 {name:'双生星塔',desc:'三场连战，对抗多段攻击',battles:['moth','twins','moss'],maxturn:17,accent:'#f8c591'},
 {name:'日蚀审判',desc:'战胜清除异常状态的日蚀首领',battles:['shell','moss','sun'],maxturn:18,accent:'#ffb990'},
 {name:'苍穹终局',desc:'三场精英连战，击碎苍穹之冠',battles:['twins','sun','king'],maxturn:19,accent:'#ebbcff'}
];
const MOD={casual:{hp:83,enemy:.82,attack:.80,energy:4},normal:{hp:77,enemy:1,attack:1,energy:3},expert:{hp:75,enemy:1.12,attack:1.1,energy:3}};
class Cards{
 constructor(api){this.api=api;this.mode=mode(api);this.cfg=MOD[this.mode];this.campaign=stage(api);this.selectedStage=this.campaign?this.campaign-1:0;this.seed=api.scenario?.quickPlay?api.scenario.seed:this.campaign?36219+this.campaign*137:Math.floor(Math.random()*4294967295);this.rng=rng(this.seed);this.bg=art('cards');this.anim=0;this.fx=[];this.score=0;this.state=this.campaign?'battle':'select';this.done=false;this.setup(this.selectedStage)}
 setup(i){this.selectedStage=i;this.level=CARD_STAGES[i];this.bg=art(i>=2?'scene-cards-library':'cards');this.reservedUses=0;this.score=0;this.maxhp=this.cfg.hp;this.hp=this.maxhp;this.completed=0;this.totalTurns=0;this.played=0;this.totalDamage=0;this.totalBlock=0;this.upgrades=0;this.battle=0;this.battles=this.campaign?this.level.battles.slice():[...this.level.battles,...(this.level.battles.length<3?['twins','sun'].slice(0,3-this.level.battles.length):['king'])];this.deck=['strike','strike','strike','guard','guard','guard','twin','comet','frost','flare','thorn','heal'].map(id=>({id,level:0}));if(i>=2){this.deck[2]={id:'pulse',level:0};this.deck[5]={id:'ward',level:0};this.deck.push({id:'lens',level:0})}if(i>=4){this.deck[0]={id:'aurora',level:0};this.deck[6]={id:'prism',level:0};}this.msg='';this.msgT=0;this.inspect=false;this.rewardChoices=[];this.choice=-1;this.done=false;this.startBattle();if(!this.campaign)this.state='select'}
 changeStage(i){if(this.state!=='select')return;this.setup((i+CARD_STAGES.length)%CARD_STAGES.length);playSound(this.api,'move')}
 begin(){if(this.state!=='select')return;this.state='battle';this.notify('点牌预览，再点或按施放；留意敌方意图')}
 notify(s){this.msg=s;this.msgT=3}
 startBattle(){let def=ENEMY[this.battles[this.battle]];this.enemy={...def,hp:Math.round(def.hp*this.cfg.enemy),maxhp:Math.round(def.hp*this.cfg.enemy),block:0,burn:0,weak:0,mark:0,credited:0};this.pile=shuffled(this.deck.map(e=>({...e})),this.rng);this.discard=[];this.exhausted=[];this.hand=[];this.reserved=null;this.turn=1;this.block=0;this.carry=0;this.poison=0;this.energy=this.cfg.energy;this.choice=-1;this.state='battle';this.inspect=false;this.drawCards(5);this.fx=[];this.notify('第 '+(this.battle+1)+' 战 · '+def.name)}
 drawCards(n){for(let i=0;i<n&&this.hand.length<7;i++){if(!this.pile.length){if(!this.discard.length)break;this.pile=shuffled(this.discard,this.rng);this.discard=[]}this.hand.push(this.pile.pop())}}
 enemyIntent(){const p=this.enemy.pattern[(this.turn-1)%this.enemy.pattern.length];const atk=Math.round((p.atk||0)*this.cfg.attack*(this.enemy.weak?.65:1));return {...p,atk,total:atk*(p.hits||1)}}
 makeFx(x,y,color,s){this.fx.push({x,y,s,color,t:1})}
 hurtEnemy(amount,ignoreBlock=false){if(this.enemy.hp<=0)return 0;amount=Math.max(0,Math.floor(amount));if(!ignoreBlock&&this.enemy.mark>0){amount=Math.ceil(amount*1.35);this.enemy.mark--}let blocked=ignoreBlock?0:Math.min(this.enemy.block,amount);this.enemy.block-=blocked;let dealt=Math.min(this.enemy.hp,amount-blocked);this.enemy.hp-=dealt;let eligible=Math.min(Math.max(0,this.enemy.maxhp-this.enemy.credited),dealt);this.enemy.credited+=eligible;this.score+=eligible*3;this.totalDamage+=dealt;if(dealt)this.makeFx(285,194,'#ffbc9c','−'+dealt);else if(blocked)this.makeFx(290,194,'#9cd1ee','抵挡 '+blocked);return dealt}
 play(i){if(this.state!=='battle'||this.inspect||!Number.isInteger(i)||i<0||i>=this.hand.length)return false;const e=this.hand[i],p=getCard(e);if(p.cost>this.energy){this.notify('能量不足');playSound(this.api,'hit');return false}this.energy-=p.cost;this.hand.splice(i,1);this.choice=-1;this.played++;
 if(p.dmg)for(let h=0;h<(p.hits||1);h++)this.hurtEnemy(p.dmg);
 if(p.block){this.block+=p.block;this.makeFx(126,278,'#97dbf9','盾 +'+p.block)}
 if(p.carry)this.carry+=p.carry;
 if(p.weak)this.enemy.weak=Math.max(this.enemy.weak,p.weak);
 if(p.burn)this.enemy.burn=Math.min(16,this.enemy.burn+p.burn);
 if(p.mark)this.enemy.mark=Math.min(4,this.enemy.mark+p.mark);
 if(p.heal){let heal=Math.min(this.maxhp-this.hp,p.heal);this.hp+=heal;this.makeFx(128,274,'#b8ed95','+'+heal)}
 if(p.energy)this.energy=Math.min(this.cfg.energy+2,this.energy+p.energy);
 if(p.draw)this.drawCards(p.draw);
 (p.exhaust?this.exhausted:this.discard).push(e);this.notify(p.name+(p.dmg?' · 攻击':p.block?' · 护甲':' · 生效'));playSound(this.api,p.dmg?'collect':'turn');
 if(this.enemy.hp<=0)this.winBattle();return true}
 // Save one card for the next hand at the cost of a current energy point.
 reserveCard(){if(this.selectedStage<2||this.state!=='battle'||this.inspect||this.reserved||this.energy<1||this.choice<0||this.choice>=this.hand.length)return false;this.reserved=this.hand.splice(this.choice,1)[0];this.choice=-1;this.energy--;this.reservedUses++;this.notify('留牌 '+getCard(this.reserved).name+' · 下回合带入手牌');playSound(this.api,'turn');return true}
 endTurn(){if(this.state!=='battle'||this.inspect)return false;this.totalTurns++;const e=this.enemy;
 if(e.burn){this.hurtEnemy(e.burn,true);e.burn--;if(e.hp<=0){this.winBattle();return true}}
 const a=this.enemyIntent();if(a.clean){e.burn=0;e.weak=0;e.mark=0}if(a.guard)e.block=a.guard;
 for(let i=0;i<(a.hits||1);i++)if(a.atk){let damaged=Math.min(this.block,a.atk);this.block-=damaged;this.totalBlock+=damaged;this.hp-=Math.max(0,a.atk-damaged);if(a.atk>damaged)this.makeFx(135,272,'#ff9a9c','−'+(a.atk-damaged))}
 if(a.toxin)this.poison=Math.min(8,this.poison+a.toxin);
 if(this.poison>0){this.hp-=this.poison;this.makeFx(142,294,'#b2e7a3','侵蚀 −'+this.poison);this.poison--}
 if(e.weak>0)e.weak--;
 if(this.hp<=0){this.hp=0;this.finish(false,'星灵生命耗尽，尝试根据敌方意图留出护甲');return true}
 if(this.turn>=this.level.maxturn){this.finish(false,'超出战斗回合限制');return true}
 this.discard.push(...this.hand);this.hand=this.reserved?[this.reserved]:[];this.reserved=null;this.block=this.carry;this.carry=0;this.energy=this.cfg.energy;this.turn++;this.choice=-1;this.drawCards(5-this.hand.length);this.notify('回合 '+this.turn+' · 手牌已刷新');playSound(this.api,'turn');return true}
 winBattle(){if(this.state!=='battle')return;this.completed++;this.score+=420+Math.round(this.hp*.8);this.inspect=false;this.choice=-1;playSound(this.api,'win');if(this.completed>=this.battles.length){this.score+=200+this.hp*2;this.finish(true);return}
 this.state='reward';this.hp=Math.min(this.maxhp,this.hp+8);const draft=['pulse','aurora','ward','prism','frost','heal','wind','lens'][(this.selectedStage*2+this.battle)%8];let idx=this.deck.findIndex(x=>x.id==='comet'&&x.level<2);if(idx<0)idx=this.deck.findIndex(x=>x.id==='guard'&&x.level<2);if(idx<0)idx=this.deck.findIndex(x=>x.level<2);this.rewardChoices=[{kind:'heal',name:'星露休憩',desc:'额外回复 18 生命，并移除一张基础星矛'},{kind:'upgrade',name:'锻造强化',desc:idx>=0?this.deck[idx]&&CARD[this.deck[idx].id].name+' +1；原卡增强，不增加牌库':'所有卡牌已强化',idx},{kind:'draft',name:'远方馈赠',desc:'将 '+CARD[draft].name+' 加入牌库，并回复 6 生命',id:draft}];this.notify('选择一个成长奖励，再进入下一战')}
 chooseReward(i){if(this.state!=='reward'||i<0||i>2)return;let r=this.rewardChoices[i];if(r.kind==='heal'){this.hp=Math.min(this.maxhp,this.hp+18);let ix=this.deck.findIndex(v=>v.id==='strike');if(ix>=0&&this.deck.length>10)this.deck.splice(ix,1)}else if(r.kind==='upgrade'&&r.idx>=0){this.deck[r.idx].level++;this.upgrades++}else if(r.kind==='draft'){this.deck.push({id:r.id,level:0});this.hp=Math.min(this.maxhp,this.hp+6);this.upgrades++}this.battle++;this.startBattle();playSound(this.api,'boost')}
 finish(ok,reason=''){if(this.done)return;this.done=true;this.state='ended';this.api.end(Math.round(this.score),ok?'星灵战役 · 星冠共鸣':'星灵战役 · 战场复盘',ok?'全部守卫均已被击败；星灵的旅途仍将继续。':reason,[['胜利战役',this.completed+'/'+this.battles.length],['生命',this.hp+'/'+this.maxhp],['打出卡牌',this.played],['伤害',this.totalDamage],['抵挡',this.totalBlock],['回合',this.totalTurns+1],['战术留牌',this.reservedUses]],{campaignQualified:!!ok,reason:ok?'':reason})}
 hud(){if(this.state==='select')return [{label:'星界路线',value:(this.selectedStage+1)+'/6',color:this.level.accent},{label:'连战',value:this.battles.length},{label:'能量',value:this.cfg.energy},{label:'初始生命',value:this.maxhp}];return [{label:'生命',value:this.hp+'/'+this.maxhp,pct:this.hp/this.maxhp,color:'#b8e8a6'},{label:'能量',value:this.energy+'/'+this.cfg.energy,color:'#f5d18e'},{label:'得分',value:this.score,color:'#d6b9ff'},{label:'战役',value:this.completed+'/'+this.battles.length,pct:this.completed/this.battles.length}]}
 control(){if(this.state==='select')return btn('prev','‹ 路线')+btn('next','路线 ›')+btn('begin','启程',true,true);if(this.state==='reward')return this.rewardChoices.map((r,i)=>btn('reward'+i,r.name,true,i===1)).join('');if(this.inspect)return btn('deck','返回战场',true,true);if(this.state==='battle')return btn('deck','牌库')+btn('cast',this.choice>=0?'施放 '+CARD[this.hand[this.choice].id].name:'施放',this.choice>=0&&getCard(this.hand[this.choice]).cost<=this.energy,true)+(this.selectedStage>=2?btn('reserve',this.reserved?'已留牌':'留牌 1能',!this.reserved&&this.choice>=0&&this.energy>=1):'')+btn('end','结束回合',true)+btn('retreat','撤退');return ''}
 action(a){if(this.done)return;if(this.state==='select'){if(a==='prev')this.changeStage(this.selectedStage-1);if(a==='next')this.changeStage(this.selectedStage+1);if(a==='begin')this.begin();return}if(this.state==='reward'){if(a.startsWith('reward'))this.chooseReward(+a.slice(6));return}if(a==='deck'){this.inspect=!this.inspect;return}if(a==='cast'&&!this.inspect)this.play(this.choice);else if(a==='reserve')this.reserveCard();else if(a==='end'&&!this.inspect)this.endTurn();else if(a==='retreat'&&!this.inspect)this.finish(false,'主动撤退，本次战役未全部完成')}
 pointer(type,x,y){if(type!=='down'||this.done)return;if(this.state==='select'){if(inBox(x,y,25,146,430,372)){let i=Math.floor((y-146)/62);if(i<6)this.changeStage(i)}else if(inBox(x,y,65,553,350,66))this.begin();return}if(this.state==='reward'){for(let i=0;i<3;i++)if(inBox(x,y,36,207+i*112,408,97))this.chooseReward(i);return}if(this.inspect){if(y>=600)this.inspect=false;return}
 if(inBox(x,y,28,593,424,47)){if(x<135)this.action('deck');else if(x<281)this.action('cast');else this.action('end');return}
 let layout=this.layout();for(let i=0;i<this.hand.length;i++)if(inBox(x,y,layout.left+i*layout.step,layout.y,layout.w,layout.h)){if(this.choice===i)this.play(i);else{this.choice=i;playSound(this.api,'move')}break}}
 key(k,d){if(!d||this.done)return;if(this.state==='select'){if(k==='ArrowLeft'||k==='ArrowUp')this.changeStage(this.selectedStage-1);if(k==='ArrowRight'||k==='ArrowDown')this.changeStage(this.selectedStage+1);if(k==='Enter'||k===' ')this.begin();return}if(this.state==='reward'){if(['1','2','3'].includes(k))this.chooseReward(+k-1);return}if(k==='d'||k==='D')this.action('deck');if(this.inspect)return;if(k===' ')this.endTurn();else if(k==='r'||k==='R')this.reserveCard();else if(k==='Enter')this.play(this.choice);else if(/^[1-7]$/.test(k)&&+k<=this.hand.length){let i=+k-1;if(i===this.choice)this.play(i);else this.choice=i}}
 update(dt){this.anim+=Math.max(0,dt);this.msgT=Math.max(0,this.msgT-dt);for(let f of this.fx)f.t-=dt;this.fx=this.fx.filter(f=>f.t>0)}
 layout(){let n=Math.max(1,this.hand.length),w=Math.min(91,Math.floor((436-(n-1)*5)/n));return {left:(W-(n*w+(n-1)*5))/2,w,step:w+5,y:425,h:153}}
 drawEnemy(c){const e=this.enemy,t=this.anim,x=312,y=180+Math.sin(t*1.7)*4;const col=e.c;let size=e.shape==='king'?62:e.shape==='sun'?54:48;c.save();c.translate(x,y);
 const halo=c.createRadialGradient(0,0,2,0,0,size+30);halo.addColorStop(0,col+'33');halo.addColorStop(1,col+'00');circle(c,0,0,size+30,halo);c.rotate(t*.11);circle(c,0,0,size+13,null,col+'70',1.3);for(let j=0;j<8;j++){let ang=j*tau/8;circle(c,Math.cos(ang)*(size+13),Math.sin(ang)*(size+13),2.5,col+'a0')}c.rotate(-t*.11);
 if(e.shape==='moth'){for(let s of [-1,1]){poly(c,[[0,0],[s*size,-30],[s*(size+8),4],[s*25,42],[s*6,21]],col+'80','#eee0ff');poly(c,[[s*12,-9],[s*(size-7),-15],[s*24,21]],'#ffe5bd80')}iconGem(c,0,0,26,'#b8a0ee')}
 else if(e.shape==='shell'){poly(c,[[-47,7],[-31,-36],[9,-45],[41,-21],[49,14],[19,39],[-22,36]],'#6887a8',col,2);iconGem(c,0,-5,30,col);line(c,-32,21,30,21,'#ebf4ff88',3)}
 else if(e.shape==='moss'){for(let j=0;j<7;j++){let a=j*tau/7+.3;circle(c,Math.cos(a)*33,Math.sin(a)*33,18,'#658b7f',col+'90')}iconGem(c,0,0,31,col)}
 else if(e.shape==='twins'){for(let s of [-1,1]){c.save();c.translate(s*27,0);c.rotate(s*.18);iconGem(c,0,0,32,col);circle(c,0,-4,7,'#58414f');circle(c,0,-4,3,'#fff2d1');c.restore()}line(c,-10,14,10,14,'#fff0a4',3)}
 else{for(let j=0;j<10;j++){let a=j*tau/10;poly(c,[[Math.cos(a-.14)*34,Math.sin(a-.14)*34],[Math.cos(a)*(size+7),Math.sin(a)*(size+7)],[Math.cos(a+.14)*34,Math.sin(a+.14)*34]],col+'a0',col+'d0')}circle(c,0,0,35,'#342944',col,3);iconGem(c,0,0,22,col);if(e.shape==='king')poly(c,[[-25,-33],[-33,-65],[-10,-48],[0,-72],[13,-48],[32,-65],[25,-33]],'#efcc8b',col,2)}
 circle(c,-8,-3,4,'#fff9d3');circle(c,8,-3,4,'#fff9d3');c.restore()}
 drawCard(c,e,x,y,w,h,i){let p=getCard(e),sel=this.choice===i,enabled=p.cost<=this.energy;box(c,x,y,w,h,9,sel?'#3a3b61':'#202d45',sel?'#ffe3a8':p.c+'66',sel?2.2:1);circle(c,x+14,y+15,11,p.c);txt(c,p.cost,x+14,y+15,13,'#203147','center',800);txt(c,p.kind,x+w-13,y+16,11,p.c,'center',700);txt(c,p.name+(p.level?'+'+p.level:''),x+w/2,y+43,w<70?13:16,p.c,'center',800);
 switch(p.kind){case'攻':poly(c,[[x+w/2,y+58],[x+w/2+13,y+79],[x+w/2,y+97],[x+w/2-8,y+80]],p.c,'#ffffff95');break;case'护':poly(c,[[x+w/2-15,y+62],[x+w/2+15,y+62],[x+w/2+12,y+87],[x+w/2,y+98],[x+w/2-12,y+87]],p.c,'#ffffff95');break;default:iconGem(c,x+w/2,y+80,19,p.c)}
 const values=[];if(p.dmg)values.push('攻 '+p.dmg+(p.hits?'×'+p.hits:''));if(p.block)values.push('盾 '+p.block);if(p.heal)values.push('愈 '+p.heal);if(p.burn)values.push('燃 '+p.burn);if(p.weak)values.push('弱 '+p.weak);if(p.mark)values.push('印 '+p.mark);if(p.draw)values.push('抽 '+p.draw);if(p.energy)values.push('回能 '+p.energy);if(p.carry)values.push('留盾 '+p.carry);
 txt(c,values.slice(0,2).join(' / ').slice(0,13),x+w/2,y+116,w<73?10:11,'#e8f1ed','center');txt(c,p.exhaust?'消耗':values.slice(2).join(' ').slice(0,11),x+w/2,y+135,10,'#bed1e0','center');if(!enabled)box(c,x,y,w,h,9,'#080f2360')}
 draw(c){const col=this.level.accent;bg(c,this.bg,'#10192c','#251b3a',.20);box(c,15,16,450,648,16,'#11192b58','#8999b655');txt(c,this.level.name+' · 星灵牌局',30,39,21,col);if(this.state==='select'){txt(c,'自由冒险 · 可选六种路线 / 连战成长',30,72,13,'#bdcddd');txt(c,'根据敌方意图攻守，组合牌组突破首领',30,105,15,'#eaf3f5');for(let i=0;i<6;i++){let z=CARD_STAGES[i],y=146+i*62;box(c,25,y,430,54,9,i===this.selectedStage?'#303d56':'#202942',i===this.selectedStage?z.accent:'#465471');txt(c,'0'+(i+1),44,y+27,15,z.accent);txt(c,z.name,80,y+18,17,'#e7f0ee');txt(c,z.desc,80,y+39,12,'#b9ccce')}box(c,65,553,350,66,13,'#d8bf91','#fbe0a2');txt(c,'启程 · '+this.level.name,240,586,21,'#2a2d43','center',800);txt(c,'键盘：1-7 选牌  · 回车施放 · 空格结束回合',240,642,11,'#c0cede','center');return}
 if(this.state==='reward'){txt(c,'战斗胜利！选择一项成长奖励',30,87,22,'#ffe0a4');txt(c,'生命已恢复 8 点 · 当前 '+this.hp+'/'+this.maxhp,30,124,15,'#b8e4aa');for(let i=0;i<3;i++){let r=this.rewardChoices[i],y=207+i*112;box(c,36,y,408,97,13,'#273447',i===1?'#f4d39a':col,1.8);iconGem(c,68,y+40,19,col);txt(c,r.name,102,y+30,19,'#ffe4bc');txt(c,r.desc,102,y+60,13,'#c7e4db')}txt(c,'还有 '+(this.battles.length-this.completed)+' 场战斗 · 升级只对本局有效',240,580,14,'#c9e0ee','center');return}
 if(this.inspect){txt(c,'牌组一览 · '+this.deck.length+' 张',30,76,19,col);txt(c,'抽牌堆 '+this.pile.length+' / 弃牌 '+this.discard.length+' / 消耗 '+this.exhausted.length,30,109,14,'#c3d8e3');let count={};for(let e of this.deck){let k=e.id+'/'+e.level;count[k]=(count[k]||0)+1}let entries=Object.entries(count);for(let i=0;i<entries.length;i++){let [k,n]=entries[i],[id,l]=k.split('/'),x=30+(i%2)*215,y=150+Math.floor(i/2)*57;let p=getCard({id,level:+l});box(c,x,y,205,50,8,'#22314b',p.c+'66');txt(c,p.name+(+l?'+'+l:'')+' ×'+n,x+12,y+17,15,p.c);txt(c,p.cost+' 转能量 · '+p.note.slice(0,13),x+12,y+36,11,'#ccdae0')}rectText(c,'返回战场',100,600,280,44,col);return}
 const e=this.enemy,a=this.enemyIntent();box(c,28,60,424,48,10,'#1d2a40',col+'75');txt(c,'第 '+(this.battle+1)+'/'+this.battles.length+' 战',42,82,14,col);txt(c,'回合 '+this.turn+'/'+this.level.maxturn,435,82,14,'#bcd1e5','right');
 // Player & enemy illustrations and intention.
 box(c,28,117,424,208,12,'#152438ad','#647d9f60');c.save();c.translate(115,212+Math.sin(this.anim*1.5)*3);circle(c,0,0,42,'#213956','#92dcea',2);iconGem(c,0,-7,27,'#95c7f5');poly(c,[[-20,9],[-29,31],[0,40],[29,31],[20,9]],'#80cee499','#d2f3ff');c.restore();txt(c,'星灵旅者',115,277,14,'#c6eaff','center');txt(c,'盾 '+this.block+(this.poison?' · 侵蚀 '+this.poison:''),115,300,12,this.poison?'#afe09d':'#a7d5f2','center');
 this.drawEnemy(c);txt(c,e.name,312,259,17,e.c,'center');meter(c,233,275,159,9,e.hp/e.maxhp,'#e5a1aa');txt(c,e.hp+'/'+e.maxhp+' HP'+(e.block?' · 盾 '+e.block:''),312,297,12,'#e9deec','center');
 for(let f of this.fx){c.save();c.globalAlpha=clamp(f.t*2,0,1);txt(c,f.s,f.x,f.y-(1-f.t)*29,14,f.color,'center',800);c.restore()}
 box(c,28,336,424,47,8,'#333049','#dd8b9870');txt(c,'敌方意图',41,353,12,'#ecc4d8');let actions=[];if(a.atk)actions.push('攻击 '+a.atk+(a.hits?'×'+a.hits:''));if(a.guard)actions.push('护甲 '+a.guard);if(a.toxin)actions.push('侵蚀 '+a.toxin);if(a.clean)actions.push('净化');txt(c,actions.join('  ·  '),435,358,15,'#ffd0bd','right');
 let status=[];if(e.weak)status.push('虚弱 '+e.weak);if(e.burn)status.push('燃伤 '+e.burn);if(e.mark)status.push('标记 '+e.mark);txt(c,status.length?status.join('  /  '):this.reserved?'留牌 '+getCard(this.reserved).name:'抽牌 '+this.pile.length+' · 弃牌 '+this.discard.length,30,400,13,'#b6cbe4');for(let i=0;i<this.cfg.energy+2;i++)circle(c,349+i*18,400,6,i<this.energy?'#fbe1a2':'#4c566d',i<this.energy?'#fff0c4':'#6a788e');
 let q=this.layout();for(let i=0;i<this.hand.length;i++)this.drawCard(c,this.hand[i],q.left+i*q.step,q.y,q.w,q.h,i);
 const selected=this.choice>=0?getCard(this.hand[this.choice]):null;txt(c,selected?selected.name+' · '+selected.note:'点选手牌查看，二次点按施放',240,584,12,selected?selected.c:'#b6c5d7','center');
 rectText(c,'牌库',28,599,101,40,col);rectText(c,'施放',139,599,139,40,'#ffe0a1',!!selected&&selected.cost<=this.energy);rectText(c,'结束回合',288,599,164,40,'#b9dbe7');txt(c,this.msgT>0?this.msg:'虚弱减少攻击 · 燃伤于敌回合扣除 · 标记强化攻击',240,652,11,'#c2cddd','center')
 }
}
// -------- MIST ISLE TEA LOUNGE --------
// Turn-based service. Every guest consumes exactly one shift (served or skipped).
// Money is real cash; purchases only consume money and add bounded inventory.
const LEAVES=[
 {name:'露芽绿茶',taste:'鲜爽',temp:75,time:35,c:'#b7e4a2',price:15,cost:4},
 {name:'琥珀红茶',taste:'蜜甜',temp:90,time:50,c:'#edb480',price:19,cost:5},
 {name:'岩桂乌龙',taste:'馥郁',temp:85,time:45,c:'#e6d592',price:21,cost:6},
 {name:'云纱白茶',taste:'清柔',temp:80,time:40,c:'#d6e6c6',price:18,cost:5},
 {name:'墨松熟茶',taste:'醇厚',temp:95,time:60,c:'#bc9f8b',price:23,cost:6},
 {name:'星花香茶',taste:'花香',temp:70,time:30,c:'#e9b6dc',price:22,cost:6}
];
const TOPS=[
 {name:'纯茶',short:'原味',c:'#d9eacf',cost:0},
 {name:'野蜜',short:'野蜜',c:'#f6cb78',cost:2},
 {name:'青柠',short:'青柠',c:'#b0e6a2',cost:2},
 {name:'云奶',short:'云奶',c:'#f9ede0',cost:3},
 {name:'薄荷',short:'薄荷',c:'#98dfdc',cost:2}
];
const GUESTS=[
 {kind:'学生',name:'小芙',color:'#dbbda2',budget:1.08,name2:'刚结束晨课'},
 {kind:'旅人',name:'阿遥',color:'#b7d8df',budget:1.18,name2:'想歇脚暖身'},
 {kind:'茶客',name:'林鹿',color:'#d0dfa5',budget:1.22,name2:'寻找故乡滋味'},
 {kind:'收藏家',name:'绒伯',color:'#dfb4dc',budget:1.55,name2:'偏爱精品茶'},
 {kind:'商人',name:'闻风',color:'#efc58d',budget:1.36,name2:'愿为高品相付费'},
 {kind:'祭典客',name:'弥灯',color:'#ffb6a2',budget:1.43,name2:'带着节日祝福'}
];
const TEA_STAGES=[
 {name:'晨雾新店',desc:'9轮 · 交付6 · 精酿3 · 2品类',rounds:9,served:6,perfect:3,variety:2,rep:7,profit:105,open:[0,1,3],cash:52,c:'#cbe8b3'},
 {name:'山径旅客',desc:'12轮 · 交付8 · 精酿5 · 3品类',rounds:12,served:8,perfect:5,variety:3,rep:9,profit:145,open:[0,1,2,3],cash:58,c:'#cfe1a7'},
 {name:'花香集市',desc:'14轮 · 交付10 · 精酿7 · 4品类',rounds:14,served:10,perfect:7,variety:4,rep:11,profit:185,open:[0,1,2,3,5],cash:60,c:'#efc8d9'},
 {name:'雨夜暖茶',desc:'15轮 · 交付11 · 精酿8 · 5品类；冷雾降温',rounds:15,served:11,perfect:8,variety:5,rep:13,profit:220,open:[0,1,2,3,4,5],cash:66,c:'#b5dfdf'},
 {name:'雅客评鉴',desc:'17轮 · 交付13 · 精酿10 · 5品类；水质变化',rounds:17,served:13,perfect:10,variety:5,rep:15,profit:260,open:[0,1,2,3,4,5],cash:68,c:'#f5d496'},
 {name:'月灯茶会',desc:'20轮 · 交付15 · 精酿12 · 6品类；多变气候',rounds:20,served:15,perfect:12,variety:6,rep:17,profit:315,open:[0,1,2,3,4,5],cash:72,c:'#fbd9af'}
];
const TIERS=[{name:'亲民',multiple:.86},{name:'标准',multiple:1},{name:'精品',multiple:1.27}];
const UPG=[
 {name:'稳温壶',cost:24,desc:'温度每偏5℃ 少扣4分'},
 {name:'精密沙漏',cost:22,desc:'时间每偏5秒 少扣3分'},
 {name:'宽格茶柜',cost:28,desc:'每种原料库存上限+3'},
 {name:'口碑茶签',cost:30,desc:'优质交付额外获得2金币'}
];
const TEA_MODE={casual:{cash:12,rep:10,budget:.12,penalty:.72},normal:{cash:0,rep:8,budget:0,penalty:1},expert:{cash:-4,rep:7,budget:-.04,penalty:1.12}};
class Tea{
 constructor(api){this.api=api;this.mode=mode(api);this.cfg=TEA_MODE[this.mode];this.campaign=stage(api);this.selectedStage=this.campaign?this.campaign-1:0;this.bg=art('tea');this.rng=rng(api.scenario?.quickPlay?api.scenario.seed:this.campaign?91287+this.campaign*541:Math.floor(Math.random()*4294967295));this.anim=0;this.done=false;this.state=this.campaign?'serve':'select';this.setup(this.selectedStage)}
 setup(i){this.selectedStage=i;this.level=TEA_STAGES[i];this.bg=art(i>=2?'scene-tea-pavilion':'tea');this.blends=i>=2;this.blendServed=0;this.blendPrecise=0;this.blendLeaf=null;this.blendRatio=1;this.round=1;this.money=this.level.cash+this.cfg.cash;this.startMoney=this.money;this.rep=this.cfg.rep;this.score=0;this.served=0;this.precise=0;this.skips=0;this.fail=0;this.sales=0;this.spent=0;this.variety=new Set();this.upgrades=[false,false,false,false];this.stock=LEAVES.map((_,j)=>this.level.open.includes(j)?(this.mode==='casual'?3:2):0);this.garnish=[0,2,2,2,2];this.selectLeaf=this.level.open[0];this.addon=0;this.setTemp=80;this.setTime=40;this.price=1;this.msg='';this.msgT=0;this.overlay=null;this.lastOrder=null;this.history=[];this.orders=[];this.done=false;
 // Balanced coverage: each complete batch contains every available flavor before repeats.
 let pool=[];for(let r=0;r<this.level.rounds;r++){if(!pool.length)pool=shuffled(this.level.open,this.rng);let leaf=pool.pop(),customer=(r+Math.floor(this.rng()*GUESTS.length)+i)%GUESTS.length,top=r===0?0:(r*3+i+Math.floor(this.rng()*4))%5;this.orders.push({leaf,customer,top})}
 const blendCount=[0,0,3,5,7,9][i]+(i>=2&&this.mode==='expert'?1:0)-(i>=2&&this.mode==='casual'?1:0);this.blendGoal=Math.max(0,Math.ceil(blendCount*.67));for(let j=0;j<blendCount;j++){const r=1+Math.floor(j*(this.level.rounds-1)/blendCount),o=this.orders[r],others=this.level.open.filter(k=>k!==o.leaf);o.blend=others[Math.floor(this.rng()*others.length)];o.ratio=i>=3&&(j+i)%2===0?2:1}
 this.state=this.campaign?'serve':'select'}
 changeStage(i){if(this.state!=='select')return;this.setup((i+6)%6);playSound(this.api,'move')}
 begin(){if(this.state!=='select')return;this.state='serve';this.notify('阅读客人要求，选茶叶、温度、时间和配料；留心预算')}
 notify(s){this.msg=s;this.msgT=4}
 guest(){return this.orders[Math.min(this.round-1,this.orders.length-1)]}
 weather(){let x=this.selectedStage,r=this.round;return {temp:x>=3&&(r%3===0||x===5&&r%5===1)?-5:0,time:x>=4&&r%4===0?5:x===5&&r%4===2?-5:0}}
 basePrice(primary,secondary=null,ratio=1){return LEAVES[primary].price+(secondary===null?0:Math.round(LEAVES[secondary].price*.62)+(ratio===2?8:0))}
 quote(order=this.guest()){let p=GUESTS[order.customer];return Math.floor((this.basePrice(order.leaf,order.blend??null,order.ratio??1)+(order.top?4:0))*(p.budget+this.cfg.budget))}
 recipe(primary=this.selectLeaf,secondary=this.blendLeaf,ratio=this.blendRatio){let a=LEAVES[primary];if(secondary===null)return {temp:a.temp,time:a.time};let b=LEAVES[secondary],w=ratio===2?2:1;return {temp:Math.round((a.temp*w+b.temp)/(w+1)/5)*5,time:Math.round((a.time*w+b.time)/(w+1)/5)*5}}
 blendMatches(order=this.guest()){return (order.blend??null)===this.blendLeaf&&(this.blendLeaf===null||this.blendRatio===order.ratio)}
 selectBlend(i,ratio=this.blendRatio){if(!this.blends||this.done||this.overlay!=='blend'||i!==null&&(!this.level.open.includes(i)||i===this.selectLeaf)||![1,2].includes(ratio))return false;this.blendLeaf=i;this.blendRatio=ratio;this.overlay=null;this.notify(i===null?'恢复单品冲泡':'已配 '+LEAVES[i].name+' · '+ratio+':1');return true}
 requiredStock(){return this.stock[this.selectLeaf]>=(this.blendLeaf!==null?this.blendRatio:1)&&(this.blendLeaf===null||this.stock[this.blendLeaf]>0)}
 actual(){const w=this.weather();return {temp:this.setTemp+w.temp,time:this.setTime+w.time}}
 invoice(){return Math.round((this.basePrice(this.selectLeaf,this.blendLeaf,this.blendRatio)+(this.addon?4:0))*TIERS[this.price].multiple)}
 quality(){let order=this.guest(),leaf=this.recipe(),a=this.actual();
 let temp=Math.abs(a.temp-leaf.temp)/5,dur=Math.abs(a.time-leaf.time)/5;
 let base=100-(this.selectLeaf!==order.leaf?47:0)-(this.addon!==order.top?23:0)-(this.blendMatches(order)?0:44)-temp*(this.upgrades[0]?4:8)-dur*(this.upgrades[1]?4:7);
 return Math.max(0,Math.floor(base-(100-base)*(this.cfg.penalty-1)))}
 canServe(){return this.state==='serve'&&!this.overlay&&!this.done&&this.requiredStock()&&(this.addon===0||this.garnish[this.addon]>0)}
 capacity(){return 6+(this.upgrades[2]?3:0)}
 buyTea(i){if(this.done||this.overlay!=='market'||!this.level.open.includes(i))return false;let qty=Math.min(3,this.capacity()-this.stock[i]),cost=qty*LEAVES[i].cost;if(qty<=0||this.money<cost){this.notify('库存已满或金币不足');return false}this.stock[i]+=qty;this.money-=cost;this.spent+=cost;this.notify('采购 '+LEAVES[i].name+' ×'+qty);playSound(this.api,'collect');return true}
 buyTop(i){if(this.done||this.overlay!=='market'||i<1||i>4)return false;let qty=Math.min(3,this.capacity()-this.garnish[i]),cost=qty*TOPS[i].cost;if(qty<=0||this.money<cost){this.notify('库存已满或金币不足');return false}this.garnish[i]+=qty;this.money-=cost;this.spent+=cost;this.notify('补货 '+TOPS[i].name+' ×'+qty);playSound(this.api,'collect');return true}
 buyUpgrade(i){if(this.done||this.overlay!=='market'||i<0||i>3||this.upgrades[i]||this.money<UPG[i].cost)return false;this.upgrades[i]=true;this.money-=UPG[i].cost;this.spent+=UPG[i].cost;this.notify(UPG[i].name+' 已启用，本局持续生效');playSound(this.api,'boost');return true}
 selectTea(i){if(!this.level.open.includes(i))return false;this.selectLeaf=i;if(this.blendLeaf===i){this.blendLeaf=null;this.blendRatio=1}playSound(this.api,'move');return true}
 serve(){if(!this.canServe()){this.notify('茶叶或配料缺货，请先采购');return false}let order=this.guest(),g=GUESTS[order.customer],q=this.quality(),p=this.invoice(),budget=this.quote(order),ok=this.selectLeaf===order.leaf&&this.addon===order.top&&this.blendMatches(order)&&q>=65&&p<=budget&&(this.price!==2||q>=90),perfect=q>=96&&this.selectLeaf===order.leaf&&this.addon===order.top&&this.blendMatches(order);this.stock[this.selectLeaf]-=this.blendLeaf!==null?this.blendRatio:1;if(this.blendLeaf!==null)this.stock[this.blendLeaf]--;if(this.addon)this.garnish[this.addon]--;
 let earn=0,delta=0,comment;if(ok){let bonus=perfect?3:q>=85?1:0;earn=p+bonus+(this.upgrades[3]&&q>=90?2:0);this.money+=earn;this.sales+=earn;this.served++;this.variety.add(this.selectLeaf);if(this.blendLeaf!==null){this.blendServed++;this.variety.add(this.blendLeaf);if(perfect)this.blendPrecise++}if(perfect)this.precise++;delta=q>=96?2:q>=85?1:0;comment=q>=96?'精酿 · 客人非常满意':q>=85?'好茶 · 香气恰到好处':'交付成功 · 仍可提高工艺';this.score+=90+(perfect?45:Math.floor(q*.25))+earn;playSound(this.api,perfect?'win':'collect')}
 else{delta=-2;this.fail++;comment=this.selectLeaf!==order.leaf||this.addon!==order.top||!this.blendMatches(order)?'茶叶、拼配比例或配料不符订单':p>budget?'价格超出客人预算':this.price===2&&q<90?'精品茶未达到客人要求':'口味或冲泡参数不理想';playSound(this.api,'hit')}
 this.rep=clamp(this.rep+delta,0,24);this.lastOrder={ok,perfect,comment,quality:q,earn,delta,guest:g.kind,blend:this.blendLeaf,ratio:this.blendRatio};this.history.push({...this.lastOrder,round:this.round});this.advance();return true}
 skip(){if(this.done||this.state!=='serve'||this.overlay)return false;this.skips++;this.rep=Math.max(0,this.rep-1);this.lastOrder={ok:false,perfect:false,comment:'婉拒了订单',quality:0,earn:0,delta:-1,guest:GUESTS[this.guest().customer].kind};this.history.push({...this.lastOrder,round:this.round});this.advance();return true}
 advance(){if(this.rep<=0){this.finish(false,'信誉耗尽，茶社提前收摊');return}if(this.round>=this.level.rounds){this.finish(this.meets());return}this.round++;this.price=1;this.addon=0;this.blendLeaf=null;this.blendRatio=1;this.notify(this.lastOrder.comment+(this.lastOrder.earn?' · +'+this.lastOrder.earn+' 金币':''));}
 meets(){const l=this.level;return this.served>=l.served&&this.blendServed>=this.blendGoal&&this.precise>=l.perfect&&this.variety.size>=l.variety&&this.rep>=l.rep&&this.money-this.startMoney>=l.profit}
 finish(ok,reason=''){if(this.done)return;this.done=true;this.state='ended';this.overlay=null;let net=this.money-this.startMoney;this.score+=Math.max(0,net)*2+this.variety.size*35+this.rep*7+(ok?250:0);this.api.end(Math.round(this.score),ok?'月灯茶会 · 营业圆满':'雾岛茶社 · 收摊复盘',ok?'完成所有服务、精酿、品类、信誉与净赚目标。':reason||'未全部满足经营目标，可改进冲泡和价格策略。',[['完整交付',this.served+'/'+this.level.served],['精酿杯数',this.precise+'/'+this.level.perfect],['拼配交付',this.blendServed+'/'+this.blendGoal],['茶叶品类',this.variety.size+'/'+this.level.variety],['信誉',this.rep+'/'+this.level.rep],['净赚',net+'/'+this.level.profit],['失败 / 跳过',this.fail+' / '+this.skips]],{campaignQualified:!!ok,reason:ok?'':reason||'实际服务、精酿、品类、信誉与净赚目标尚未全部达成'})}
 hud(){if(this.state==='select')return [{label:'茶社路线',value:(this.selectedStage+1)+'/6',color:this.level.c},{label:'班次',value:this.level.rounds},{label:'初始金币',value:this.startMoney},{label:'茶叶品类',value:this.level.open.length}];return [{label:'金币',value:this.money,color:'#f8d497'},{label:'班次',value:this.round+'/'+this.level.rounds,pct:this.round/this.level.rounds},{label:'精酿',value:this.precise+'/'+this.level.perfect,pct:clamp(this.precise/this.level.perfect,0,1),color:'#bfe4a9'},{label:'信誉',value:this.rep+'/24',pct:this.rep/24,color:'#bde2df'}]}
 control(){if(this.state==='select')return btn('prev','‹ 茶市')+btn('next','茶市 ›')+btn('begin','开张',true,true);if(this.overlay)return btn('close','返回茶桌',true,true);if(this.state==='serve')return btn('serve','交付',this.canServe(),true)+btn('market','采购')+btn('recipe','茶谱')+(this.blends?btn('blend','拼配',true,this.blendLeaf!==null):'')+btn('skip','婉拒');return ''}
 action(a){if(this.done)return;if(this.state==='select'){if(a==='prev')this.changeStage(this.selectedStage-1);if(a==='next')this.changeStage(this.selectedStage+1);if(a==='begin')this.begin();return}if(a==='close'){this.overlay=null;return}if(this.overlay==='market'){if(a.startsWith('buytea'))this.buyTea(+a.slice(6));if(a.startsWith('buytop'))this.buyTop(+a.slice(6));if(a.startsWith('upgrade'))this.buyUpgrade(+a.slice(7));return}if(this.overlay)return;
 if(a==='serve')this.serve();else if(a==='skip')this.skip();else if(a==='market')this.overlay='market';else if(a==='recipe')this.overlay='recipe';else if(a==='blend'&&this.blends)this.overlay='blend';else if(a.startsWith('leaf'))this.selectTea(+a.slice(4));else if(a.startsWith('top')){let j=+a.slice(3);if(j>=0&&j<5)this.addon=j}else if(a.startsWith('price')){let j=+a.slice(5);if(j>=0&&j<3)this.price=j}else if(a==='temp-')this.setTemp=clamp(this.setTemp-5,65,100);else if(a==='temp+')this.setTemp=clamp(this.setTemp+5,65,100);else if(a==='time-')this.setTime=clamp(this.setTime-5,25,70);else if(a==='time+')this.setTime=clamp(this.setTime+5,25,70)}
 pointer(type,x,y){if(type!=='down'||this.done)return;if(this.state==='select'){if(inBox(x,y,24,145,432,372)){let i=Math.floor((y-145)/62);if(i<6)this.changeStage(i)}else if(inBox(x,y,65,553,350,66))this.begin();return}
 if(this.overlay==='blend'){for(let i=0;i<6;i++){let rowY=148+i*63;if(inBox(x,y,28,rowY,424,56)){if(x>=330)return this.selectBlend(i,2);if(x>=235)return this.selectBlend(i,1);return}}if(inBox(x,y,28,548,424,50))return this.selectBlend(null,1);if(y>=615)this.overlay=null;return}
 if(this.overlay==='market'){
 for(let i=0;i<6;i++)if(inBox(x,y,28+(i%2)*217,100+Math.floor(i/2)*65,208,58))return this.buyTea(i);
 for(let i=1;i<=4;i++)if(inBox(x,y,28+(i-1)*108,330,103,62))return this.buyTop(i);
 for(let i=0;i<4;i++)if(inBox(x,y,28+(i%2)*217,430+Math.floor(i/2)*67,208,59))return this.buyUpgrade(i);
 if(y>=615)this.overlay=null;return
 }if(this.overlay==='recipe'){if(y>=615)this.overlay=null;return}
 for(let i=0;i<6;i++)if(inBox(x,y,26+(i%3)*145,223+Math.floor(i/3)*64,138,58))return this.selectTea(i);
 if(inBox(x,y,28,365,48,56))return this.action('temp-');if(inBox(x,y,188,365,48,56))return this.action('temp+');
 if(inBox(x,y,244,365,48,56))return this.action('time-');if(inBox(x,y,404,365,48,56))return this.action('time+');
 for(let i=0;i<5;i++)if(inBox(x,y,26+i*87,447,82,51))return this.action('top'+i);
 for(let i=0;i<3;i++)if(inBox(x,y,26+i*145,533,138,49))return this.action('price'+i);
 }
 key(k,d){if(!d||this.done)return;if(this.state==='select'){if(k==='ArrowLeft'||k==='ArrowUp')this.changeStage(this.selectedStage-1);if(k==='ArrowRight'||k==='ArrowDown')this.changeStage(this.selectedStage+1);if(k==='Enter')this.begin();return}if(k==='Escape'&&this.overlay){this.overlay=null;return}if(this.overlay==='blend'){if(k==='0')this.selectBlend(null,1);else if(/^[1-6]$/.test(k))this.selectBlend(+k-1,1);else if('qwerty'.includes(k.toLowerCase())&&k.length===1)this.selectBlend('qwerty'.indexOf(k.toLowerCase()),2);return}if(this.overlay)return;if(/^[1-6]$/.test(k))this.selectTea(+k-1);if(k==='ArrowUp')this.action('temp+');if(k==='ArrowDown')this.action('temp-');if(k==='ArrowLeft')this.action('time-');if(k==='ArrowRight')this.action('time+');if(k==='Enter')this.serve();if(k==='m'||k==='M')this.overlay='market';if(k==='r'||k==='R')this.overlay='recipe';if((k==='b'||k==='B')&&this.blends)this.overlay='blend'}
 update(dt){this.anim+=Math.max(0,dt);this.msgT=Math.max(0,this.msgT-dt)}
 leafIcon(c,x,y,r,col){c.save();c.translate(x,y);c.rotate(-.6);c.beginPath();c.ellipse(0,0,r*.42,r,0,0,tau);c.fillStyle=col;c.fill();line(c,0,-r*.6,0,r*.8,'#1b5e457e',1.5);c.restore()}
 drawGuest(c,x,y,col){circle(c,x,y,33,'#314258',col,1.5);poly(c,[[x-24,y-15],[x-24,y-38],[x-7,y-22],[x+7,y-22],[x+24,y-38],[x+24,y-15]],col,'#f7e7d5aa');circle(c,x,y,24,col);circle(c,x-8,y-1,3,'#34434f');circle(c,x+8,y-1,3,'#34434f');poly(c,[[x-3,y+7],[x+3,y+7],[x,y+11]],'#52636c');box(c,x-22,y+18,44,20,7,'#d5a66d','#e7cf9a')}
 drawCup(c,x,y,col){box(c,x-23,y-9,42,33,7,col,'#fae9b6',1.5);c.beginPath();c.arc(x+20,y+5,9,-Math.PI/2,Math.PI/2);c.strokeStyle='#f7e4b9';c.lineWidth=4;c.stroke();line(c,x-36,y+27,x+38,y+27,'#d7cba6',3);for(let i=0;i<3;i++){let yy=((this.anim*13+i*12)%32);line(c,x-10+i*9,y-13-yy,x-8+i*9+Math.sin(this.anim+i)*4,y-22-yy,'#f4f0dcc0',2)}}
 draw(c){let l=this.level,col=l.c;bg(c,this.bg,'#182e30','#2a3535',.22);box(c,13,14,454,652,18,'#192b2e70','#a4c6b45e');txt(c,'雾岛茶社 · '+l.name,28,38,20,col, 'left',800);
 if(this.state==='select'){txt(c,'选择一场独立营业挑战',28,77,16,'#d6e6d5');txt(c,'不是手速：看订单、配方、预算，合理进货！',28,104,14,'#e9e3c4');for(let i=0;i<6;i++){let o=TEA_STAGES[i],y=145+i*62;box(c,24,y,432,55,9,i===this.selectedStage?'#3d5046':'#253c40',i===this.selectedStage?o.c:'#6b9184');txt(c,'0'+(i+1),40,y+27,15,o.c);txt(c,o.name,80,y+18,17,o.c);txt(c,o.desc.split('；')[0]+' · 净赚'+o.profit,80,y+40,12,'#d2e1d5')}box(c,65,553,350,66,13,'#dfd09a','#fbecbc');txt(c,'开张 · '+l.name,240,585,22,'#334435','center',800);txt(c,'库存采购不占班次 · 每个订单消耗一个营业班次',240,639,12,'#d4e4d4','center');return}
 if(this.overlay==='market'){txt(c,'采购账本 · '+this.money+' 金币',28,75,18,'#f5d193');for(let i=0;i<6;i++){let p=LEAVES[i],x=28+i%2*217,y=100+Math.floor(i/2)*65,on=l.open.includes(i),qty=Math.min(3,this.capacity()-this.stock[i]),cost=qty*p.cost;box(c,x,y,208,58,8,on?'#294441':'#273539',on?p.c+'9a':'#5b746d');this.leafIcon(c,x+18,y+21,10,on?p.c:'#788b82');txt(c,p.name,x+34,y+18,15,on?p.c:'#838e8b');txt(c,on?'库存 '+this.stock[i]+'/'+this.capacity()+' · '+(qty>0?'补'+qty+' 需'+cost+'币':'已满'):'本关未开放',x+11,y+43,12,'#e1e9d7')}
 txt(c,'配料补货',28,311,16,col);for(let i=1;i<=4;i++){let p=TOPS[i],x=28+(i-1)*108,qty=Math.min(3,this.capacity()-this.garnish[i]);box(c,x,330,103,62,8,'#304541',p.c+'95');txt(c,p.name,x+51,348,15,p.c,'center');txt(c,'余 '+this.garnish[i],x+51,367,11,'#e7ebcd','center');txt(c,qty?'补 '+qty+' / '+qty*p.cost+'币':'库存已满',x+51,383,10,'#dce5c8','center')}
 txt(c,'一次性设施升级',28,411,16,col);for(let i=0;i<4;i++){let p=UPG[i],x=28+i%2*217,y=430+Math.floor(i/2)*67;box(c,x,y,208,59,8,this.upgrades[i]?'#3e5544':'#29423e',this.upgrades[i]?'#dcf0bd':'#dcd4aa80');txt(c,p.name,x+11,y+17,15,'#efdfb6');txt(c,this.upgrades[i]?'已启用':p.cost+' 币',x+195,y+19,12,'#d4eac4','right');txt(c,p.desc,x+10,y+42,12,'#c6e6d5')}
 txt(c,this.msgT?this.msg:'点击可采购一组，余额不足不会扣钱',240,590,13,'#ecdab6','center');rectText(c,'返回茶桌',84,615,312,37,col);return}
 if(this.overlay==='blend'){txt(c,'拼配工艺 · 主茶 '+LEAVES[this.selectLeaf].name,28,78,18,'#f5d9a3');txt(c,'1:1 各用1份 · 2:1 主茶2份、副茶1份',28,107,14,'#c8e4c9');for(let i=0;i<6;i++){let p=LEAVES[i],y=148+i*63,on=l.open.includes(i)&&i!==this.selectLeaf;box(c,28,y,424,56,9,on?'#29463c':'#263836',on?p.c+'90':'#567270');txt(c,p.name,40,y+16,16,on?p.c:'#82948d');txt(c,'余 '+this.stock[i],40,y+38,11,'#dce9d7');for(let j=1;j<=2;j++){let r=this.recipe(this.selectLeaf,i,j),x=j===1?235:330;box(c,x,y+5,92,46,7,on?'#526c51':'#384840',on?'#d9e3ad':'#566e61');txt(c,j+':1',x+46,y+17,14,'#f7e1ad','center');txt(c,r.temp+'℃/'+r.time+'s',x+46,y+35,11,'#dfebcf','center')}}rectText(c,'恢复单品茶',28,548,424,50,col);rectText(c,'返回茶桌',84,615,312,37,col);return}
 if(this.overlay==='recipe'){txt(c,'冲泡茶谱 · 留意天气对实际参数的影响',28,78,16,'#e8e0c0');for(let i=0;i<6;i++){let p=LEAVES[i],y=112+i*72;box(c,30,y,420,64,10,'#2c4540',p.c+'80');this.leafIcon(c,58,y+30,18,p.c);txt(c,p.name+' · '+p.taste,91,y+18,17,p.c);txt(c,'理想温度 '+p.temp+'℃ / 时间 '+p.time+'秒  · 基准价 '+p.price,91,y+43,13,'#dae6cf')}txt(c,'茶叶正确 + 温度/时间准确 + 配料匹配＝精酿',240,570,13,col,'center');rectText(c,'返回茶桌',84,615,312,37,col);return}
 let o=this.guest(),p=LEAVES[o.leaf],person=GUESTS[o.customer],weather=this.weather(),actual=this.actual(),net=this.money-this.startMoney;
 let names=[['交付',this.served,l.served],['精酿',this.precise,l.perfect],['品类',this.variety.size,l.variety],['信誉',this.rep,l.rep],['净赚',net,l.profit]];
 for(let i=0;i<5;i++){let [a,v,need]=names[i],x=24+i*87;box(c,x,59,82,47,7,v>=need?'#465a49':'#29413f',v>=need?'#bfe1ac':'#6c9588');txt(c,a,x+41,72,12,'#c9dfc8','center');txt(c,v+'/'+need,x+41,91,15,v>=need?'#d7f4b7':'#efe0b3','center')}
 box(c,26,115,428,95,10,'#344940','#b7cfa87c');this.drawGuest(c,66,158,person.color);txt(c,person.name+' · '+person.kind,110,134,16,person.color);txt(c,o.blend!==undefined?p.taste+' + '+LEAVES[o.blend].taste+' '+o.ratio+':1 · '+TOPS[o.top].name:'想要 '+p.taste+' 的茶 · 配料 '+TOPS[o.top].name,110,160,14,'#f3e6bf');txt(c,'预算 '+this.quote(o)+' 币'+(this.blends?' · 拼配 '+this.blendServed+'/'+this.blendGoal:'  /  '+person.name2),110,188,13,'#d7e5d5');
 for(let i=0;i<6;i++){let a=LEAVES[i],x=26+i%3*145,y=223+Math.floor(i/3)*64,on=l.open.includes(i),sel=this.selectLeaf===i;box(c,x,y,138,58,8,sel?'#557357':on?'#2b4541':'#263536',sel?'#f4db99':on?a.c+'60':'#566b62',sel?1.8:1);this.leafIcon(c,x+17,y+19,10,on?a.c:'#7f8d82');txt(c,a.name,x+31,y+17,14,on?a.c:'#7b9184');txt(c,on?a.taste+' '+a.temp+'℃/'+a.time+'s':'未开放',x+8,y+39,11,'#d8e6d0');if(on)txt(c,'余'+this.stock[i],x+131,y+39,10,this.stock[i]?'#f7e8b4':'#ffb5a6','right')}
 txt(c,(this.blendLeaf!==null?'副茶 '+LEAVES[this.blendLeaf].name+' '+this.blendRatio+':1 · ':'冲泡参数 · ')+(weather.temp?'冷雾 −5℃':'风温稳定')+(weather.time?' · 浸泡 '+(weather.time>0?'+':'')+weather.time+'s':''),28,350,13,col);rectText(c,'−',28,365,48,56,col);box(c,80,365,104,56,8,'#30453e','#c6dfb1a0');txt(c,this.setTemp+'℃',132,385,19,'#f7d9ad','center',800);txt(c,'实际 '+actual.temp+'℃',132,407,11,'#cfe2cc','center');rectText(c,'+',188,365,48,56,col);rectText(c,'−',244,365,48,56,col);box(c,296,365,104,56,8,'#30453e','#c6dfb1a0');txt(c,this.setTime+'s',348,385,19,'#f7d9ad','center',800);txt(c,'实际 '+actual.time+'s',348,407,11,'#cfe2cc','center');rectText(c,'+',404,365,48,56,col);
 txt(c,'选择配料',28,435,13,col);for(let i=0;i<5;i++){let a=TOPS[i],x=26+i*87,sel=this.addon===i;box(c,x,447,82,51,8,sel?'#526c52':'#2e4441',sel?'#f3dc99':a.c+'65',sel?1.8:1);txt(c,a.name,x+41,465,15,a.c,'center');txt(c,i?'余 '+this.garnish[i]:'不消耗',x+41,485,11,i&&!this.garnish[i]?'#ffac9c':'#d6e8cd','center')}
 txt(c,'报价 / 品质预估 '+(this.quality()>=96?'精酿':this.quality()>=85?'优质':this.quality()>=65?'可交付':'需调整'),28,520,13,'#e9d5a6');for(let i=0;i<3;i++){let price=Math.round((this.basePrice(this.selectLeaf,this.blendLeaf,this.blendRatio)+(this.addon?4:0))*TIERS[i].multiple),sel=this.price===i;box(c,26+i*145,533,138,49,8,sel?'#6b6545':'#2c4240',sel?'#ffdf99':'#a8bfa270',sel?1.8:1);txt(c,TIERS[i].name,95+i*145,549,14,'#f2dca4','center');txt(c,price+' 币',95+i*145,568,15,price>this.quote(o)?'#ffb3a4':'#d5eebb','center')}
 const q=this.quality(),price=this.invoice(),enough=this.requiredStock()&&(!this.addon||this.garnish[this.addon]>0);box(c,26,595,428,52,8,'#223938','#9fbaa17d');this.drawCup(c,65,615,LEAVES[this.selectLeaf].c);txt(c,!enough?'原料缺货 · 先采购':price>this.quote(o)?'超出预算':'确认后本班次交付',114,611,14,!enough||price>this.quote(o)?'#ffbaa8':'#f0e0b9');txt(c,this.msgT?this.msg:'每杯品质与售价决定最终收益',114,632,11,'#c7e1cd')
 }
}
g.ArcadeNew=g.ArcadeNew||{};
g.ArcadeNew.cards=Cards;
g.ArcadeNew.tea=Tea;
g.NovaCardsShop={CARD,CARD_STAGES,ENEMY,LEAVES,TOPS,TEA_STAGES,UPG,getCard};
})(typeof window==='undefined'?globalThis:window);

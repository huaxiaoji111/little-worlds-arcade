/*! 12.0 · Master chapters and linked world tours. Historic campaign/league state remains independent. */
(function(g){
'use strict';
const D=g.Dream,{Game,rng,rect,txt,wrap,clamp}=D;
const definitions={
 luminaries:{title:'双极灯阵',icon:'master-sun',desc:'正交与斜向开关、封印、目标灯纹；真正的二元线性机关。',stages:[['双极初阵','十字与斜向开关'],['封印灯廊','不可操作的封印格'],['异色星图','指定亮暗纹'],['调光圣殿','混合开关、封印、异色目标']]},
 crystalpath:{title:'跃迁晶泉',icon:'master-portal',desc:'跨越水晶传送门、顺序路标和封闭边，规划完整水路。',stages:[['浮泉跃迁','一对跃迁门'],['双泉联结','两对跃迁门'],['冰阶封线','封闭边与两处跃迁'],['万泉之心','三处跃迁与顺序路标']]},
 inksum:{title:'墨印密契',icon:'master-scroll',desc:'在行列和之外满足不同颜色墨印的数量与和，锁定给定格。',stages:[['双印初读','2 种墨印配额'],['三印秘卷','3 种墨印配额'],['金印封章','固定墨格与配额'],['万数典藏','4 种墨印和固定格']]},
 mirrorloom:{title:'双面镜庭',icon:'master-mirror',desc:'镜片同时具有花色与正反面，翻镜转阵、固定镜格与独立翻面。',stages:[['双面初镜','转阵同时翻面'],['琉璃锁纹','固定镜格'],['镜面逆光','独立翻面工具'],['万镜层光','固定格与双面组合']]},
 parcels:{title:'雪岭双栈',icon:'master-parcel',desc:'双件起吊、按颜色分区存放的易碎件与非升序投递清单。',stages:[['双包起吊','双件搬运'],['冷链特派','易碎品指定邮栈'],['节日急件','非连续送件顺序'],['极寒总调度','组合规则与能量预算']]},
 tideforge:{title:'潮炉生产线',icon:'master-core',desc:'双设备同时运行、配方时长与在制库存，提前安排潮汐交付。',stages:[['潮汐双炉','两台设备并行'],['净水排程','2/3 拍工单'],['深海契约','同时生产与交付'],['晶炉时限','严格工期与库存']]},
 orchard:{title:'彩果百篮',icon:'master-basket',desc:'每只篮子有果色配额，必须旋转不规则形状并准确装入。',stages:[['彩果小圃','双果色配额'],['花径拼篮','三类果色'],['金果丰收','不规则随机分区'],['丰岁图卷','多篮、多色、紧凑空间']]},
 banquet:{title:'双席龙宴',icon:'master-bowl',desc:'每客两道菜、口味禁忌和热度，分配有限库存与调温资源。',stages:[['双道小宴','双道菜的共同库存'],['暖席春宴','菜品调温'],['香料禁忌','口味排斥条件'],['群龙盛筵','双道菜、禁忌、紧热量预算']]},
 cometcourier:{title:'流星穿梭',icon:'master-wing',desc:'运动星门、阵风、推进能源与精准信件投递。',stages:[['活动门环','星门缓慢摆动'],['彗尾纷流','推进能量和侧风'],['精密投递','穿门并集齐邮印'],['银河极速','移动星门、风与邮印']]},
 moonstone:{title:'三跃月河',icon:'master-stone',desc:'同一次弹射通过两个中途光环并落入终环，绕开暗礁。',stages:[['双环水影','两段跳石判定'],['三环波纹','三段跳石判定'],['暗礁曲线','光环与禁入礁石'],['千波归月','三段与多障碍']]},
 leafglider:{title:'双轴风叶',icon:'master-feather',desc:'同时控制翼面倾角和飞行高度，迎战阵风与金羽窗口。',stages:[['双轴试飞','倾角与高度'],['风谷转向','更快风羽序列'],['高度航环','双轴判定与强风'],['云脊飞跃','更紧凑的双轴目标']]},
 sparkfest:{title:'四色星火',icon:'master-spark',desc:'彩色传导、万能棱镜、保护萤火，选择起爆时刻与星火。',stages:[['彩火初舞','同色星火才传播'],['棱镜连锁','跨色棱镜桥'],['护灯夜宴','避免触碰保护萤火'],['万色礼花','双色链、棱镜与保护灯']]}
};
const KEYS=Object.keys(definitions),hash=s=>{let h=2166136261;for(let c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),int=(v,max=1e7)=>Number.isFinite(Number(v))?Math.max(0,Math.min(max,Math.floor(Number(v)))):0;
function challenge(game,stage){if(!own(definitions,game)||!Number.isInteger(stage)||stage<1||stage>4)return null;let d=definitions[game],s=d.stages[stage-1];return {game,stage,name:s[0],desc:s[1],goal:1400+stage*200,seed:hash('littleworlds-master-v1:'+game+':'+stage)}}
class MasterGame extends Game{
 constructor(api,key){let m=api.master;if(!m||m.game!==key)throw Error('invalid master chapter');super({...api,scenario:{game:key,stage:m.stage,goal:m.goal},difficulty:'normal'},key);this.master=m;this.level=m.stage-1;this.selecting=false;this.badge=definitions[key].icon;this.loadSprites(this.badge);if(typeof Image!=='undefined'){this.scene=new Image();this.scene.src=g.ARCADE_IMAGES?.['elite-'+key]||'elite-'+key+'.webp'}}
 prepare(i){this.level=i;this.challenge=[this.master.name,this.master.goal,this.master.desc];this.goal=this.master.goal;this.random=rng(this.master.seed>>>0);this.done=false;this.time=0;this.score=0;this.fx=[];this.keys={};this.message='';this.messageTime=0;this.setup(i)}
 header(c){rect(c,12,10,456,66,15,'#101c2df2',this.accent+'88');this.sprite(c,this.badge,35,43,38,38);txt(c,definitions[this.id].title,61,30,20,this.accent);txt(c,'大师 '+(this.level+1)+'/4 · '+this.challenge[0],61,56,13,'#c4d6e7');txt(c,'目标 '+this.goal,453,30,15,'#f2f8ff','right');txt(c,'效率评级',453,55,12,'#e4cd96','right')}
 efficiency(used,par,hints=0){return clamp(1000-Math.max(0,used-par)*70-hints*120,0,1000)}
}
function initialRow(){return {attempts:0,best:0,stars:0,clears:0}}
function normalize(raw){let out={};for(let k of KEYS){out[k]=Array.from({length:4},(_,i)=>{let v=raw?.[k]?.[i]||{},c=challenge(k,i+1),best=int(v.best),stars=Math.min(3,int(v.stars),best>=c.goal?best>=c.goal+800?3:best>=c.goal+450?2:1:0);return {attempts:int(v.attempts),best,stars,clears:stars?Math.max(1,int(v.clears)):0}})}return out}
function row(r,k,s){return r.master?.[k]?.[s-1]||initialRow()}
function unlocked(r,k,s){return !!challenge(k,s)&&(s===1||row(r,k,s-1).stars>0)}
function summary(r,k){let a=k?(r.master?.[k]||[]):KEYS.flatMap(k=>r.master?.[k]||[]);return {clear:a.filter(x=>x.stars>0).length,stars:a.reduce((n,x)=>n+x.stars,0),gold:a.filter(x=>x.stars===3).length,total:k?4:KEYS.length*4}}
function canonical(c){let p=c&&challenge(c.game,c.stage);return p&&p.seed===c.seed&&p.goal===c.goal?p:null}
function begin(r,c){let p=canonical(c);if(!p||!unlocked(r,p.game,p.stage))return null;r.master[p.game][p.stage-1].attempts++;return {type:'master',game:p.game,stage:p.stage,seed:p.seed,goal:p.goal,used:false}}
function reward(r,out,xp,coins){let lv=g.ArcadeProgress.level(r.profile.xp).lv;out.xp=xp;out.coins=coins;r.profile.xp+=xp;r.profile.coins+=coins;r.profile.earned+=coins;if(g.ArcadeProgress.level(r.profile.xp).lv>lv)out.level=g.ArcadeProgress.level(r.profile.xp).lv}
function masterComplete(r,token,score,qualified){let out={record:false,xp:0,coins:0,finished:[],campaign:null,newMedals:0,master:{passed:false,best:0,stars:0}};if(!token||token.type!=='master'||token.used||!canonical(token)||!unlocked(r,token.game,token.stage))return out;token.used=true;let p=row(r,token.game,token.stage);score=int(score);let passed=qualified===true&&score>=token.goal;if(passed){let stars=score>=token.goal+800?3:score>=token.goal+450?2:1,inc=Math.max(0,stars-p.stars),first=!p.stars;out.record=score>p.best;p.best=Math.max(p.best,score);p.stars=Math.max(p.stars,stars);p.clears++;if(inc){reward(r,out,(first?100:0)+inc*45,(first?70:0)+inc*25);out.finished.push('大师评级提升 '+inc+' 枚星徽')}else out.finished.push('大师 · 重玩记录保留');out.master={passed,best:p.best,stars,highest:p.stars}}else out.master={passed,best:p.best,stars:0,highest:p.stars};return out}
// Every catalog title occurs exactly once across twelve seven-leg themed tours. The stage varies by leg.
const routes=[
 ['lamplight','灯谜寻踪','逻辑路径、纸灯与王冠','route-logic',['luminaries','garden','mosaic','prism','cipher','nonogram','crown']],
 ['atelier','晶艺工匠','创作、归档、图纹和数学','route-logic',['crystal','detective','weave','sudoku','slide','inksum','mirrorloom']],
 ['crossing','晶桥远航','连通、迷宫、机关和水路','route-logic',['rail','ruins','constella','aqueduct','bridges','maze','crystalpath']],
 ['market','街巷商旅','订单、店铺、市场与佳宴','route-trade',['alchemy','bakery','tea','inn','market','auction','banquet']],
 ['provisions','百物周转','采掘、生产、货运与仓配','route-trade',['factory','mine','cargo','gridpower','clockwork','dockyard','tideforge']],
 ['pastoral','草木丰年','农田、水土、文明与果园','route-trade',['camp','gardenlife','coral','habitat','rotation','orchard','balance']],
 ['postal','风云运路','调度、巡邮与多种空中路线','route-trade',['train','air','post','convoy','parcels','cometcourier','rescue']],
 ['skytrace','金羽飞行','滑翔、跳岛、航行与风羽','route-sky',['jump','sail','glide','windrace','leafglider','sling','lander']],
 ['tideglow','静水流光','海底、雾港、潮汐和月河','route-sky',['reef','fish','photo','beacon','rain','curl','moonstone']],
 ['starlight','星宙回声','音乐、重力、穿针与礼花','route-sky',['rhythm','orbit','echo','observatory','thread','orbitfall','sparkfest']],
 ['arena','星陨竞技','战术、弹球、护盾与防线','route-cosmos',['starcore','defense','pinball','tactics','forge','shield','archery']],
 ['craft','万象之契','牌组、吊装、领地与四色构造','route-cosmos',['cards','crane','amber','lantern','museum','domino','flood']]
].map(([id,title,desc,art,keys])=>({id,title,desc,art,legs:keys.map((game,j)=>({game,stage:[1,2,1,2,3,2,3][j]}))}));
const routeById=id=>routes.find(t=>t.id===id);
function normalizeTours(raw){let out={};for(let t of routes){let v=raw?.[t.id]||{},a=v.active,active=null,best=int(v.best,100000),stars=best>=7000?Math.min(3,int(v.stars)):0,serial=int(v.serial,1e8);if(a&&Number.isInteger(a.leg)&&a.leg>=0&&a.leg<t.legs.length&&Number.isInteger(a.tickets)&&a.tickets>=0&&a.tickets<=3&&a.serial===serial){active={serial,leg:a.leg,tickets:a.tickets,score:int(a.score,100000),streak:Math.min(a.leg,int(a.streak)),attempts:int(a.attempts),pending:a.pending===true}}out[t.id]={stars,best,clears:stars?Math.max(1,int(v.clears)):0,serial,active}}return out}
function init(r){r.master=normalize(r.master);r.tours=normalizeTours(r.tours);for(let t of routes){let v=r.tours[t.id],a=v.active;if(a?.pending){a.pending=false;a.streak=0;if(a.tickets>0)a.tickets--;else v.active=null}}return r}
function tourRow(r,id){return r.tours?.[id]||{stars:0,best:0,clears:0,serial:0,active:null}}
function startTour(r,id){let t=routeById(id);if(!t)return null;let v=r.tours[id];v.serial=v.serial>=1e8?1:v.serial+1;v.active={serial:v.serial,leg:0,tickets:3,score:0,streak:0,attempts:0,pending:false};return v.active}
function tourLeg(r,id){let t=routeById(id),a=tourRow(r,id).active;if(!t||!a||a.leg>=t.legs.length)return null;let l=t.legs[a.leg],sc=g.ArcadeOdyssey.scenario(l.game,l.stage);return {id,serial:a.serial,index:a.leg,game:l.game,stage:l.stage,goal:sc.goal}}
function beginTour(r,l){let c=l&&tourLeg(r,l.id);if(!c||c.serial!==l.serial||c.index!==l.index||c.game!==l.game||c.stage!==l.stage||c.goal!==l.goal)return null;if(r.tours[l.id].active.pending)return null;r.tours[l.id].active.attempts++;r.tours[l.id].active.pending=true;return {...c,type:'tour',used:false}}
function tourComplete(r,token,score,qualified){let out={record:false,xp:0,coins:0,finished:[],campaign:null,newMedals:0,tour:{passed:false,finished:false,failed:false,score:0}};if(!token||token.type!=='tour'||token.used)return out;token.used=true;let c=tourLeg(r,token.id);if(!c||c.serial!==token.serial||c.index!==token.index||c.game!==token.game||c.stage!==token.stage||c.goal!==token.goal)return out;let v=r.tours[token.id],a=v.active,t=routeById(token.id),passed=qualified===true&&int(score)>=c.goal;if(!a.pending)return out;a.pending=false;
 if(passed){a.streak++;a.score+=Math.min(2000,Math.round(1000*int(score)/Math.max(1,c.goal)))+(a.streak-1)*30;a.leg++;if(a.leg===t.legs.length){let stars=a.tickets===3?3:a.tickets>=1?2:1,inc=Math.max(0,stars-v.stars),first=!v.stars;out.record=a.score>v.best;v.best=Math.max(v.best,a.score);v.stars=Math.max(v.stars,stars);v.clears++;out.tour={passed:true,finished:true,failed:false,score:a.score,stars,best:v.best};if(inc){reward(r,out,(first?250:0)+inc*80,(first?180:0)+inc*55);out.finished.push('巡回奖杯提升 '+inc+' 级')}else out.finished.push('巡回重玩纪录保留');v.active=null;return out}out.finished.push('连胜 '+a.streak+' · 前往下一站')}
 else{a.streak=0;if(a.tickets>0){a.tickets--;out.finished.push('消耗 1 次重试机会')}else{out.tour={passed:false,finished:false,failed:true,score:a.score,stars:0,best:v.best};out.finished.push('巡回未完成 · 可重新启程');v.active=null;return out}}
 out.tour={passed,finished:false,failed:false,score:a.score,index:a.leg,tickets:a.tickets,streak:a.streak,best:v.best};return out
}
function tourSummary(r){let a=routes.map(t=>tourRow(r,t.id));return {clears:a.filter(v=>v.stars).length,stars:a.reduce((n,v)=>n+v.stars,0),total:routes.length}}
g.MasterSpec=definitions;g.MasterTools={...D,MasterGame,hash};g.ArcadeMasterGames={};g.ArcadeMaster={KEYS,definitions,challenge,row,unlocked,summary,normalize,begin,complete:masterComplete,init,routes,routeById,tourRow,startTour,tourLeg,beginTour,tourComplete,tourSummary,normalizeTours};
})(window);

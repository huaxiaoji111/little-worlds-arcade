/* Original optional mastery routes for 84 original arcade worlds.
 * Every value is read from actual run counters. Contracts cannot replace a chapter's win condition.
 * Two separately earnable badges per chapter; first earning grants small growth rewards, not gameplay score.
 */
(function(g){
'use strict';
const stage=(s)=>Math.max(1,Math.min(6,Number(s)||1)), at=(a,s)=>a[stage(s)-1],
   number=v=>typeof v==='number'&&Number.isFinite(v)?v:null,
   ratio=(a,b)=>number(a)!==null&&number(b)!==null&&b>0?Math.floor(a*100/b):null;
const min=(label,unit,a,read)=>({label,unit,dir:'min',a,read});
const max=(label,unit,a,read)=>({label,unit,dir:'max',a,read});
const v=(key)=>x=>x[key];
const audit=k=>x=>x.masteryAudit?.[k],same=(label,a,read)=>max(label,'次',a,read),zero=[0,0,0,0,0,0],
 spare=x=>x.limit-x.moves,health=(key,maxima)=>x=>ratio(x[key],maxima[x.diff]),precision=v('precisionHits');
const configs={
 starcore:[min('战术巡防','项',[1,1,2,2,3,3],v('contracts')), min('星核护航','%',[65,65,70,70,75,75],x=>ratio(x.hp,x.maxHp))],
 alchemy:[min('药谱研修','种',[3,4,5,6,7,8],v('recipes')),min('委托专家','项',[1,1,1,1,1,1],v('commissions'))],
 reef:[min('珍珠潜航','枚',[2,3,3,4,5,6],v('pearls')),min('安全出水','%',[55,60,60,65,70,75],x=>ratio(x.player?.hp,x.maxHP))],
 garden:[max('独立修渠','次',[0,0,0,0,0,0],v('hintsUsed')),max('精密转阀','步',null,v('overPar'))],
 train:[min('快递连锁','连',[4,5,6,7,8,9],v('maxCombo')),min('车身完整','%',[60,60,65,70,75,80],x=>ratio(x.hp,x.maxHP))],
 defense:[min('守卫耐久','%',[55,60,65,70,75,80],x=>ratio(x.hp,x.maxHP)),min('元素联动','次',[2,3,4,5,6,7],x=>x.reacts+x.chains)],
 pinball:[min('精准反弹','次',[2,3,4,5,6,8],v('preciseTotal')),min('星链挑战','项',[1,1,2,2,3,3],v('contracts'))],
 bakery:[min('烘焙大师','%',[55,60,65,70,75,80],x=>ratio(x.gold,x.served)),max('节约食材','份',[4,4,3,3,2,2],v('waste'))],
 camp:[min('健康归营','点',[5,6,6,7,7,8],v('health')),min('双资储备','份',[2,2,3,3,4,4],x=>Math.min(x.food,x.water))],
 crystal:[min('长链炼晶','连',[2,2,3,2,2,2],v('bestChain')),min('刻纹共振','次',[1,1,2,2,3,3],v('runeHits'))],
 rhythm:[min('节拍无瑕','%',[70,72,74,76,78,80],x=>Math.floor(100*x.accuracy(x.ended))),max('空拍克制','次',[4,4,3,3,2,2],v('strays'))],
 detective:[max('推理无援','次',[0,0,0,0,0,0],v('totalHints')),max('一次结案','次',[0,0,0,0,0,0],v('totalWrong'))],
 tactics:[min('小队归航','人',[3,3,3,3,3,2],x=>x.alive(x.heroes).length), min('小队战力','%',[45,50,55,60,65,55],x=>ratio(x.heroes.reduce((a,h)=>a+Math.max(0,h.hp),0),x.heroes.reduce((a,h)=>a+h.maxHP,0)))],
 jump:[max('安全飞跃','次',[1,1,1,0,0,0],v('falls')),min('风晶全收','%',[80,85,85,90,90,95],x=>ratio(x.crystals,x.level.n))],
 factory:[min('库存资金','G',[20,25,30,40,50,60],v('cash')),min('提前交付','班',[1,1,2,2,3,3],x=>x.limit-x.turn)],
 sail:[max('低损航行','次',[1,1,1,0,0,0],v('hits')),min('海图寻宝','枚',[1,1,2,2,3,2],v('gained'))],
 air:[max('避云航线','次',[0,0,1,2,1,1],v('strikes')),min('塔台余量','秒',[8,10,12,14,16,18],x=>Math.floor(x.clock))],
 cards:[min('留存生命','%',[45,50,50,55,60,65],x=>ratio(x.hp,x.maxhp)),min('护甲战术','点',[8,12,18,24,30,36],v('totalBlock'))],
 tea:[max('拒单克制','次',[2,2,2,1,1,0],x=>x.fail+x.skips),min('精酿比例','%',[70,75,80,85,90,95],x=>ratio(x.precise,x.served))],
 rail:[max('调度安全','次',[0,0,0,0,0,0],v('incidents')),max('计划一次成形','次',[2,2,1,1,0,0],v('undos'))],
 mosaic:[max('读图无援','次',[0,0,0,0,0,0],v('hintsUsed')),max('严谨验图','次',[0,0,0,0,0,0],v('wrong'))],
 orbit:[max('低损绕星','次',[1,1,1,0,0,1],v('collisions')),min('返航油量','%',[10,15,20,25,30,35],x=>Math.floor(x.fuel))],
 forge:[min('熔能击球','次',[1,1,2,2,3,3],v('strikes')),max('严守球门','球',[1,1,1,1,1,0],v('rGoals'))],
 ruins:[min('命灯储备','%',[45,50,55,60,65,70],x=>ratio(x.hp,x.cfg.hp)),min('归门余步','%',[15,15,20,20,25,25],x=>ratio(x.turnLimit-x.turns,x.turnLimit))],
 gardenlife:[min('农场结余','G',[20,30,40,50,60,70],v('cash')),min('抢收提前','天',[1,1,2,2,3,3],x=>x.limit-x.day)],
 // 10.0 worlds: operational constraints and two independently awardable routes.
 nonogram:[same('独立织图',zero,x=>[5,3,1][x.diff]-x.hints),max('节省笔触','步',[10,17,28,27,40,66],v('moves'))],
 domino:[max('一次配对','步',[0,0,0,0,0,0],x=>x.moves-x.n/2),same('合法拼合',zero,audit('rejected'))],
 flood:[min('余墨步数','步',[1,1,1,2,2,3],spare),same('落墨不悔',zero,audit('revisions'))],
 crown:[same('独立封冠',zero,x=>[5,3,1][x.diff]-x.hints),max('一次落冠','步',zero,x=>x.moves-(x.n-x.fixed.length))],
 rotation:[min('保育地力','点',[6,6,8,8,12,13],x=>x.soil.reduce((a,b)=>a+b,0)),same('从容收获',zero,x=>x.masteryAudit.rejected+x.masteryAudit.revisions)],
 auction:[min('额外结余','币',[8,10,12,14,16,18],x=>x.money-x.reserve),min('收藏溢值','点',[2,3,3,4,4,4],x=>x.points-x.target)],
 clockwork:[max('一次编排','步',zero,x=>x.moves-x.n),same('合法排程',zero,audit('rejected'))],
 dockyard:[max('一次装船','步',zero,x=>x.moves-x.n),same('合规配载',zero,audit('rejected'))],
 thread:[same('无损穿针',[1,1,1,1,0,0],v('misses')),min('金心光针','次',[2,3,4,5,6,7],precision)],
 orbitfall:[min('护盾保全','%',[60,65,70,75,80,85],health('hp',[6,5,4])),min('轨道余时','秒',[18,23,28,32,36,42],x=>Math.max(0,Math.floor(x.maxTime-x.time)))],
 windrace:[min('船体保全','%',[60,65,70,75,80,85],health('hp',[6,5,4])),min('竞渡余时','秒',[20,25,29,33,38,42],x=>Math.max(0,Math.floor(x.maxTime-x.time)))],
 rescue:[min('救援绳索','%',[65,70,75,80,85,90],health('health',[6,5,4])),min('救援余时','秒',[22,25,28,32,38,42],x=>Math.max(0,Math.floor(x.maxTime-x.time)))],
 // 11.0 worlds: plan a route, maintain reserve and use actual precision events.
 luminaries:[min('节能余步','步',[8,8,9,9,10,10],spare),same('翻灯不悔',zero,audit('revisions'))],
 crystalpath:[max('巡渠折返','步',[4,3,3,2,1,0],x=>x.moves-(x.open.size-1)),same('阀序无误',zero,audit('rejected'))],
 inksum:[max('精准落墨','步',[10,18,14,18,18,22],v('moves')),same('墨印不悔',zero,audit('revisions'))],
 mirrorloom:[min('镜面余步','步',[12,12,13,13,14,15],spare),same('旋镜不悔',zero,audit('revisions'))],
 parcels:[min('邮栈余步','步',[5,6,6,7,8,9],spare),same('运包不悔',zero,audit('revisions'))],
 tideforge:[min('精炼余步','步',[1,1,2,2,3,3],spare),same('配方不悔',zero,audit('revisions'))],
 orchard:[max('落篮返工','步',zero,x=>x.moves-x.n),same('合法果篮',zero,audit('rejected'))],
 banquet:[max('一次上菜','步',zero,x=>x.moves-x.n),same('宾客无拒',zero,audit('rejected'))],
 cometcourier:[min('精准星门','座',[4,6,8,10,12,14],v('precise')),min('门后护盾','%',[66,66,70,75,80,100],health('shield',[4,3,2]))],
 moonstone:[same('月石无损',[1,1,1,1,0,0],v('miss')),min('核心入环','次',[2,3,4,5,6,7],precision)],
 leafglider:[min('完美风羽','枚',[4,6,8,10,12,14],precision),max('风羽错失','枚',[1,1,1,1,0,0],x=>x.index-x.got)],
 sparkfest:[min('全星连锁','轮',[2,3,4,5,6,7],precision),same('庆典无损',[1,1,1,1,0,0],v('misses'))],
 // All remaining 35 worlds: goals depend on actual, independently observable gameplay outcomes.
 prism:[same('独立折光',zero,v('usedHints')),max('精简旋镜','步',[3,4,4,4,3,3],v('moves'))],
 cipher:[same('独立破译',zero,x=>typeof x.hintUsed==='boolean'?+x.hintUsed:null),max('节省猜测','次',[5,5,6,7,7,8],x=>x.attempts.length)],
 post:[min('返航储备','格',[3,4,1,3,1,2],x=>x.fuel-x.reserve),min('邮路余步','步',[3,2,2,3,3,4],x=>x.limit-x.steps)],
 mine:[min('升井余电','%',[65,65,65,60,60,60],x=>ratio(x.energy,x.max)),max('冷却钻头','℃',[50,48,45,42,38,35],v('heat'))],
 coral:[min('生态提前','潮',[2,3,3,4,4,5],x=>x.limit-x.tide),max('净化藻类','%',[20,17,15,12,10,8],x=>x.v.algae)],
 glide:[min('额外风环','枚',[1,1,2,2,3,3],x=>x.rings-x.need),min('高度保全','%',[72,75,78,80,84,90],x=>Math.floor(x.altitude))],
 crane:[min('堆叠平均重叠','%',[65,66,67,68,70,72],x=>ratio(x.precision,x.placed)),same('无损吊装',[1,1,1,0,0,0],v('misses'))],
 fish:[min('鱼塘余时','秒',[25,30,35,40,45,50],x=>Math.floor(x.clock)),same('不失鱼获',[1,1,1,0,0,0],v('lost'))],
 photo:[min('珍惜底片','张',[2,2,2,3,3,4],v('film')),min('平均成片质量','%',[68,69,70,70,71,72],x=>x.snaps.length?Math.floor(x.snaps.reduce((a,b)=>a+b.quality,0)/x.snaps.length):null)],
 amber:[min('领地净胜','分',[3,4,1,4,6,8],x=>{let [a,b]=x.points();return a-b}),min('领地占优','%',[58,60,51,60,60,65],x=>{let [a,b]=x.points();return ratio(a,a+b)})],
 constella:[same('连续星轨',zero,v('rewinds')),same('遵循星序',zero,audit('rejected'))],
 lantern:[same('独立翻灯',zero,x=>[4,2,0][x.diff]-x.hints),min('灯阵余步','步',[6,5,5,4,4,5],x=>x.budget-x.moves)],
 cargo:[min('搬运余能','点',[3,3,4,4,4,5],x=>x.energyLimit-x.energy),min('林间余步','步',[16,16,17,18,20,21],x=>x.budget-x.moves)],
 weave:[min('锦机余步','步',[4,4,5,5,6,7],x=>x.budget-x.moves),same('织纹不悔',zero,audit('revisions'))],
 inn:[min('旅客满意','%',[80,85,85,90,95,100],x=>ratio(x.happy,x.served)),min('旅馆结余','币',[100,140,180,220,270,320],v('gold'))],
 aqueduct:[min('额外收成','点',[4,6,7,7,8,10],x=>x.yield-x.goalYield),min('收成后蓄水','格',[4,4,4,3,4,4],v('water'))],
 museum:[min('收藏资金','币',[8,9,10,11,12,14],v('cash')),min('展品超额评价','点',[10,15,20,25,30,40],x=>x.rating-x.goalRating)],
 market:[min('额外贸易利润','币',[50,55,60,64,70,80],x=>x.wealth-x.startCash-x.goalProfit),max('腐损克制','件',[2,2,2,2,3,1],v('spoiled'))],
 archery:[min('箭入靶心','次',[2,3,4,5,6,7],v('bull')),same('无损箭矢',[1,1,1,1,0,0],v('missed'))],
 shield:[min('中央精准反弹','次',[6,8,10,12,15,18],precision),min('星核保全','%',[75,75,80,85,90,100],x=>ratio(x.hp,x.maxHP))],
 echo:[same('无误复奏',zero,v('errors')),same('独立聆听',zero,x=>[4,2,1][x.diff]-x.replay)],
 curl:[min('五分停壶','次',[2,2,3,3,4,4],x=>x.finished.filter(q=>q.points===5).length),min('冰道余壶','枚',[1,1,1,1,2,2],x=>x.limit-x.shots)],
 bridges:[same('独立建桥',zero,x=>[5,3,1][x.diff]-x.hints),min('桥网余步','步',[7,8,9,10,11,12],x=>x.budget-x.moves)],
 sudoku:[same('独立九宫',zero,x=>[5,3,1][x.diff]-x.hints),max('多余落笔','次',zero,x=>x.moves-x.given.filter(n=>n===0).length)],
 slide:[min('拼匣余步','步',[16,18,20,22,24,26],x=>x.budget-x.moves),same('顺推不悔',zero,audit('revisions'))],
 maze:[min('双月余步','步',[7,8,9,10,11,12],x=>x.limit-x.moves),same('双影不返',zero,audit('revisions'))],
 balance:[max('多余配重','次',zero,x=>x.moves-x.d*2),same('力矩合法',zero,audit('rejected'))],
 gridpower:[min('节约电网','币',[2,3,4,4,5,6],x=>x.budget-x.spent),max('返工线路','段',zero,x=>x.moves-x.selected.size)],
 convoy:[min('额外远程','格',[1,2,3,3,4,4],x=>x.dist-x.need),min('双资结余','份',[3,5,4,6,2,8],x=>x.food+x.energy)],
 observatory:[min('科研溢值','点',[3,3,4,5,5,7],x=>x.points-x.need),same('无拒观星',zero,audit('rejected'))],
 habitat:[min('栖息溢值','点',[3,4,5,6,8,10],x=>x.scoreNow-x.need),max('搬迁克制','次',zero,x=>x.moves-x.placed)],
 lander:[min('月台余燃','%',[60,65,65,70,70,70],x=>ratio(x.fuel,x.startFuel)),max('轻柔触地','速',[21,20,19,18,17,16],x=>Math.floor(Math.max(Math.abs(x.vx),Math.abs(x.vy))))],
 sling:[same('无损跃岛',[1,1,1,1,0,0],v('misses')),min('摆荡余时','秒',[30,35,40,45,50,55],x=>Math.floor(x.limit-x.time))],
 rain:[min('宝石长连','连',[4,6,8,10,12,14],v('bestCombo')),same('接露无失',[1,1,1,1,0,0],v('miss'))],
 beacon:[min('潜行保全','%',[60,65,70,75,80,90],x=>ratio(x.hp,x.maxHP)),min('月珠余时','秒',[50,55,60,65,70,75],x=>Math.floor(x.timeLimit-x.time))]
};
function rules(key,s){return (configs[key]||[]).map((r,i)=>{let target=r.a?at(r.a,s):at([3,3,2,2,1,0],s);return {...r,id:i,target,text:r.label+' '+(r.dir==='min'?'≥':'≤')+target+r.unit}});}
function inspect(key,s,state){return rules(key,s).map(r=>{let actual=null;if(state)try{actual=number(r.read(state))}catch{}return {id:r.id,label:r.label,target:r.target,dir:r.dir,unit:r.unit,text:r.text,actual,met:actual!==null&&(r.dir==='min'?actual>=r.target:actual<=r.target)}})}
function mask(value,star=6){return star>0&&Number.isInteger(value)&&value>=0&&value<=3?value:0}
function count(value){return (value&1)+((value>>1)&1)}
function award(row,key,s,state,passed,mode){
 if(!row||!passed||!['normal','expert'].includes(mode)||!configs[key])return [];
 let old=mask(row.contracts,row.stars),newMask=old,newly=[];
 for(let item of inspect(key,s,state))if(item.met){let flag=1<<item.id;if(!(old&flag))newly.push(item.label);newMask|=flag}
 if(newMask!==old)row.contracts=newMask;
 return newly;
}
g.QualityContracts={keys:Object.keys(configs),rules,inspect,award,mask,count};
})(typeof window==='undefined'?globalThis:window);

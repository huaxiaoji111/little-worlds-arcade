/* Original optional mastery routes for the 25 original arcade worlds.
 * Every value is read from actual run counters. Contracts cannot replace a chapter's win condition.
 * Two separately earnable badges per chapter; no score bonus or currency inflation.
 */
(function(g){
'use strict';
const stage=(s)=>Math.max(1,Math.min(6,Number(s)||1)), at=(a,s)=>a[stage(s)-1],
   number=v=>typeof v==='number'&&Number.isFinite(v)?v:null,
   ratio=(a,b)=>number(a)!==null&&number(b)!==null&&b>0?Math.floor(a*100/b):null;
const min=(label,unit,a,read)=>({label,unit,dir:'min',a,read});
const max=(label,unit,a,read)=>({label,unit,dir:'max',a,read});
const v=(key)=>x=>x[key];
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
 gardenlife:[min('农场结余','G',[20,30,40,50,60,70],v('cash')),min('抢收提前','天',[1,1,2,2,3,3],x=>x.limit-x.day)]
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

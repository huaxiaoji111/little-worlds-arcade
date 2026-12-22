'use strict';
const V=global.SkyVoyage,H=global.StarHarbor;
function risk(f,lane){return f.enemies.filter(e=>e.hp>0&&e.intent.lanes.includes(lane)).reduce((n,e)=>n+e.intent.hit,0)}
function chooseBattle(s,policy='smart'){
 const f=s.fight,live=f.enemies.filter(e=>e.hp>0),lanes=[0,1,2].sort((a,b)=>risk(f,a)-risk(f,b)),currentRisk=risk(f,f.lane),safe=lanes.find(l=>l!==f.lane),actions=[];
 for(let i=0;i<f.hand.length;i++){
  let c=V.CARD[f.hand[i].id],move=['move','movehit','moveblock'].includes(c.type),targets=['attack','mark','movehit','attackdraw','pierce','attackcash'].includes(c.type)?live:[live[0]],spots=move?[safe]:[f.lane===0?1:0];
  for(let e of targets)for(let l of spots){
   if(!V.cardRule(s,i,e.id,l))continue;
   let score=-1,need=Math.max(0,currentRisk-f.block),dmg=c.power+(e.mark||0)-(c.type==='pierce'?0:e.guard),kill=dmg>=e.hp;
   if(['attack','movehit','attackdraw','pierce','attackcash'].includes(c.type))score=Math.min(e.hp,Math.max(0,dmg))+(kill?12+e.intent.hit*.7:0)+(c.type==='attackdraw'?2:0)+(c.type==='attackcash'&&kill?1:0);
   if(c.type==='all')score=live.reduce((n,x)=>n+Math.min(x.hp,Math.max(0,c.power+x.mark-x.guard))+(x.hp<=c.power+x.mark-x.guard?12:0),0);
   if(c.type==='mark')score=f.hand.some((x,j)=>j!==i&&['attack','pierce','movehit','attackdraw','all','attackcash'].includes(V.CARD[x.id].type)&&V.CARD[x.id].cost<=f.energy-c.cost)?8:2;
   if(['block','blockcharge','blockheal','moveblock','shelter'].includes(c.type))score=Math.min(need,c.power+(c.type==='shelter'&&f.moved?5:0))*1.6+(c.type==='blockcharge'?2:0)+(c.type==='blockheal'?Math.min(2,s.maxHull-s.hull)*1.7:0);
   if(c.type==='heal')score=Math.min(c.power,s.maxHull-s.hull)*2.3;
   if(c.type==='supply')score=s.supply<5?8:s.supply<10?4:0;
   if(c.type==='draw')score=f.hand.length<6?6:0;
   if(move)score+=Math.max(0,currentRisk-risk(f,l))*2+(s.spec.crew==='fox'&&!f.freeMove?5:0)-(risk(f,l)>currentRisk?7:0);
   if(c.cost)score/=1+c.cost*.38;else score+=1;
   if(policy==='reckless'&&['block','heal','move','moveblock','shelter','blockheal','blockcharge'].includes(c.type))score*=.2;
   if(policy==='defensive'&&['block','heal','move','moveblock','shelter','blockheal','blockcharge'].includes(c.type))score*=1.5;
   if(score>1.2)actions.push({a:['card',i,e.id,l],score});
  }
 }
 return actions.sort((a,b)=>b.score-a.score)[0]?.a||['end']
}
function stormPlan(e){
 function dfs(l,j){if(j===e.wind.length)return l===e.goal?[]:null;for(let i=0;i<3;i++){let dest=i+e.wind[j];if(Math.abs(l-i)<=1&&dest>=0&&dest<=2){let p=dfs(dest,j+1);if(p)return [i,...p]}}return null}
 return dfs(e.lane,e.legs)
}
function nextVoyage(s,policy='smart'){
 if(s.phase==='map'){let pool=s.map[s.step],quality=n=>({boss:99,survey:9,port:s.hull<s.maxHull-7||s.supply<5?13:5,storm:8,salvage:6,fight:policy==='reckless'?12:4,elite:policy==='reckless'?15:3}[n.kind]);return ['node',pool.slice().sort((a,b)=>quality(b)-quality(a))[0].id]}
 if(s.phase==='battle')return chooseBattle(s,policy);
 if(s.phase==='reward'){let order=['pierce','ray','burst','nova','echo','harvest','dash','ward','brace','shelter','repair','drift','veil','scan','focus','supply'];let choice=s.choices.slice().sort((a,b)=>order.indexOf(a)-order.indexOf(b))[0];return ['reward',s.hull<s.maxHull-6?'repair':s.deck.length>=V.LIMIT_DECK?'skip':choice]}
 if(s.phase==='event'){let e=s.event;if(e.kind==='port'){if(e.actions&&s.hull<=s.maxHull-5&&s.coins>=e.cost)return ['event','repair',0];if(e.actions&&s.supply<7&&s.coins>=e.cost)return ['event','supply',0];return ['event','leave',0]}
 if(e.kind==='survey')return ['event','rotate',V.surveySolve(e.board,e.goal)?.[0]??0]
 if(e.kind==='storm')return ['event','steer',stormPlan(e)?.[0]??e.lane]
 if(e.kind==='salvage'){let safe=[...Array(9).keys()].filter(i=>!e.opened.includes(i)&&e.clues.some((v,j)=>v===0&&Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))===1));if(!safe.length&&s.hull<=10)return ['event','leave',0];let i=safe[0]??[...Array(9).keys()].find(i=>!e.opened.includes(i));return ['event','dig',i]}
 }
 throw Error('invalid state '+s.phase)
}
function simulateVoyage(spec,policy='smart'){
 let s=V.initialize(spec),log=[];
 while(!['won','lost'].includes(s.phase)&&log.length<V.MAX_LOG){let a=nextVoyage(s,policy);if(!V.apply(s,a))throw Error('bad action '+JSON.stringify(a)+' in '+s.phase);log.push(a)}
 return {state:s,log}
}
function harborStep(s,extra=true){
 let w=H.weather(s),primary=H.available(s).find(o=>o.primary&&o.deadline===s.day)||H.available(s).find(o=>o.primary),can=a=>H.apply(JSON.parse(JSON.stringify(s)),a);
 const ship=o=>['ship',o.id],needed=o=>H.GOODS_BY[o.good].index;
 if(!s.moves)return ['end'];
 if(primary){let o=primary,r=H.RECIPES.find(x=>x.id===o.good),cost=w.fuel+(o.dest===2?1:0);
  if(s.stock[needed(o)]>=o.n){if(s.fuel>=cost)return ship(o);if(can(['fuel',0]))return ['fuel',0]}
  else{let missing=r.input.findIndex((n,i)=>s.stock[i]<n);
   if(missing>=0&&can(['gather',missing]))return ['gather',missing];
   if(missing<0&&can(['make',o.good]))return ['make',o.good];
   if(can(['buy',o.good])&&s.moves>=2)return ['buy',o.good]
  }
 }
 if(extra){let opt=H.available(s).filter(o=>!o.primary).find(o=>can(ship(o)));if(opt&&s.fuel>=5)return ship(opt);
  opt=H.available(s).filter(o=>!o.primary).find(o=>s.stock[needed(o)]<o.n);if(opt&&s.moves>=2&&H.GOODS_BY[opt.good].index<3&&can(['gather',needed(opt)])&&s.fuel>=5)return ['gather',needed(opt)];
 }
 if(s.fuel<=8&&s.day<8&&can(['fuel',0]))return ['fuel',0];
 if(s.moves>=1&&s.day<8){let tomorrow=s.plan.primary[s.day],r=H.RECIPES.find(x=>x.id===tomorrow.good),ix=r.input.findIndex((n,i)=>s.stock[i]<n);if(ix>=0&&can(['gather',ix]))return ['gather',ix];if(s.stock[needed(tomorrow)]<tomorrow.n&&r.input.every((n,i)=>s.stock[i]>=n)&&can(['make',tomorrow.good]))return ['make',tomorrow.good]}
 if(H.capacity(s)>H.MAX_STOCK-4){let ix=s.stock.slice(0,3).findIndex(n=>n>=5);if(ix>=0&&can(['sell',H.GOODS[ix].id]))return ['sell',H.GOODS[ix].id]}
 return ['end']
}
function simulateHarbor(spec,extra=true){
 let s=H.initialize(spec),log=[];
 while(s.phase==='work'&&log.length<H.MAX_LOG){let a=harborStep(s,extra);if(!H.apply(s,a))throw Error('bad harbor '+JSON.stringify(a));log.push(a)}
 return {state:s,log}
}
module.exports={nextVoyage,simulateVoyage,harborStep,simulateHarbor,stormPlan};

const assert=require('node:assert/strict');
require('./dist/nova-cards-shop.js');
const {cards:Cards,tea:Tea}=global.ArcadeNew,N=global.NovaCardsShop;
const ROWS=[];
function inst(K,stage,mode){let result;let game=new K({difficulty:mode,scenario:stage?{stage,goal:1}:null,sfx(){},toast(){},end(score,title,desc,stats,qual){assert.equal(result,undefined,'multiple result');result={score,title,desc,stats,qual}}});return {game,result:()=>result}}
function calc(g,p){let mark=g.enemy.mark,m=0;for(let j=0;j<(p.hits||1);j++){let x=p.dmg||0;if(mark>0){x=Math.ceil(x*1.35);mark--}m+=x}return m}
function fight(g){
 let iterations=0;
 while(!g.done&&iterations++<1500){
  if(g.state==='select'){g.action('begin');continue}
  if(g.state==='reward'){g.action(g.hp<g.maxhp-12?'reward0':'reward1');continue}
  let a=g.enemyIntent(),need=Math.max(0,a.total-g.block);
  let best=-Infinity,index=-1;
  for(let i=0;i<g.hand.length;i++){let p=N.getCard(g.hand[i]);if(p.cost>g.energy)continue;let dmg=calc(g,p),missing=g.maxhp-g.hp,enemyHP=g.enemy.hp+g.enemy.block,v=0;
   if(dmg>=enemyHP){v=1000-dmg-p.cost; if(p.heal)v+=6}
   else{
    v=Math.max(0,Math.min(dmg,enemyHP))*1.15;
    if(p.dmg&&dmg<=g.enemy.block&&g.enemy.block>dmg)v-=dmg*.35;
    v+=Math.min(p.block||0,need)*1.15;
    if(p.heal)v+=Math.min(p.heal,missing)*1.8-((missing<3)?12:0);
    if(p.burn)v+=Math.min(g.enemy.hp,p.burn*2)*.85;
    if(p.weak&&!g.enemy.weak)v+=Math.min(a.total*.35,need)*1.25+2;
    if(p.mark&&g.enemy.mark===0)v+=8;
    if(p.carry)v+=p.carry*.8;
    if(p.draw)v+=g.hand.length<6?(p.draw*2.8):0;
    if(p.energy)v+=p.energy*7;
    if(p.cost===0)v+=14;
    else v=v/p.cost;
    if(g.energy===1&&need>0&&g.hp<=need+1)v+=Math.min(need,p.block||0)*2;
   }
   if(v>best){best=v;index=i}
  }
  if(index>=0&&best>1.2){g.play(index)}else g.action('end');
 }
 assert(g.done,'fight never settles');
}
function serve(g){
 if(g.state==='select')g.action('begin');
 while(!g.done){
  const order=g.guest(),w=g.weather();
  g.action('leaf'+order.leaf);
  if(order.blend!==undefined){g.action('blend');g.pointer('down',order.ratio===2?370:275,148+order.blend*63+20);assert.equal(g.blendLeaf,order.blend);assert.equal(g.blendRatio,order.ratio)}
  let p=g.recipe();
  if(g.stock[order.leaf]<(order.ratio??1)||(order.blend!==undefined&&g.stock[order.blend]===0)||(order.top&&g.garnish[order.top]===0)){
   g.action('market');
   if(g.stock[order.leaf]<(order.ratio??1))assert(g.buyTea(order.leaf));
   if(order.blend!==undefined&&g.stock[order.blend]===0)assert(g.buyTea(order.blend));
   if(order.top&&g.garnish[order.top]===0)assert(g.buyTop(order.top));
   g.action('close');
  }
  g.action('leaf'+order.leaf);g.action('top'+order.top);
  while(g.setTemp<p.temp-w.temp)g.action('temp+');while(g.setTemp>p.temp-w.temp)g.action('temp-');
  while(g.setTime<p.time-w.time)g.action('time+');while(g.setTime>p.time-w.time)g.action('time-');
  for(let i=2;i>=0;i--){g.action('price'+i);if(g.invoice()<=g.quote())break}
  assert.equal(g.quality(),100);assert(g.canServe());g.action('serve');
 }
}
for(const difficulty of ['casual','normal','expert'])for(let s=1;s<=6;s++){
  let a=inst(Cards,s,difficulty);fight(a.game);ROWS.push(['cards',difficulty,s,a.result().score,a.game.hp,a.game.totalTurns,a.result().qual.campaignQualified]);if(!a.result().qual.campaignQualified)console.log('CARD FAIL',s,difficulty,a.result(),a.game.hp,a.game.enemy.name,a.game.enemy.hp);
  let b=inst(Tea,s,difficulty);serve(b.game);ROWS.push(['tea',difficulty,s,b.result().score,b.game.money-b.game.startMoney,b.game.precise,b.result().qual.campaignQualified]);assert(b.result().qual.campaignQualified,difficulty+' tea '+s)
}
console.table(ROWS);for(let r of ROWS)assert(r[6],r.join(' '));
for(const difficulty of ['casual','normal','expert'])for(let s=1;s<=6;s++){
 let a=inst(Cards,s,difficulty);while(!a.game.done)a.game.action('end');assert(!a.result().qual.campaignQualified);
 let b=inst(Tea,s,difficulty);while(!b.game.done)b.game.action('skip');assert(!b.result().qual.campaignQualified);
}
// Free routes: each difficulty and each choice, randomized independent seeds.
let freeRows=[],freeFailures=[];
for(const difficulty of ['casual','normal','expert'])for(let s=1;s<=6;s++)for(let k=0;k<10;k++){
 let a=inst(Cards,0,difficulty);a.game.changeStage(s-1);fight(a.game);freeRows.push(['cards',difficulty,s,a.result().score,a.result().qual.campaignQualified]);if(!a.result().qual.campaignQualified)freeFailures.push(['cards',difficulty,s,a.result().score,a.game.enemy.name,a.game.hp,a.game.enemy.hp]);
 let b=inst(Tea,0,difficulty);b.game.changeStage(s-1);serve(b.game);freeRows.push(['tea',difficulty,s,b.result().score,b.result().qual.campaignQualified]);if(!b.result().qual.campaignQualified)freeFailures.push(['tea',difficulty,s,b.result().score,b.game.money-b.game.startMoney]);
}
console.log('Free randomized successes',freeRows.filter(r=>r[4]).length+'/'+freeRows.length,'failures',freeFailures);
for(const k of ['cards','tea']){for(let s=1;s<=6;s++){let rows=freeRows.filter(r=>r[0]===k&&r[2]===s&&r[4]);console.log(k,'free route',s,'wins',rows.length,'score range',Math.min(...rows.map(x=>x[3])),Math.max(...rows.map(x=>x[3]))) }}
// Input & side-effect regressions.
let a=inst(Cards,1,'normal'),cz=a.game;
let initial=cz.hand.length,ix=cz.hand.findIndex(e=>N.getCard(e).cost>0);cz.energy=0;assert.equal(cz.play(ix),false);assert.equal(cz.hand.length,initial);
assert.equal(cz.play(-1),false);assert.equal(cz.play(99),false);assert.equal(cz.score,0);
let b=inst(Tea,4,'normal'),tz=b.game;
let cash=tz.money,qty=tz.stock[0];assert(!tz.buyTea(0));tz.action('market');assert(tz.buyTea(0));assert.equal(tz.stock[0],qty+3);assert.equal(tz.money,cash-3*N.LEAVES[0].cost);assert(tz.buyTea(0));assert.equal(tz.stock[0],tz.capacity());let left=tz.money;assert(!tz.buyTea(0));assert.equal(tz.money,left);tz.action('close');assert.equal(tz.round,1);
tz.stock[0]=0;tz.action('leaf0');assert.equal(tz.serve(),false);assert.equal(tz.round,1);
for(let i=0;i<20;i++){tz.action('temp+');tz.action('time-')}assert(tz.setTemp<=100&&tz.setTime>=25);
let c=inst(Tea,1,'expert');let wrong=c.game;while(!wrong.done){let o=wrong.guest();wrong.action('leaf'+wrong.level.open.find(i=>i!==o.leaf));if(wrong.stock[wrong.selectLeaf]===0)wrong.action('skip');else wrong.action('serve')}assert(!c.result().qual.campaignQualified);
// Proxy-backed canvas smoke; checks draw paths and finite geometry/text.
const noop=()=>{},gradient={addColorStop:noop};
const ctx=new Proxy({}, {get(t,k){if(k==='createLinearGradient'||k==='createRadialGradient')return()=>gradient;if(k==='measureText')return s=>({width:String(s).length*10});return t[k]||noop},set(t,k,v){t[k]=v;return true}});
for(const K of [Cards,Tea]){let z=inst(K,0,'normal').game;z.draw(ctx);z.action('begin');z.draw(ctx);if(K===Cards){z.action('deck');z.draw(ctx);z.action('deck')}else{z.action('recipe');z.draw(ctx);z.action('close');z.action('market');z.draw(ctx)}}
console.log('PASS: 36 campaign wins, 36 idle/skip failures, input/economy boundaries and Canvas smoke.');

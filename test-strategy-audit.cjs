'use strict';
const assert=require('node:assert/strict');
require('./dist/strategy-new.js');
const Alchemy=require('./dist/legacy/alchemy/engine.js');
const {bakery:Bakery,camp:Camp}=global.ArcadeNew;
const diffs=['casual','normal','expert'];
const seedRng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
const rng=seed=>{Math.random=seedRng(seed)};
const stub=(difficulty,stage,callback=()=>{})=>({difficulty,scenario:stage?{stage}:null,toast(){},sfx(){},end(...args){callback(args)}});
const goals={bakery:[2400,3000,3500,3700,4400,5500],camp:[2500,3000,3300,3000,3600,4300],alchemy:[550,850,1050,1400,1700,2000]};
function bakery(diff,stage,seed,play='good'){
 rng(seed);let result;const g=new Bakery(stub(diff,stage,args=>result=args));let nextTap=0;
 while(!g.done){
  if(play!=='idle' && g.t>=nextTap){
   if(play==='abandon'&&g.completedOrders>=3){g.update(.12);continue;}
   if(!g.double&&g.stars>=7)g.upgrade('double');
   if(g.double&&g.upgradeCost('oven')>0&&g.stars>=g.upgradeCost('oven'))g.upgrade('oven');
   if(g.level>=4&&g.service<2&&g.stars>=g.upgradeCost('service'))g.upgrade('service');
   let acted=false;
   const count=g.double?2:1;
   for(let i=0;i<count&&!acted;i++){
    let oven=g.ovens[i];
    if(!oven)continue;
    if(oven.state==='burnt'||oven.state==='done'&&oven.time>=(play==='slow'?1.65:.5)){g.bake(i);acted=true;}
    else if(oven.state==='ready'){
     let idx=g.orders.findIndex(o=>o&&o.recipe===oven.recipe);
     if(idx>=0)g.serve(idx);else g.bake(i);acted=true;
    }
   }
   if(!acted){
    let i=g.ovens.slice(0,count).findIndex(o=>!o);
    if(i!==-1){
     let list=g.orders.map((o,j)=>({o,j})).filter(x=>x.o).sort((a,b)=>a.o.left-b.o.left);
     const target=list.find(({o})=>g.ovens.filter(v=>v&&v.state!=='burnt'&&v.recipe===o.recipe).length<g.orders.filter(o2=>o2&&o2.recipe===o.recipe).reduce((sum,o2)=>sum+o2.leftQty,0));
     if(target){
      let required=target.o.recipe.ing;
      let wrong=g.tray.find(v=>!required.includes(v)),missing=required.find(v=>!g.tray.includes(v));
      if(wrong!==undefined)g.select(wrong);else if(missing!==undefined)g.select(missing);else g.bake(i);
      acted=true;
     }
    }
   }
   nextTap=g.t+(play==='slow'?.8:.43);
  }
  g.update(.12);
 }
 assert(result);
 return {score:result[0],qualified:result[4].campaignQualified,orders:g.completedOrders,gold:g.gold,miss:g.missed,recipes:g.distinct.size,special:g.vip+g.groups};
}
function alchemy(diff,stage,seed,mode='good',goal=undefined){
 const g=new Alchemy(seedRng(seed));g.setDifficulty(diff);g.setScenario(stage?{stage,goal:goal||goals.alchemy[stage-1]}:null);g.start();
 const byId=Object.fromEntries(g.data.recipes.map(r=>[r.id,r]));
 let timer=0;
 while(['playing','intermission'].includes(g.state.phase)){
  if(g.state.phase==='intermission'){let shop=g.data.investments.find(u=>g.state.moonstones>=u.cost&&(g.state.shop[u.id]||0)<u.max);if(shop)g.invest(shop.id);g.choosePerk(g.state.choices[0].id);continue}
  if(mode==='early'&&g.state.nightCoins>=g.state.goal){assert.equal(g.state.phase,'playing');g.settle();break}
  if(mode!=='idle'){
   if(g.state.power>=100&&g.state.orders.length>=2)g.cast();
   if(timer<=0){
    const o=g.state.orders.slice().sort((a,b)=>a.remaining-b.remaining)[0];
    if(o){
     const recipe=byId[o.recipeId];for(const k of recipe.ingredients)g.add(k);assert(g.brew());timer=recipe.ingredients.length*(mode==='slow'?.83:.47)+.40;
    }
   }
  }
  g.tick(.15);timer-=.15;
 }
 return {coins:g.state.coins,revenue:g.state.nightCoins,served:g.state.nightServed,total:g.state.served,hearts:g.state.hearts,qualified:g.state.campaignQualified,phase:g.state.phase,nights:g.state.nightComplete};
}
function copyCamp(g){
 const n=Object.assign(Object.create(Camp.prototype),g);
 n.visited=new Set(g.visited);n.eventResolved=new Set(g.eventResolved);n.discovered=new Set(g.discovered);n.log=g.log.slice();
 n.fx={burst(){},update(){}};n.api=stub(g.difficulty,g.stage,args=>n.result=args);
 return n;
}
const key=g=>[g.health,g.food,g.water,g.wood,g.seeds,g.day,g.actions,g.shelterLevel,g.dewLevel,g.pack,g.garden,g.scout,+g.fire,g.eventsUsed,[...g.visited].sort().join(','),[...g.eventResolved].sort().join(','),+!!g.report,+g.done].join('|');
function evaluate(g){
 if(g.done)return g.result[4].campaignQualified?10000+g.result[0]:-10000+g.result[0];
 const days=g.maxDay-g.day,seedProgress=g.seeds/g.target, expected=(g.day/g.maxDay);
 let shelter=0;for(const w of g.weatherList.slice(g.day))shelter+=w.id==='rain'?(g.shelterLevel>0?1+g.rules.weatherExtra:0):['cold','storm'].includes(w.id)?Math.min(2+g.rules.weatherExtra+(w.id==='cold'&&g.scene.coldBoost?1:0),g.shelterLevel):0;
 return g.health*39+g.seeds*98+Math.min(0,seedProgress-expected)*200
 +Math.min(g.food,5+g.rules.nightFood)*12+g.food*2+Math.min(g.water,6+g.rules.nightWater)*12+g.water*2
 +Math.min(g.wood,8)*12+g.wood*2+shelter*18
 +Math.min(g.dewLevel,g.rules.nightWater)*days*16+Math.min(g.garden,g.rules.nightFood)*days*15+g.scout*days*21+g.pack*days*2+g.eventsUsed*2;
}
function options(g){
 let out=[];
 if(g.eventOpen)throw Error("bad branch");
 if(g.encounter()){
  let ev=g.encounter();
  for(let i=0;i<ev.options.length;i++){let op=ev.options[i];if(!g.afford(op.change)||(op.change.seeds&&g.seeds>=g.target))continue;let n=copyCamp(g);n.openEvent();n.eventChoice(i);out.push(n)}
 }
 if(g.actions>0){
  for(const id of ['forest','stream','meadow','ridge','shelter','dew','rest','fire']){
   let n=copyCamp(g);n.act(id);if(key(n)!==key(g))out.push(n)
  }
  for(let i=0;i<4;i++){let n=copyCamp(g);n.workOpen=true;n.upgrade(i);if(key(n)!==key(g))out.push(n)}
 }
 if(g.actions===0||!out.length){let n=copyCamp(g);n.night();out.push(n)}
 return out;
}
function camp(diff,stage,seed,mode='good',width=28){
 rng(seed);let result,g=new Camp(stub(diff,stage,args=>result=args));
 g.fx={burst(){},update(){}};
 if(mode==='idle'){
  while(!g.done){if(g.report)g.nextDay();else g.night()}return {score:result[0],qualified:result[4].campaignQualified,days:g.daysSurvived,seeds:g.seeds,health:g.health}
 }
 if(mode==='no-seeds'){
  while(!g.done){if(g.report){g.nextDay();continue}
   if(g.actions<=0){g.night();continue}
   const id=g.water<g.rules.nightWater+1?'stream':g.food<g.rules.nightFood+2?'meadow':g.wood<4?'forest':!g.shelter?'shelter':!g.dew?'dew':g.health<8?'rest':'forest';
   const before=g.actions;g.act(id);if(before===g.actions&&!g.report&&!g.done){g.night()}
  }
  return {score:result[0],qualified:result[4].campaignQualified,days:g.daysSurvived,seeds:g.seeds,health:g.health}
 }
 let beam=[g];
 for(let d=1;d<=g.maxDay;d++){
  let frontier=beam.filter(n=>!n.done),finished=[];
  for(let step=0;step<6&&frontier.length;step++){
   const next=new Map();
   for(let n of frontier){
    for(let m of options(n)){
     if(m.report||m.done){finished.push(m);continue}
     const k=key(m);if(!next.has(k))next.set(k,m)
    }
   }
   frontier=[...next.values()].sort((a,b)=>evaluate(b)-evaluate(a)).slice(0,width*3)
  }
  assert(finished.length,'no completed day');
  const unique=new Map();finished.forEach(n=>{const k=key(n);if(!unique.has(k))unique.set(k,n);});
  beam=[...unique.values()].sort((a,b)=>evaluate(b)-evaluate(a)).slice(0,width);
  if(beam[0].done)break;
  beam=beam.filter(n=>n.report);beam.forEach(n=>n.nextDay());
 }
 let best=beam[0];assert(best.done);return {score:best.result[0],qualified:best.result[4].campaignQualified,days:best.daysSurvived,seeds:best.seeds,health:best.health}
}
function matrix(){
 for(const diff of diffs){
  for(let stage=1;stage<=6;stage++){
   let b=bakery(diff,stage,stage*13+3,'good'),a=alchemy(diff,stage,stage*13+3,'slow'),c=camp(diff,stage,stage*13+3);
   assert(b.qualified&&b.score>=goals.bakery[stage-1]);
   assert(a.qualified&&a.revenue>=goals.alchemy[stage-1]);
   assert(c.qualified&&c.score>=goals.camp[stage-1]);
   console.log(diff,stage,'BAK',JSON.stringify(b),'ALC',JSON.stringify(a),'CAMP',JSON.stringify(c));
   assert(!bakery(diff,stage,7,'idle').qualified);assert(!bakery(diff,stage,7,'abandon').qualified);
   assert(!alchemy(diff,stage,7,'idle').qualified);assert(!alchemy(diff,stage,7,'early').qualified);
   assert(!camp(diff,stage,7,'idle').qualified);assert(!camp(diff,stage,7,'no-seeds').qualified);
  }
 }
}
if(require.main===module){
 const e=new Alchemy(seedRng(3));e.start();e.add('dew');e.add('berry');e.add('mint');e.removeAt(0);assert.deepEqual(e.state.selected,['berry','mint']);e.add('berry');assert.deepEqual(e.state.selected,['mint']);e.clear();assert.equal(e.state.selected.length,0);
 e.add('berry');e.add('mint');assert.equal(e.brew(),false);assert.equal(e.state.wrong,1);
 matrix();
 for(const d of diffs){
  const b=bakery(d,0,31,'good'),a=alchemy(d,0,31,'slow'),c=camp(d,0,31);
  assert(b.qualified&&b.orders>0);assert.equal(a.nights,6);assert(c.qualified);
  console.log('free',d,b.score,a.coins,c.score)
 }
 console.log('All gameplay matrix assertions passed.');
}
module.exports={bakery,alchemy,camp};

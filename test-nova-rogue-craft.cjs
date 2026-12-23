const assert=require('node:assert/strict');
const {Ruins,GardenLife,RST,FT,CROPS,RM,FM,maze,flood,backtrack}=require('./dist/nova-rogue-craft.js');
function create(Game,difficulty,stage,goal){let result;const api={scenario:{stage,goal},difficulty,sfx(){},toast(){},end(score,title,copy,stats,qual){assert(!result,'duplicate result');result={score,title,copy,stats,...qual}}};let game=new Game(api);return{game,get result(){return result}}}
const results=[];
for(let difficulty of Object.keys(RM))for(let s=0;s<6;s++){
 let min=Infinity,max=0;
 for(let seed=0;seed<20;seed++){
  let h=create(Ruins,difficulty,s+1,RST[s].goal),a=h.game;a.choose(s,seed*337+99+s*700);
  assert(a.map.path.length>=34);assert(a.map.path.indexOf(a.map.key)<a.map.path.indexOf(a.map.gate));
  assert(a.map.runes.every(i=>a.map.path.indexOf(i)<a.map.path.indexOf(a.map.gate)));
  let move=(i)=>{let guard=0;while(a.pos!==i&&!a.done){assert(guard++<12,'blocked on planned tile '+i);if(a.hp<=6&&a.potions)a.action('heal');let t=a.tiles[i];if(t.type==='enemy'&&a.light&&((t.kind==='boss')||t.hp>=4)||t.type==='trap'&&a.light){if(!a.pulse)a.action('light')}a.pointer('down',20+(i%11+.5)*40,143+(Math.floor(i/11)+.5)*40);if(a.hp<0)throw Error('health negative')}};
  for(let q of a.map.seals){let f=flood(a.tiles,a.pos,n=>n!==a.map.gate);let route=backtrack(f.prev,q.i);assert(route.length>0);assert(!a.map.path.includes(q.i));for(let i of route.slice(1))move(i)}
  let route=backtrack(flood(a.tiles,a.pos).prev,a.map.exit);for(let i of route.slice(1))move(i);
  assert.equal(a.seals,a.sealCount);
  assert(h.result?.campaignQualified,JSON.stringify({difficulty,s,seed,hp:a.hp,...h.result}));
  assert(h.result.score>=RST[s].goal);
  min=Math.min(min,h.result.score);max=Math.max(max,h.result.score);
 }
 results.push(['ruins',difficulty,s+1,min,max,20]);
}
function playFarm(difficulty,s,shift=0){let h=create(GardenLife,difficulty,s+1,FT[s].goal),a=h.game;if(shift)a.weather=[...a.weather.slice(shift),...a.weather.slice(0,shift)];
 // Use real actions to select/plant/water/harvest and automatically prioritize current contract needs.
 if(s>=2){a.action('wheel');if(s>=3)a.action('reserve')}
 let harvest=()=>{a.action('harvest');for(let i=0;i<a.plots.length&&a.labor>0;i++){let p=a.plots[i];if(p&&p.age>=CROPS[p.id].days)a.cell(i)}a.action('deliver')};
 while(!a.done){
  harvest();if(a.done)break;
  // Slow crops go first to avoid an impossible final-day harvest.
  let open=a.orders.slice().sort((x,y)=>CROPS[y.id].days-CROPS[x.id].days);
  for(let o of open){
   let growing=a.plots.filter(p=>p&&p.id===o.id).length*CROPS[o.id].out,need=Math.max(0,o.need-o.done-a.stock[o.id]-growing);
   // Keep sufficient labor and water for existing crop irrigation.
   for(let j=0;j<Math.ceil(need/CROPS[o.id].out);j++){
    let i=a.plots.indexOf(null);let existing=a.plots.filter(p=>p&&p.age<CROPS[p.id].days&&!p.wet).length;
    if(i<0||a.cash<CROPS[o.id].seed||a.labor<2||a.labor<=existing+1)break;
    const wc=a.dayWeather()==='heat'?2:1;if(a.dayWeather()!=='rain'&&(existing+1)*wc>a.water)break;
    a.pick(o.id);a.cell(i)
   }
  }
  a.action('water');for(let i=0;i<a.plots.length&&a.labor>0;i++)a.cell(i);
  a.action('nextday')
 }
 return h
}
for(let difficulty of Object.keys(FM))for(let s=0;s<6;s++){
 let h=playFarm(difficulty,s),a=h.game;
 assert(h.result?.campaignQualified,JSON.stringify({difficulty,s,cash:a.cash, day:a.day,orders:a.orders,stock:a.stock,...h.result}));
 assert(h.result.score>=FT[s].goal);
 results.push(['farm',difficulty,s+1,h.result.score,h.result.score,a.day])
}
for(let difficulty of Object.keys(FM)){
 for(let s=0;s<6;s++){
  let f=create(GardenLife,difficulty,s+1,FT[s].goal),a=f.game;for(let i=0;i<25;i++){a.action('deliver');a.action('sell');a.action('nextday')}assert(f.result&&!f.result.campaignQualified);assert.equal(f.result.score,0)
  let m=create(Ruins,difficulty,s+1,RST[s].goal),b=m.game;b.hp=0;b.finish(false,'测试');assert(m.result&&!m.result.campaignQualified);assert(!b.map.runes.includes(b.map.gate));
 }
}
console.table(results.map(([game,diff,stage,min,max,detail])=>({game,diff,stage,min,max,detail})));
console.log('PASS 360 seeded ruins routes and 18 farm campaign routes, all with real controls and score floors; 36 failure tests');

let weatherTrials=0;
for(let difficulty of Object.keys(FM))for(let s=0;s<6;s++)for(let shift=1;shift<FT[s].weather.length;shift++){
 let h=playFarm(difficulty,s,shift),a=h.game;
 assert(h.result?.campaignQualified,JSON.stringify({difficulty,s,shift,cash:a.cash,day:a.day,orders:a.orders,...h.result}));
 assert(a.cash>=0&&a.water>=0&&a.labor>=0);
 weatherTrials++;
}
// Enemy collisions / healing actually matter: a barehanded expert cannot rush the final route.
let reckless=create(Ruins,'expert',6,RST[5].goal);
for(let target of [...reckless.game.map.seals.map(q=>q.i),reckless.game.map.exit]){let g=reckless.game;if(g.done)break;let route=backtrack(flood(g.tiles,g.pos).prev,target);for(let i of route.slice(1)){let tries=0;while(g.pos!==i&&!g.done){assert(tries++<15,'reckless stalled rather than settled');g.pointer('down',20+(i%11+.5)*40,143+(Math.floor(i/11)+.5)*40)}if(g.done)break}}
assert(reckless.result&&!reckless.result.campaignQualified);
// Can't produce or sell inventory from an empty field; duplicate end-of-season settlement is ignored.
let bad=create(GardenLife,'expert',1,FT[0].goal).game;
assert(!bad.plant(-1,0));assert(!bad.plant(bad.plots.length,0));assert(!bad.plant(0,4));assert(!bad.sell());assert(!bad.deliver());assert.equal(bad.planted,0);
assert(bad.plant(0,0));let before=bad.cash;assert(!bad.plant(0,0));assert.equal(bad.cash,before);assert(!bad.harvest(0));assert(bad.irrigate(0));assert(!bad.irrigate(0));
// Canvas smoke on selecting, active, and result states of each map/difficulty.
const ctx=new Proxy({}, {get(t,n){if(n==='createLinearGradient'||n==='createRadialGradient')return()=>({addColorStop(){}});if(n==='measureText')return s=>({width:String(s).length*7});return ()=>{}},set(){return true}});
for(let C of [Ruins,GardenLife])for(let d of ['casual','normal','expert'])for(let s=1;s<=6;s++){
 let active=create(C,d,s,0).game;active.draw(ctx);active.update(.016);active.draw(ctx);
 let select=new C({difficulty:d,sfx(){},toast(){},end(){}});select.choose(s-1);select.draw(ctx);select.begin();select.draw(ctx);
}
console.log('PASS '+weatherTrials+' additional seasonal-weather rotations, resource edge cases, fatal reckless route, Canvas draw smoke.');

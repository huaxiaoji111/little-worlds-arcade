const assert=require('node:assert/strict')
require('./dist/new-worlds.js')
const {jump:Jump,factory:Factory}=global.ArcadeNew
const levels=global.ArcadeNewLevels
function api(stage,difficulty){return {scenario:{stage},difficulty,end(...args){this.result=args},toast(){},sfx(){}}}
let results=[]
for(let difficulty of ['casual','normal','expert']){
 for(let stage=1;stage<=6;stage++){
  let a=api(stage,difficulty),j=new Jump(a),tries=0;
  while(!j.done&&tries++<j.level.n*12){
   let p=j.player;if(p.ground!==null){
    let n=j.platforms[p.ground+1];if(!n) n=j.platforms[Math.max(1,p.ground-1)]
    p.target=j.px(n);j.jump();
    let total=0;while(!j.done&&p.ground===null&&total<2.5){p.target=j.px(n);j.update(1/60);total+=1/60;}
   }else j.update(1/60)
  }
  assert.equal(j.done,true)
  assert.equal(a.result[4].campaignQualified,true, difficulty+' jump '+stage+' '+JSON.stringify(a.result))
  assert.ok(a.result[0]>=levels.jump[stage-1].goal)
  results.push(['jump',difficulty,stage,a.result[0],j.falls,j.crystals])
 }
}
const layouts={mine:12,algae:6,water:8,smelter:13,loom:11,assembler:16,terminal:18,solar:17,storage:14}
for(let difficulty of ['casual','normal','expert']){
 for(let stage=1;stage<=6;stage++){
  let a=api(stage,difficulty),f=new Factory(a),ordered=['mine','smelter','algae','water','loom','solar','assembler','terminal'].filter(k=>f.level.open.includes(k));
  if(stage===2)ordered=['algae','water','loom','solar']
  if(stage===1)ordered=['mine','smelter','solar']
  const cost={mine:23,algae:23,water:22,smelter:33,loom:33,assembler:44,terminal:47,solar:27}
  while(!f.done){
   for(let id of ordered){
    let index=layouts[id];if(!f.tiles[index].kind&&f.cash>=cost[id]&&f.neighbors(index).some(n=>f.network().has(n))){assert(f.place(index,id))}
   }
   if(stage>=5&&f.tiles[17].kind==='solar'&&f.tiles[17].level===1&&f.tiles[18].kind==='terminal'&&f.cash>=19)f.upgrade(17)
   if(f.freight){let o=f.orders.find(o=>!o.done&&!o.missed);f.action('freight');f.pointer('down',240,132+o.id*62+25);assert.equal(f.selectedFreight,o.id)}
   f.advance();
   assert.ok(Object.values(f.inventory).every(x=>x>=0&&x<=f.capacity()))
   assert.ok(f.cash>=0);assert.ok(f.watt<=f.power(f.turn))
  }
  assert.equal(a.result[4].campaignQualified,true,difficulty+' factory '+stage+' '+JSON.stringify(a.result))
  assert.ok(a.result[0]>=levels.factory[stage-1].goal,difficulty+' factory '+stage+': '+a.result[0])
  results.push(['factory',difficulty,stage,a.result[0],f.turn,f.shipped])
 }
}
{
 let a=api(1,'normal'),f=new Factory(a);
 assert.equal(f.place(0,'mine'),false);
 assert.equal(f.place(12,'algae'),false);
 assert.equal(f.place(12,'mine'),true);
 assert.equal(f.place(13,'smelter'),true);
 assert.equal(f.sell(12),false);
 assert.equal(f.sell(13),true);
 assert.equal(f.sell(12),true);
 while(!f.done)f.advance();
 assert.equal(a.result[4].campaignQualified,false);
 assert.equal(a.result[0],0)
}
{
 let a=api(1,'normal'),j=new Jump(a);j.clock=.01;j.update(.02);assert.equal(a.result[4].campaignQualified,false)
}
console.table(results)
console.log('36 successful campaign routes and failure/deadline/network tests.')

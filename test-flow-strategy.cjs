'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
require('./dist/new-puzzle.js');require('./dist/nova-cards-shop.js');const {GardenLife,CROPS}=require('./dist/nova-rogue-craft.js');
const api=(stage,difficulty='normal')=>({scenario:{stage,goal:1},difficulty,sfx(){},toast(){},end(){}});
const data={guard:[],rotation:[],reserve:[]};
for(const d of ['casual','normal','expert']){
 // Find a legal position for a real reaction. The guard and enemy phase use public actions.
 const C=ArcadeNew.tactics;
 let h=null,base=0,target=null;
 for(let s=3;s<=6&&!h;s++){
  let g=new C(api(s,d));
  for(let i=0;i<g.heroes.length&&!h;i++){let u=g.heroes[i];
   let loc=g.paths(u,u.move).find(p=>p.d&&g.enemies.some(e=>g.canHit({...u,x:p.x,y:p.y},e)));
   if(!loc)continue;g.select(i);A.ok(g.move(u,loc.x,loc.y));let e=g.enemies.find(e=>g.canHit(u,e));base=e.hp;target=e;h=g;
  }
 }
 A.ok(h,'no legal overwatch position');let u=h.active(),charges=u.charges;
 h.action('guard');A.ok(u.guard&&u.acted&&u.moved);A.equal(u.charges,charges);A.equal(h.guard(),false);
 h.action('endturn');A.ok(h.guardHits>=1);A.ok(!u.guard);A.ok(target.hp<base);data.guard.push({difficulty:d,hits:h.guardHits,damage:base-target.hp});
 const early=new C(api(1,d));A.equal(early.guard(),false);
 // Both plots have identical first crop history. Replant same or rotate, same weather and resource rules.
 const f=new GardenLife(api(3,d));const plant=(i,id)=>{f.pick(id);A.ok(f.cell(i))};
 const ripen=()=>{while(f.plots.some(p=>p&&p.age<CROPS[p.id].days)){f.action('water');f.plots.forEach((p,i)=>{if(p)f.cell(i)});f.action('nextday');A.ok(!f.done)}};
 plant(0,0);plant(1,0);ripen();f.action('harvest');A.ok(f.cell(0));A.ok(f.cell(1));let saved=f.stock.slice();
 plant(0,0);plant(1,1);A.equal(f.plots[0].rotated,false);A.equal(f.plots[1].rotated,true);ripen();f.action('harvest');A.ok(f.cell(0));A.ok(f.cell(1));A.equal(f.stock[0]-saved[0],CROPS[0].out);A.equal(f.stock[1]-saved[1],CROPS[1].out+1);A.equal(f.rotationBonus,1);data.rotation.push({difficulty:d,normalYield:CROPS[0].out,rotatedYield:f.stock[1]-saved[1],bonus:f.rotationBonus});
 // A reserve spends exactly one current energy, cannot double-reserve,
 // and retains the card identity rather than drawing a duplicate.
 let c=new ArcadeNew.cards(api(4,d));c.key('1',true);let held=c.hand[0],energy=c.energy;A.ok(c.reserveCard());A.equal(c.energy,energy-1);A.equal(c.reserved,held);A.ok(!c.hand.includes(held));A.equal(c.reserveCard(),false);c.action('end');A.equal(c.reserved,null);A.equal(c.hand[0],held);A.equal(c.hand.length,5);A.equal(c.hand.filter(x=>x===held).length,1);A.equal(c.reservedUses,1);data.reserve.push({difficulty:d,card:held.id,totalHand:c.hand.length,energyCost:1});
 let easy=new ArcadeNew.cards(api(1,d));easy.key('1',true);A.equal(easy.reserveCard(),false);
}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/flow-strategy-audit.json',JSON.stringify({scope:'Legal movement, end-turn reactions, real agricultural planting/watering/harvest, and card retention with resource conservation across three modes. Scripted checks, not human playtest.',...data},null,2)+'\n');
console.log('PASS three strategy additions across all three difficulties');

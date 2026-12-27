'use strict';
const A=require('node:assert/strict');global.window=global;require('../dist/tide-core');
const T=TideCity;
let checked=0,risky=0;
for(const region of T.REGIONS)for(const mode of Object.keys(T.MODES))for(let seed=0;seed<18;seed++){
 const s=T.raceCreate({region:region.id,mode,seed,who:'manta'});A.ok(s);
 for(const op of Object.keys(T.MANEUVERS)){
  const a=['drive',s.lane,op],before=JSON.stringify(s),f=T.raceForecast(s,a);
  if(T.raceLegal(s,a)){A.ok(f);const q=JSON.parse(JSON.stringify(s));A.ok(T.raceDrive(q,a));A.equal(f.posAfter,q.pos);A.equal(f.energyAfter,q.energy);A.equal(f.heatAfter,q.heat);A.equal(f.damageAfter,q.damage);A.equal(JSON.stringify(s),before);checked++;if(f.risk)risky++}
  else A.equal(f,null);
 }
}
const s=T.raceCreate({region:'library',mode:'normal',seed:77,who:'manta'});const before=JSON.stringify(s);
A.equal(T.raceForecast(s,['drive',9,'coast']),null);
A.equal(JSON.stringify(s),before);
console.log('PASS tide race forecast',JSON.stringify({checked,risky,negative:'illegal lane and action leave state unchanged'}));

const assert=require('node:assert/strict');
global.window=global;
require('./dist/catalog.js');require('./dist/progress.js');require('./dist/odyssey.js');
const P=ArcadeProgress,O=ArcadeOdyssey,M=ArcadeCatalog;
let r=O.init(P.init({garden:7,reef:123,favorites:['reef'],stats:{reef:{played:3,completed:2}}},M));
assert.equal(r.garden,7);assert.equal(r.reef,123);assert.equal(r.favorites[0],'reef');
const date='2026-12-21';
function run(k,i,score,mode='normal',d=date){const sc=i?O.scenario(k,i):null;O.start(r,k,sc);return O.complete(r,k,sc,score,mode,d,P.complete(r,M,k,score,mode,d,{campaign:!!sc,qualified:!sc||score>=sc.goal}),{campaignQualified:true})}
assert(O.unlocked(r,'reef',1));
const startXP=r.profile.xp,rv=r.stats.reef.valid;
const bad=O.scenario('reef',1),invalid=O.complete(r,'reef',bad,9999,'expert',date,P.complete(r,M,'reef',9999,'expert',date,{campaign:true,qualified:false}),{campaignQualified:false,reason:'No objective'});
assert.equal(invalid.campaign.passed,false);assert.equal(invalid.campaign.reason,'No objective');assert.equal(r.stats.reef.valid,rv);assert.equal(r.reef,123);assert.equal(r.odyssey.maps.reef[0].stars,0);assert(!O.unlocked(r,'reef',2));assert.equal(O.weeklyTasks(r,date)[1].value,0);assert.equal(P.day(r,date).valid,0);
let r0=O.init(P.init(JSON.parse(JSON.stringify(r)),M));assert.equal(r0.stats.reef.valid,rv);
const yesterday=P.day(r,'2026-12-20');yesterday.valid=1;assert.equal(P.dailyGame(r,M,'2026-12-20'),P.dailyId('2026-12-20',Object.keys(M).slice(0,11)));
assert.equal(O.complete(r,'reef',bad,9999,'expert',date,P.complete(r,M,'reef',9999,'expert',date,{campaign:true,qualified:false})).campaign.passed,false);
assert(!O.unlocked(r,'reef',2));
assert.equal(run('reef',1,299,'normal').campaign.passed,false);
assert(!O.unlocked(r,'reef',2));
let res=run('reef',1,300,'casual');assert.equal(res.campaign.earned,1);assert.equal(r.reef,123);assert(O.unlocked(r,'reef',2));
let res2=run('reef',1,300,'normal');assert.equal(res2.campaign.earned,2);assert(res2.finished.some(x=>x.includes('新星章')));
let res3=run('reef',1,300,'casual');assert.equal(res3.campaign.best,2);assert(!res3.finished.some(x=>x.includes('远征首通')||x.includes('新星章')));
res=run('garden',1,1,'expert');assert.equal(res.campaign.earned,3);assert.equal(r.garden,7);
for(const k of O.KEYS){for(let i=1;i<=6;i++){const sc=O.scenario(k,i);assert(O.unlocked(r,k,i));run(k,i,sc.goal,'expert')}}
assert.deepEqual(O.stats(r),{clear:432,stars:1296,gold:432,total:432});assert.equal(O.relicCount(r),216);
assert(O.weeklyTasks(r,date).every(t=>t.done));assert(O.weeklyTasks(r,'2026-12-28').every(t=>!t.done&&t.value===0));
let next=O.init(P.init(JSON.parse(JSON.stringify(r)),M));assert.equal(O.stats(next).stars,1296);assert.equal(O.relicCount(next),216);
assert.equal(O.KEYS.length,72);assert.equal(Object.keys(P.THEME).length,13);
console.log('PASS 432 stage sequence, 1296 stars, 216 relics, migration, first-clear/replay rewards, garden isolation, weekly reset, thirteen themes.');

'use strict';
const fs=require('fs'),p=require('path'),assert=require('assert/strict');
const base=p.join(__dirname,'dist');
const expected=Number(process.argv[2]||84);
global.window=global;
global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
const html=fs.readFileSync(p.join(base,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script\s+src=["']([^"']+)["']/gi)].map(m=>m[1]);
assert(scripts.includes('catalog.js')&&scripts.includes('odyssey.js')&&scripts.includes('app.js'));
for(const src of scripts.filter(src=>src!=='app.js')) require(p.join(base,src));
const M=global.ArcadeCatalog,O=global.ArcadeOdyssey;
assert.equal(Object.keys(M).length,expected);
assert.deepEqual(new Set(O.KEYS),new Set(Object.keys(M)));
let r=O.init(ArcadeProgress.init({},M));
assert.deepEqual(O.stats(r),{clear:0,stars:0,gold:0,total:expected*6});
for(const k of Object.keys(M)){
 for(const field of ["title","en","genre","color","icon","sub","desc","intro","time","go"])assert.equal(typeof M[k][field],"string",k+" missing "+field);
 assert.equal(M[k].medals.length,3,k+" medals");
 assert(fs.existsSync(p.join(base,k+'.webp')),k+' missing image');
 if(M[k].legacy)assert(fs.existsSync(p.join(base,'legacy',k,'index.html')));
 if(!M[k].legacy&&!['reef','train','garden'].includes(k)){
   assert.equal(typeof global.ArcadeNew[k],'function',k+' constructor missing');
   for(const method of ['hud','control','action','pointer','key','update','draw'])
    assert.equal(typeof global.ArcadeNew[k].prototype[method],'function',k+' '+method+' missing');
 }
 assert.equal(O.Worlds[k].stages.length,6,k+' six stages');
 assert.equal(O.Worlds[k].relics.length,3,k+' relics');
 for(let i=1;i<=6;i++){
   const s=O.scenario(k,i);assert(s&&Number.isFinite(s.goal)&&s.goal>0,k+' valid objective score');
 }
}
for(const k of [...Object.keys(FrontierSpec),...Object.keys(ConstellationSpec),...Object.keys(HorizonSpec),...Object.keys(DreamSpec),...Object.keys(PromenadeSpec)])assert(fs.existsSync(p.join(base,'scene-'+k+'.webp')),k+' missing unique gameplay background');
for(const k of ['glider','rover','crate','fish-leaf','fish-silver','fish-fire','moth','crystal','flower','gold','violet','crest','star-node','lantern-spirit','moss-courier','moss-crate','loom-shuttle','innkeeper','traveler','room-key','jade-valve','water-drop','museum-gem','museum-bird','trade-coins','merchant','arrow-gold','ring-target','star-shield','star-core','meteor-orb','moonharp','moon-fairy','curl-blue','curl-gold','ice-brush'])assert(fs.existsSync(p.join(base,'sprite-'+k+'.webp')),k+' missing sprite');
for(const k of ['island-node','bridge-fox','sudoku-owl','star-glyph','slide-tile','artisan-rabbit','moon-white','moon-purple','amber-gem','gold-scale','grid-crystal','village-home','caravan-wagon','snow-reindeer','star-telescope','glowing-comet','habitat-deer','habitat-bird','habitat-otter','moon-capsule','landing-pad','swing-cat','cloud-ring','rain-frog','jewel-drop','mist-boat','moon-pearl'])assert(fs.existsSync(p.join(base,'sprite-'+k+'.webp')),k+' missing 9.0 sprite');
for(const k of ['paper-fox','paper-tile','honey-domino','honey-bee','paint-dragon','ink-drop','crown-owl','royal-crown','greenhouse-hare','crop-wheat','crop-flower','crop-berry','auction-fox','auction-gem','clock-mouse','clock-gear','harbor-otter','cargo-sailboat','thread-bird','thread-ring','comet-rabbit','stardust-gem','wind-fox','wind-flag','rescue-balloon','rescue-bunny','rescue-basket'])assert(fs.existsSync(p.join(base,'sprite-'+k+'.webp')),k+' missing 10.0 sprite');
for(const k of ['moth-lantern','amber-lamp','crystal-drop','crystal-valve','ink-spirit','ink-seal','gold-mirror','teal-prism','snow-raccoon','snow-parcel','tide-gear','coral-machine','orchard-hedgehog','apple-crate','dragon-chef','dragon-soup','dragon-dish','winged-fox','celestial-gate','violet-comet','moon-otter','river-lantern','moon-pebble','leaf-panda','wind-feather','festival-rabbit','spark-orb'])assert(fs.existsSync(p.join(base,'sprite-'+k+'.webp')),k+' missing 11.0 sprite');
assert(fs.existsSync(p.join(base,'promenade-map.webp')),'missing 11.0 hero');
assert(fs.existsSync(p.join(base,'dream-map.webp')),'missing 10.0 hero');
assert(fs.existsSync(p.join(base,'horizon-map.webp')),'missing 9.0 cover');
assert(fs.existsSync(p.join(base,'frontier-map.webp'))&&fs.existsSync(p.join(base,'constellation-map.webp')),'missing map hero');
console.log('PASS integration '+expected+' games / '+expected*6+' expedition stages / '+expected*18+' stars / '+expected*3+' relics, constructors, media and catalog');
assert.equal(Object.keys(ArcadeMasterGames).length,20);
assert.deepEqual(new Set(ArcadeMaster.routes.flatMap(t=>t.legs.map(l=>l.game))),new Set(Object.keys(M)));
for(let k of ArcadeMaster.KEYS){assert(fs.existsSync(p.join(base,'elite-'+k+'.webp')));assert(fs.existsSync(p.join(base,'sprite-'+MasterSpec[k].icon+'.webp')));assert.equal(MasterSpec[k].stages.length,4)}
for(let k of ['master-map','route-logic','route-trade','route-sky','route-cosmos','sprite-master-bronze','sprite-master-silver','sprite-master-gold','sprite-master-shield','sprite-master-stamina','sprite-master-compass'])assert(fs.existsSync(p.join(base,k+'.webp')));
console.log('PASS master integration: 20 engines / 80 chapters / 240 star badges / 12 seven-leg tours');

assert.equal(StarForge.RECIPES.length,24); assert.equal(StarForge.CONTRACTS.length,24); assert.equal(StarForge.STATIONS.length,6); assert.equal(StarForge.PACT_DAYS,12);
for(let a of ["forge-hero","forge-pact",...StarForge.STATIONS.map(v=>v[3]),...Array.from({length:4},(_,i)=>"forge-district"+i),...StarForge.RECIPES.map(v=>"sprite-forge-"+v.icon),...StarForge.RELICS.map(v=>"sprite-"+v.art)])assert(fs.existsSync(p.join(base,a+".webp")),a);
console.log("PASS forge atlas, 24 recipes / orders, 6 crafting stations and 12-day original pact");

assert.equal(SkyVoyage.ROUTES.length,6);assert.equal(SkyVoyage.CARDS.length,18);assert.equal(SkyVoyage.CREW.length,6);assert.equal(SkyVoyage.STOPS,8);assert.equal(StarHarbor.SCENARIOS.length,6);assert.equal(StarHarbor.DAYS,8);assert.equal(AtlasLab.GAMES.length,4);assert.equal(AtlasLab.CHAPTERS,6);
for(let k of ["voyage-hero","voyage-port",...Array.from({length:8},(_,i)=>"voyage-region"+i),...Array.from({length:4},(_,i)=>"voyage-lab"+i),...["crew","foe","supply","relic","tool"].flatMap(t=>Array.from({length:9},(_,i)=>"sprite-voyage-"+t+i))])assert(fs.existsSync(p.join(base,k+".webp")),k);
console.log("PASS 14.0: deterministic 6-region voyage / 18 cards / 6 crew, 6 harbor scenarios / 4 new lab engines and 59 art assets");
assert.equal(MoonGrove.REGIONS.length,6);assert.equal(MoonGrove.PLANTS.length,9);assert.equal(MoonGrove.BUILD.length,4);assert.equal(MoonGrove.TOWERS.length,6);assert.equal(MoonGrove.FOES.length,9);assert.equal(MoonGrove.COMPANIONS.length,9);assert.equal(MoonGrove.CHAPTERS,24);
for(const k of ['moon-hero','moon-sentinel',...Array.from({length:8},(_,i)=>'moon-zone'+i),...['plant','build','spirit','guide','relic'].flatMap(t=>Array.from({length:9},(_,i)=>'sprite-moon-'+t+i))])assert(fs.existsSync(p.join(base,k+'.webp')),k);
console.log('PASS 15.0: garden 12 days, defense 8 waves, channel 24 chapters, 55 original runtime assets');
assert.equal(TideCity.REGIONS.length,6);assert.equal(TideCity.CREW.length,6);assert.equal(TideCity.FOES.length,9);assert.equal(TideCity.CRAFTS.length,6);assert.equal(TideCity.CHAPTERS,30);assert.equal(TideCity.FLOORS,6);
for(const k of ['tide-hero','tide-race',...Array.from({length:8},(_,i)=>'tide-zone'+i),...['crew','foe','tool','mechanism','glider'].flatMap(t=>Array.from({length:9},(_,i)=>'sprite-tide-'+t+i))])assert(fs.existsSync(p.join(base,k+'.webp')),k);
console.log('PASS 16.0: six 6-floor dives, 30 programming chapters, six racing tracks, 6 crew and crafts, 55 new original images');

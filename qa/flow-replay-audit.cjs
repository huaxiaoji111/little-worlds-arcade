'use strict';
// Compare runtime challenge state, not only user-facing seed labels.
const A=require('node:assert/strict'),fs=require('node:fs');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
global.document={getElementById(){return null}};
for(const [,s] of fs.readFileSync('dist/index.html','utf8').matchAll(/<script src="([^"]+)"/g))if(s!=='app.js')require('../dist/'+s);
const reducers={crystal:g=>[g.queue,Array.from({length:64},()=>g.nextGem())],jump:g=>[g.platforms,g.orbs,g.bonuses],sail:g=>[g.gates,g.obstacles,g.prizes],air:g=>[g.planes,g.weather,g.runways,g.sectors],mosaic:g=>g.puzzle,tea:g=>g.orders,ruins:g=>g.map,gardenlife:g=>g.weather,detective:g=>[g.names,g.rooms,g.problem],cards:g=>[g.pile,g.hand],rail:g=>[g.trains,g.edges,g.sw]};
function state(k,m,seed){const api={difficulty:m,sfx(){},toast(){},end(){}};ArcadeQuickPlay.configure(api,ArcadeQuickPlay.plan(k,m,{},seed),ArcadeOdyssey.scenario);const g=new ArcadeNew[k](api);return JSON.stringify(reducers[k](g),(k,v)=>v instanceof Set?[...v]:v instanceof Map?[...v]:v)}
const rows=[];for(const key of Object.keys(reducers))for(const mode of ['casual','normal','expert']){
 let a=state(key,mode,123456789),b=state(key,mode,123456789);A.equal(a,b,key+' '+mode+' retry lost its actual layout');let variants=new Set([a]);for(let seed of [123456790,123456791,123456792,123456793,123456794,123456795])variants.add(state(key,mode,seed));rows.push({key,mode,identicalReplay:true,variants:variants.size});
}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/flow-replay-audit.json',JSON.stringify({scope:'Real engine challenge state across same and different seeds; deterministic authored layouts can legitimately have only one variant.',checks:rows.length,rows},null,2)+'\n');
console.log('PASS',rows.length,'actual engine replay states',rows.filter(r=>r.variants>1).length,'varied by seed');

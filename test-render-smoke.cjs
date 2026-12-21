'use strict';
// Integration smoke with the production script order and real campaign metadata.
// The no-op canvas catches JS exceptions / contract mismatches, not visual quality.
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path');
const dist=path.join(__dirname,'dist');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
global.document={getElementById(){return null}};
const scripts=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script\s+src=["']([^"']+)["']/gi)].map(m=>m[1]);
for(const script of scripts.filter(s=>s!=='app.js'))require(path.join(dist,script));
const gradient={addColorStop(){}};
const methods={canvas:{width:480,height:680},createLinearGradient(){return gradient},createRadialGradient(){return gradient},createConicGradient(){return gradient},measureText(s){return{width:String(s).length*9}},createPattern(){return{}},getImageData(){return{data:new Uint8ClampedArray(4)}},isPointInPath(){return false}};
const ctx=new Proxy(methods,{get(t,p){return (p in t)?t[p]:(()=>{})},set(t,p,v){t[p]=v;return true}});
const Catalog=ArcadeCatalog,O=ArcadeOdyssey,modes=['casual','normal','expert'];
function validateGame(game,key) {
  const stats=game.hud();
  assert(Array.isArray(stats),key+' HUD array required');
  for(const stat of stats){
    assert(stat&&typeof stat==='object'&&stat.label!=null&&stat.value!=null,key+' HUD label/value');
    if(stat.pct!==undefined)assert(Number.isFinite(stat.pct),key+' HUD pct finite');
  }
  assert.equal(typeof game.control(),'string',key+' control HTML required');
  game.draw(ctx);
  game.update(1/60);
  game.draw(ctx);
  if(game.key)game.key('ArrowLeft',false);
  if(game.pointer)game.pointer('cancel',120,320,1);
}
let total=0;
for(const key of O.KEYS) {
  if(Catalog[key].legacy||key==='garden')continue;
  let ctor=key==='reef'?ArcadeGames.Reef:key==='train'?ArcadeGames.Train:ArcadeNew[key];
  for(const difficulty of modes)for(let stage=0;stage<=6;stage++){
    const api={difficulty,scenario:stage?O.scenario(key,stage):null,sfx(){},tone(){},toast(){},end(score,title,copy,stats,qual){assert(Number.isFinite(score)&&score>=0,key+' finite end score');assert(Array.isArray(stats),key+' end stats');if(stage)assert.equal(typeof qual?.campaignQualified,'boolean',key+' explicit scenario qualification')}};
    try {validateGame(new ctor(api),key);total++} catch(e) {throw new Error(key+' difficulty '+difficulty+' stage '+stage+': '+e.stack)}
  }
}
console.log('PASS '+total+' constructor/HUD/control/draw/update/input-cancel game modes');

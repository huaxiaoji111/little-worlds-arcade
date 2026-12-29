// One difficulty choice, direct play; authored campaign stays separate.
(function(g){
'use strict';
const BANDS=Object.freeze({casual:1,normal:3,expert:5});
const AUTHORED=new Set('crystal rhythm tactics jump factory sail air cards tea rail mosaic orbit forge ruins gardenlife detective'.split(' '));
const names=Object.freeze({casual:'轻松',normal:'标准',expert:'专家'});
function route(key){
 if(g.FrontierSpec?.[key]||g.ConstellationSpec?.[key]||g.HorizonSpec?.[key]||g.DreamSpec?.[key]||g.PromenadeSpec?.[key])return 'practice';
 return AUTHORED.has(key)?'scenario':'natural';
}
function normalize(value){
 const v=value&&typeof value==='object'?value:{};
 return Object.fromEntries(Object.entries(BANDS).map(([mode,base])=>[mode,Number.isInteger(v[mode])&&v[mode]>=base&&v[mode]<=base+1?v[mode]:0]));
}
function plan(key,mode,stat,seed=Math.floor(Math.random()*0x100000000)){
 const selected=Object.hasOwn(BANDS,mode)?mode:'normal',type=route(key),base=BANDS[selected];
 const clears=normalize(stat?.quickClears);
 return Object.freeze({key,mode:selected,type,stage:type==='natural'?0:base+(clears[selected]>=base?1:0),seed:seed>>>0});
}
function configure(api,p,scenario){
 api.quickPlay=p||null;
 api.practice=p?.type==='practice'?{stage:p.stage,seed:p.seed}:null;
 api.scenario=p?.type==='scenario'?{...scenario(p.key,p.stage),quickPlay:true,seed:p.seed}:null;
 api.seed=p?.type==='scenario'?p.seed:undefined;
}
function complete(stat,p,score,qualified,scenario){
 if(!stat||!p||!p.stage||qualified!==true||!Number.isFinite(score)||score<scenario(p.key,p.stage).goal)return false;
 const next=normalize(stat.quickClears);next[p.mode]=Math.max(next[p.mode],p.stage);stat.quickClears=next;return true;
}
function puzzleSize(mode){return ({casual:4,normal:5,expert:7})[mode]||5}
function next(p,qualified,scenario){if(!p||p.type==='natural'||!p.stage||qualified!==true||typeof scenario!=='function')return null;const stage=Math.min(6,p.stage+1);if(stage===p.stage)return null;return Object.freeze({...p,stage,seed:((p.seed>>>0)+0x9e3779b9)>>>0,streak:(p.streak||0)+1})}
function reward(p){const streak=Number.isInteger(p?.streak)&&p.streak>0?p.streak:0;return {xp:streak*5,coins:streak*2}}
g.ArcadeQuickPlay=Object.freeze({names,route,normalize,plan,configure,complete,next,reward,puzzleSize});
})(typeof window!=='undefined'?window:globalThis);

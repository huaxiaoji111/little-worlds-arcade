'use strict';
const Module=require('module'),fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');global.window=global;require(root+'/dist/quality-contracts');require(root+'/dist/catalog');require(root+'/dist/odyssey');const Q=QualityContracts,O=ArcadeOdyssey;
const rows=[];function note(k,s,mode,state,passed,extra={}){if(!['normal','expert'].includes(mode)||!passed||extra.score<O.scenario(k,s).goal||!Number.isFinite(extra.score))return;rows.push({k,stage:s,mode,actual:Q.inspect(k,s,state).map(q=>q.actual),met:Q.inspect(k,s,state).map(q=>q.met),...extra})}
global.__auditNote=note;
function instrument(file,patch,append=''){let f=path.join(root,file),text=fs.readFileSync(f,'utf8');for(let [a,b]of patch){if(!text.includes(a))throw Error('patch missing '+a);text=text.replace(a,b)}let m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(text+append,f);return m.exports}
instrument('test-starcore-audit.cjs',[["let result=messages.findLast(m=>m.type==='arcade:result');return","let result=messages.findLast(m=>m.type==='arcade:result');global.__auditNote('starcore',stage,difficulty,result?.contractState,result?.campaignQualified,{score:result?.score});return"]]);
let strat=instrument('test-strategy-audit.cjs',[["return {score:result[0],qualified:result[4].campaignQualified,orders:g.completedOrders","global.__auditNote('bakery',stage,diff,g,result[4].campaignQualified,{score:result[0]});return {score:result[0],qualified:result[4].campaignQualified,orders:g.completedOrders"],["return {coins:g.state.coins,revenue:g.state.nightCoins","global.__auditNote('alchemy',stage,diff,{recipes:g.state.foundRecipes.length,commissions:g.state.commissions},g.state.campaignQualified,{score:g.state.coins});return {coins:g.state.coins,revenue:g.state.nightCoins"]]);
for(let s=1;s<=6;s++)for(let m of ['normal','expert'])for(let seed of [3,17,31]){strat.bakery(m,s,seed);strat.alchemy(m,s,seed);}
instrument('test-rhythm-audit.cjs',[["return {score:r.score,acc:r.accuracy(true).toFixed(3)","if(r.campaignStage)global.__auditNote('rhythm',r.campaignStage,r.difficulty,r,c.result[0][4].campaignQualified,{policy:mode,score:r.score});return {score:r.score,acc:r.accuracy(true).toFixed(3)"]]);
require(root+'/dist/core.js');
const C=ArcadeCore;
for(let s=1;s<=6;s++)for(let m of ['normal','expert']){
 // Deterministic legal witness: apply actual clockwise controls to the generated chapter state.
 let l=C.gardenLevel(s,undefined,m,{stage:s}),moves=0;for(let j=0;j<l.n*l.n;j++){let turns=C.correctTurns(l,j);for(let i=0;i<turns;i++){if(l.locked.includes(j))throw Error('locked tile rotated');l.rotations[j]++;moves++}}
 note('garden',s,m,{hintsUsed:0,overPar:moves-l.par},C.isGardenSolved(l),{moves,par:l.par,score:1})
}
fs.writeFileSync(process.env.MASTERY_WITNESS_OUTPUT,JSON.stringify(rows));console.log('actual telemetry rows',rows.length)

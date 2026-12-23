'use strict';
// Reproduce each of the 1008 separately earnable mastery objectives using real engine
// policy/solution tests, formal score thresholds and observed settlement counters.
// Not a human playability or simultaneous-medal claim; some strategy tests search cloned game states.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),A=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mastery-witness-'));
require('../dist/quality-contracts.js');const Q=QualityContracts;
const suites=[
 ['test-mastery-complete.cjs'],['test-dream.cjs'],['test-promenade.cjs'],['test-new-worlds.cjs'],['test-nova-ocean.cjs'],['test-nova-arcade.cjs','--assert'],['test-nova-rogue-craft.cjs'],['test-nova-logic-builder.cjs'],['test-cards-shop.cjs'],['test-new-puzzles.cjs'],['test-strategy-audit.cjs'],['tests/crystal-balance.js','10','100'],['qa/audit-actions.cjs','all','--multi']
];
const hits=new Map();
function observe(source,rows){for(let x of rows){
 if(!Q.keys.includes(x.k)||!['normal','expert'].includes(x.mode)||!Number.isFinite(x.score))continue;
 const rules=Q.rules(x.k,x.stage),key=x.k+':'+x.stage,entry=hits.get(key)||[null,null];
 for(let [i,r] of rules.entries()){let v=x.actual?.[i];if(typeof v==='number'&&Number.isFinite(v)&&(r.dir==='min'?v>=r.target:v<=r.target)&&!entry[i])entry[i]={source,mode:x.mode,score:x.score,actual:v,rule:r.text}}
 hits.set(key,entry)
}}
function run(args,source){let dest=path.join(tmp,'data.json');fs.rmSync(dest,{force:true});let p=spawnSync(process.execPath,args,{cwd:root,env:{...process.env,MASTERY_WITNESS_OUTPUT:dest},encoding:'utf8',timeout:360000,maxBuffer:16*1024*1024});if(p.status!==0)throw Error(source+' failed\n'+p.stderr+'\n'+p.stdout?.slice(-2000));observe(source,JSON.parse(fs.readFileSync(dest,'utf8')));console.log('PASS',source);}
try{
 for(let [file,...args] of suites)run(['-r','./qa/mastery-witness-probe.cjs',file,...args],file);
 run(['qa/mastery-witness-early.cjs'],'legacy, bakery, rhythm and garden engine policies');
 run(['test-mastery-routes.cjs'],'alternative shield and treasure routes');
 let gaps=[],rows=[];for(let k of Q.keys)for(let s=1;s<=6;s++){let r=hits.get(k+':'+s)||[null,null];rows.push({game:k,stage:s,objectives:r});for(let i=0;i<2;i++)if(!r[i])gaps.push({game:k,stage:s,rule:Q.rules(k,s)[i].text})}
 const result={scope:'Individual mastery objective witnesses; actual qualified engine runs at formal chapter score gates. Includes generated garden solutions and strategy search on cloned states. Not physical browser/device or human playtests, and not simultaneous badges.',covered:Q.keys.length*12-gaps.length,total:Q.keys.length*12,gaps,rows};
 fs.mkdirSync(path.join(root,'build-output'),{recursive:true});fs.writeFileSync(path.join(root,'build-output/mastery-witness-v16.json'),JSON.stringify(result,null,2)+'\n');
 A.deepEqual(gaps,[],'missing mastery witnesses');console.log('PASS all 1008 separately reachable stage-specific mastery objectives');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}

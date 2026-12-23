'use strict';
// Diagnostic of existing, not-yet-reworked action games. Observations come from
// game world positions / displayed HUD; precision is exact, not human perception.
// Each policy may issue a batch of legal inputs once per sampling interval.
// 25ms simulation step stays identical in all cohorts; no physics or state edits.
const fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../test-constellation.cjs'),H=require('../test-horizon.cjs'),D=require('../test-dream.cjs');
const modes=['casual','normal','expert'],periods=[25,150,300,600],dt=.025,n=Number(process.argv[2]||20);
const {CENTER,RS}=ConstellationAction;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function tap(g,x,y){g.pointer('down',x,y,1);g.pointer('up',x,y,1)}
const policies={
 shield(g){let m=g.meteors.filter(m=>!m.processed&&CENTER.y+Math.sin(m.a)*m.r>=146&&CENTER.y+Math.sin(m.a)*m.r<=568).sort((a,b)=>(a.r-RS)/a.v-(b.r-RS)/b.v)[0];if(m)tap(g,CENTER.x+Math.cos(m.a)*80,CENTER.y+Math.sin(m.a)*80)},
 sling(g){if(!g.flight&&Math.abs(g.target-g.angle)<g.window*.8)g.action('release')},
 rain(g){let d=g.drops.filter(d=>!d.done).sort((a,b)=>(521-a.y)/a.speed-(521-b.y)/b.speed)[0];if(d){if(d.color>=0)g.action('c'+d.color);tap(g,d.color===-1?(d.x>240?75:405):d.x,500)}},
 lander(g){let dx=g.padX-g.x,err=clamp(dx*1.35,-85,85)-g.vx,axis=Math.abs(dx)<5&&Math.abs(g.vx)<7?0:Math.abs(err)>7?Math.sign(err):0;g.key('ArrowLeft',axis<0);g.key('ArrowRight',axis>0);g.key('ArrowDown',axis===0);let remain=g.floor-24-g.y,goal=Math.min(remain<25?16:88,Math.sqrt(Math.max(0,remain)*2*45)*.8);g.key(' ',g.vy>Math.max(9,goal))},
 rescue(g){let b=g.buddy;tap(g,clamp(b.x+b.v*.30,42,438),270);if(!g.carrying&&!g.lower&&g.rope<1&&Math.abs(g.x-b.x)<12)g.action('rope')}
};
const report={scope:'Existing wave4 source; 5 games not yet deeply reworked; fixed sampled-control diagnostic, NOT human reaction time or win rates. Same 25ms physics step across cohorts; exact exposed world state, unlimited button accuracy, immediate commands, no lookahead or hidden seed data. Poll interval means how frequently a policy observes and sends a batch of controls, not measured device latency.',seedsPerCell:n,periodsMs:periods,scheduling:process.env.JITTER?"Deterministic independent jitter of ±25% around observation intervals (25ms quantization)":"Fixed interval aligned to simulation start",sessions:0,games:{}};
for(let [key,policy] of Object.entries(policies)){let cells=[];for(let stage=1;stage<=6;stage++)for(let mode of modes){let cell={stage,mode,byInterval:{}};for(let ms of periods){let q={wins:0,sessions:n,timeWinMedian:null,reasons:{}};let times=[];for(let i=0;i<n;i++){let seed=Math.imul(i+19023,2654435761)>>>0;let r=key==='shield'?C.run(key,stage-1,mode,seed):key==='rescue'?D.build(key,stage,mode,seed):H.run(key,stage-1,mode,seed),g=r.g;
 let next=0,rand=(seed^0x9a36d4b9)>>>0;for(let j=0;j<8000&&!g.done;j++){if(j>=next){policy(g);rand=(Math.imul(rand,1664525)+1013904223)>>>0;next=j+Math.max(1,Math.round(ms/25*(process.env.JITTER?.75+rand/4294967296*.5:1)))}g.update(dt)}
 assert(g.done,key+' did not settle');let result=key==='rescue'?{ok:r.result[0][4].campaignQualified,reason:r.result[0][4].reason}:r.result;assert(result,key+' no result');if(result.ok){q.wins++;times.push(g.time)}else{let reason=result.reason||result.copy||'failed';q.reasons[reason]=(q.reasons[reason]||0)+1}report.sessions++}
 times.sort((a,b)=>a-b);if(times.length)q.timeWinMedian=Number(times[Math.floor(times.length/2)].toFixed(2));cell.byInterval[ms]=q}cells.push(cell)}report.games[key]=cells;console.log(key, JSON.stringify(cells.filter(x=>x.mode==='expert').map(x=>[x.stage,...periods.map(p=>x.byInterval[p].wins)])))}
fs.writeFileSync(process.env.ACTION_INPUT_REPORT||'build-output/action-input-audit.json',JSON.stringify(report,null,2)+'\n');

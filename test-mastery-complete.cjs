'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
global.window=global;require('./dist/quality-contracts.js');
const F=require('./test-frontier.cjs'),C=require('./test-constellation.cjs'),H=require('./test-horizon.cjs');
const Q=QualityContracts,O=ArcadeOdyssey,P=ArcadeProgress,M=ArcadeCatalog,CA=ConstellationAction;
const newKeys=Q.keys.slice(49),fresh=()=>O.init(P.init({},M)),base=()=>({xp:0,coins:0,qual:true,finished:[]});
function route(k,s,mode){
 let t=FrontierSpec[k]?F:ConstellationSpec[k]?C:H,x=t.run(k,s-1,mode),g=x.game||x.g;
 (t.solvers||t.solve)[k](g);
 if(k==='amber'&&!x.result?.ok)for(let style=1;style<=4&&!x.result?.ok;style++){x=t.run(k,s-1,mode);g=x.game;t.solvers[k](g,style)}
 A.ok(x.result?.ok&&x.result.score>=x.sc.goal,k+':'+s+':'+mode+' '+JSON.stringify(x.result));
 return {k,s,mode,g,sc:x.sc,result:x.result};
}
function settle(r,x,mode=x.mode,pass=true){O.start(r,x.k,x.sc,mode);return O.complete(r,x.k,x.sc,x.result.score,mode,'2026-12-23',base(),{campaignQualified:pass,contractState:x.g})}
function skill(k,s,mode){
 let x=(k==='lander'?H:C).run(k,s-1,mode),g=x.g,used=0;
 const act=()=>g.key('f',true),tick=(f,dt=.02)=>{for(let n=0;n<22000&&!g.done;n++){f();g.update(dt)}};
 if(k==='archery'){
  tick(()=>{if(!g.shot){if(g.arrowType!==g.target.seal)g.action('arrow');if(g.focus&&!used){act();A.ok(g.surveyed);A.equal(g.focusUses,1);act();A.equal(g.focusUses,1);used++}let p=g.targetAt(g.time+1);g.pointer('down',p.x,p.y,1);g.action('fire')}});
  A.equal(g.bull,g.need);A.equal(g.precisionHits,g.bull);
 }else if(k==='shield'){
  tick(()=>{let m=g.meteors.filter(m=>!m.processed).sort((a,b)=>(a.r-CA.RS)/a.v-(b.r-CA.RS)/b.v)[0];if(!m)return;if(m.kind!==g.polarity)g.action('phase');let a=m.a;if(g.focus&&!used&&(m.r-CA.RS)/m.v<.12){act();A.ok(g.guardPulse>0);A.equal(g.activeWidth,g.width*1.55);act();A.equal(g.focusUses,1);used++;a+=g.width*1.20}else if(g.guardPulse>0&&g.blocked===2)a+=g.width*1.20;g.pointer('down',CA.CENTER.x+Math.cos(a)*80,CA.CENTER.y+Math.sin(a)*80,1)});
  A.equal(g.missed,0);A.equal(g.precisionHits,g.need-1); // one off-center reflect is possible only with widened arc
 }else if(k==='curl'){
  tick(()=>{if(!g.stone){if(g.stoneType!==g.laneType)g.action('stone');let t2=2*Math.hypot(g.target.x-CA.CSTART.x,g.target.y-CA.CSTART.y)/g.friction;g.pointer('down',g.target.x-g.wind*t2*.28,g.target.y,1);
    if(g.focus&&!used){let p=g.power,n=Math.round((p/.86-p)/10);for(let i=0;i<n;i++)g.action('more');A.ok(g.power>p);g.action('launch');let speed=Math.hypot(g.stone.vx,g.stone.vy);act();A.ok(Math.abs(Math.hypot(g.stone.vx,g.stone.vy)/speed-.86)<1e-9);act();A.equal(g.focusUses,1);used++}else g.action('launch')
  }},.025);
  A.ok(g.scorePoints>=g.goalPoints);
 }else{
  let update=g.update.bind(g);g.update=dt=>{if(!used&&Math.abs(g.vx)>=6&&g.fuel>=g.reserve+.8&&g.y<400){let v=g.vx,f=g.fuel,px=g.x,py=g.y;act();A.equal(g.sideJet,0);A.ok(Math.abs(g.vx-v*.4)<1e-9);A.ok(Math.abs(g.fuel-(f-.8))<1e-9);A.equal(g.x,px);A.equal(g.y,py);act();A.equal(g.sideJetUsed,1);used++}update(dt)};
  H.solve.lander(g);
 }
 A.ok(x.result?.ok&&x.result.score>=x.sc.goal,k+':'+s+':'+mode+' '+JSON.stringify(x.result));A.equal(used,1,k+':'+s+':'+mode);
 return {game:k,stage:s,mode,score:x.result.score,precision:g.precisionHits,uses:k==='lander'?g.sideJetUsed:g.focusUses};
}
function main(){
 A.equal(newKeys.length,35);let routes=[],skills=[],rewardChecks=0;
 for(let k of newKeys)for(let s=1;s<=6;s++){
  let qualified=[];
  for(let mode of ['normal','expert']){
   let x=route(k,s,mode),rows=Q.inspect(k,s,x.g);qualified.push({mode,score:x.result.score,rows});
   if(mode!=='normal')continue;
   A.ok(rows.every(q=>q.met),k+':'+s+' '+JSON.stringify(rows));A.ok(Q.inspect(k,s,null).every(q=>!q.met));
   A.deepEqual(Q.award({stars:2},k,s,{},true,'normal'),[]);
   let r=fresh(),slot=r.odyssey.maps[k][s-1];for(let i=0;i<s;i++)r.odyssey.maps[k][i].stars=2;slot.modes={normal:{tries:1,finishes:1,clears:1,best:100,bestClear:100}};
   settle(r,x,'normal',false);settle(r,x,'casual');A.equal(slot.contracts,undefined);
   let comparison=JSON.parse(JSON.stringify(r));comparison.odyssey.maps[k][s-1].contracts=3;let b=settle(r,x),c=settle(comparison,x);
   A.equal(slot.contracts,3);A.equal(b.xp-c.xp,24);A.equal(b.coins-c.coins,12);A.equal(b.finished.filter(a=>a.includes('专精徽章')).length,2);
   A.equal(settle(r,x).finished.filter(a=>a.includes('专精徽章')).length,0);A.equal(O.masteryHall(r).earned,2);
   let restored=ArcadeBackup.decode(ArcadeBackup.encode(r,{getItem(){return null}}),M,P,O).record;A.equal(restored.odyssey.maps[k][s-1].contracts,3);rewardChecks++;
  }
  routes.push({game:k,stage:s,qualified});
 }
 for(let k of ['archery','shield','curl','lander'])for(let s=3;s<=6;s++)for(let m of ['casual','normal','expert'])skills.push(skill(k,s,m));
 // Verify off-center archery hit is not a bull via an actual aimed shot.
 let a=C.run('archery',0,'normal').g,p=a.targetAt(1);a.pointer('down',p.x,p.y+a.target.r*.72,1);a.action('fire');for(let i=0;i<75&&a.shot;i++)a.update(.02);A.equal(a.hits,1);A.equal(a.bull,0);
 let r=fresh(),n=719;for(let k of Q.keys.filter(k=>k!=='prism'))for(let s of r.odyssey.maps[k])if(n){s.stars=2;s.contracts=n>=2?3:1;n-=Math.min(n,2)}
 A.equal(n,0);A.equal(O.masteryHall(r).earned,719);A.equal(O.masteryHall(r).name,'群星圣所');let win=settle(r,route('prism',1,'normal'));A.equal(O.masteryHall(r).earned,721);A.equal(O.masteryHall(r).name,'万界星冠殿');A.ok(win.finished.some(s=>s.includes('会馆已升级')));
 let report={games:newKeys.length,chapters:routes.length,objectives:routes.length*2,qualifiedRoutes:routes.length*2,normalRoutesBothMedals:rewardChecks,rewardChecks,skillRoutes:skills.length,totalWorlds:Q.keys.length,totalObjectives:Q.keys.length*12,scope:'Engine routes via actual controls, actual score gates, resource mechanics, first-earn settlement, backup hydration and a historical threshold fixture. Solver-assisted, not human tests.',routes,skills};
 fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/mastery-complete-audit.json',JSON.stringify(report,null,2)+'\n');
 console.log('PASS',report.qualifiedRoutes,'qualified chapter routes;',report.objectives,'new objectives;',rewardChecks,'reward/migration checks;',skills.length,'actual skill-enabled completions; crown hall threshold');
}
if(require.main===module)main();else module.exports={route,skill};

'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('../test-horizon.cjs');require('../dist/quality-contracts.js');const Q=QualityContracts,rows=[],modes=['casual','normal','expert'];
for(let stage=1;stage<=6;stage++)for(let mode of modes)for(let kind of ['precise','early','late'])for(let j=-1;j<10;j++){
 let x=H.run('sling',stage-1,mode,j<0?undefined:22837+stage*829+j*65537),g=x.g,routeChecks=0,doubles=0;
 let budget=18000;while(!g.done&&budget--){if(!g.flight&&!g.queue){if(g.route!==Number(g.gold<g.goldNeed))g.action('route');if(g.timingState===kind){let b=g.hit,m=g.misses,route=g.route;g.action('release');g.action('release');A.equal(g.misses,m);A.equal(g.hit,b+(kind==='early'?0:1));if(kind==='early'){A.ok(g.queue>0);if(stage>=5){g.action('route');A.equal(g.route,route);routeChecks++}for(let k=0;k<40&&!g.flight;k++)g.update(.005);A.equal(g.hit,b+1);A.equal(g.queue,0)}doubles++}}
 g.update(.01)
 }
 A.ok(x.result?.ok,JSON.stringify({stage,mode,kind,hit:g.hit,misses:g.misses}));A.equal(g.misses,0);A.equal(g.timing[kind],g.need);A.equal(g.timing.precise+g.timing.early+g.timing.late,g.need);A.ok(g.gold>=g.goldNeed);A.ok(Q.inspect('sling',stage,g).every(v=>v.met),JSON.stringify(Q.inspect('sling',stage,g)));
 rows.push({stage,mode,kind,seed:j,hit:g.hit,gold:g.gold,timing:g.timing,routeChecks,doubles,remaining:g.limit-g.time})
}
for(let mode of modes){let x=H.run('sling',5,mode),g=x.g;A.equal(g.timingState,'outside');for(let i=0;i<g.allowed;i++)g.action('release');A.ok(g.done);A.ok(!x.result.ok);A.equal(g.hit,0)}
let out={scope:'Formal and procedural chapter routes through public release, route and update controls. Separate precise, early-buffer and valid late-grace witnesses; repeated actions and route-switch during queue cannot produce duplicate hits. No human/hardware claim.',routes:rows.length,rows};fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/swing-mastery-v16.json',JSON.stringify(out,null,2)+'\n');console.log('PASS',out.routes,'full timing routes, three explicit input classifications');

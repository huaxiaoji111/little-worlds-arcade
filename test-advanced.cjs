'use strict';
const A=require('node:assert/strict'),base=require('./test-master.cjs');require('./dist/master-advanced');
const {build,tap,cell}=base,M=ArcadeMaster;
const solvers={
 convoy(g){for(let [j,v] of g.jobs.entries()){tap(g,100,350+j*27+12);tap(g,22+(v.solution+.5)*436/g.slots,174)}},
 cargo(g){for(let p of g.solution){let e=g.edge(p);if(e.gate>=0&&e.gate!==g.t%2)g.action('wait');let q=g.points[p];tap(g,q.x,q.y)}},
 bridges(g){for(let e of g.edges){if(e.fixed)continue;while(e.num!==e.target&&!g.done){cell(g,e.a);cell(g,e.b)}}},
 sudoku(g){for(let [j,v] of g.solution.entries()){if(g.locked.has(j))continue;cell(g,j);g.action('n'+v)}},
 domino(g){for(let [j,p] of g.pieces.entries()){if(g.done)break;tap(g,26+(j%6+.5)*72,480+Math.floor(j/6)*38+17);let dir=p.b-p.a===g.w;if(g.vertical!==dir)g.action('rot');if(g.reverse)g.action('flip');cell(g,p.a);A.ok(p.placed)}},
 observatory(g){for(let [j,d] of g.solution){if(g.done)break;let p=g.points[j];tap(g,p.x,p.y);g.action(d===1?'cw':'ccw')}},
 dockyard(g){for(let [j,v] of g.items.entries()){tap(g,23+(j%4+.5)*108,369+Math.floor(j/4)*67+31);g.action('bay'+v.solution)}},
 rotation(g){for(let [j,v] of g.solution.entries()){if(g.locked.has(j)||g.done)continue;for(let q=0;q<g.k+1&&g.board[j]!==v;q++)cell(g,j)}}
};
function solve(x){try{solvers[x.k](x.g);A.equal(x.results.length,1);A.equal(x.results[0][4].campaignQualified,true);A.ok(x.results[0][0]>=x.g.goal+800,JSON.stringify(x.results[0]));x.g.action('place');A.equal(x.results.length,1);return x.results[0][0]}catch(e){console.error('FAIL',x.k,x.stage,x.seed,x.g.hud(),x.results);throw e}}
if(require.main===module){let count=process.argv.includes('--stress')?100:10,total=0;for(let k of AdvancedMasters){for(let stage=1;stage<=4;stage++){solve(build(k,stage));total++;for(let i=0;i<count;i++){solve(build(k,stage,((i+1)*98172173+stage*736123)>>>0));total++}}console.log('PASS',k,4+4*count,'legal gameplay witnesses')}
let r=ArcadeMaster.init(ArcadeLeague.init(ArcadeOdyssey.init(ArcadeProgress.init(null,ArcadeCatalog))));A.equal(M.summary(r).total,80);for(let k of AdvancedMasters){A.equal(M.begin(r,M.challenge(k,2)),null);for(let s=1;s<=4;s++){let token=M.begin(r,M.challenge(k,s));A.ok(token);let q=M.complete(r,token,token.goal+1000,true);A.equal(q.master.stars,3);A.equal(M.complete(r,token,token.goal+1000,true).xp,0)}}A.equal(M.summary(r).stars,96);let r2=ArcadeBackup.decode(ArcadeBackup.encode(r,{getItem(){return null}}),ArcadeCatalog,ArcadeProgress,ArcadeOdyssey).record;A.deepEqual(r2.master,r.master);console.log('PASS',total,'actual chapter witnesses, 80-stage registry, next-chapter unlock, reward replay prevention and backup')}
module.exports={build,solve,solvers,tap,cell};

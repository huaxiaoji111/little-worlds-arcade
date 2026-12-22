'use strict';
const A=require('node:assert/strict');global.window=global;global.Image=class{constructor(){this.complete=false}};
for(let f of ['catalog','progress','odyssey','frontier-core','dream-core','promenade-puzzles','promenade-strategy','promenade-action','master-core','master-puzzles','master-strategy','master-action','league','backup'])require('./dist/'+f);
const M=ArcadeMaster,P=ArcadeProgress,O=ArcadeOdyssey,D=Dream;
const build=(k,stage,seed)=>{let results=[],master=M.challenge(k,stage);if(seed!==undefined)master.seed=seed;let g=new ArcadeMasterGames[k]({master,sfx(){},end(...a){results.push(a)}});return {g,results,k,stage,seed}};
const tap=(g,x,y)=>{g.pointer('down',x,y,1);g.pointer('up',x,y,1)},cell=(g,j)=>{let p=D.pos(g.grid,j);tap(g,p.x,p.y)},tick=(g,t)=>{for(let d=0;d<t&&!g.done;){let n=Math.min(.025,t-d);g.update(n);d+=n}};
const solvers={
 luminaries(g){for(let j of g.solution)cell(g,j)},
 crystalpath(g){for(let j of g.solution.slice(1))cell(g,j)},
 inksum(g){for(let j=0;j<g.board.length;j++)if(g.solution[j]!==g.board[j])cell(g,j)},
 mirrorloom(g){for(let [j,d,f] of g.solution){cell(g,j);g.action(f?'face':d===1?'cw':'ccw')}},
 parcels(g){let pick=j=>tap(g,25+(j+.5)*430/g.n,330);for(let [a,b,c] of g.witness){if(g.lift!==c)g.action('lift');pick(a);pick(b)}while(!g.done){let j=g.stacks.findIndex(q=>q.at(-1)===g.order[g.sent]);A.ok(j>=0);pick(j);g.action('send')}},
 tideforge(g){for(let j of g.plan){tap(g,210,362+j*44+22);let m=j===0||j===3?0:1;g.action('machine'+m);A.ok(g.jobs[m]);while(g.jobs[m]&&!g.done)g.action('tick')}},
 orchard(g){for(let [j,p] of g.pieces.entries()){tap(g,28+(j%4+.5)*106,480+Math.floor(j/4)*59+20);for(let k=0;k<4&&MasterStrategy.shapeKey(p.shape)!==MasterStrategy.shapeKey(p.sol);k++)g.action('rotate');A.equal(MasterStrategy.shapeKey(p.shape),MasterStrategy.shapeKey(p.sol));cell(g,p.anchor);A.ok(p.cells)}},
 banquet(g){for(let [j,q] of g.slots.entries()){let s=q.solution;tap(g,28+(s%4+.5)*106,416+Math.floor(s/4)*86+28);if(q.delta===1)g.action('warm');if(q.delta===-1)g.action('cool');let guest=Math.floor(j/2);tap(g,28+(guest%3+.5)*142,160+Math.floor(guest/3)*117+21+(j%2)*44+14);A.ok(q.served)}},
 cometcourier(g){for(let j=0;j<16000&&!g.done;j++){let q=g.nextGate;A.ok(q);let t=Math.max(0,(q.x-g.travel-90)/g.speed),target=g.center(q,g.time+t);g.key(' ',g.y+g.v*.30>target);g.update(.025)}},
 moonstone(g){while(!g.done){let q=g.solution,x=240+Math.cos(q.angle)*q.power,y=529+Math.sin(q.angle)*q.power;g.pointer('down',240,529,1);g.pointer('move',x,y,1);g.pointer('up',x,y,1);tick(g,1.11)}},
 leafglider(g){for(let j=0;j<10000&&!g.done;j++){let q=g.target;tap(g,240+q.a*175,366-q.h*160);g.update(.025)}},
 sparkfest(g){while(!g.done){tick(g,Math.max(0,g.cycle/2-g.clock));tap(g,240,355);let r=g.round;for(let j=0;j<120&&g.round===r&&!g.done;j++)g.update(.025);A.ok(g.round>r||g.done)}}
};
function solve(x){try{solvers[x.k](x.g);A.equal(x.results.length,1);A.equal(x.results[0][4].campaignQualified,true,JSON.stringify(x.results[0]));A.ok(x.results[0][0]>=x.g.goal);tick(x.g,1);x.g.action('begin');A.equal(x.results.length,1);return x.results[0][0]}catch(e){console.error('FAILED',x.k,x.stage,x.seed,x.g.hud(),x.results);throw e}}
if(require.main===module){
 let n=process.argv.includes('--stress')?100:8,official=0,stress=0;
 for(let k of M.KEYS){for(let stage=1;stage<=4;stage++){solve(build(k,stage));official++;for(let i=0;i<n;i++){solve(build(k,stage,((i+1)*98172173+stage*736123)>>>0));stress++}}console.log('PASS',k,'4 official +',n*4,'generated witnesses')}
 let r=M.init(ArcadeLeague.init(O.init(P.init(null,ArcadeCatalog)))),old=JSON.stringify(r.odyssey),oldStats=JSON.stringify(r.stats),xp=r.profile.xp;
 A.equal(new Set(M.routes.flatMap(t=>t.legs.map(l=>l.game))).size,84);A.deepEqual(M.routes.flatMap(t=>t.legs.map(l=>l.game)).sort(),Object.keys(ArcadeCatalog).sort());
 for(let k of M.KEYS){A.equal(M.begin(r,M.challenge(k,2)),null);for(let i=1;i<=4;i++){let c=M.challenge(k,i),token=M.begin(r,c);A.ok(token);A.equal(M.complete(r,token,c.goal+1000,true).master.stars,3);A.equal(M.complete(r,token,c.goal+1000,true).xp,0)}}A.equal(M.summary(r).stars,144);
 for(let route of M.routes){M.startTour(r,route.id);for(let j=0;j<7;j++){let l=M.tourLeg(r,route.id),t=M.beginTour(r,l);A.ok(t);A.equal(M.beginTour(r,l),null);let q=M.tourComplete(r,t,l.goal,true);A.equal(q.tour.passed,true);A.equal(M.tourComplete(r,t,l.goal,true).xp,0);if(j===6)A.equal(q.tour.stars,3)}}
 A.equal(M.tourSummary(r).stars,36);A.equal(JSON.stringify(r.odyssey),old);A.equal(JSON.stringify(r.stats),oldStats);A.ok(r.profile.xp>xp);
 let id=M.routes[0].id;M.startTour(r,id);let l=M.tourLeg(r,id),t=M.beginTour(r,l);A.equal(M.tourComplete(r,t,0,false).tour.tickets,2);A.equal(M.tourLeg(r,id).index,0);
 t=M.beginTour(r,l);M.init(r);A.equal(M.tourRow(r,id).active.tickets,1);A.equal(M.tourComplete(r,t,l.goal,true).tour.passed,false);
 for(let j=0;j<2;j++){t=M.beginTour(r,l);let q=M.tourComplete(r,t,0,false);if(j===1)A.equal(q.tour.failed,true)}A.equal(M.tourRow(r,id).active,null);
 const storage={getItem(){return null}};let restored=ArcadeBackup.decode(ArcadeBackup.encode(r,storage),ArcadeCatalog,P,O).record;A.deepEqual(restored.master,r.master);A.deepEqual(restored.tours,r.tours);
 // invalid moves cannot mutate the relevant rule state
 let x=build('luminaries',4).g,j=[...x.locked][0],b=x.board.slice();cell(x,j);A.deepEqual(x.board,b);
 x=build('crystalpath',4).g;cell(x,x.exit);A.deepEqual(x.path,[x.start]);
 x=build('inksum',4).g;j=[...x.locked][0];b=x.board.slice();cell(x,j);A.deepEqual(x.board,b);
 x=build('tideforge',3).g;b=x.stock.slice();x.sel=2;x.action('machine1');A.deepEqual(x.stock,b); A.equal(x.jobs[1],null);
 x=build('sparkfest',4).g;tap(x,240,355);tick(x,2);A.equal(x.success,0);
 console.log('PASS',official,'official master chapters,',stress,'seeded gameplay witnesses, 84 circuit state transitions, backup, abandon/retry, invalid moves and reward isolation');
}
module.exports={build,solve,solvers,tap,cell,tick};

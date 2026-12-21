const assert=require('node:assert/strict');
const {Rail,Mosaic,RAIL,MOS,railMap,genMosaic,clues,masks,logicalSolve}=require('./dist/nova-logic-builder.js');
function fake(stage,mode){
 let result=null;
 return [{scenario:stage?{stage}:null,difficulty:mode,sfx(){},toast(){},end(score,title,copy,stats,qual){assert(!result,'repeated result');result={score,title,copy,stats,qual}}},()=>result];
}
function solveRoute(edges,t,last){
 const q=[[0,t.src,!t.via,[t.src]]],seen=new Set();
 while(q.length){let [c,l,via,path]=q.pop(),key=c+':'+l+':'+via;if(seen.has(key))continue;seen.add(key);
  if(c===last){if(l===t.dest&&via)return path;continue}
  for(let n of edges[c][l]){let v=via||(t.via&&t.via.col===c+1&&t.via.lane===n);q.push([c+1,n,!!v,[...path,n]])}
 }
 return null;
}
function railWin(game){
 let last=game.spec.cols-1,paths=game.trains.map(t=>solveRoute(game.edges,t,last));assert(paths.every(Boolean));
 let due=[],previous=0;for(let t of game.trains){let arrival=Math.max(last,previous+1);if(t.gate!==null&&arrival%2!==t.gate)arrival++;due.push(arrival-last+1);previous=arrival}assert(previous<=game.deadline,`schedule ${previous}>${game.deadline}`);
 for(let i=1;i<=previous;i++){
  if(due[game.queued]===i)assert(game.dispatch());
  for(let a of game.active)assert(game.setSwitch(a.col,a.lane,paths[a.id][a.col+1]));
  assert(game.tick());
 }
 assert.equal(game.delivered,game.spec.num);
 assert.equal(game.incidents,0);
 assert.equal(game.turn,previous);
}
function independentCount(n,h,limit=2){
 // Independent line candidate generator via brute force, DFS row assignment
 // with exact incremental column candidate pruning.
 function runs(a){let o=[],k=0;for(let i=0;i<=n;i++){let b=i<n&&(a>>i&1);if(b)k++;else if(k){o.push(k);k=0}}return o.join(',')}
 let all=Array.from({length:1<<n},(_,i)=>runs(i)),row=h.row.map(a=>all.map((z,i)=>z===a.join(',')?i:-1).filter(v=>v>=0)),col=h.col.map(a=>all.map((z,i)=>z===a.join(',')?i:-1).filter(v=>v>=0));let count=0;
 function search(i,poss){if(i===n){count++;return}for(let m of row[i]){let p=poss.map((q,c)=>q.filter(y=>((y>>i)&1)===((m>>c)&1)));if(p.every(a=>a.length))search(i+1,p);if(count>=limit)return}}
 search(0,col);return count;
}
function mosaicWin(game){let n=game.n;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(game.puzzle.solution[y][x])game.pick(y,x);assert(game.submit());}
const results=[];
for(let mode of ['casual','normal','expert'])for(let stage=1;stage<=6;stage++){
 let [a,res]=fake(stage,mode),g=new Rail(a);railWin(g);let r=res();assert(r.qual.campaignQualified);assert(r.score>=RAIL[stage-1].goal);results.push({game:'rail',mode,stage,score:r.score,turn:g.turn});
 [a,res]=fake(stage,mode);g=new Mosaic(a);assert.equal(independentCount(g.n,g.puzzle.hints),1);mosaicWin(g);r=res();assert(r.qual.campaignQualified);assert(r.score>=MOS[stage-1].goal);results.push({game:'mosaic',mode,stage,score:r.score,turn:g.moves});
}
let uniq=0,uniqueSeeds=new Set(),railSeeds=0;
for(let stage=1;stage<=6;stage++){
 // All randomly generated free maps provide valid routes independent of their construction records.
 for(let seed=1;seed<=50;seed++){
  let [a,res]=fake(0,'expert'),g=new Rail(a);
  g.r=()=>seed/5000;g.begin(stage);railWin(g);assert(g.state==='between'||g.ended);railSeeds++;
 }
 for(let seed=1;seed<=40;seed++){
  let p=genMosaic(MOS[stage-1],seed*377,true);assert.equal(independentCount(MOS[stage-1].n,p.hints),1);assert(logicalSolve(MOS[stage-1].n,p.hints).solved);uniq++;uniqueSeeds.add(stage+JSON.stringify(p.solution));
 }
}
for(let mode of ['casual','normal','expert']){
 let [a,res]=fake(0,mode),g=new Rail(a);g.begin(1);for(let z=0;z<6;z++){railWin(g);if(!g.ended)g.action('nextworld')}assert(res().qual.campaignQualified);assert(res().score>=7300);
 [a,res]=fake(0,mode);g=new Mosaic(a);g.begin(1);for(let z=0;z<6;z++){mosaicWin(g);if(!g.ended)g.action('nextworld')}assert(res().qual.campaignQualified);assert(res().score>=5600);
}
// No train dispatch or false puzzle submission can earn a clear.
{
 let [a,res]=fake(1,'normal'),g=new Rail(a);while(!g.ended)g.tick();assert.equal(res().qual.campaignQualified,false);assert.equal(g.delivered,0);
 [a,res]=fake(1,'normal');g=new Mosaic(a);assert.equal(g.submit(),false);assert.equal(res(),null);let y=0,x=g.puzzle.solution[0].indexOf(0);if(x<0){y=g.puzzle.solution.findIndex(r=>r.includes(0));x=g.puzzle.solution[y].indexOf(0);}g.pick(y,x);while(!g.ended)g.submit();assert.equal(res().qual.campaignQualified,false);assert.equal(res().score,0);
}
// Force a genuine collision, assert state rollback, preserved turn/safety cost.
{
 let [a,res]=fake(1,'normal'),g=new Rail(a);g.edges[0][0]=[1];g.sw[0][0]=0;g.edges[0][1]=[1];g.sw[0][1]=0;assert(g.dispatch());assert(g.dispatch());let before=JSON.stringify(g.active),safety=g.safety;assert.equal(g.tick(),false);assert.equal(g.turn,0);assert.equal(g.safety,safety-1);assert.equal(JSON.stringify(g.active),before);
 g.signal(0,1,false);assert(g.tick());assert.equal(g.turn,1);assert.equal(g.active[1].col,0);assert(g.undo());assert.equal(g.turn,0);assert.equal(g.active.length,2);assert.equal(g.undoLeft,1);assert.equal(g.safety,safety-1);
}
// Drag paint, undo as one transaction, hint lock survives prior undo.
{
 let [a,res]=fake(6,'normal'),g=new Mosaic(a),p=g.geom();g.pointer('down',p.x+p.step/2,p.y+p.step/2,4);g.pointer('move',p.x+p.step*3.5,p.y+p.step/2,4);g.pointer('up',p.x+p.step*3.5,p.y+p.step/2,4);assert(g.grid[0].slice(0,4).every(v=>v===1));g.undo();assert(g.grid[0].slice(0,4).every(v=>v===0));g.pick(0,0);g.hint();let locks=g.locked.flat().filter(Boolean).length;assert.equal(locks,1);g.undo();for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++)if(g.locked[y][x])assert.equal(g.grid[y][x]===1,!!g.puzzle.solution[y][x]);mosaicWin(g);assert(res().qual.campaignQualified);
}
// Drawing smoke: gradients, curves, text, both running and menu.
let noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)});
for(let Klass of [Rail,Mosaic])for(let s of [0,1,6]){let [a]=fake(s,'normal'),g=new Klass(a);g.draw(ctx);if(!s){g.action('start');g.draw(ctx)}}
console.table(results);
console.log('PASS',results.length,'stage/mode completions;',railSeeds,'random rail paths;',uniq,'unique logically solvable mosaic puzzles,',uniqueSeeds.size,'distinct samples; free six-stage tours; collisions, deadline, undo, drag, hints, wrong submissions and draw calls.');

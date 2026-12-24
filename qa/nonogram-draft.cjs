'use strict';
const D=require('../test-dream.cjs'),A=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const modes=['casual','normal','expert'];
function tap(g,n,id=1){let p=Dream.pos(g.grid,n);g.pointer('down',p.x,p.y,id);g.pointer('up',p.x,p.y,id)}
// Exact original route baseline: generation, objective, score and moves.
let routes=[];
for(let n=1;n<=6;n++)for(let m of modes)for(let i=-1;i<32;i++){let x=D.build('nonogram',n,m,i<0?undefined:31517+i*65537+n*811),g=x.g;D.solve(x);routes.push([x.result[0][0],g.moves,g.limit,JSON.stringify(g.solution),JSON.stringify([...g.seals]),JSON.stringify([...g.givens]),x.result[0][4].campaignQualified])}
const digest=crypto.createHash('sha256').update(JSON.stringify(routes)).digest('hex');A.equal(digest,'99618e66445761d34be45fecd47189013c5d2dc4215a2bb7b8d27d329c3f78da');
// Independent enumeration of all possible binary placements in one public line.
// No secret cells, global solution, or marks are modified.
function enumerate(g,axis,index){let cells=Array.from({length:g.n},(_,j)=>axis?index+j*g.n:index*g.n+j),target=(axis?g.cols:g.rows)[index].join(','),count=0;
 for(let k=0;k<2**g.n;k++){let run=0,clues=[],valid=true;for(let [i,n] of cells.entries()){let bit=(k>>i)&1;if(bit)run++;else if(run){clues.push(run);run=0}if(g.board[n]===1&&!bit||g.board[n]===2&&bit||!g.markAll&&g.seals.has(n)&&bit)valid=false}if(run)clues.push(run);if(valid&&clues.join(',')===target)count++}return count}
let lineChecks=0,zero=0,notes=0;
for(let stage=1;stage<=6;stage++)for(let m of modes)for(let i=0;i<24;i++){
 let x=D.build('nonogram',stage,m,61873+i*65537+stage*811),g=x.g,j=g.board.findIndex(v=>!v);
 let before=[g.board.slice(),g.moves,g.hints,g.history.slice(),g.masteryAudit.revisions];g.action('note');tap(g,j);A.ok(g.notes.has(j));A.deepEqual(before,[g.board,g.moves,g.hints,g.history,g.masteryAudit.revisions]);notes++;
 g.action(i%2?'erase':'note');tap(g,j);A.ok(!g.notes.has(j));A.deepEqual(before,[g.board,g.moves,g.hints,g.history,g.masteryAudit.revisions]);
 // Mixed correct and contradictory public marks (not actual gameplay actions).
 for(let k=0;k<g.board.length;k++)if(!g.givens.has(k))g.board[k]=(i*11+k*7+stage)%6<2?1:(i+k*3)%5===0?2:0;
 let secret=g.solution;Object.defineProperty(g,'solution',{get(){throw Error('line inspector read hidden answer')},configurable:true});
 let seals=g.seals;if(g.markAll)g.seals=new Proxy(seals,{get(){throw Error('line inspector read hidden seal') }});
 let snapshot=JSON.stringify([g.board,g.moves,g.hints,[...g.notes],g.history,g.masteryAudit]);
 for(let axis=0;axis<2;axis++)for(let j=0;j<g.n;j++){let expected=enumerate(g,axis,j),actual=g.lineAnalysis(axis,j);A.equal(actual.count,expected);if(expected===0)zero++;lineChecks++}
 A.equal(snapshot,JSON.stringify([g.board,g.moves,g.hints,[...g.notes],g.history,g.masteryAudit]));Object.defineProperty(g,'solution',{value:secret,writable:true,configurable:true});g.seals=seals;
}
let x=D.build('nonogram',6,'expert'),g=x.g;g.action('note');let p=Dream.pos(g.grid,0),q=Dream.pos(g.grid,g.n-1);g.pointer('down',p.x,p.y,7);g.pointer('move',q.x,q.y,7);A.equal(g.notes.size,g.n);A.equal(g.moves,0);g.pointer('down',q.x,q.y,8);A.equal(g.gesture.id,7);g.pointer('cancel',0,0,8);A.equal(g.gesture.id,7);g.pointer('cancel',0,0,7);A.equal(g.gesture,null);
g.action('fill');tap(g,0);A.equal(g.board[0],1);A.ok(!g.notes.has(0));g.action('undo');A.equal(g.board[0],0);A.ok(g.notes.has(0));A.equal(g.moves,1);g.pointer('down',g.grid.x-10,p.y,1);A.equal(g.inspect.axis,0);A.equal(g.inspect.index,0);g.pointer('up',0,0,1);g.pointer('down',p.x,g.grid.y-15,1);A.equal(g.inspect.axis,1);g.pointer('up',0,0,1);
let report={routes:routes.length,digest,lineChecks,contradictions:zero,notes,scope:'Independent public clue enumeration, no solution or concealed seal access; unchanged actual primary route results.'};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/nonogram-draft-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',routes.length,'identical main routes',lineChecks,'independent line counts',zero,'contradictory lines',notes,'zero-cost notes');

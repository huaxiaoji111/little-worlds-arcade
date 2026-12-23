'use strict';
const A=require('node:assert/strict');
// Independent evaluator reads the actual displayed Chinese clue, not engine
// predicates, solution arrays, or generated answer metadata.
const permutations=new Map();
function perm(n){if(permutations.has(n))return permutations.get(n);let out=[];function f(a){if(a.length===n){out.push(a);return}for(let j=0;j<n;j++)if(!a.includes(j))f([...a,j])}f([]);permutations.set(n,out);return out}
function parse(text,names,rooms){
 let t=text.split(' '),i=names.indexOf(t[0]),r=rooms.indexOf(t[2]),j=names.indexOf(t[2]),n=rooms.length;
 A.ok(i>=0,'unknown witness subject: '+text);
 if(t[1]==='位于两端之一')return s=>s[i]===0||s[i]===n-1;
 if(t[1]==='不在两端')return s=>s[i]!==0&&s[i]!==n-1;
 if(t[1]==='留在'||t[1]==='在'&&t.length===3){A.ok(r>=0,text);return s=>s[i]===r}
 if(t[1]==='不在'&&t.length===3){A.ok(r>=0,text);return s=>s[i]!==r}
 if(t[1]==='在'&&t[3]==='或'){let k=rooms.indexOf(t[4]);A.ok(r>=0&&k>=0,text);return s=>s[i]===r||s[i]===k}
 if(t[1]==='不在'&&t[3]==='也不在'){let k=rooms.indexOf(t[4]);A.ok(r>=0&&k>=0,text);return s=>s[i]!==r&&s[i]!==k}
 if(t[1]==='在'&&t[3]==='左侧'){A.ok(j>=0,text);return s=>s[i]<s[j]}
 if(t[1]==='紧挨'&&t[3]==='的左侧'){A.ok(j>=0,text);return s=>s[j]-s[i]===1}
 if(t[1]==='与'){A.ok(j>=0,text);if(t[3]==='相邻')return s=>Math.abs(s[i]-s[j])===1;if(t[3]==='不相邻')return s=>Math.abs(s[i]-s[j])>1;if(t[3]==='之间隔')return s=>Math.abs(s[i]-s[j])===Number(t[4])+1;if(t[3]==='并非隔')return s=>Math.abs(s[i]-s[j])!==Number(t[4])+1}
 throw Error('Unhandled visible clue: '+text);
}
function solvePublic(g,checkWording=false){
 const cs=g.problem.clues,ps=cs.map(q=>parse(q.text,g.names,g.rooms)),groups=Array.from({length:g.problem.groups.length},(_,i)=>cs.flatMap((q,j)=>q.group===i?[j]:[]));
 A.deepEqual(groups.map(a=>a.length),g.problem.groups,'visible group sizes');
 A.equal(new Set(cs.map(q=>q.text)).size,cs.length,'no duplicate textual clues');
 const all=perm(g.n);if(checkWording)for(let s of all)for(let [i,q] of cs.entries())A.equal(ps[i](s),q.test(s),'clue text and rule differ: '+q.text);
 const reliable=all.filter(s=>cs.every((q,j)=>q.group>=0||ps[j](s)));
 const match=(s,skip=-1)=>groups.every((g,i)=>i===skip||g.filter(j=>!ps[j](s)).length===1);
 const solutions=reliable.filter(s=>match(s));A.equal(solutions.length,1,'public evidence must define exactly one solution');
 const s=solutions[0],falseIds=groups.map(g=>g.find(j=>!ps[j](s)));
 // Removing ANY one witness group's rule must make the puzzle ambiguous.
 const without=groups.map((_,i)=>reliable.filter(s=>match(s,i)).length);
 A.ok(without.every(n=>n>1),'every witness group must be essential');
 return {s,falseIds,reliable:reliable.length,without};
}
function accusePointer(g,j){let page=Math.floor(j/3);while(g.page<page)g.action('nextpage');while(g.page>page)g.action('prevpage');g.pointer('down',435,149+(j%3)*36)}
function conclude(g,answer){for(let [i,j] of answer.s.entries())if(g.assign[i]!==j)g.pick(i,j);for(let j of answer.falseIds)if(!g.accused.includes(j))accusePointer(g,j);g.action('submit')}
module.exports={solvePublic,conclude,accusePointer};
if(require.main===module){
 require('../dist/new-puzzle.js');const Det=ArcadeNew.detective,modes=['casual','normal','expert'],count=Number(process.argv[2]||40),rows=[];
 let cases=0,witnessGroups=0,hard=0;
 for(let stage=1;stage<=6;stage++)for(let mode of modes){let cell={stage,mode,runs:0,cases:0,witnessGroups:0,reliableMin:Infinity,reliableMax:0,witnessEssential:true,failures:0};
  for(let seed=0;seed<count;seed++){let settle=[];let g=new Det({scenario:{stage},difficulty:mode,seed:157621+seed*104729,sfx(){},toast(){},end(...a){settle.push(a)}});
   while(!g.ended){let answer=solvePublic(g,seed%10===0);A.deepEqual(answer.s,g.problem.solution);A.deepEqual(answer.falseIds,g.problem.falseIds||[]);cell.reliableMin=Math.min(cell.reliableMin,answer.reliable);cell.reliableMax=Math.max(cell.reliableMax,answer.reliable);cell.cases++;cases++;cell.witnessGroups+=answer.falseIds.length;witnessGroups+=answer.falseIds.length;if(answer.reliable>10)hard++;
    conclude(g,answer);A.ok(g.ended||g.state==='between');if(!g.ended)g.action('next')
   }
   A.equal(settle.length,1);A.equal(settle[0][4].campaignQualified,true);A.equal(g.totalWrong,0);A.equal(g.totalHints,0);cell.runs++
  }
  rows.push(cell);console.log('PASS',stage,mode,cell.cases,'cases',cell.witnessGroups,'essential witness groups',cell.reliableMin+'..'+cell.reliableMax,'reliable candidates');
 }
 // Correct positions are not enough; missing labels cannot settle, and a
 // deliberately incorrect witness accusation must count as a wrong submission.
 let out=[],g=new Det({scenario:{stage:6},difficulty:'normal',seed:101,sfx(){},toast(){},end(...a){out.push(a)}});
 let a=solvePublic(g);a.s.forEach((j,i)=>g.pick(i,j));let old=g.mistakes;g.action('submit');A.equal(g.mistakes,old);A.equal(out.length,0);A.equal(g.solved,0);
 for(let j of a.falseIds)accusePointer(g,j);let bad=g.problem.clues.findIndex((q,j)=>q.group===0&&j!==a.falseIds[0]);accusePointer(g,bad);g.action('submit');A.equal(g.mistakes,old-1);A.equal(g.totalWrong,1);A.equal(g.solved,0);
 accusePointer(g,a.falseIds[0]);g.action('submit');A.equal(g.state,'between');A.equal(g.solved,1);
 const outFile='build-output/detective-witness-audit.json';require('node:fs').mkdirSync('build-output',{recursive:true});require('node:fs').writeFileSync(outFile,JSON.stringify({scope:'Independent parsing of displayed Chinese evidence, exhaustive public permutation search and actual accusation inputs. Not human difficulty.',runs:rows.reduce((a,r)=>a+r.runs,0),cases,witnessGroups,moreThanTenCandidates:hard,rows},null,2)+'\n');console.log('PASS',cases,'unique cases,',witnessGroups,'essential witness groups; false-accusation and settlement gates')
}

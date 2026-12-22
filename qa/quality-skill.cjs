'use strict';
// Diagnostic skill cohorts — observable-state policies, not a substitute for human playtests.
const {build,solvers,tick}=require('../test-promenade.cjs'),A=require('node:assert/strict'),fs=require('node:fs');
const keys=['cometcourier','moonstone','leafglider','sparkfest','luminaries','inksum','parcels','tideforge','banquet'];
const N=Number(process.argv[2]||20),modes=['casual','normal','expert'];
function control(g,a){g.pointer('down',a.x,a.y,1);g.pointer('up',a.x,a.y,1)}
const feedback={};
function comet(g,smart){for(let j=0;j<16000&&!g.done;j++){let q=g.nextGate;if(smart&&q.polarity&&q.polarity!==g.polarity)g.action('polarity');let target=smart?q.base+q.amp*Math.sin((g.time+Math.max(0,q.x-g.x)/g.speed)*1.05+q.phase):q.y;g.key(' ',g.y+(smart?g.v*.26:0)>target);g.update(.025)}}
function moon(g,smart){while(!g.done){let t=g.target,dx=t.x-240,dy=t.y-523;if(smart){dx-=g.current.x;dy-=g.current.y}let a=Math.atan2(dy,dx),p=Math.hypot(dx,dy)/2.45;control(g,{x:240+Math.cos(a)*p,y:523+Math.sin(a)*p});tick(g,1.16)}}
function leaf(g,smart){for(let j=0;j<15000&&!g.done;j++){let target=g.targetAngle,desired=smart?target+(target-g.angle)*.65-g.v*.12:target;control(g,{x:240+Math.max(-1.18,Math.min(1.18,desired))*170,y:565});g.update(.03)}}
function spark(g,smart){if(smart)return solvers.sparkfest(g);while(!g.done){tick(g,Math.max(0,g.cycle/2-g.clock));let q=g.orbs[0],r=g.round;control(g,q);for(let j=0;j<120&&g.round===r&&!g.done;j++)g.update(.033);A.ok(g.round>r||g.done)}}
function lamp(g,smart){
 if(smart){
  let n=g.board.length,vars=Array.from({length:n},(_,i)=>i).filter(i=>!g.blocked.has(i)),old=g.board.slice(),rows=Array.from({length:n},(_,i)=>[...vars.map(()=>0),1-old[i]]);
  for(let c=0;c<vars.length;c++){g.toggle(vars[c]);for(let r=0;r<n;r++)rows[r][c]=old[r]^g.board[r];g.toggle(vars[c])}
  let pivot=[],r=0;for(let c=0;c<vars.length&&r<n;c++){let j=rows.findIndex((x,i)=>i>=r&&x[c]);if(j<0)continue;[rows[r],rows[j]]=[rows[j],rows[r]];for(let i=0;i<n;i++)if(i!==r&&rows[i][c])for(let z=c;z<=vars.length;z++)rows[i][z]^=rows[r][z];pivot.push(c);r++}
  for(let j=0;j<pivot.length;j++)if(rows[j][vars.length]&&!g.done)g.choose(vars[pivot[j]]);
 }else{for(let t=0;t<Math.min(300,g.limit)&&!g.done;t++){let a=[];for(let j=0;j<g.board.length;j++)if(!g.blocked.has(j)){g.toggle(j);a.push([g.lit,j]);g.toggle(j)}a.sort((a,b)=>b[0]-a[0]);if(!a.length||a[0][0]<=g.lit)break;g.choose(a[0][1])}}
}
function ink(g,smart){
 if(!smart){for(let t=0;t<g.limit&&!g.done;t++){let a=[];for(let j=0;j<g.board.length;j++)if(!g.fixed.has(j)&&!g.board[j]){g.board[j]=1;let [r,c]=g.sums(g.board),d=r.reduce((a,v,i)=>a+Math.abs(v-g.rows[i]),0)+c.reduce((a,v,i)=>a+Math.abs(v-g.cols[i]),0)+(g.diagonal?g.diag(g.board).reduce((a,v,i)=>a+Math.abs(v-g.diagTarget[i]),0):0);g.board[j]=0;a.push([d,j])}a.sort((a,b)=>a[0]-b[0]);if(!a.length)break;g.choose(a[0][1])}return}
 // Work solely from visible totals, fixed cells and diagonal clues. Row-domain DFS prunes column sums.
 const n=g.n,ds=g.diagonal,rows=Array.from({length:n},(_,r)=>Array.from({length:1<<n},(_,m)=>Array.from({length:n},(_,c)=>(m>>c)&1)).filter(v=>v.every((x,c)=>!g.fixed.has(r*n+c)||x===g.board[r*n+c])&&v.reduce((s,x,c)=>s+x*g.values[r*n+c],0)===g.rows[r]));
 const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>rows[a].length-rows[b].length);let result=null,steps=0;
 function visit(i,cols,diag,picks){if(++steps>300000)return false;if(i===n){if(cols.every((v,c)=>v===g.cols[c])&&(!ds||diag.every((v,j)=>v===g.diagTarget[j]))){result=picks.slice();return true}return false}let r=order[i];for(let bits of rows[r]){let sums=cols.map((v,c)=>v+bits[c]*g.values[r*n+c]),d=[diag[0]+bits[r]*g.values[r*n+r],diag[1]+bits[n-1-r]*g.values[r*n+n-1-r]];if(sums.some((v,c)=>v>g.cols[c])||ds&&d.some((v,j)=>v>g.diagTarget[j]))continue;picks[r]=bits;if(visit(i+1,sums,d,picks))return true}return false}visit(0,Array(n).fill(0),[0,0],[]);
 if(result)for(let r=0;r<n;r++)for(let c=0;c<n&&!g.done;c++){let j=r*n+c;if(!g.fixed.has(j)&&result[r][c]!==g.board[j])g.choose(j)}
}
function parcels(g,smart){
 if(smart){
  // Prioritize immediate shipment, then expose the next numbered parcel with legal top moves.
  for(let t=0;t<g.limit&&!g.done;t++){let i=g.stacks.findIndex(q=>q.at(-1)===g.next);if(i>=0&&(g.targetDock<0||i===g.targetDock)){g.pick(i);g.send();continue}if(i>=0&&g.targetDock>=0){let to=Array.from({length:g.n},(_,j)=>j).filter(j=>j!==i&&g.stacks[j].length<g.caps[j]&&g.allowed(i,j,g.next)&&Math.abs(j-g.targetDock)<Math.abs(i-g.targetDock)).sort((a,b)=>Math.abs(a-g.targetDock)-Math.abs(b-g.targetDock))[0];if(to!==undefined){g.pick(i);g.pick(to);continue}}
  let src=g.stacks.findIndex(q=>q.includes(g.next)),opts=[];for(let a=0;a<g.n;a++)if(g.stacks[a].length)for(let b=0;b<g.n;b++)if(a!==b&&g.stacks[b].length<g.caps[b]&&g.allowed(a,b,g.stacks[a].at(-1)))opts.push([a,b,(a===src?30:0)+(b===src?-40:0)-(g.stacks[b].length/g.caps[b])*5+(g.stacks[b].at(-1)>g.stacks[a].at(-1)?4:0)]);
  opts.sort((a,b)=>b[2]-a[2]);if(!opts.length)break;let [a,b]=opts[0];g.pick(a);g.pick(b)}
 }else{for(let t=0;t<g.limit&&!g.done;t++){let a=g.stacks.findIndex(q=>q.at(-1)===g.next);if(a>=0&&(g.targetDock<0||a===g.targetDock)){g.pick(a);g.send();continue}if(a>=0&&g.targetDock>=0){let to=g.targetDock;if(g.stacks[to].length>=g.caps[to]||!g.allowed(a,to,g.next))break;g.pick(a);g.pick(to);continue}let src=g.stacks.findIndex(q=>q.includes(g.next)),to=g.stacks.findIndex((q,j)=>j!==src&&q.length<g.caps[j]&&g.allowed(src,j,g.stacks[src].at(-1)));if(to<0)break;g.pick(src);g.pick(to)}}
}
function forge(g,smart){if(!smart){for(let j=0;j<g.limit&&!g.done;j++){let op=[2,0,1].find(k=>PromenadeStrategy.applyRecipe(g.stock,k));if(op===undefined)break;g.use(op)}return}
 // Search from visible recipe cards, resource stock, step ceiling and target.
 let queue=[[g.stock,[]]],seen=new Set([g.stock.join(',')]),found=null;
 for(let i=0;i<queue.length&&i<200000;i++){let [s,a]=queue[i];if(g.target.every((v,j)=>j<2||s[j]>=v)){found=a;break}if(a.length>=g.limit)continue;for(let j=0;j<5;j++){let q=PromenadeStrategy.applyRecipe(s,j);if(!q)continue;let key=q.join(',');if(seen.has(key))continue;seen.add(key);queue.push([q,[...a,j]])}}
 if(found)for(let j of found)if(!g.done)g.use(j)
}
function banquet(g,smart){
 const assign=()=>{let a=[];for(let j=0;j<g.n;j++)if(g.guests[j].assigned<0){let q=g.guests[j],choices=g.dishes.map((d,k)=>d.stock&&g.fits(q,d)&&(q.pair<0||g.guests[q.pair].assigned!==k)?k:-1).filter(k=>k>=0);a.push({j,choices})}if(smart)a.sort((a,b)=>a.choices.length-b.choices.length);return a[0]};
 for(let i=0;i<g.n&&!g.done;i++){let a=assign();if(!a||!a.choices.length)break;g.sel=a.choices[0];g.serve(a.j)}
}
const policies={cometcourier:comet,moonstone:moon,leafglider:leaf,sparkfest:spark,luminaries:lamp,inksum:ink,parcels,tideforge:forge,banquet};
for(let key of keys){let arr=[];for(let stage=1;stage<=6;stage++)for(let mode of modes){let row={stage,mode,tested:N,basic:0,planning:0};for(let i=0;i<N;i++)for(let smarter of [false,true]){let x=build(key,stage,mode,(0x715aed+Math.imul(i+1,0x7f4a7c15)+stage*4711)>>>0);policies[key](x.g,smarter);row[smarter?'planning':'basic']+=x.result[0]?.[4].campaignQualified===true}arr.push(row)}feedback[key]=arr;console.log(key,JSON.stringify(arr))}
if(process.env.SKILL_REPORT)fs.writeFileSync(process.env.SKILL_REPORT,JSON.stringify({note:'Observational policy cohorts, not calibrated human win probabilities. A failed heuristic is not proof that a human cannot solve; witness tests run independently.',seedsPerCell:N,tests:keys.length*6*modes.length*N*2,games:feedback},null,2)+'\n');

(function(g){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
function rng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}}
function rotate(mask,n=1){n=((n%4)+4)%4;return((mask<<n)|(mask>>(4-n)))&15}
const DIR=[[0,-1],[1,0],[0,1],[-1,0]];
const GARDEN_THEMES=[
 {theme:'蜿蜒溪谷',n:4,sealed:false,desc:'弯曲溪流 · 连通全部花圃',flowers:3,locks:1,loops:0},
 {theme:'林间花径',n:4,sealed:false,desc:'分叉水路 · 唤醒林间花朵',flowers:4,locks:2,loops:0},
 {theme:'湖心回环',n:5,sealed:true,desc:'湖心蓄水 · 接通水路并封闭全部漏口',flowers:4,locks:2,loops:3},
 {theme:'石闸阶田',n:5,sealed:false,desc:'阶梯水渠 · 多个固定石闸不能旋转',flowers:5,locks:5,loops:0},
 {theme:'繁花迷宫',n:6,sealed:false,desc:'深林迷宫 · 大地图与稀有花圃',flowers:6,locks:1,loops:0},
 {theme:'星河水网',n:6,sealed:true,desc:'星河水网 · 多重循环与全部漏口密封',flowers:7,locks:3,loops:7}
];
function gardenLevel(lv,seed=lv*9157+31337,difficulty='normal',scenario=null){
 lv=Math.max(1,Math.floor(Number(lv)||1));if(typeof seed==='string'){difficulty=seed;seed=lv*9157+31337}
 let diff=['casual','expert'].includes(difficulty)?difficulty:'normal';
 let themeId=scenario&&scenario.stage?clamp(Math.floor(scenario.stage)-1,0,5):(lv-1)%6,style=GARDEN_THEMES[themeId];
 let n=style.n;if(!scenario&&lv>=13&&n<6)n++;if(diff==='expert')n=Math.min(7,n+(themeId>=2?1:0));if(diff==='casual'&&themeId>=4)n=Math.max(5,n-1);
 const random=rng((Number(seed)||1)^(diff==='casual'?0x70ba41:diff==='expert'?0x21c225:0)^(themeId+1)*0x314159),m=n*n,base=Array(m).fill(0),sealed=style.sealed;
 const neighbor=(at,d)=>{const x=at%n+DIR[d][0],y=Math.floor(at/n)+DIR[d][1];return x>=0&&y>=0&&x<n&&y<n?y*n+x:-1};
 const connect=(a,d,b)=>{base[a]|=1<<d;base[b]|=1<<((d+2)%4)};
 // The source has one immutable outlet; a spanning tree is generated using six different branching strategies.
 const rootDir=themeId===3?2:random()<.5?1:2,first=neighbor(0,rootDir);connect(0,rootDir,first);
 const visited=new Set([0,first]),front=[first],incoming=new Map([[first,rootDir]]);
 while(front.length){
  let fi;
  if(themeId===0||themeId===4)fi=front.length-1;
  else if(themeId===1)fi=Math.floor(random()*front.length);
  else if(themeId===3)fi=random()<.78?front.length-1:Math.floor(random()*front.length);
  else if(themeId===2)fi=random()<.55?front.length-1:Math.floor(random()*front.length);
  else fi=random()<.48?0:Math.floor(random()*front.length);
  let at=front[fi],choices=DIR.map((v,d)=>({to:neighbor(at,d),d})).filter(q=>q.to>=0&&!visited.has(q.to));
  if(!choices.length){front.splice(fi,1);continue}
  // Terraces favor horizontal channels, maze favors turns, valley favors continuation.
  let weights=choices.map(q=>themeId===3?(q.d%2===1?4:1):themeId===0?(q.d===incoming.get(at)?3:1):themeId===4?(q.d!==incoming.get(at)?3:1):themeId===1?(q.to%n>at%n||q.to/n>at/n?1.5:1):1);
  let pick=random()*weights.reduce((a,b)=>a+b,0),idx=0;while(idx<choices.length-1&&pick>=weights[idx]){pick-=weights[idx++]}let q=choices[idx];
  connect(at,q.d,q.to);visited.add(q.to);front.push(q.to);incoming.set(q.to,q.d);
 }
 let loops=0;
 if(sealed){
  let edges=[];for(let i=1;i<m;i++)for(let d of [1,2]){let to=neighbor(i,d);if(to>0&&!(base[i]&(1<<d)))edges.push({i,to,d})}
  let count=style.loops+(diff==='expert'?3:diff==='casual'?-1:0)+(lv>=19?2:0);count=Math.max(1,Math.min(edges.length,count));
  while(count>0&&edges.length){let e=edges.splice(Math.floor(random()*edges.length),1)[0];connect(e.i,e.d,e.to);count--;loops++}
 }
 let flowerCount=Math.min(style.flowers+(diff==='expert'?1:diff==='casual'?-1:0),m-1),
 rank=Array.from({length:m-1},(_,j)=>j+1).map(i=>({i,score:(base[i]&(base[i]-1))===0?100+i+random():i+random()})).sort((a,b)=>b.score-a.score);
 let flowers=rank.slice(0,flowerCount).map(q=>q.i),flowerTypes={};flowers.forEach((i,j)=>flowerTypes[i]=['🌷','🌼','🪷','🌺','🌸','🌻','🪻','🍀','🌹','🌿'][(j+themeId*2)%10]);
 let locked=[0],lockCandidates=Array.from({length:m-1},(_,j)=>j+1).filter(i=>i!==first&&base[i]!==15);
 let lockCount=style.locks+(diff==='casual'?3:diff==='expert'?-1:0);if(themeId===3)lockCount+=Math.floor(n/2);lockCount=Math.max(0,Math.min(lockCandidates.length,lockCount));
 for(let j=0;j<lockCount&&lockCandidates.length;j++)locked.push(lockCandidates.splice(Math.floor(random()*lockCandidates.length),1)[0]);
 let rotations=base.map((v,i)=>locked.includes(i)?0:Math.floor(random()*4));
 // Counter-rotating paired valves are introduced in the third chapter. Both directions
 // have unique orientation; the solved pair is reachable from every generated offset.
 const pairs=[],candidates=Array.from({length:m-1},(_,i)=>i+1).filter(i=>!locked.includes(i)&&![5,10,15].includes(base[i]));
 const pairCount=themeId>=2?Math.min(Math.floor(candidates.length/2),diff==='casual'?1:diff==='expert'?3:2):0;
 for(let j=0;j<pairCount;j++){let a=candidates.splice(Math.floor(random()*candidates.length),1)[0],b=candidates.splice(Math.floor(random()*candidates.length),1)[0],r=1+Math.floor(random()*3);rotations[a]=r;rotations[b]=(4-r)%4;pairs.push([a,b]);}
 const level={n,base,rotations,flowers,flowerTypes,locked,pairs,par:0,level:lv,seed,theme:style.theme,themeId,sealed,loops,description:style.desc,difficulty:diff,hints:diff==='casual'?5:diff==='expert'?1:3};
 // A connected solved board exists by construction. Prevent trivial random shuffles, even if the first pipe is a cross.
 if(isGardenSolved(level)){let i=base.findIndex((v,i)=>!locked.includes(i)&&v!==15&&rotate(v,1)!==v);
  if(i>=0){gardenTurn(level,i)}
  else {let j=base.findIndex((v,i)=>i>0&&v!==15&&rotate(v,1)!==v);if(j>=0){locked.splice(locked.indexOf(j),1);rotations[j]=1}}
 }
 level.par=gardenPlan(level).length;
 return level;
}
function watered(level){const {n,base,rotations}=level,m=n*n,masks=base.map((v,i)=>rotate(v,rotations[i])),seen=new Set([0]),q=[0];for(let k=0;k<q.length;k++){const i=q[k],x=i%n,y=Math.floor(i/n);DIR.forEach(([dx,dy],d)=>{if(!(masks[i]&(1<<d)))return;let nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=n||ny>=n)return;let j=ny*n+nx;if((masks[j]&(1<<((d+2)%4)))&&!seen.has(j)){seen.add(j);q.push(j)}})}return seen}
function leaks(level){const {n,base,rotations}=level,masks=base.map((v,i)=>rotate(v,rotations[i]));let count=0;for(let i=0;i<masks.length;i++)for(let d=0;d<4;d++){if(!(masks[i]&(1<<d)))continue;const nx=i%n+DIR[d][0],ny=Math.floor(i/n)+DIR[d][1];if(nx<0||ny<0||nx>=n||ny>=n||!(masks[ny*n+nx]&(1<<((d+2)%4))))count++}return count}
function isGardenSolved(level){return watered(level).size===level.n*level.n&&(!level.sealed||leaks(level)===0)}
function correctTurns(l,i){return [0,1,2,3].find(j=>rotate(l.base[i],l.rotations[i]+j)===l.base[i])}
function gardenTurn(l,i){if(!Number.isInteger(i)||i<=0||i>=l.base.length||l.locked.includes(i))return false;l.rotations[i]++;let p=(l.pairs||[]).find(q=>q.includes(i));if(p)l.rotations[p[0]===i?p[1]:p[0]]--;return true}
function gardenPlan(l){let steps=[],paired=new Set();for(let [a,b] of l.pairs||[]){paired.add(a);paired.add(b);let x=correctTurns(l,a),y=correctTurns(l,b),i=x<=y?a:b;for(let k=0;k<Math.min(x,y);k++)steps.push(i)}for(let i=1;i<l.base.length;i++)if(!paired.has(i)&&!l.locked.includes(i))for(let k=0;k<correctTurns(l,i);k++)steps.push(i);return steps}
function scoreStars(moves,par){return moves<=par+2?3:moves<=par+Math.ceil(par*.5)+4?2:1}
function safeStore(key,val){try{if(arguments.length===2)localStorage.setItem(key,JSON.stringify(val));else return JSON.parse(localStorage.getItem(key)||'null')}catch(e){return null}}
g.ArcadeCore={clamp,rand,rng,rotate,gardenLevel,watered,leaks,isGardenSolved,correctTurns,gardenTurn,gardenPlan,scoreStars,safeStore};
})(typeof window==='undefined'?globalThis:window);

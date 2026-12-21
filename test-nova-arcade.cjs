const assert=require('node:assert/strict');
require('./dist/nova-arcade.js');
const {orbit:Orbit,forge:Forge}=global.ArcadeNew;
const OGOALS=[750,880,1010,1010,1140,1270],FGOALS=[590,800,800,1010,1010,1220],modes=['casual','normal','expert'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mock(stage,mode,goal){let result=null,ends=0;return {scenario:{stage,goal},difficulty:mode,toast(){},sfx(){},end(score,title,copy,stats,qual){result={score,title,copy,stats,qual};ends++},get result(){return result},get ends(){return ends}}}
function tap(game,x,y){game.pointer('down',x,y,1);game.pointer('up',x,y,1)}
function segDist(a,b,p){let x=b.x-a.x,y=b.y-a.y,d2=x*x+y*y,t=d2?clamp(((p.x-a.x)*x+(p.y-a.y)*y)/d2,0,1):0;return dist({x:a.x+x*t,y:a.y+y*t},p)}
function route(a,b,planets){const m=planets.map(p=>({x:p.bx,y:p.by,r:p.r+15+Math.hypot(p.dx,p.dy)}));
 function safe(p,q){return m.every(o=>segDist(p,q,o)>o.r-1)}
 if(safe(a,b))return [b];
 let pts=[a,b];for(let x=26;x<=454;x+=19)for(let y=101;y<=586;y+=19){let p={x,y};if(m.every(o=>dist(o,p)>o.r+3))pts.push(p)}
 let N=pts.length,opens=[0],d=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1),visited=new Set();d[0]=0;
 while(opens.length){opens.sort((i,j)=>d[j]+dist(pts[j],b)-d[i]-dist(pts[i],b));let i=opens.pop();if(visited.has(i))continue;visited.add(i);if(i===1){let out=[];for(let k=1;k>=0;k=prev[k]){out.unshift(pts[k]);if(k===0)break}let final=[],cur=0;while(cur<out.length-1){let j=out.length-1;for(;j>cur+1;j--)if(safe(out[cur],out[j]))break;final.push(out[j]);cur=j}return final}
 for(let j=1;j<N;j++){if(visited.has(j)||j===i)continue;let dd=dist(pts[i],pts[j]);if(j!==1&&i!==0&&dd>40)continue;if(!safe(pts[i],pts[j]))continue;let cost=d[i]+dd;if(cost<d[j]){d[j]=cost;prev[j]=i;opens.push(j)}}}
 return [b]}
function playOrbit(stage,mode){const api=mock(stage,mode,OGOALS[stage-1]),game=new Orbit(api);let prevSignal=-1,points=[],i=0,prevDamage=0;
 for(let t=0;t<stage*30+300&&!game.done;t+=1/60){if(game.signal!==prevSignal||game.collisions!==prevDamage||!points.length){prevSignal=game.signal;prevDamage=game.collisions;let b=game.beacons[game.signal]||game.exit;points=route(game.ship,b,game.planets);i=0;tap(game,points[i].x,points[i].y)}else if(i<points.length-1&&dist(game.ship,points[i])<11&&Math.hypot(game.ship.vx,game.ship.vy)<45){i++;tap(game,points[i].x,points[i].y)}
 game.update(1/60)
 }
 return {result:api.result,game,ends:api.ends}
}
function playForge(stage,mode){const api=mock(stage,mode,FGOALS[stage-1]),game=new Forge(api);let frame=0;
 for(let t=0;t<240&&!game.done;t+=1/60,frame++){
  let p=game.puck,m=game.pl;
  if(game.serve<=0&&frame%4===0){
   let targetX=clamp(p.x+p.vx*.11,57,422),targetY=clamp(p.y+p.vy*.13+41,368,555);
   tap(game,targetX,targetY);
   if(game.energy>=30&&game.cD<=0&&dist(p,m)<m.r+11+28&&p.y>=326){
    let candidates=[-.88,-.48,0,.48,.88],best=-1e9,aim=0;
    for(let a of candidates){let gX=game.goalX+(game.goalWidth()/2-15)*a,score=segDist(p,{x:gX,y:90},game.ai)*1.1;
    for(let obs of game.posts)score-=Math.max(0,obs.r+22-segDist(p,{x:gX,y:90},obs))*8;
    score+=Math.abs(gX-game.ai.x)*.1;if(score>best){aim=a;best=score}}
    tap(game,game.goalX+(game.goalWidth()/2-11)*aim,104);game.action('strike');
   }
  }
  game.update(1/60);
 }
 return {result:api.result,game,ends:api.ends}
}
let orbit=[],forge=[];
for(let stage=1;stage<=6;stage++)for(let mode of modes){
 let r=playOrbit(stage,mode);orbit.push({stage,mode,score:r.result?.score,ok:r.result?.qual.campaignQualified,signals:r.game.signal,hp:r.game.hp,time:Math.round(r.game.clock),collisions:r.game.collisions});console.log('orbit',orbit[orbit.length-1]);
 let f=playForge(stage,mode);forge.push({stage,mode,score:f.result?.score,ok:f.result?.qual.campaignQualified,a:f.game.aGoals,r:f.game.rGoals,time:Math.round(f.game.clock),strikes:f.game.strikes,shots:f.game.shots});console.log('forge',forge[forge.length-1]);
}
console.log('Orbit',orbit.filter(r=>r.ok).length,'/',orbit.length,'Forge',forge.filter(r=>r.ok).length,'/',forge.length);
if(process.argv.includes('--assert')){
 assert(orbit.every(r=>r.ok));assert(forge.every(r=>r.ok));
 for(let mode of modes)for(let stage of [1,6]){for(let [C,goals] of [[Orbit,OGOALS],[Forge,FGOALS]]){let api=mock(stage,mode,goals[stage-1]),game=new C(api);for(let t=0;t<240&&!game.done;t+=1/30)game.update(1/30);assert.equal(api.ends,1);assert.equal(api.result.qual.campaignQualified,false);assert.equal(api.result.score,0);}}
}
// Canvas drawing on a mock context catches missing methods / invalid shape values. Exercise free map picker via touch.
function smokeCanvas(){let calls=0;let gradient={addColorStop(offset,col){assert(offset>=0&&offset<=1);assert(typeof col==='string');}};
 const valid=new Set(['beginPath','closePath','moveTo','lineTo','arcTo','arc','fill','stroke','ellipse','fillRect','strokeRect','drawImage','rect','clip','save','restore','translate','rotate','setLineDash','fillText']);
 const c=new Proxy({}, {get(obj,key){if(['createLinearGradient','createRadialGradient'].includes(key))return (...args)=>{assert(args.every(Number.isFinite));calls++;return gradient};if(valid.has(key))return (...args)=>{if(key==='arc')assert(args[2]>=0);for(let v of args)if(typeof v==='number')assert(Number.isFinite(v));calls++};return obj[key]},set(obj,key,val){if(typeof val==='number')assert(Number.isFinite(val));obj[key]=val;return true}});
 for(let [C,goals] of [[Orbit,OGOALS],[Forge,FGOALS]])for(let mode of modes){let api=mock(1,mode,0);api.scenario=null;let game=new C(api);assert(game.selecting);game.draw(c);tap(game,330,415);assert.equal(game.level,5,'picker touch chooses final stage');game.draw(c);tap(game,240,548);assert(!game.selecting);game.draw(c);game.action(C===Orbit?'boost':'strike');game.update(1/60);game.draw(c);assert.equal(game.hud().length,4);assert(game.control().includes('data-action'))}
 return calls
}
console.log('Canvas draw calls exercised',smokeCanvas());
for(let [C,goals] of [[Orbit,OGOALS],[Forge,FGOALS]])for(let stage=1;stage<=6;stage++)for(let mode of modes){let api=mock(stage,mode,goals[stage-1]),game=new C(api);for(let t=0;t<240&&!game.done;t+=1/30)game.update(1/30);assert(game.done);assert.equal(api.ends,1);assert.equal(api.result.qual.campaignQualified,false,'idle qualifies');assert.equal(api.result.score,0,'idle scores');}
// No movement/displacement between pause/cancel and resume of a drag; a previously chosen destination can persist as a deliberate navigational command.
{
 let api=mock(1,'normal',OGOALS[0]),game=new Orbit(api);game.pointer('down',60,500,8);let target=game.target;game.pointer('move',430,100,9);assert.deepEqual(game.target,target);game.pointer('cancel',60,500,8);game.pointer('move',430,200,8);assert.deepEqual(game.target,target);
 let f=new Forge(mock(1,'normal',FGOALS[0]));f.pointer('down',80,450,8);let target2=f.target;f.pointer('down',400,500,9);assert.deepEqual(f.target,target2);f.pointer('cancel',80,450,8);f.pointer('move',400,500,8);assert.deepEqual(f.target,target2)
}
console.log('36 idle cases yielded zero points & no qualification, pointer cancel/multitouch ownership passed');

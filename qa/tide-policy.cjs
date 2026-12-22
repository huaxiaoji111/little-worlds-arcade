'use strict';
const T=global.TideCity||(()=>{require('../dist/tide-core');return global.TideCity})();
const best=(a,fn)=>a.sort((x,y)=>fn(y)-fn(x))[0];
function diveStep(s,style='smart'){let b=s.board,e=T.alive(s),pass=i=>!b.wall.includes(i)&&!e.some(e=>e.cell===i),threat=i=>e.filter(q=>q.intent.includes(i)).reduce((n,q)=>n+q.damage,0);
 if(s.phase==='reward'){if(s.hp<s.maxHp-8)return ['reward','patch'];if(s.air<10)return ['reward','air'];if(s.bonusPower<4)return ['reward','power'];return ['reward','relic']}
 if(T.canExit(s))return ['exit'];if(!b.ap)return ['end'];
 if(T.diveLegal(s,['loot']))return ['loot'];
 let targets=b.runes.slice();if(!b.cache&&style!=='risky'&&s.air>12)targets.push(b.treasure);if(!b.airFound&&s.air<=s.maxAir-7)targets.push(b.air);if(!targets.length)targets.push(b.exit);
 let danger=threat(b.player),enemies=e.filter(q=>T.near(q.cell,b.player)===1),boss=e.find(q=>q.boss),skills=[];
 if(s.skill==='heal'&&s.hp<=s.maxHp-7)skills.push(['skill']);
 if(s.skill==='pulse'&&e.some(q=>T.near(q.cell,b.player)<=2)){let q=e.filter(q=>T.near(q.cell,b.player)<=2);if(q.length>=2||q.some(x=>x.hp<=s.power+s.bonusPower+1)||boss&&q.includes(boss))skills.push(['skill'])}
 if(s.skill==='beam')for(let q of e)skills.push(['skill',q.uid]);if(s.skill==='stun'&&danger>2)for(let q of e.filter(q=>q.intent.includes(b.player)))skills.push(['skill',q.uid]);
 if(s.skill==='shell'&&danger>=5&&b.shield<danger)skills.push(['skill']);
 let moves=T.adj(b.player).filter(i=>T.diveLegal(s,['move',i])),attack=enemies.map(q=>['hit',q.uid]),nearBoss=boss&&b.runes.length===0;
 if(s.skill==='dash'){for(let i=0;i<36;i++)if(T.diveLegal(s,['skill',i])&&T.near(i,b.player)>1)skills.push(['skill',i])}
 const goal=(i)=>{let d=Math.min(...targets.map(j=>T.dist(i,j,pass)));if(nearBoss){let n=Math.min(...T.adj(boss.cell).filter(pass).map(j=>T.dist(i,j,pass)),999);d=n}return d};
 let current=goal(b.player),options=[];
 for(let a of attack){let q=e.find(q=>q.uid===a[1]),d=s.power+s.bonusPower,score=(q.hp<=d?13:4)+(q.boss?7:0)+(q.intent.includes(b.player)?4:0);if(style==='risky')score-=5;options.push([a,score])}
 for(let a of moves){let i=a,approach=current-goal(i),score=approach*5+ (targets.includes(i)?6:0)+(b.ap===1?2.5*(danger-threat(i)):0.5*(danger-threat(i)));if(nearBoss&&T.near(i,boss.cell)===1)score+=3;if(style==='risky')score=approach*8+(targets.includes(i)?4:0);options.push([['move',i],score])}
 for(let a of skills.filter(x=>T.diveLegal(s,x))){let score=0;if(s.skill==='heal')score=13+(s.maxHp-s.hp)*.3;else if(s.skill==='pulse')score=7+e.filter(q=>T.near(q.cell,b.player)<=2).reduce((n,q)=>n+(q.hp<=s.power+s.bonusPower+1?10:4)+(q.boss?3:0),0);else if(s.skill==='beam'){let q=e.find(q=>q.uid===a[1]);score=9+(q.hp<=s.power+s.bonusPower+5?8:0)+(q.boss?7:0)}else if(s.skill==='stun')score=10;else if(s.skill==='shell')score=10;else score=(current-goal(a[1]))*5+(targets.includes(a[1])?6:0)-(b.ap===1?threat(a[1])*2:0);options.push([a,score])}
 if(T.diveLegal(s,['guard']))options.push([['guard'],danger>b.shield&&b.ap===1?(danger-b.shield)*2.8:0]);options.push([['end'],-2]);
 return best(options,x=>x[1])[0]}
function raceStep(s,style='smart'){
 const actions=x=>{let out=[];for(let lane=0;lane<3;lane++)for(let op of Object.keys(T.MANEUVERS)){let a=['drive',lane,op];if(T.raceLegal(x,a)){let q=JSON.parse(JSON.stringify(x));T.raceDrive(q,a);out.push([a,q])}}return out};
 const score=q=>q.pos*8+q.speed*2+q.energy*1.25-q.heat*.8-q.damage*5+(q.phase==='won'?180-q.rank*20:q.phase==='lost'?-150:0);
 let a=actions(s);if(style==='risky')return best(a,x=>(x[1].pos-s.pos)*8+x[1].speed*2)[0];
 return best(a,x=>{let q=x[1];if(q.phase!=='playing')return score(q);let next=actions(q);return score(q)*.25+Math.max(...next.map(y=>score(y[1])))*.75})[0]
}
function clockWitness(s){let out=[];for(let [i,q] of s.witness.entries()){out.push(['add',q.cmd]);if(q.count>1)out.push(['count',i,q.count])}out.push(['run']);return out}
module.exports={diveStep,raceStep,clockWitness};

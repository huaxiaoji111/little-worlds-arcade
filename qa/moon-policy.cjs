'use strict';
const M=global.MoonGrove||(()=>{require('../dist/moon-core');return global.MoonGrove})();
const choose=(a,score)=>a.sort((x,y)=>score(y)-score(x))[0];
function gardenStep(s,style='balanced'){
 if(!s.ap)return ['end'];let e=M.ecology(s),goal=M.gardenGoal(s),remaining=M.DAYS-s.day+1,placed=new Set(s.cells.filter(c=>M.PLANT[c.id]).map(c=>c.id)),counts=Object.fromEntries(M.PLANTS.map(p=>[p.id,s.cells.filter(c=>c.id===p.id).length])),empty=s.cells.map((c,i)=>i).filter(i=>!s.cells[i].id),a=[];
 for(let i of empty){for(let p of M.PLANTS){let x=['plant',i,p.id];if(!M.gardenLegal(s,x))continue;let near=M.nb(i).map(j=>s.cells[j]),div=near.filter(c=>M.PLANT[c.id]&&c.id!==p.id).length,n=counts[p.id],comp=near.some(c=>c.id==='compost'),effective=p.age-(comp?1:0),boost=s.day<5?2:0;
 let score=p.eco*1.5+div*1.8+(placed.has(p.id)?0:8)+(p.dew*0.9+p.food*1.6)*Math.max(0,(6-s.day)/2)-n*2-p.cost*.5;
 if(e.div<goal.div&&!placed.has(p.id))score+=5;if(style==='greedy')score=p.eco*3-p.cost+(p.age<=remaining?1:-30);
 if(style==='aggressive')score=p.eco*2+p.food*1.2+p.dew*0.5+(placed.has(p.id)?0:4)-p.cost*.5;
 if(s.day<3&&(p.id==='reed'||p.id==='sprout'||p.id==='fruit'||p.id==='shroom'))score+=7;
 if(s.day<4&&p.age>=3)score-=6;if(effective>remaining)score-=50;
 if(s.food<6&&p.food>0&&s.day<8)score+=4;
 a.push([x,score]);}
 for(let b of M.BUILD){let x=['build',i,b.id];if(!M.gardenLegal(s,x))continue;let near=M.nb(i).map(j=>s.cells[j]),num=near.filter(c=>!c.id||M.PLANT[c.id]).length,plants=near.filter(c=>M.PLANT[c.id]).length;
 let score=-10,qty=s.cells.filter(c=>c.id===b.id).length;
 if(b.id==='compost'&&s.day<=4&&!qty)score=12+num*2+plants*2;
 if(b.id==='well'&&s.day<=3&&!qty&&s.cells.filter(c=>c.id==='reed').length<2)score=11+num*2;
 if(b.id==='glass'&&s.day<=5&&!qty&&s.weather.slice(s.day-1).filter(w=>w==='frost').length>=4)score=10+plants*2;
 if(b.id==='shrine'&&s.day>=6)score=5+new Set(near.filter(c=>M.PLANT[c.id]&&c.age>=M.PLANT[c.id].age).map(c=>c.id)).size*4;
 if(style==='greedy')score=-20;a.push([x,score])}}
 for(let [i,c] of s.cells.entries())if(M.gardenLegal(s,['tend',i])){let p=M.PLANT[c.id],score=(remaining<=2?14:3)+(p.age-c.age===1?4:1)+(s.weather[s.day-1]==='frost'?5:0)+(e.div<goal.div?3:0);if(s.dew<6)score-=4;a.push([['tend',i],score])}
 // preserve AP for strategic upgrading in the last two days: replace surplus low-value mature plants.
 if(s.day>=7&&s.day<=10&&empty.length===0){for(let i=0;i<25;i++){let c=s.cells[i],p=M.PLANT[c.id];if(p&&counts[c.id]>1&&p.eco<=2&&c.land==='land'&&remaining>=3&&s.food>12)a.push([['clear',i],e.eco<goal.eco+10?13:-5])}}
 if(s.food<4&&empty.length&&s.day<11)a.push([['gather','food'],24]);else if(s.food<9&&s.day<9)a.push([['gather','food'],13]);
 if(s.dew<4)a.push([['gather','dew'],25]);else if(s.dew<12&&remaining>1)a.push([['gather','dew'],10]);
 if(s.day===12&&goal.stock>0){if(s.dew<goal.stock+2)a.push([['gather','dew'],35]);if(s.food<goal.stock+2)a.push([['gather','food'],35])}
 a.push([['end'],0]);return choose(a,x=>x[1])[0]
}
function defenseScore(s,x){
 return (x.kills*5+x.core*14-x.leaks*9)+x.coins*.3
}
function defenseStep(s,style='balanced'){
 let plan=M.wavePlan(s),old=M.simulate(s),base=defenseScore(s,old),best=null,bscore=-Infinity;
 const consider=(a,cost=0)=>{let q=JSON.parse(JSON.stringify(s));if(!M.defenseApply(q,a))return;let x=M.simulate(q),score=defenseScore(q,x)-base-cost*.17;
 // coverage toward convergence and synergies, also invest even if preview already perfect.
 if(a[0]==='build'||a[0]==='upgrade'){
 let i=a[1],t=q.towers[i],p=M.TOWER[t.id],range=p.range+(t.id==='observatory'&&t.level===3?1:0),pathCover=q.paths.flat().filter(j=>M.near(i,j)<=range).length;
 let coverage=pathCover*(t.id==='chime'?0.12:t.id==='shrine'?.11:.27);
 score+=coverage+(a[0]==='upgrade'?1:0)+(q.wave<4&&t.id==='lens'?0.6:0);
 if(style==='spam')score=pathCover+(t.id==='lens'?10:-20);
 }else if(a[0]==='spell'){score-=s.charge===1?8:3}
 if(score>bscore){best=a;bscore=score}}
 if(style==='reckless'){if(s.coins>=7){let i=s.cells.findIndex((v,i)=>v==='build'&&!s.towers[i]);if(i>=0)return ['build',i,'lens']}return ['wave']}
 for(let i=0;i<35;i++)if(s.cells[i]==='build'){
 if(s.towers[i]){let t=s.towers[i];if(M.defenseLegal(s,['upgrade',i]))consider(['upgrade',i],M.towerCost(t))}
 else for(let t of M.TOWERS)if(M.defenseLegal(s,['build',i,t.id]))consider(['build',i,t.id],t.cost)}
 if(!s.spell)for(let sp of M.SPELLS)if(M.defenseLegal(s,['spell',sp]))consider(['spell',sp],4);
 return best&&bscore>0.5?best:['wave']
}
function channelWitness(s){let a=[];for(let i=0;i<s.board.length;i++){let m=s.board[i],k=0;while(m!==s.sol[i]&&k++<4){a.push(['rotate',i]);m=M.rot(m)}}return a}
module.exports={gardenStep,defenseStep,channelWitness};

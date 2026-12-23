(function(g){
'use strict';
const MODES={casual:{name:'轻松',desc:'更宽容的节奏',xp:0.8},normal:{name:'标准',desc:'完整游戏体验',xp:1},expert:{name:'专家',desc:'更高强度 · 经验加成',xp:1.5}};
const THEME={base:{name:'微光原色',desc:'经典深蓝大厅',price:0,level:1,color:'#edcf96'},lagoon:{name:'星湖夜航',desc:'极光、浮岛与灯火',price:60,level:2,color:'#a0e3e2'},sunrise:{name:'晨曦小镇',desc:'暖色云海与山间村庄',price:95,level:3,color:'#f3c39a'},cosmos:{name:'星环幻境',desc:'环形星球与流星轨迹',price:150,level:4,color:'#dfbbff'},forest:{name:'萤光秘林',desc:'古树书库与远古灯火',price:240,level:5,color:'#a8dfb4'},ocean:{name:'深海宫殿',desc:'琉璃水晶与流光珊瑚',price:360,level:7,color:'#88e1ed'},nova:{name:'群星万象',desc:'星界的金辉星门与旅行岛屿',price:550,level:8,color:'#f6d59d',art:'nova-map'},astral:{name:'星河长明',desc:'群星之城与金色天桥',price:760,level:10,color:'#c9d9ff',art:'constellation-map'},cloudinn:{name:'云绒暖灯',desc:'云上旅馆与暖色灯火',price:680,level:9,color:'#f8c89e',art:'scene-inn'},horizon:{name:'星穹万象',desc:'通向六十界的星海天穹',price:980,level:12,color:'#e5d0ff',art:'horizon-map'},frosttrail:{name:'霜原晨辉',desc:'寒境商队与初晨暖光',price:830,level:10,color:'#bdeaff',art:'scene-convoy'},dream:{name:'万界织梦',desc:'金色织机联结七十二界',price:1250,level:14,color:'#f5d6aa',art:'dream-map'},greenhouse:{name:'温室花语',desc:'玻璃温室里的四季晨光',price:1050,level:12,color:'#b2e6bf',art:'scene-rotation'},promenade:{name:'万象巡游',desc:'星河观测花园与巡游岛屿',price:1460,level:15,color:'#ffcf9e',art:'promenade-map'},lanterncourt:{name:'灯花夜庭',desc:'琥珀灯光与萤火温室',price:1180,level:13,color:'#f5d0a0',art:'scene-luminaries'}};
const finite=(v,z=0)=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):z;
function level(xp){xp=finite(xp);let lv=1,need=100;while(xp>=need&&lv<1000){xp-=need;lv++;need=100+(lv-1)*35}return {lv,xp,need,pct:xp/need}}
const levels=[0,30,90,180,320,520,780,1120,1560,2120];
function mastery(xp){xp=finite(xp);let lv=1;for(let i=1;i<levels.length;i++)if(xp>=levels[i])lv=i+1;let from=levels[lv-1],next=levels[lv]||levels[lv-1]+1000;return {lv,xp,from,next,pct:Math.min(1,(xp-from)/(next-from))}}
function dailyId(date,ids){let hash=0;for(const c of date)hash=(hash*31+c.charCodeAt(0))>>>0;return ids[hash%ids.length]}
function dailyTarget(k,meta){return k==='garden'?1:Math.max(1,Math.ceil(meta[k].medals[0]*.55/5)*5)}
function value(r,k){return k==='garden'?Math.max(0,r.garden-1):finite(r[k])}
function medals(r,k,meta){return Math.max(meta[k].medals.filter(n=>value(r,k)>=n).length,Math.min(3,finite(r.stats?.[k]?.medalFloor)))}
function init(r,meta){
 if(!r||typeof r!=='object'||Array.isArray(r))r={};
 r.garden=Math.max(1,finite(r.garden,1));r.stars=finite(r.stars);r.stats=r.stats&&typeof r.stats==='object'?r.stats:{};r.daily=r.daily&&typeof r.daily==='object'?r.daily:{};r.favorites=Array.isArray(r.favorites)?r.favorites.filter(k=>meta[k]):[];
 let migratingCrystal=!r.balanceVersion,oldCrystal=migratingCrystal?finite(r.crystal):finite(r.historicalCrystal);if(migratingCrystal){r.historicalCrystal=oldCrystal;r.crystal=0;r.balanceVersion=5;}let oldCompleted=0;const oldMedals={bakery:[500,1100,1750],alchemy:[1000,3000,6000],crystal:[400,1800,4500]};
 for(const k of Object.keys(meta)){if(k!=='garden')r[k]=finite(r[k]);let s=r.stats[k]||{};let old=(k==='crystal'?Math.max(oldCrystal,value(r,k)):value(r,k))>0?1:0,c=Math.max(finite(s.completed),old),p=Math.max(finite(s.played),c);oldCompleted+=c;
 let m=s.mastery===undefined?Math.min(300,c*24+medals(r,k,meta)*12):finite(s.mastery);let b=k==='crystal'&&migratingCrystal?{}:s.bestModes&&typeof s.bestModes==='object'?s.bestModes:{};r.stats[k]={played:p,completed:c,mastery:m,medalFloor:s.medalFloor===undefined?(oldMedals[k]||[]).filter(n=>(k==='crystal'?oldCrystal:value(r,k))>=n).length:Math.min(3,finite(s.medalFloor)),bestModes:{casual:finite(b.casual),normal:Math.max(finite(b.normal),s.bestModes?0:value(r,k)),expert:finite(b.expert)},quickClears:typeof g.ArcadeQuickPlay!=='undefined'?g.ArcadeQuickPlay.normalize(s.quickClears):s.quickClears||{},difficulty:MODES[s.difficulty]?s.difficulty:'normal',valid:s.valid===undefined?c:Math.min(c,finite(s.valid)),last:typeof s.last==='string'?s.last:''}
 }
 let p=r.profile&&typeof r.profile==='object'?r.profile:{};let owned=Array.isArray(p.owned)?p.owned.filter(k=>THEME[k]):[];if(!owned.includes('base'))owned.unshift('base');let logs=p.dayLogs&&typeof p.dayLogs==='object'?p.dayLogs:{};
 r.profile={xp:p.xp===undefined?oldCompleted*20:finite(p.xp),coins:p.coins===undefined?oldCompleted*8:finite(p.coins),earned:p.earned===undefined?oldCompleted*8:finite(p.earned),theme:owned.includes(p.theme)?p.theme:'base',owned: [...new Set(owned)],dayLogs:logs,expertWins:finite(p.expertWins),runs:finite(p.runs,oldCompleted),history:Array.isArray(p.history)?p.history.slice(0,20):[],settings:{reducedMotion:p.settings?.reducedMotion===true,contrast:p.settings?.contrast===true}};
 return r
}
function day(r,date){let log=r.profile.dayLogs[date];if(!log||typeof log!=='object'){log={valid:0,games:[],xp:0,best:0,claimed:{challenge:!!r.daily[date]},reward:0};r.profile.dayLogs[date]=log}log.games=Array.isArray(log.games)?log.games:[];log.claimed=log.claimed||{};return log}
function dailyGame(r,meta,date){let log=day(r,date);if(!meta[log.game]){let ids=Object.keys(meta);log.game=dailyId(date,(log.best>0||log.valid>0||log.claimed.challenge)?ids.slice(0,11):ids)}return log.game}
function tasks(r,meta,date){let log=day(r,date),k=dailyGame(r,meta,date),t=dailyTarget(k,meta);return [{id:'challenge',title:meta[k].title+' · 专项挑战',desc:k==='garden'?'完成任意一关':'有效单局达到 '+t+' 分',value:Math.min(t,log.best||0),target:t,coins:40,xp:30,done:!!log.claimed.challenge,game:k},{id:'valid',title:'街机常客',desc:'完成 3 局有效挑战',value:Math.min(3,log.valid||0),target:3,coins:25,xp:20,done:!!log.claimed.valid},{id:'variety',title:'多面玩家',desc:'体验 2 款不同游戏并达成有效成绩',value:Math.min(2,log.games.length),target:2,coins:30,xp:20,done:!!log.claimed.variety}]}
function expertUnlocked(r,k,meta){return r.stats[k].mastery>=30||medals(r,k,meta)>0}
function addCurrency(r,xp,coins){r.profile.xp+=xp;r.profile.coins+=coins;r.profile.earned+=coins}
function complete(r,meta,k,score,mode,date,opts={}){
 if(!meta[k])throw Error('unknown game');
 const s=r.stats[k],p=r.profile,old=value(r,k),oldMedal=medals(r,k,meta),oldRank=mastery(s.mastery).lv,oldLevel=level(p.xp).lv,wasUnlocked=expertUnlocked(r,k,meta);
 mode=MODES[mode]?mode:'normal';score=finite(score);
 if(!opts.campaign){if(k==='garden')r.garden=Math.max(r.garden,score+1);else r[k]=Math.max(old,score)}
 const newMedal=medals(r,k,meta),record=!opts.campaign&&score>old,qual=opts.qualified!==false&&(opts.campaign&&opts.qualified===true||(k==='garden'?score>0:score>=Math.max(1,Math.ceil(meta[k].medals[0]*.18)))),rankScore=k==='garden'?Number(qual)*meta[k].medals[0]:score;
 s.completed++;s.last=date;if(!opts.campaign)s.bestModes[mode]=Math.max(s.bestModes[mode],score);s.difficulty=mode;
 if(qual)s.valid++;
 let base=qual?12+Math.min(24,Math.floor(8*rankScore/meta[k].medals[0])):score>0?2:0;let xp=Math.round(base*MODES[mode].xp)+(record&&qual?8:0)+(newMedal-oldMedal)*8,coins=qual?Math.max(5,Math.floor(xp*.42)):0;
 s.mastery+=xp;p.runs++;
 if(mode==='expert'&&qual)p.expertWins++;
 addCurrency(r,xp,coins);
 let log=day(r,date),daily=dailyGame(r,meta,date);log.xp=(log.xp||0)+xp;if(qual){log.valid=(log.valid||0)+1;if(!log.games.includes(k))log.games.push(k)}
 if(qual&&k===daily)log.best=Math.max(log.best||0,k==='garden'?Number(qual):score);
 let finished=[],bonusXP=0,bonusCoins=0;
 for(const task of tasks(r,meta,date))if(!task.done&&task.value>=task.target){log.claimed[task.id]=true;if(task.id==='challenge')r.daily[date]=true;finished.push(task.title);bonusXP+=task.xp;bonusCoins+=task.coins}
 addCurrency(r,bonusXP,bonusCoins);log.reward=(log.reward||0)+bonusCoins;
 const newRank=mastery(s.mastery).lv,newLevel=level(p.xp).lv,newExpert=!wasUnlocked&&expertUnlocked(r,k,meta);
 p.history.unshift({game:k,score,mode,date,xp:xp+bonusXP,coins:coins+bonusCoins,qual});p.history=p.history.slice(0,20);
 // Bound historical daily logs, retain the compact completed-date index.
 const d=Object.keys(p.dayLogs).sort();for(let i=0;i<d.length-90;i++)delete p.dayLogs[d[i]];
 return {record,qual,score,xp:xp+bonusXP,coins:coins+bonusCoins,runXP:xp,newMedals:newMedal-oldMedal,rank:newRank>oldRank?newRank:0,level:newLevel>oldLevel?newLevel:0,expert:newExpert,finished,challenge:finished.some(t=>t.includes('专项挑战'))}
}
function selectTheme(r,name){const t=THEME[name];if(!t)return {ok:false,reason:'未知主题'};const p=r.profile;if(p.owned.includes(name)){p.theme=name;return{ok:true,reason:'已应用主题'}}if(level(p.xp).lv<t.level)return {ok:false,reason:'冒险等级 '+t.level+' 解锁'};if(p.coins<t.price)return {ok:false,reason:'微光币不足'};p.coins-=t.price;p.owned.push(name);p.theme=name;return {ok:true,reason:'获得并应用新主题'}}
g.ArcadeProgress={MODES,THEME,level,mastery,value,medals,init,day,dailyId,dailyGame,dailyTarget,tasks,expertUnlocked,complete,selectTheme};
})(typeof window==='undefined'?globalThis:window)

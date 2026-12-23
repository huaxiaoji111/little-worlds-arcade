(function(g){
'use strict';
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),own=(o,k)=>Object.hasOwn(o,k),safeInt=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(1e10,Math.floor(Number(v)))):0;
const allowedKeys=['little-worlds-v1','little-worlds-sound','starcore-record-v1','midnight-elixirs-record-v1','odyssey-crystal-records-v1','odyssey-crystal-balanced-records-v1','odyssey-crystal-balanced-campaign-records-v1','odyssey-rhythm-records-v1'];
function encode(record,storage){
 let extras={};for(const k of allowedKeys.slice(1)){try{let v=storage.getItem(k);if(v!==null&&v.length<250000)extras[k]=v}catch(_){}}
 return JSON.stringify({format:'LittleWorlds-save',version:1,edition:16,record,extras});
}
function decode(text,meta,P,O){
 if(typeof text!=='string'||!text.trim()||text.length>1600000)throw Error('存档为空或长度异常');
 let v;
 try{v=JSON.parse(text,(k,x)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error('不安全的存档字段');return x})}catch(_){throw Error('无法识别存档，请完整粘贴备份文本')}
 if(!isObj(v)||v.format!=='LittleWorlds-save'||v.version!==1||!isObj(v.record))throw Error('此文本不是微光游乐场备份');
 const r=g.StarForge?g.StarForge.migrate(v.record):v.record;
 if(!isObj(r.stats)||!isObj(r.profile)||!isObj(r.odyssey)||!isObj(r.odyssey.maps))throw Error('存档数据不完整');
 const keys=Object.keys(meta),validGame=k=>typeof k==='string'&&keys.includes(k),daykey=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d),validStage=x=>typeof x==='string'&&/^\w+:[1-6]$/.test(x)&&validGame(x.split(':')[0]);
 if(r.favorites!==undefined&&!Array.isArray(r.favorites))throw Error('收藏数据损坏');
 const r2={garden:Math.max(1,safeInt(r.garden)),stars:safeInt(r.stars),historicalCrystal:safeInt(r.historicalCrystal),balanceVersion:safeInt(r.balanceVersion)||5,stats:{},favorites:Array.isArray(r.favorites)?[...new Set(r.favorites.filter(validGame))]:[],daily:{},profile:{},odyssey:{maps:{},weeks:{},opened:{},totalAttempts:safeInt(r.odyssey.totalAttempts),trailClaims:Object.fromEntries((O.TRAILS||[]).filter(t=>isObj(r.odyssey.trailClaims)&&r.odyssey.trailClaims[t.id]===true).map(t=>[t.id,true]))}};
 for(const k of keys){
  if(k!=='garden')r2[k]=safeInt(r[k]);const s=isObj(r.stats[k])?r.stats[k]:{},b=isObj(s.bestModes)?s.bestModes:{};
  r2.stats[k]={played:safeInt(s.played),completed:safeInt(s.completed),mastery:safeInt(s.mastery),medalFloor:Math.min(3,safeInt(s.medalFloor)),bestModes:{casual:safeInt(b.casual),normal:safeInt(b.normal),expert:safeInt(b.expert)},quickClears:g.ArcadeQuickPlay?.normalize(s.quickClears)||{casual:0,normal:0,expert:0},difficulty:own(P.MODES,s.difficulty)?s.difficulty:'normal',valid:safeInt(s.valid),last:daykey(s.last)?s.last:''};
  let m=Array.isArray(r.odyssey.maps[k])?r.odyssey.maps[k]:[];r2.odyssey.maps[k]=Array.from({length:6},(_,i)=>{let t=isObj(m[i])?m[i]:{};return {stars:Math.min(3,safeInt(t.stars)),best:safeInt(t.best),tries:safeInt(t.tries),clears:safeInt(t.clears),modes:O.stageHistory(t),...(g.QualityContracts?.keys.includes(k)&&g.QualityContracts.mask(t.contracts,safeInt(t.stars))?{contracts:t.contracts}:{})}})
 }
 if(isObj(r.daily))for(const k of Object.keys(r.daily).filter(daykey).sort().slice(-3650))if(r.daily[k]===true)r2.daily[k]=true;
 const q=r.profile,logs=isObj(q.dayLogs)?q.dayLogs:{},dayLogs={};
 for(const k of Object.keys(logs).filter(daykey).sort().slice(-90)){let d=isObj(logs[k])?logs[k]:{},c=isObj(d.claimed)?d.claimed:{};dayLogs[k]={valid:safeInt(d.valid),games:Array.isArray(d.games)?[...new Set(d.games.filter(validGame))]:[],xp:safeInt(d.xp),best:safeInt(d.best),game:validGame(d.game)?d.game:undefined,claimed:{challenge:c.challenge===true,valid:c.valid===true,variety:c.variety===true},reward:safeInt(d.reward)}}
 const history=Array.isArray(q.history)?q.history.filter(h=>isObj(h)&&validGame(h.game)&&daykey(h.date)).slice(0,20).map(h=>({game:h.game,score:safeInt(h.score),mode:own(P.MODES,h.mode)?h.mode:'normal',date:h.date,xp:safeInt(h.xp),coins:safeInt(h.coins),qual:h.qual===true,scenario:typeof h.scenario==='string'?h.scenario.slice(0,80):undefined,passed:typeof h.passed==='boolean'?h.passed:undefined})):[];
 r2.profile={xp:safeInt(q.xp),coins:safeInt(q.coins),earned:safeInt(q.earned),theme:own(P.THEME,q.theme)?q.theme:'base',owned:Array.isArray(q.owned)?q.owned.filter(k=>typeof k==='string'&&own(P.THEME,k)):[],dayLogs,expertWins:safeInt(q.expertWins),runs:safeInt(q.runs),history,settings:{reducedMotion:q.settings?.reducedMotion===true,contrast:q.settings?.contrast===true}};
 const weeks=isObj(r.odyssey.weeks)?r.odyssey.weeks:{};
 for(const k of Object.keys(weeks).filter(daykey).sort().slice(-16)){let w=isObj(weeks[k])?weeks[k]:{},c=isObj(w.claimed)?w.claimed:{};r2.odyssey.weeks[k]={valid:safeInt(w.valid),games:Array.isArray(w.games)?[...new Set(w.games.filter(validGame))]:[],clears:Array.isArray(w.clears)?[...new Set(w.clears.filter(validStage))]:[],gold:Array.isArray(w.gold)?[...new Set(w.gold.filter(validStage))]:[],claimed:{tour:c.tour===true,explore:c.explore===true,newfrontier:c.newfrontier===true,gold:c.gold===true}}}
 if(g.ArcadeLeague)r2.league=g.ArcadeLeague.normalize(r.league);
 if(g.ArcadeMaster){r2.master=g.ArcadeMaster.normalize(r.master);r2.tours=g.ArcadeMaster.normalizeTours(r.tours)}
 if(g.StarForge)r2.starforge=g.StarForge.normalize(r.starforge);
 if(g.SkyVoyage)r2.skyvoyage=g.SkyVoyage.normalize(r.skyvoyage);
 if(g.StarHarbor)r2.starharbor=g.StarHarbor.normalize(r.starharbor);
 if(g.AtlasLab)r2.atlaslab=g.AtlasLab.normalize(r.atlaslab);
 if(g.MoonGrove)r2.moon=g.MoonGrove.normalize(r.moon);
 if(g.TideCity)r2.tidecity=g.TideCity.normalize(r.tidecity);
 const extras={};if(isObj(v.extras))for(const k of allowedKeys.slice(1)){let item=v.extras[k];if(typeof item!=='string'||item.length>250000)continue;try{let x=JSON.parse(item,(key,val)=>{if(['__proto__','prototype','constructor'].includes(key))throw Error();return val});if(k==='little-worlds-sound'?typeof x==='boolean':isObj(x))extras[k]=item}catch(_){}}
 return {record:O.init(P.init(r2,meta)),extras};
}
function apply(back,storage){
 const updates={'little-worlds-v1':JSON.stringify(back.record),...back.extras},previous={};let keys=Object.keys(updates);
 // On a quota or permission error, try restoring every affected key.
 try{for(const k of keys)previous[k]=storage.getItem(k);for(const k of keys)storage.setItem(k,updates[k]);for(const k of keys)if(storage.getItem(k)!==updates[k])throw Error('校验失败')}
 catch(e){for(const k of keys)if(own(previous,k))try{previous[k]===null?storage.removeItem(k):storage.setItem(k,previous[k])}catch(_){}throw Error('写入失败，已尝试恢复原存档')}
}
g.ArcadeBackup={encode,decode,apply};
})(typeof window==='undefined'?globalThis:window);

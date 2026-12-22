/*! 10.0 · local seeded daily league, independent from campaign and free-play records. */
(function(g){
'use strict';
const DAY=86400000,keys=Object.keys(g.DreamSpec||{}),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const num=(v,max=1e7)=>Number.isFinite(Number(v))?Math.max(0,Math.min(max,Math.floor(Number(v)))):0;
function dayNumber(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;let t=Date.parse(d+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d?Math.floor(t/DAY):null}
function dateAt(n){return new Date(n*DAY).toISOString().slice(0,10)}
function hash(s){let h=2166136261;for(let c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
function challenge(d){let n=dayNumber(d);if(n===null||!keys.length)return null;let seed=hash('littleworlds-dream-league-v1:'+d),game=keys[((n%keys.length)+keys.length)%keys.length];let stage=1+(Math.floor(n/keys.length)%6+6)%6;return {date:d,game,stage,seed,mode:'normal',goal:g.DreamSpec[game].world.stages[stage-1][1]}}
function normalize(raw){let out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;for(let d of Object.keys(raw).filter(x=>dayNumber(x)!==null).sort().slice(-3650)){let v=raw[d];if(!v||typeof v!=='object'||Array.isArray(v))continue;let c=challenge(d);if(!c)continue;let won=v.won===true&&num(v.best)>=c.goal;out[d]={attempts:num(v.attempts),best:num(v.best),won,claimed:v.claimed===true&&won}}return out}
function init(r){r.league=normalize(r.league);return r}
function row(r,d){return r.league?.[d]||{attempts:0,best:0,won:false,claimed:false}}
function week(today){let n=dayNumber(today);return n===null?[]:Array.from({length:7},(_,i)=>challenge(dateAt(n-i)))}
function allowed(d,today){return week(today).some(x=>x.date===d)}
function begin(r,c,today){if(!c||!allowed(c.date,today)||challenge(c.date)?.game!==c.game||challenge(c.date)?.seed!==c.seed)return false;if(!r.league)r.league={};if(!own(r.league,c.date))r.league[c.date]=row(r,c.date);r.league[c.date].attempts=Math.min(1e7,r.league[c.date].attempts+1);return true}
// Only a completed in-memory run may submit. The local offline calendar is not an anti-cheat server.
function complete(r,c,score,qualified,today){let prev=row(r,c?.date),canonical=challenge(c?.date),out={record:false,xp:0,coins:0,finished:[],campaign:null,newMedals:0,league:{passed:false,best:prev.best}};
 if(!canonical||!allowed(c.date,today)||canonical.game!==c.game||canonical.seed!==c.seed||canonical.stage!==c.stage||!prev.attempts)return out;
 score=num(score);let q=r.league[c.date];out.record=score>q.best;q.best=Math.max(q.best,score);let passed=qualified===true&&score>=canonical.goal;if(passed)q.won=true;
 if(passed&&!q.claimed){q.claimed=true;let levelBefore=g.ArcadeProgress.level(r.profile.xp).lv;out.xp=85;out.coins=55;r.profile.xp+=out.xp;r.profile.coins+=out.coins;r.profile.earned+=out.coins;let lv=g.ArcadeProgress.level(r.profile.xp).lv;if(lv>levelBefore)out.level=lv;out.finished.push('织梦竞技 · 首次通关奖励')}
 else if(passed)out.finished.push('织梦竞技 · 已刷新/保留记录');out.league={passed,best:q.best};return out
}
function summary(r,today){let n=dayNumber(today),streak=0;if(n===null)return {won:0,streak:0,best:0};if(!row(r,today).won)n--;while(n>=0&&row(r,dateAt(n)).won) {streak++;n--}let v=Object.values(r.league||{});return {won:v.filter(r=>r.won).length,streak,best:v.reduce((a,x)=>Math.max(a,x.best),0)}}
g.ArcadeLeague={challenge,normalize,init,row,week,allowed,begin,complete,summary,dayNumber};
})(typeof window==='undefined'?globalThis:window);

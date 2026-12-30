'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
global.document={getElementById(){return null}};
for(let [,script] of fs.readFileSync('dist/index.html','utf8').matchAll(/<script src="([^"]+)"/g))if(script!=='app.js')require('../dist/'+script);
const Q=ArcadeQuickPlay,O=ArcadeOdyssey,P=ArcadeProgress;
const modes=['casual','normal','expert'];
A.deepEqual(Object.keys(Q.names),modes);A.deepEqual(Object.keys(P.MODES),modes);
const old=P.init({},ArcadeCatalog),rows=[];
let streakSettlements=0;
for(const key of O.KEYS){
 const route=Q.route(key),stat=old.stats[key],cases=[];
 for(let i=0;i<3;i++){
  const mode=modes[i],p=Q.plan(key,mode,stat,123456789);
  A.equal(p.stage,route==='natural'?0:2*i+1);A.equal(p.seed,123456789);
  const api={difficulty:mode,sfx(){},tone(){},toast(){},end(){}};Q.configure(api,p,O.scenario);
  if(ArcadeCatalog[key].legacy||key==='garden'){A.equal(route,'natural');cases.push({mode,stage:p.stage,legacy:!!ArcadeCatalog[key].legacy});continue}
  const C=key==='reef'?ArcadeGames.Reef:key==='train'?ArcadeGames.Train:ArcadeNew[key],g=new C(api);
  if(key==='rhythm')g.startSong();
  A.notEqual(g.selecting,true,key+' '+mode+' selecting');A.ok(!['select','choose'].includes(g.state),key+' '+mode+' '+g.state);
  let controls=g.control?.()||'';A.ok(!/data-action="begin"/.test(controls),key+' '+mode+' second start');
  if(p.stage){
   const goal=O.scenario(key,p.stage).goal;
   A.equal(Q.complete(stat,p,goal,false,O.scenario),false);A.equal(Q.complete(stat,p,goal-1,true,O.scenario),false);
   A.equal(Q.complete(stat,p,goal,true,O.scenario),true);
   A.equal(Q.plan(key,mode,stat,9876).stage,p.stage+1);
   A.equal(Q.plan(key,mode,stat,9876).seed,9876);
   // A streak can continue past its starting difficulty's two-stage band.
   // Those clears must never reset the next quick start or touch other modes.
   const band={casual:1,normal:3,expert:5},streakStat={quickClears:{casual:2,normal:4,expert:6,[mode]:0}};
   for(let run=p;run;run=Q.next(run,true,O.scenario)){
    const target=O.scenario(key,run.stage).goal;
    const expected={casual:2,normal:4,expert:6,[mode]:Math.min(run.stage,band[mode]+1)};
    const before=JSON.stringify(streakStat);
    A.equal(Q.complete(streakStat,run,target,false,O.scenario),false);
    A.equal(JSON.stringify(streakStat),before);
    A.equal(Q.complete(streakStat,run,target,true,O.scenario),true);
    A.deepEqual(streakStat.quickClears,expected,key+' '+mode+' stage '+run.stage);
    streakStat.quickClears=Q.normalize(JSON.parse(JSON.stringify(streakStat.quickClears)));
    A.deepEqual(streakStat.quickClears,expected);
    A.equal(Q.plan(key,mode,streakStat,9876).stage,band[mode]+1);
    streakSettlements++;
   }
  }
  Q.configure(api,null,O.scenario);A.equal(api.scenario,null);A.equal(api.practice,null);A.equal(api.seed,undefined);
  cases.push({mode,stage:p.stage,controls:controls.match(/data-action="[^"]+"/g)||[]});
 }
 rows.push({key,route,cases});
}
const migrated=P.init(JSON.parse(JSON.stringify(old)),ArcadeCatalog);for(let key of O.KEYS)A.deepEqual(migrated.stats[key].quickClears,old.stats[key].quickClears);
A.deepEqual(Q.normalize({casual:999,normal:3,expert:6}),{casual:0,normal:3,expert:6});
A.deepEqual(Q.normalize({casual:3,normal:6,expert:6}),{casual:2,normal:4,expert:6});
A.deepEqual(Q.normalize({casual:0,normal:2,expert:4}),{casual:0,normal:0,expert:0});
const invalid={quickClears:{casual:0,normal:0,expert:0}};
A.equal(Q.complete(invalid,{key:'luminaries',mode:'glitch',stage:3},999,true,O.scenario),false);
A.deepEqual(invalid.quickClears,{casual:0,normal:0,expert:0});
A.equal(Q.complete(invalid,{key:'luminaries',mode:'normal',stage:0},999,true,O.scenario),false);
A.deepEqual(invalid.quickClears,{casual:0,normal:0,expert:0});
A.deepEqual(modes.map(Q.puzzleSize),[4,5,7]);
A.equal(rows.length,84);
const result={scope:'Engine startup, three modes, direct play, qualified-only progress, every streak settlement, stored difficulty-band progress and migration. Legacy iframe and DOM flows separately covered by browser QA.',games:rows.length,modeStarts:rows.length*3,streakSettlements,directAuthored:rows.filter(r=>r.route!=='natural').length,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/quick-play-audit.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',result.games,'worlds',result.modeStarts,'mode configurations',result.directAuthored,'automatic authored routes',streakSettlements,'streak settlements');

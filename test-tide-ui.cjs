'use strict';
global.window=global;require('./dist/quick-play');const A=require('node:assert/strict'),fs=require('node:fs');require('./dist/tide-core');require('./dist/tide-ui');const T=TideCity,{diveStep,raceStep}=require('./qa/tide-policy.cjs');
let record=T.init({}),events={},saves=0;
const body={innerHTML:'',scrollTop:0,addEventListener:(e,f)=>events[e]=f,querySelector(){return null}},banner={innerHTML:'',querySelectorAll(){return []}},dialog={open:false,showModal(){this.open=true},close(){this.open=false},addEventListener(){}};
global.document={querySelector(s){return s==='#tide-dialog'?dialog:s==='#tide-body'?body:{}}};
TideUI.connect({get:()=>record,save(){saves++},artCSS:k=>'url('+k+'.webp)',onClose(){}});
TideUI.banner(banner);A.match(banner.innerHTML,/晶潮遗城/);
const escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function images(){for(let x of body.innerHTML.matchAll(/url\(([\w.-]+\.webp)\)/g))A.ok(fs.existsSync('dist/'+x[1]),x[1])}
function click(op,val=''){const marker='data-td="'+op+'" data-val="'+escape(val)+'"';A.ok(body.innerHTML.includes(marker),op+' '+val+' missing');A.ok(!body.innerHTML.includes(marker+' disabled'),op+' '+val+' disabled');events.click({target:{closest(){return {dataset:{td:op,val:String(val)},disabled:false}}}});A.ok(body.innerHTML.length>300);images()}
function seed(k,n){events.input({target:{dataset:{tdSeed:k},value:String(n)}})}
const action=a=>click('act',JSON.stringify(a));
TideUI.open('dive');images();seed('dive',1);click('start');let r=record.tidecity;A.equal(r.active.dive.spec.seed,1);
for(let i=0;i<500&&r.active.dive;i++){let s=T.replay('dive',r.active.dive),a=diveStep(s);
 if(a[0]==='end'){click('end');if(s.board.ap)click('confirm')}
 else{if(a[0]==='move')click('cell',a[1]);if(a[0]==='hit')click('cell',T.alive(s).find(q=>q.uid===a[1]).cell);action(a)}}
A.equal(r.active.dive,null);A.ok(r.dive.library.normal.wins);A.match(body.innerHTML,/挑战结算/);click('dismiss');
click('tab','race');seed('race',1);click('start');while(r.active.race){let s=T.replay('race',r.active.race),a=raceStep(s);click('lane',a[1]);action(a)}A.equal(r.active.race,null);A.ok(r.race.library.normal.wins);click('dismiss');
click('tab','clock');click('chapter',1);let s=T.replay('clock',r.active.clock);
for(let [i,q] of s.witness.entries()){action(['add',q.cmd]);for(let c=2;c<=q.count;c++)action(['count',i,c])}
click('run');A.equal(r.active.clock,null);A.equal(r.chapters[0].stars,3);A.match(body.innerHTML,/程序执行回放/);click('next');click('dismiss');
click('mode','expert');seed('clock',123);click('free');s=T.replay('clock',r.active.clock);A.equal(s.spec.n,7);action(['add','F']);action(['hint']);click('reset');click('cancel');A.equal(T.replay('clock',r.active.clock).hints,1);click('abandon');click('confirm');A.equal(r.active.clock,null);
click('tab','base');A.match(body.innerHTML,/潜航升级/);A.ok(r.points>=5);click('upgrade','suit');A.equal(r.up.suit,1);A.ok(saves>200);
console.log('PASS TideUI full dive, race, actual program buttons and trace, free challenge, confirmations and station upgrade; '+saves+' saved actions (DOM mock)');

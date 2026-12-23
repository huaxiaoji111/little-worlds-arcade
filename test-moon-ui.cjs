'use strict';
global.window=global;require('./dist/quick-play');const A=require('node:assert/strict'),fs=require('node:fs');require('./dist/moon-core');require('./dist/moon-ui');const M=MoonGrove,{gardenStep,defenseStep,channelWitness}=require('./qa/moon-policy.cjs');
let record=M.init({}),events={},saves=0;
const body={innerHTML:'',scrollTop:0,addEventListener:(e,f)=>events[e]=f,querySelector(){return null}};
const banner={innerHTML:'',querySelectorAll(){return []}},dialog={open:false,showModal(){this.open=true},close(){this.open=false},addEventListener(){}};
global.document={querySelector(s){return s==='#moon-dialog'?dialog:s==='#moon-body'?body:{}}};
MoonUI.connect({get:()=>record,save(){saves++},artCSS:k=>'url('+k+'.webp)',onClose(){}});
MoonUI.banner(banner);A.match(banner.innerHTML,/月庭繁生/);
function images(){for(let x of body.innerHTML.matchAll(/url\(([\w.-]+\.webp)\)/g))A.ok(fs.existsSync('dist/'+x[1]),x[1])}
function click(op,val=''){events.click({target:{closest(){return {dataset:{mn:op,val:String(val)},disabled:false}}}});A.ok(body.innerHTML.length>300);images()}
function seed(k,n){events.input({target:{dataset:{mnSeed:k},value:String(n)}})}
function action(a){click('action',JSON.stringify(a))}
MoonUI.open('garden');images();seed('garden',1);click('start');let r=record.moon;A.equal(r.active.garden.spec.seed,1);
for(let i=0;i<100&&r.active.garden;i++){let s=M.replay('garden',r.active.garden),a=gardenStep(s);if(a[0]==='end'){click('end');if(s.ap)click('confirm')}else if(a[0]==='clear'){click('cell',a[1]);click('clear');click('confirm')}else{if(['plant','build','tend'].includes(a[0]))click('cell',a[1]);action(a)}}
A.equal(r.active.garden,null);A.ok(r.garden.marsh.normal.wins);A.match(body.innerHTML,/挑战结算/);click('dismiss');
click('tab','defense');seed('defense',1);click('start');A.equal(r.active.defense.spec.seed,1);
for(let i=0;i<180&&r.active.defense;i++){let s=M.replay('defense',r.active.defense),a=defenseStep(s);if(a[0]==='wave'){click('preview');A.match(body.innerHTML,/推演：/);click('wave');A.match(body.innerHTML,/实况回放/);click('next');click('hideplay')}else{if(['build','upgrade','stance'].includes(a[0]))click('dcell',a[1]);action(a)}}
A.equal(r.active.defense,null);A.ok(r.defense.marsh.normal.wins);click('dismiss');
click('tab','channel');click('chapter',1);let s=M.replay('channel',r.active.channel);for(let a of channelWitness(s))click('rotate',a[1]);action(['submit']);A.equal(r.active.channel,null);A.equal(r.chapters[0].stars,3);click('dismiss');click('mode','expert');seed('channel',123);click('free');s=M.replay('channel',r.active.channel);A.equal(s.spec.size,7);action(['hint']);click('reset');click('cancel');A.equal(M.replay('channel',r.active.channel).hints,1);click('abandon');click('confirm');A.equal(r.active.channel,null);
click('tab','home');A.match(body.innerHTML,/选择同行伙伴/);A.ok(r.points>=5);let u=r.up.spring;click('upgrade','spring');A.equal(r.up.spring,u+1);A.ok(saves>65);
console.log('PASS MoonUI garden complete, defense complete and trace/replay, channel completion and free puzzle, companion home and upgrade; '+saves+' saved actions (DOM mock)');

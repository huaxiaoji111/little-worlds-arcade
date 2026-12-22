'use strict';
global.window=global;const A=require('node:assert/strict');require('./dist/voyage-core');require('./dist/harbor-core');require('./dist/atlas-lab');require('./dist/voyage-ui');
const V=SkyVoyage,H=StarHarbor,L=AtlasLab,{nextVoyage,harborStep}=require('./qa/voyage-policy.cjs');
let record=L.init(H.init(V.init({}))),listener={},saves=0;
const body={innerHTML:'',scrollTop:0,addEventListener:(e,f)=>listener[e]=f,querySelector(){return {scrollIntoView(){}}}};
const banner={innerHTML:'',querySelectorAll(){return []}};
const dialog={open:false,showModal(){this.open=true},close(){this.open=false},addEventListener(){}};
global.document={querySelector(s){return s==='#voyage-dialog'?dialog:s==='#voyage-body'?body:{}}};
VoyageUI.connect({get:()=>record,save(){saves++},artCSS:k=>'url('+k+'.webp)',onClose(){}});
VoyageUI.banner(banner);A.match(banner.innerHTML,/星鲸航路/);
function click(op,val=''){listener.click({target:{closest(){return {dataset:{vq:op,val:String(val)},disabled:false}}}});A.ok(body.innerHTML.length>100)}
function checkImg(){for(let x of body.innerHTML.matchAll(/url\(([\w.-]+\.webp)\)/g))A.ok(require('fs').existsSync('dist/'+x[1]),x[1])}
function vclick(a,s){if(a[0]==='node')click('node',a[1]);if(a[0]==='card'){let c=V.CARD[s.fight.hand[a[1]].id];click('target',a[2]);if(['move','moveblock','movehit'].includes(c.type))click('lane',a[3]);click('card',a[1]);click('playcard')}if(a[0]==='end')click('endturn');if(a[0]==='reward')click('reward',a[1]);if(a[0]==='event')click(['dig','rotate','steer','trim'].includes(a[1])?a[1]:'event',['dig','rotate','steer','trim'].includes(a[1])?a[2]:a[1])}
VoyageUI.open('voyage');checkImg();A.match(body.innerHTML,/选择星域/);click('start');let states=new Set();for(let i=0;i<400&&record.skyvoyage.active;i++){let s=V.replay(record.skyvoyage.active);states.add(s.phase);if(s.event)states.add(s.event.kind);checkImg();vclick(nextVoyage(s),s)}A.equal(record.skyvoyage.active,null);A.ok(record.skyvoyage.routes.dawn.normal.wins);for(let x of ['map','event','battle','reward'])A.ok(states.has(x),x);
click('tab','harbor');checkImg();click('hstart');for(let i=0;i<100&&record.starharbor.active;i++){let s=H.replay(record.starharbor.active),a=harborStep(s);checkImg();if(a[0]==='end'){click('hend');if(body.innerHTML.includes('data-vq="confirm"'))click('confirm')}else click('ha',a.join(':'))}A.equal(record.starharbor.active,null);A.ok(record.starharbor.records.dawn.normal.wins);
click('tab','lab');for(let g of L.GAMES){click('lab',g.id);click('lstart',1);let s=L.replay(record.atlaslab.active);checkImg();for(let a of L.witnessActions(s.p)){let [op,i,j,k]=a;if(g.id==='beacons')click('lset',i);if(g.id==='balance'){click('item',i);click('assign',j)}if(g.id==='stained'){click('palette',j);click('paint',i)}if(g.id==='schedule'){click('item',i);click('place',j+':'+k)}}click('la','submit');A.equal(record.atlaslab.active,null);A.equal(record.atlaslab.chapters[g.id][0].stars,3);click('dismiss')}
click('tab','dock');checkImg();A.match(body.innerHTML,/船坞升级/);click('tab','museum');checkImg();A.match(body.innerHTML,/星域遗物/);A.ok(saves>=50);
console.log('PASS UI control/render smoke for voyage, harbor, four lab rules, dock, museum and all displayed art; '+saves+' persisted actions (DOM mock, not browser)');

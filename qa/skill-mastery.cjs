'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),F=require('../test-frontier.cjs');require('../dist/quality-contracts.js');const Q=QualityContracts,modes=['casual','normal','expert'],rows=[];
const click=(g,x,y)=>{g.pointer('down',x,y,1);g.pointer('up',x,y,1)};
function aimPhoto(g,p){if(!g.apertureOK(p))g.action('lens');for(let i=0;i<2600&&!g.done&&!p.got;i++){click(g,p.x,p.y);if(g.track===p.id&&g.focus>=.965&&g.ready(p)){g.action('shutter');return}g.update(.025)}throw Error('photo tracking exceeded budget')}
function photo(g){let stock=g.film;let targets=[];for(let k=0;k<3;k++){let p=g.subjects.find(p=>p.kind===k&&!p.got);A.ok(p);aimPhoto(g,p);targets.push(p.id);if(k<2)A.equal(g.filmEarned,0)}
 A.equal(g.portfolio.size,3);A.equal(g.filmEarned,1);A.equal(g.film,stock-g.used+1);
 while(!g.done){let k=g.quotaLeft().findIndex(x=>x>0),p=g.subjects.find(p=>!p.got&&(k<0||p.kind===k));A.ok(p);aimPhoto(g,p);A.equal(g.filmEarned,1);A.equal(g.film,stock-g.used+1)}
}
for(let s=5;s<=6;s++)for(let mode of modes)for(let i=-1;i<28;i++){
 let x=F.run('photo',s-1,mode,i<0?undefined:26209+s*139+i*65537),g=x.game;photo(g);A.ok(x.result?.ok);let q=Q.inspect('photo',s,g);A.ok(q.every(v=>v.met),JSON.stringify(q));if(s===6&&mode==='expert')A.equal(g.film,4);rows.push({game:'photo',stage:s,mode,film:g.film,award:g.filmEarned,quality:q[1].actual,both:true})
}
for(let s=3;s<=6;s++)for(let mode of modes)for(let i=-1;i<12;i++){
 let x=F.run('crane',s-1,mode,i<0?undefined:29173+i*4471+s*911),g=x.game,charges=g.braceCharges;
 g.action('brace');A.equal(g.braceCharges,charges-1);let phase=g.phase;g.action('brace');A.equal(g.braceCharges,charges-1);g.update(.2);A.equal(g.phase,phase);A.equal(g.hook().vx,0);click(g,g.socket()-(g.hook().x-g.center),130);A.ok(Math.abs(g.landing()-g.socket())<1.5);g.action('drop');for(let t=0;t<250&&g.fall&&!g.done;t++)g.update(.025);A.equal(g.placed,1);
 let limit=10000;while(!g.done&&limit--){if(!g.fall){if(g.braceCharges>0&&g.brace<=0&&g.cargoWeight()>=3&&Math.abs(g.hook().x-g.center)+Math.abs(g.socket()-240)<140)g.action('brace');let d=g.landing()-g.center;click(g,g.socket()-d,130);if(Math.abs(g.landing()-g.socket())<8&&g.support(g.landing(),g.width))g.action('drop')}g.update(.025)}
 A.ok(x.result?.ok);A.ok(g.braceUsed>=1);A.ok(g.braceCharges>=0);A.equal(g.braceCharges,charges+g.braceEarned-g.braceUsed);rows.push({game:'crane',stage:s,mode,uses:g.braceUsed,earned:g.braceEarned,misses:g.misses,both:Q.inspect('crane',s,g).every(v=>v.met)})
}
const result={scope:'Actual public controls, complete photo portfolio and crane stabilizer; independent expert photo film bound witness, not human physical-device tests.',routes:rows.length,photo:rows.filter(r=>r.game==='photo').length,expertTerminalPhoto:rows.filter(r=>r.game==='photo'&&r.stage===6&&r.mode==='expert').length,crane:rows.filter(r=>r.game==='crane').length,rows};fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/skill-mastery-v16.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',result.routes,'skill routes;',result.expertTerminalPhoto,'expert terminal photo both medals')

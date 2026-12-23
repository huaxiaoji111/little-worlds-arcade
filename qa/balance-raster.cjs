'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),C=require('../test-constellation.cjs'),CA=ConstellationAction;
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const cache=new Map();async function read(f){if(!cache.has(f))cache.set(f,await loadImage(path.resolve(__dirname,'../dist',f)));return cache.get(f)}
const keys=['curl','shield','archery','inn','aqueduct','museum','market'];
const draw=async(g,canvas)=>{g.scene=await read(g.scene.src);g.art=await read(g.art.src);for(let k of Object.keys(g.sprites))g.sprites[k]=await read(g.sprites[k].src);g.draw(canvas.getContext('2d'));A.ok(canvas.toBuffer('image/png').length>10000)};
function state(k,g){
 const click=(x,y)=>g.pointer('down',x,y,1);
 if(k==='archery'&&g.level>=3){while(!g.target.ward&&!g.done){if(g.arrowType!==g.target.seal)g.action('arrow');let p=g.targetAt(g.time+1);click(p.x,p.y);g.action('fire');for(let i=0;i<100&&g.shot;i++)g.update(.02)}for(let i=0;i<150&&g.wardOpen(g.time);i++)g.update(.02)}
 if(k==='shield'&&g.level>=3){for(let i=0;i<250&&!g.meteors.some(m=>m.heavy&&!m.processed);i++){let m=g.meteors.filter(v=>!v.processed).sort((a,b)=>a.r/a.v-b.r/b.v)[0];if(m){if(m.kind!==g.polarity)g.action('phase');click(CA.CENTER.x+Math.cos(m.a)*80,CA.CENTER.y+Math.sin(m.a)*80)}g.update(.02)}}
 if(k==='curl'&&g.level>=3){let p=C.curlPlan(g);C.curlLaunch(g,p);for(let i=0;i<90&&g.stone&&g.stone.y>355;i++){C.curlSweep(g,p.style);g.update(.025)}}
 if(k==='inn'&&g.level>=3){while(g.guest.reserved===null&&!g.done){let j=g.guestPlan[g.turn],p=g.roomPos(j);if(g.rooms[j].dirty)click(p.x,p.y);click(p.x,p.y)}}
 if(k==='aqueduct'&&g.moisture){let mask=g.plan.path[0];for(let j=0;j<3;j++)if(mask>>j&1)g.action('p'+j);g.action('advance')}
}
(async()=>{let count=0,late=0,c=createCanvas(480*4,680*2),out=c.getContext('2d');
 for(let [index,k]of keys.entries())for(let s=1;s<=6;s++)for(let mode of ['casual','normal','expert']){let g=C.run(k,s-1,mode).g;A.equal(g.scene.src,'scene-'+k+(s>=3?'-mastery':'')+'.webp');state(k,g);let tile=createCanvas(480,680);await draw(g,tile);count++;if(s>=3)late++;if(s===6&&mode==='expert')out.drawImage(tile,index%4*480,Math.floor(index/4)*680)}
 let extra=C.run('curl',5,'expert').g;let m=C.curlPlan(extra);C.curlLaunch(extra,m);for(let i=0;i<500&&extra.stone;i++){C.curlSweep(extra,m.style);extra.update(.025)}if(extra.stoneType!==extra.laneType)extra.action('stone');state('curl',extra);let eighth=createCanvas(480,680);await draw(extra,eighth);out.drawImage(eighth,1440,680);
 // Actual load of all generated sprites. Alpha preserved in the WebPs.
 for(let k of ['ice-gate','repair-crystal','wind-pennant','reservoir-brooch','booking-seal','restoration-kit','heavy-meteor','ward-shield']){let im=await read('sprite-'+k+'.webp');A.ok(im.width>100&&im.height>100)}
 fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-balance-scenes.jpg',c.toBuffer('image/jpeg',88));A.equal(count,126);A.equal(late,84);console.log('PASS',count,'actual changed-world canvas renders;',late,'late-art selections; 8 new sprites load');
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),D=require('../test-dream.cjs'),C=require('../test-constellation.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const keys=['auction','clockwork','dockyard','flood','echo'],cache=new Map();
async function read(f){if(!cache.has(f))cache.set(f,await loadImage(path.resolve(__dirname,'../dist',f)));return cache.get(f)}
async function draw(g){g.scene=await read(g.scene.src);g.art=await read(g.art.src);for(let k of Object.keys(g.sprites))g.sprites[k]=await read(g.sprites[k].src);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function state(k,g){if(k==='auction'&&g.pairNeed){while(!g.done&&g.current.pair<0)g.action('pass')}
 if(k==='flood'&&g.altars.length){for(let a of g.solution){g.action('c'+a);if(g.altar)break}}
 if(k==='clockwork'&&g.powerGrid){let q=g.jobs[0];g.pointer('down',72+(q.start+.5)*380/g.h,220+q.m*64+25,1)}
 if(k==='dockyard'&&g.level>=3){let q=g.cargo[0];g.pointer('down',30+(q.ship+.5)*420/g.m,240,1)}
 if(k==='echo'&&g.level>=3){for(let i=0;i<300&&g.phase==='preview';i++){g.update(.02);if(g.flash===4&&g.flashTime>0)break}}
}
(async()=>{let c=createCanvas(480*3,680*2),out=c.getContext('2d'),count=0,late=0;
for(let [i,k]of keys.entries())for(let s=1;s<=6;s++)for(let mode of ['casual','normal','expert']){let g=k==='echo'?C.run(k,s-1,mode).g:D.build(k,s,mode).g,Afile='scene-'+k+(s>=4?'-synergy':k==='echo'&&s>=3?'-mastery':'')+'.webp';A.equal(g.scene.src,Afile);state(k,g);let tile=await draw(g);if(s===6&&mode==='expert')out.drawImage(tile,i%3*480,Math.floor(i/3)*680);count++;if(s>=4)late++}
let g=D.build('auction',6,'expert').g;g.action('catalog');out.drawImage(await draw(g),960,680);
for(let k of ['seal','power','cold','altar','rest','harp-spirit']){let im=await read('sprite-synergy-'+k+'.webp');A.ok(im.width>=300&&im.height>=300)}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-synergy-scenes.jpg',c.toBuffer('image/jpeg',90));A.equal(count,90);A.equal(late,45);console.log('PASS',count,'actual gameplay canvas renders;',late,'late scene selections; six generated sprites and auction catalog');
})().catch(e=>{console.error(e);process.exitCode=1});

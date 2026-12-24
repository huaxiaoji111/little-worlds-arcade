'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),D=require('../test-dream.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
let cache=new Map();
async function asset(im){if(!cache.has(im.src))cache.set(im.src,await loadImage(path.resolve(__dirname,'../dist',im.src)));return cache.get(im.src)}
async function draw(g){if(g.scene?.src)g.scene=await asset(g.scene);if(g.art?.src)g.art=await asset(g.art);for(let k of Object.keys(g.sprites))if(g.sprites[k].src)g.sprites[k]=await asset(g.sprites[k]);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function aim(g,x){g.pointer('down',Math.max(42,Math.min(438,x)),270,2);g.pointer('up',0,0,2)}
(async()=>{let c=createCanvas(480*3,680),ctx=c.getContext('2d'),count=0,holding=0;
for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){
 let x=D.build('rescue',stage,mode),g=x.g,entry=await draw(g);count++;
 let b=g.buddy,sign=b.x>240?-1:1;aim(g,b.x+sign*120);D.tick(g,.75,.025);g.action('rope');D.tick(g,.5,.025);
 if(stage>=3){g.action('hold');D.tick(g,.35,.025);A.ok(g.holdActive&&g.holdLeft<1.2);holding++}
 let mid=await draw(g);count++;if(g.holdActive)g.action('hold');g.action('rope');D.tick(g,3,.025);
 D.solve(x);let end=await draw(g);count++;if(stage===6&&mode==='expert'){ctx.drawImage(entry,0,0);ctx.drawImage(mid,480,0);ctx.drawImage(end,960,0)}
}
A.equal(count,54);A.equal(holding,12);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-rescue-scenes.jpg',c.toBuffer('image/jpeg',91));console.log('PASS',count,'real canvas states, including',holding,'active rope hold states');
})().catch(e=>{console.error(e);process.exitCode=1});

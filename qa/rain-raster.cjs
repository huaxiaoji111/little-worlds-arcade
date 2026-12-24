'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),H=require('../test-horizon.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
let cache=new Map();
async function asset(im){if(!cache.has(im.src))cache.set(im.src,await loadImage(path.resolve(__dirname,'../dist',im.src)));return cache.get(im.src)}
async function draw(g){if(g.scene.src)g.scene=await asset(g.scene);if(g.art.src)g.art=await asset(g.art);for(let k of Object.keys(g.sprites))if(g.sprites[k].src)g.sprites[k]=await asset(g.sprites[k]);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function steer(g){let first=g.drops[0];if(!first)return;let d=g.drops.find(d=>d.slot===first.slot&&d.branch===1)||first,x=d.color===-1?(d.x>240?75:405):d.x;if(d.color>=0)g.action('c'+d.color);g.pointer('down',x,500,2);g.pointer('up',x,500,2)}
(async()=>{let c=createCanvas(480*3,680),ctx=c.getContext('2d'),count=0,pairs=0;
for(let s=1;s<=6;s++)for(let mode of ['casual','normal','expert']){
 let x=H.run('rain',s-1,mode),g=x.g,entry=await draw(g);count++;
 for(let i=0;i<3000&&!g.done;i++){steer(g);g.update(.025);if(g.drops.some(d=>d.color>=0&&d.y>=350&&d.y<390&&(s<3||d.fork)))break}
 A.ok(!g.done);if(s>=3){A.ok(g.drops.some(d=>d.fork&&d.y>=350&&d.y<390));pairs++}let mid=await draw(g);count++;
 for(let i=0;i<3000&&!g.done;i++){steer(g);g.update(.025)}A.ok(x.result?.ok);let end=await draw(g);count++;if(s===6&&mode==='expert'){ctx.drawImage(entry,0,0);ctx.drawImage(mid,480,0);ctx.drawImage(end,960,0)}
}
A.equal(count,54);A.equal(pairs,12);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-rain-scenes.jpg',c.toBuffer('image/jpeg',91));console.log('PASS',count,'real canvas states including',pairs,'paired drops');
})().catch(e=>{console.error(e);process.exitCode=1});

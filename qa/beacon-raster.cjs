'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),H=require('../test-horizon.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
let cache=new Map();
async function asset(im){if(!cache.has(im.src))cache.set(im.src,await loadImage(path.resolve(__dirname,'../dist',im.src)));return cache.get(im.src)}
async function draw(g){if(g.scene.src)g.scene=await asset(g.scene);if(g.art.src)g.art=await asset(g.art);for(let k of Object.keys(g.sprites))if(g.sprites[k].src)g.sprites[k]=await asset(g.sprites[k]);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function pilot(g){let target=g.stamps.size?[...g.stamps].sort((a,b)=>Horizon.waterRoutes(g.w,g.walls,g.posNow).get(a).length-Horizon.waterRoutes(g.w,g.walls,g.posNow).get(b).length)[0]:g.pearls.size?(g.ordered?g.pearlOrder.find(n=>g.pearls.has(n)):[...g.pearls][0]):g.exit;
 if(g.posNow===target){if(g.stampReady)g.action('stamp');return}
 if(g.cooldown>0||g.stampTarget!==null)return;
 let d=Horizon.waterRoutes(g.w,g.walls,g.posNow).get(target)[0],next=Horizon.adjacent(g.posNow,d,g.w);if(!g.lit(next,g.time+.18)||g.lit(g.posNow)||g.shadow.has(next))g.action('d'+d)
}
(async()=>{let c=createCanvas(480*3,680),ctx=c.getContext('2d'),count=0,stamps=0;
for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){
 let x=H.run('beacon',stage-1,mode),g=x.g,entry=await draw(g);count++;
 for(let n=0;n<8000&&!g.done;n++){pilot(g);g.update(.025);if(stage>=3?g.stampTarget!==null&&g.stampTime>=.14:g.steps>=2)break}
 A.ok(!g.done);if(stage>=3){A.ok(g.stampTarget!==null&&g.stampTime>0);stamps++}
 let mid=await draw(g);count++;
 for(let n=0;n<8000&&!g.done;n++){pilot(g);g.update(.025)}A.ok(x.result?.ok);let end=await draw(g);count++;if(stage===6&&mode==='expert'){ctx.drawImage(entry,0,0);ctx.drawImage(mid,480,0);ctx.drawImage(end,960,0)}
}
A.equal(count,54);A.equal(stamps,12);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-beacon-scenes.jpg',c.toBuffer('image/jpeg',91));console.log('PASS',count,'real canvas states, including',stamps,'active stamp progress states');
})().catch(e=>{console.error(e);process.exitCode=1});

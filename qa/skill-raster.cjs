'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),F=require('../test-frontier.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const cache=new Map(),modes=['casual','normal','expert'];
async function read(f){if(!cache.has(f))cache.set(f,await loadImage(path.resolve(__dirname,'../dist',f)));return cache.get(f)}
const tap=(g,x,y)=>{g.pointer('down',x,y,1);g.pointer('up',x,y,1)};
async function draw(g){g.scene=await read(g.scene.src);g.art=await read(g.art.src);for(let k of Object.keys(g.sprites))g.sprites[k]=await read(g.sprites[k].src);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function first(g){let p=g.subjects.find(q=>q.kind===0);for(let i=0;i<1800&&!p.got;i++){tap(g,p.x,p.y);if(g.track===p.id&&g.focus>=.965&&g.ready(p)){g.action('shutter');break}g.update(.025)}A.ok(p.got);A.equal(g.portfolio.size,1)}
(async()=>{let c=createCanvas(480*3,680*2),ctx=c.getContext('2d'),count=0,late=0;
for(let [i,k] of ['crane','photo'].entries())for(let s=1;s<=6;s++)for(let mode of modes){
 let g=F.run(k,s-1,mode).game,isLate=k==='crane'?s>=3:s>=4;
 A.equal(g.scene.src,'scene-'+k+(isLate?(s>=5?'-skill-b':'-skill-a'):'')+'.webp');
 if(k==='crane'&&s>=3){g.action('brace');tap(g,g.socket()-(g.hook().x-g.center),130);g.action('drop');for(let t=0;t<250&&g.fall;t++)g.update(.025);A.equal(g.placed,1);if(g.brace<=0)g.action('brace')}
 if(k==='photo'&&s>=5)first(g);
 let img=await draw(g);if(s>=4&&mode==='expert')ctx.drawImage(img,(s-4)*480,i*680);
 count++;late+=Number(isLate)
}
for(let k of ['stabilizer','film','heavy-crate','camera']){let im=await read('sprite-skill-'+k+'.webp');A.equal(im.width,480);A.equal(im.height,480)}
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-skill-scenes.jpg',c.toBuffer('image/jpeg',91));A.equal(count,36);A.equal(late,21);console.log('PASS',count,'real action canvas renders;',late,'new scene selections; four functional sprites');
})().catch(e=>{console.error(e);process.exitCode=1});

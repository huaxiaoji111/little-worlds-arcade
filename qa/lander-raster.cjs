'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),H=require('../test-horizon.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const modes=['casual','normal','expert'],cache=new Map();
async function asset(im){if(!cache.has(im.src))cache.set(im.src,await loadImage(path.resolve(__dirname,'../dist',im.src)));return cache.get(im.src)}
async function draw(g){if(g.scene.src)g.scene=await asset(g.scene);if(g.art.src)g.art=await asset(g.art);for(let k of Object.keys(g.sprites))if(g.sprites[k].src)g.sprites[k]=await asset(g.sprites[k]);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function steer(g){let dx=g.padX-g.x,err=Math.max(-85,Math.min(85,dx*1.35))-g.vx,axis=Math.abs(dx)<5&&Math.abs(g.vx)<7?0:Math.abs(err)>7?Math.sign(err):0;g.key('ArrowLeft',axis<0);g.key('ArrowRight',axis>0);g.key('ArrowDown',axis===0)}
(async()=>{let c=createCanvas(480*3,680),ctx=c.getContext('2d'),count=0;
for(let s=1;s<=6;s++)for(let mode of modes){
 let x=H.run('lander',s-1,mode),g=x.g;g.action('assist');
 let entry=await draw(g);count++;
 for(let i=0;i<3000&&!g.done&&g.y<g.gateY-36;i++){steer(g);g.update(.025)}A.ok(!g.done);let approach=await draw(g);count++;
 for(let i=0;i<3000&&!g.done;i++){steer(g);g.update(.025)}A.ok(x.result?.ok);let landed=await draw(g);count++;
 if(s===6&&mode==='expert'){ctx.drawImage(entry,0,0);ctx.drawImage(approach,480,0);ctx.drawImage(landed,960,0)}
}
A.equal(count,54);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-lander-scenes.jpg',c.toBuffer('image/jpeg',91));console.log('PASS',count,'real canvas states, three modes and six chapters');
})().catch(e=>{console.error(e);process.exitCode=1});

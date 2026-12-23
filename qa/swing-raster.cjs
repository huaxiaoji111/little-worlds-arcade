'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),H=require('../test-horizon.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const cache=new Map();async function read(f){if(!cache.has(f))cache.set(f,await loadImage(path.resolve(__dirname,'../dist',f)));return cache.get(f)}
async function draw(g){let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
(async()=>{let c=createCanvas(480*3,680*2),ctx=c.getContext('2d'),count=0,scenes=new Set;
 for(let s=1;s<=6;s++)for(let mode of ['casual','normal','expert'])for(let kind of ['early','precise','late','flight']){
  let g=H.run('sling',s-1,mode).g,scene='scene-sling-swing-'+(s<3?'a':s<5?'b':s===5?'c':'d')+'.webp';A.equal(g.scene.src,scene);scenes.add(scene);g.scene=await read(g.scene.src);g.art=await read(g.art.src);for(let k of Object.keys(g.sprites))g.sprites[k]=await read(g.sprites[k].src);if(s>=5)g.action('route');let want=kind==='flight'?'precise':kind;for(let i=0;i<2000&&g.timingState!==want;i++)g.update(.005);A.equal(g.timingState,want);if(kind==='flight'){g.action('release');g.update(.19);A.ok(g.flight)}
  let tile=await draw(g);if(mode==='expert'&&s>=4&&['early','flight'].includes(kind))ctx.drawImage(tile,(s-4)*480,(kind==='early'?0:1)*680);count++
 }
 A.equal(count,72);A.equal(scenes.size,4);for(let k of ['hang','leap','silver-ring','gold-ring'])A.equal((await read('sprite-swing-'+k+'.webp')).width,480);
 fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-swing-scenes.jpg',c.toBuffer('image/jpeg',92));console.log('PASS',count,'actual canvas renders and four scene choices');
})().catch(e=>{console.error(e);process.exitCode=1});

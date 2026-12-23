'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=class{set src(s){this.requested=s}get src(){return this.requested}};
for(let f of ['catalog','progress','odyssey','quality-contracts','frontier-core','frontier-puzzles','frontier-strategy','frontier-action','constellation-puzzles','constellation-strategy','constellation-action','horizon-puzzles','horizon-strategy','horizon-action'])require('../dist/'+f);
const cache=new Map();async function read(f){if(!cache.has(f))cache.set(f,await loadImage(path.resolve(__dirname,'../dist',f)));return cache.get(f)}
const keys=['archery','shield','curl','lander','prism','post','mine','coral','cargo','lantern','echo'];
(async()=>{let count=0;const montage=createCanvas(480*4,680*3),out=montage.getContext('2d');
 for(let [i,k] of keys.entries()){
  let c=createCanvas(480,680),ctx=c.getContext('2d');
  for(let s=1;s<=6;s++)for(let mode of ['casual','normal','expert']){
   const g=new ArcadeNew[k]({difficulty:mode,scenario:ArcadeOdyssey.scenario(k,s),sfx(){},end(){},toast(){},tone(){}});
   const expected='scene-'+k+(k==='echo'&&s>=4?'-synergy':s>=3?'-mastery':'')+'.webp';A.equal(g.scene.src,expected);g.scene=await read(g.scene.src);g.art=await read(g.art.src);for(let a of Object.keys(g.sprites))g.sprites[a]=await read(g.sprites[a].src);
   for(let t=0;t<15;t++)g.update(.02);
   g.draw(ctx);A.ok(c.toBuffer('image/png').length>8000);
   if(s>=3)count++;if(s===6&&mode==='expert')out.drawImage(c,(i%4)*480,Math.floor(i/4)*680);
  }
 }
 let hall=await read('mastery-hall-crown.webp');A.ok(hall.width>500);let crop=hall.height*480/680;out.drawImage(hall,(hall.width-crop)/2,0,crop,hall.height,1440,1360,480,680);
 fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-crown-scenes.jpg',montage.toBuffer('image/jpeg',88));A.equal(count,132);console.log('PASS 132 actual new-scene chapter renders; 66 early-chapter scene checks; fifth hall loads');
})().catch(e=>{console.error(e);process.exitCode=1});

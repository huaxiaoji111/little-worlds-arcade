'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.localStorage={getItem(){return null},setItem(){}};
for(let k of ['core','action-new','strategy-new','puzzle-new','crystal-rework'])require('../dist/'+k);
async function assetImage(path){let im=await loadImage(path);if(!im.naturalWidth)Object.defineProperty(im,'naturalWidth',{value:im.width});if(!im.naturalHeight)Object.defineProperty(im,'naturalHeight',{value:im.height});if(!im.complete)Object.defineProperty(im,'complete',{value:true});return im}
const map={defense:'scene-defense-ward',pinball:'scene-pinball-orbit',camp:'scene-camp-aurora',crystal:'scene-crystal-atelier',rhythm:'scene-rhythm-sunset'};
(async()=>{let out='build-output/finish-raster',sheets=[],cache={},renders=0;fs.mkdirSync(out,{recursive:true});
for(let [k,theme] of Object.entries(map))for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){
 let g=new ArcadeNew[k]({scenario:{stage},difficulty,seed:1919,sfx(){},toast(){},tone(){},end(){}}),asset=stage>=3?theme:k;
 if(k==='crystal'||k==='rhythm'){if(stage>=3){g.art=cache[asset]||(cache[asset]=await assetImage('dist/'+asset+'.webp'))}}else{let im=cache[asset]||(cache[asset]=await assetImage('dist/'+asset+'.webp'));if(k==='camp')g.art=im;else g.img=im}
 if(stage>=3){
  if(k==='defense'){let p=g.map.pads[5];g.pointer('down',p.x,p.y);g.action('wave');g.energy=95;g.wardCast();g.tick(.4)}
  if(k==='pinball'){g.launch();Object.assign(g.balls[0],{x:256,y:520,vx:-30,vy:240});g.energy=80;g.focusShot()}
  if(k==='camp'){g.food=5;g.wood=4;g.prepareRation()}
  if(k==='crystal'){g.dust=3;g.action('tech');g.action('facet')}
  if(k==='rhythm'){g.startSong();let n=g.notes.find(n=>n.phrase===0);g.t=n.t-.32}
 }
 const c=createCanvas(480,680);g.draw(c.getContext('2d'));let b=c.toBuffer('image/png');A.ok(b.length>10000);renders++;
 if(stage===6&&difficulty==='expert'){fs.writeFileSync(out+'/'+k+'.png',b);sheets.push(c)}
}
let w=384,h=544,m=createCanvas(w*5,h),ctx=m.getContext('2d');sheets.forEach((s,i)=>ctx.drawImage(s,w*i,0,w,h));fs.writeFileSync('build-output/LittleWorlds-16.0-finish-levels.jpg',m.toBuffer('image/jpeg',88));A.equal(renders,90);console.log('PASS',renders,'actual canvas renders across 5 games, 6 chapters, 3 difficulties');
})().catch(e=>{console.error(e);process.exitCode=1});

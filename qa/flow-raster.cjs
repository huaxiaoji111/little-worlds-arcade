'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
require('../dist/new-puzzle.js');require('../dist/nova-cards-shop.js');require('../dist/nova-rogue-craft.js');
(async()=>{
 const out='build-output/flow-raster';fs.mkdirSync(out,{recursive:true});const sheets=[],cache={};let renders=0;
 for(const k of ['tactics','gardenlife','cards'])for(let stage=1;stage<=6;stage++)for(const difficulty of ['casual','normal','expert']){
  const g=new ArcadeNew[k]({difficulty,scenario:{stage,goal:1},sfx(){},toast(){},end(){}});
  const asset=k==='tactics'&&stage>=3?'scene-tactics-bridge':k==='gardenlife'&&stage>=5?'scene-gardenlife-orchard':k==='gardenlife'&&stage>=3?'scene-gardenlife-greenhouse':k==='cards'&&stage>=3?'scene-cards-library':k;
  const img=cache[asset]||(cache[asset]=await loadImage('dist/'+asset+'.webp'));
  A.ok(img.width>0&&img.height>0);
  if(k==='gardenlife'){g.image=img;g.pick(g.level.open[0]);g.cell(0);g.action('water');g.cell(0)}else{g.bg=img;if(k==='tactics'&&stage>=3)g.action('guard');if(k==='cards'&&stage>=3){g.key('1',true);g.action('reserve')}}
  const c=createCanvas(480,680);g.draw(c.getContext('2d'));const buffer=c.toBuffer('image/png');A.ok(buffer.length>10000);renders++;
  if(difficulty==='expert'&&(stage===3||stage===6)){fs.writeFileSync(out+'/'+k+'-'+stage+'.png',buffer);sheets.push(c)}
 }
 const w=432,h=612,m=createCanvas(w*3,h*2);let c=m.getContext('2d');c.fillStyle='#121b2c';c.fillRect(0,0,w*3,h*2);
 for(let i=0;i<sheets.length;i++)c.drawImage(sheets[i],Math.floor(i/2)*w,(i%2)*h,w,h);
 fs.writeFileSync('build-output/LittleWorlds-16.0-flow-levels.jpg',m.toBuffer('image/jpeg',88));
 A.equal(renders,54);console.log('PASS',renders,'actual canvas renders including new runtime art and new strategy states');
})().catch(e=>{console.error(e);process.exitCode=1});

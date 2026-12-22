'use strict';
// Actual image-backed render audit for every new campaign/difficulty and free chapter picker.
// Optional dependency: @napi-rs/canvas
const fs=require('fs'),path=require('path'),A=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=Image;
for(const f of ['catalog','progress','odyssey','frontier-core','constellation-puzzles','constellation-strategy','constellation-action'])require('../dist/'+f+'.js');
const output=process.argv[2]||'build-output/constellation-raster';fs.mkdirSync(output,{recursive:true});
const cache=new Map();async function read(k){if(!cache.has(k))cache.set(k,await loadImage(path.join(__dirname,'../dist',k+'.webp')));return cache.get(k)}
async function loadArt(game,k){game.art=await read(k);game.scene=await read('scene-'+k);for(let id of Object.keys(game.sprites))game.sprites[id]=await read('sprite-'+id);A.ok(game.art.naturalWidth>0&&game.scene.naturalWidth>0)}
function capture(canvas,filename){const buf=canvas.toBuffer('image/png');A.ok(buf.length>8000,'actual image should not be blank');if(filename)fs.writeFileSync(path.join(output,filename+'.png'),buf)}
const api={difficulty:'normal',scenario:null,end(){},sfx(){},tone(){},toast(){}};
(async()=>{let count=0;for(const k of Object.keys(ConstellationSpec)){let c=createCanvas(480,680),ctx=c.getContext('2d'),game=new ArcadeNew[k](api);await loadArt(game,k);game.draw(ctx);capture(c,k+'-picker');count++;game.action('begin');game.draw(ctx);capture(c,k);count++;
 for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){game=new ArcadeNew[k]({...api,difficulty:mode,scenario:ArcadeOdyssey.scenario(k,stage)});await loadArt(game,k);
  if(k==='constella')game.pointer('down',game.points[game.odd[0]??game.nodes[0]].x,game.points[game.odd[0]??game.nodes[0]].y,1);
  if(k==='lantern')game.pointer('down',game.pos(0).x,game.pos(0).y,1);
  if(k==='cargo')game.key(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'][game.solution[0]],true);
  if(k==='aqueduct')game.action('p0');if(k==='market')game.action('buy');
  if(k==='archery'){let p=game.targetAt(game.time+1);game.pointer('down',p.x,p.y,1);game.action('fire')}
  if(k==='curl'){game.pointer('down',game.target.x,game.target.y,1);game.action('launch');game.action('sweep')}
  for(let j=0;j<(k==='shield'?28:k==='echo'?26:10);j++)game.update(.04);
  game.draw(ctx);capture(c,stage===6&&mode==='expert'?k+'-expert':null);count++;
 }
 console.log(k,'20 images verified')
}
A.equal(count,240);console.log('PASS '+count+' actual image-backed canvas renders, 216 campaign modes + 24 free picker/active screens');})().catch(e=>{console.error(e);process.exitCode=1});

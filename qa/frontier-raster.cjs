'use strict';
// Optional actual image-backed Canvas rendering, independent of browser UI.
// npm install --no-save @napi-rs/canvas
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const output=process.argv[2]||'build-output/raster-qa';fs.mkdirSync(output,{recursive:true});
global.window=global;global.Image=Image;
for(const file of ['catalog','progress','odyssey','frontier-core','frontier-puzzles','frontier-strategy','frontier-action'])require('../dist/'+file+'.js');
async function loadArt(game,key){
 const read=k=>loadImage(path.join(__dirname,'../dist',k+'.webp'));
 game.art=await read(key);game.scene=await read('scene-'+key);
 for(const id of Object.keys(game.sprites))game.sprites[id]=await read('sprite-'+id);
 assert.ok(game.art.naturalWidth>0&&game.scene.naturalWidth>0);
}
(async()=>{for(const key of Object.keys(FrontierSpec)){
 let api={difficulty:'normal',scenario:null,end(){},sfx(){},toast(){}},game=new ArcadeNew[key](api),canvas=createCanvas(480,680);
 await loadArt(game,key);
 game.draw(canvas.getContext('2d'));fs.writeFileSync(path.join(output,key+'-picker.png'),canvas.toBuffer('image/png'));
 game.action('begin');game.messageTime=0;game.draw(canvas.getContext('2d'));fs.writeFileSync(path.join(output,key+'.png'),canvas.toBuffer('image/png'));
 for(let stage=1;stage<=6;stage++){
   game=new ArcadeNew[key]({...api,scenario:ArcadeOdyssey.scenario(key,stage)});
   await loadArt(game,key);game.update(.05);game.draw(canvas.getContext('2d'));assert.ok(canvas.toBuffer('image/png').length>5000);if(stage===6)fs.writeFileSync(path.join(output,key+'-final.png'),canvas.toBuffer('image/png'))
 }
}
console.log('PASS real Canvas raster renders of 10 pickers, 10 active games and all 60 stages');})().catch(e=>{console.error(e);process.exitCode=1});

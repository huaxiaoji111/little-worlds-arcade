'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=Image;
for(const f of ['catalog','progress','odyssey','frontier-core','horizon-puzzles','horizon-strategy','horizon-action'])require('../dist/'+f+'.js');
const dir=process.argv[2]||'build-output/horizon-raster';fs.mkdirSync(dir,{recursive:true});
const cache=new Map();async function art(k){if(!cache.has(k))cache.set(k,await loadImage(path.join(__dirname,'../dist',k+'.webp')));return cache.get(k)}
async function hydrate(g,k){g.art=await art(k);g.scene=await art('scene-'+k);for(let id of Object.keys(g.sprites))g.sprites[id]=await art('sprite-'+id);A.ok(g.art.naturalWidth>0&&g.scene.naturalWidth>0);for(let id in g.sprites)A.ok(g.sprites[id].naturalWidth>0);}
const api={difficulty:'normal',scenario:null,sfx(){},tone(){},toast(){},end(){}};
function capture(canvas,filename){let b=canvas.toBuffer('image/png');A.ok(b.length>20000,'expected image-backed rendering');if(filename)fs.writeFileSync(path.join(dir,filename+'.png'),b)}
function sample(g,k){if(k==='bridges')g.action('flip');if(k==='sudoku')g.action('hint');if(k==='slide')g.action('d'+g.solution[0]);if(k==='maze')g.action('d'+g.solution[0]);if(k==='balance')g.pointer('down',g.slotPos(0).x,g.slotPos(0).y,1);if(k==='gridpower')g.action('toggle');if(k==='convoy')g.action('p0');if(k==='observatory'){let j=g.events.findIndex((_,j)=>g.visible(j));if(j>=0){while(g.sel!==j)g.action('next');g.action('observe')}}if(k==='habitat'){let p=g.solution.findIndex(v=>v>=0);g.action('a'+g.solution[p]);g.pointer('down',g.pos(p).x,g.pos(p).y,1)}if(k==='lander')g.key(' ',true);if(k==='beacon')g.action('d2');for(let i=0;i<k.length*3+(k==='rain'?30:0);i++)g.update(.04);if(k==='lander')g.key(' ',false)}
(async()=>{let count=0;for(let k of Object.keys(HorizonSpec)){let c=createCanvas(480,680),ctx=c.getContext('2d'),g=new ArcadeNew[k](api);await hydrate(g,k);g.draw(ctx);capture(c,k+'-picker');count++;g.action('begin');sample(g,k);g.draw(ctx);capture(c,k+'-active');count++;
 for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){g=new ArcadeNew[k]({...api,difficulty,scenario:ArcadeOdyssey.scenario(k,stage)});await hydrate(g,k);sample(g,k);g.draw(ctx);capture(c,stage===6&&difficulty==='expert'?k+'-expert':null);count++}console.log(k,'20 actual renders verified')}
 A.equal(count,260);console.log('PASS '+count+' actual art-backed Canvas renders (234 campaign and 26 free mode screens)');
})().catch(e=>{console.error(e);process.exitCode=1})

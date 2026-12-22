'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
const {build,tap,cell,tick}=require('../test-master.cjs');
global.Image=Image;
const dir=process.argv[2]||'build-output/master-raster';fs.mkdirSync(dir,{recursive:true});
const cache=new Map();async function art(k){if(!cache.has(k))cache.set(k,await loadImage(path.join(__dirname,'../dist',k+'.webp')));return cache.get(k)}
async function hydrate(g,k){g.art=await art(k);g.scene=await art('elite-'+k);for(let id of Object.keys(g.sprites))g.sprites[id]=await art('sprite-'+id);A.ok(g.scene.naturalWidth>0);for(let id in g.sprites)A.ok(g.sprites[id].naturalWidth>0)}
(async()=>{let count=0;for(let k of ArcadeMaster.KEYS){for(let i=1;i<=4;i++){let {g}=build(k,i),c=createCanvas(480,680);await hydrate(g,k);g.draw(c.getContext('2d'));let b=c.toBuffer('image/png');A.ok(b.length>24000);fs.writeFileSync(path.join(dir,k+'-'+i+'.png'),b);count++;
 if(k==='luminaries')cell(g,g.solution[0]);if(k==='crystalpath')cell(g,g.solution[1]);if(k==='inksum')cell(g,g.solution.findIndex((v,j)=>v!==g.board[j]));if(k==='mirrorloom'){cell(g,g.solution[0][0]);g.action('cw')}
 if(k==='parcels'){let [a,b,n]=g.witness[0];if(n===2)g.action('lift');tap(g,25+(a+.5)*430/g.n,330);tap(g,25+(b+.5)*430/g.n,330)}
 if(k==='tideforge')g.action('machine0');if(k==='orchard')g.action('rotate');if(k==='banquet')tap(g,80,443);if(k==='cometcourier')g.key(' ',true);if(k==='moonstone')g.action('plus');if(k==='leafglider')tap(g,210,390);if(k==='sparkfest')tick(g,g.cycle/2);tick(g,.34);
 g.draw(c.getContext('2d'));b=c.toBuffer('image/png');A.ok(b.length>24000);if(i===4)fs.writeFileSync(path.join(dir,k+'-active.png'),b);count++
 }console.log('PASS art-backed render',k)}A.equal(count,96);console.log('PASS 96 actual art-backed master renders: 48 initial and 48 after interaction')})().catch(e=>{console.error(e);process.exitCode=1});

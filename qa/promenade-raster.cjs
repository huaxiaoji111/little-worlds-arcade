'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=Image;
for(const f of ['catalog','progress','odyssey','frontier-core','dream-core','promenade-puzzles','promenade-strategy','promenade-action'])require('../dist/'+f+'.js');
const dir=process.argv[2]||'build-output/promenade-raster';fs.mkdirSync(dir,{recursive:true});
const cache=new Map();async function art(k){if(!cache.has(k))cache.set(k,await loadImage(path.join(__dirname,'../dist',k+'.webp')));return cache.get(k)}
async function hydrate(g,k){g.art=await art(k);g.scene=await art('scene-'+k);for(let id of Object.keys(g.sprites))g.sprites[id]=await art('sprite-'+id);A.ok(g.art.naturalWidth>0&&g.scene.naturalWidth>0);for(let id in g.sprites)A.ok(g.sprites[id].naturalWidth>0);}
const api={difficulty:'normal',scenario:null,sfx(){},tone(){},toast(){},end(){}};
function capture(canvas,filename){let b=canvas.toBuffer('image/png');A.ok(b.length>20000,'expected image-backed rendering');if(filename)fs.writeFileSync(path.join(dir,filename+'.png'),b)}
function sample(g,k){let p=Dream.pos,tap=(x,y)=>{g.pointer('down',x,y,1);g.pointer('up',x,y,1)},cell=n=>{let q=p(g.grid,n);tap(q.x,q.y)};
 if(k==='luminaries')cell(g.solution[0]);if(k==='crystalpath')cell(g.solution[1]);if(k==='inksum')cell(g.solution.indexOf(1));if(k==='mirrorloom'){cell(g.solution[0][0]);g.action(g.solution[0][1]===1?'cw':'ccw')}if(k==='parcels'){let [a,b]=g.scramble[0];tap(28+(a+.5)*424/g.n,300);tap(28+(b+.5)*424/g.n,300)}if(k==='tideforge')g.use(0);if(k==='orchard'){let q=g.pieces[0];while(PromenadeStrategy.shapeKey(q.shape)!==PromenadeStrategy.shapeKey(q.sol))g.action('rotate');cell(q.anchor)}if(k==='banquet'){let j=g.guests[0].solution;tap(28+(j%4+.5)*106,444+Math.floor(j/4)*75+35);tap(80,196)}if(k==='cometcourier')g.key(' ',true);if(k==='moonstone'){let a=g.solution;g.pointer('down',240,523,1);g.pointer('move',240+Math.cos(a.angle)*a.power,523+Math.sin(a.angle)*a.power,1);g.pointer('up',240+Math.cos(a.angle)*a.power,523+Math.sin(a.angle)*a.power,1)}if(k==='leafglider')tap(240+g.targetAngle*170,570);if(k==='sparkfest'){for(let i=0;i<Math.floor(g.cycle/2/.035);i++)g.update(.035);tap(g.orbs[0].x,g.orbs[0].y)}
 for(let i=0;i<15;i++)g.update(.035)}

(async()=>{let count=0;for(let k of Object.keys(PromenadeSpec)){let c=createCanvas(480,680),ctx=c.getContext('2d'),g=new ArcadeNew[k](api);await hydrate(g,k);g.draw(ctx);capture(c,k+'-picker');count++;g.action('begin');sample(g,k);g.draw(ctx);capture(c,k+'-active');count++;
 for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){g=new ArcadeNew[k]({...api,difficulty,scenario:ArcadeOdyssey.scenario(k,stage)});await hydrate(g,k);sample(g,k);g.draw(ctx);capture(c,stage===6&&difficulty==='expert'?k+'-expert':null);count++}console.log(k,'20 actual renders verified')}
 A.equal(count,240);console.log('PASS '+count+' actual art-backed Canvas renders (216 campaign and 24 free mode screens)');
})().catch(e=>{console.error(e);process.exitCode=1})

'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts,loadImage}=require('@napi-rs/canvas');
for(const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=Image;
for(const f of ['catalog','progress','odyssey','frontier-core','dream-core','dream-puzzles','dream-strategy','dream-action'])require('../dist/'+f+'.js');
const dir=process.argv[2]||'build-output/dream-raster';fs.mkdirSync(dir,{recursive:true});
const cache=new Map();async function art(k){if(!cache.has(k))cache.set(k,await loadImage(path.join(__dirname,'../dist',k+'.webp')));return cache.get(k)}
async function hydrate(g,k){g.art=await art(k);g.scene=await art('scene-'+k);for(let id of Object.keys(g.sprites))g.sprites[id]=await art('sprite-'+id);A.ok(g.art.naturalWidth>0&&g.scene.naturalWidth>0);for(let id in g.sprites)A.ok(g.sprites[id].naturalWidth>0);}
const api={difficulty:'normal',scenario:null,sfx(){},tone(){},toast(){},end(){}};
function capture(canvas,filename){let b=canvas.toBuffer('image/png');A.ok(b.length>20000,'expected image-backed rendering');if(filename)fs.writeFileSync(path.join(dir,filename+'.png'),b)}
function sample(g,k){let p=Dream.pos;if(k==='nonogram'){let j=g.solution.findIndex(v=>v===1);g.action('fill');let q=p(g.grid,j);g.pointer('down',q.x,q.y,1);g.pointer('up',q.x,q.y,1)}if(k==='domino'){let [a,b]=g.solution[0];for(let n of [a,b]){let q=p(g.grid,n);g.pointer('down',q.x,q.y,1)}}if(k==='flood')g.action('c'+g.solution[0]);if(k==='crown'){let j=g.solution.find(n=>!g.fixed.includes(n)),q=p(g.grid,j);g.pointer('down',q.x,q.y,1)}if(k==='rotation'){g.action('crop'+g.plan[0][0]);g.pointer('down',28+.5*424/g.n,365,1)}if(k==='auction'){if(g.solution.includes(0))g.action('buy');else g.action('pass')}if(k==='clockwork'){let q=g.jobs[0];g.pointer('down',72+(q.start+.5)*380/g.h,220+q.m*64+25,1)}if(k==='dockyard')g.pointer('down',30+(g.cargo[0].ship+.5)*420/g.m,240,1);if(k==='thread')g.action('right');if(k==='orbitfall')g.action('lane'+g.gem.lane);if(k==='windrace'){let q=g.goalPoint;g.pointer('down',q.x,q.y,1)}if(k==='rescue'){g.pointer('down',g.buddy.x,270,1);g.action('rope')}for(let i=0;i<15;i++)g.update(.035)}
(async()=>{let count=0;for(let k of Object.keys(DreamSpec)){let c=createCanvas(480,680),ctx=c.getContext('2d'),g=new ArcadeNew[k](api);await hydrate(g,k);g.draw(ctx);capture(c,k+'-picker');count++;g.action('begin');sample(g,k);g.draw(ctx);capture(c,k+'-active');count++;
 for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){g=new ArcadeNew[k]({...api,difficulty,scenario:ArcadeOdyssey.scenario(k,stage)});await hydrate(g,k);sample(g,k);g.draw(ctx);capture(c,stage===6&&difficulty==='expert'?k+'-expert':null);count++}console.log(k,'20 actual renders verified')}
 A.equal(count,240);console.log('PASS '+count+' actual art-backed Canvas renders (216 campaign and 24 free mode screens)');
})().catch(e=>{console.error(e);process.exitCode=1})

'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.document={getElementById(){return null}};
for(let k of ['core','games','new-worlds','nova-ocean','nova-arcade','strategy-new'])require('../dist/'+k);
const map={jump:'jump-aerial',sail:'sail-coast',air:'air-skyport',orbit:'orbit-nebula',forge:'forge-molten',reef:'reef-depth',train:'train-neon',bakery:'bakery-moon'};
const tick=(g,t)=>{for(let i=0;i<Math.ceil(t*60);i++)g.update(1/60)};
(async()=>{const out='build-output/momentum-raster',sheets=[],cache={};fs.mkdirSync(out,{recursive:true});let renders=0;
for(let [k,theme] of Object.entries(map))for(let stage=1;stage<=6;stage++)for(let difficulty of ['casual','normal','expert']){
 const Klass=k==='reef'?ArcadeGames.Reef:k==='train'?ArcadeGames.Train:ArcadeNew[k],g=new Klass({scenario:{stage},difficulty,sfx(){},toast(){},end(){}});
 const asset=stage>=3?'scene-'+theme:k;const img=cache[asset]||(cache[asset]=await loadImage('dist/'+asset+'.webp'));A.ok(img.width>0&&img.height>0);
 if(k==='bakery')g.art=img;else g.bg=img;
 if(stage>=3){
  if(k==='jump'){g.jump();while(g.player.vy<0)tick(g,1/60);g.action('glide')}
  if(k==='sail'){g.action('pivot');tick(g,.2)}
  if(k==='air'){g.spawn();g.selected=g.planes[0].id;g.action('queue')}
  if(k==='orbit'){let m=g.planets[0];g.ship.x=m.x+m.r+42;g.ship.y=m.y;g.ship.vy=30;g.sling()}
  if(k==='forge'){g.serve=0;g.pl.x=240;g.pl.y=490;g.puck.x=240;g.puck.y=455;g.action('bank')}
  if(k==='reef'){g.player.x=g.player.tx=240;g.player.y=g.player.ty=300;g.oxygen=g.maxOxygen-12;g.action('cache')}
  if(k==='train'){g.action('brake');tick(g,.2)}
  if(k==='bakery'){for(let x of g.orders[0].recipe.ing)g.select(x);g.prepareProof()}
 }
 const c=createCanvas(480,680);g.draw(c.getContext('2d'));let b=c.toBuffer('image/png');A.ok(b.length>10000);renders++;
 if(stage===6&&difficulty==='expert'){fs.writeFileSync(out+'/'+k+'.png',b);sheets.push(c)}
}
const w=384,h=544,m=createCanvas(w*4,h*2),c=m.getContext('2d');for(let i=0;i<sheets.length;i++)c.drawImage(sheets[i],i%4*w,Math.floor(i/4)*h,w,h);
fs.writeFileSync('build-output/LittleWorlds-16.0-momentum-levels.jpg',m.toBuffer('image/jpeg',88));A.equal(renders,144);console.log('PASS',renders,'actual canvas renders including eight new theme assets and mechanics');
})().catch(e=>{console.error(e);process.exitCode=1});

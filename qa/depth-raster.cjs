'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const {solvePublic,accusePointer}=require('./detective-witness-audit.cjs'),{solveRoute}=require('./rail-duty-audit.cjs');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
require('../dist/new-puzzle.js');require('../dist/nova-logic-builder.js');
const out='build-output/depth-raster';fs.mkdirSync(out,{recursive:true});
const cache=new Map();
async function art(name){if(!cache.has(name))cache.set(name,await loadImage(path.join(__dirname,'../dist',name+'.webp')));let a=cache.get(name);A.ok(a.width>0&&a.height>0);return a}
function sample(g,k,stage){
 if(k==='detective'){let q=solvePublic(g);for(let i=0;i<Math.min(3,g.n);i++)g.pick(i,q.s[i]);if(q.falseIds.length)accusePointer(g,q.falseIds[0])}
 if(k==='mosaic'){let n=0;for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++)if(g.puzzle.solution[y][x]&&n++<16)g.pick(y,x)}
 if(k==='rail'){g.dispatch();let t=g.trains[0],p=solveRoute(g.edges,t,g.spec.cols-1);for(let j=0;j<g.spec.cols-2;j++){let a=g.active[0];if(a.pending)break;g.setSwitch(a.col,a.lane,p[a.col+1]);A.ok(g.tick());if(j>=1&&stage<5)break}}
}
(async()=>{let frames=0,selected=new Map();for(let k of ['detective','mosaic','rail'])for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){
 let g=new ArcadeNew[k]({scenario:{stage},difficulty:mode,sfx(){},toast(){},end(){}}),name=k==='detective'&&stage>=3?(stage===4?'scene-detective-rail':'scene-detective-gallery'):k==='mosaic'&&stage>=3?(stage>=5?'scene-mosaic-cathedral':'scene-mosaic-workshop'):k;g.bg=await art(name);sample(g,k,stage);
 let c=createCanvas(480,680);g.draw(c.getContext('2d'));let pix=c.toBuffer('image/png');A.ok(pix.length>20000);frames++;
 if(mode==='normal'&&[3,6].includes(stage)){let fp=path.join(out,k+'-'+stage+'.png');fs.writeFileSync(fp,pix);selected.set(k+':'+stage,c)}
 }
 A.equal(frames,54);let c=createCanvas(480*3,680*2),ctx=c.getContext('2d');for(let [i,k] of ['detective','mosaic','rail'].entries())for(let [j,s] of [3,6].entries())ctx.drawImage(selected.get(k+':'+s),i*480,j*680);
 fs.writeFileSync('build-output/LittleWorlds-16.0-depth-levels.jpg',c.toBuffer('image/jpeg',88));console.log('PASS',frames,'actual art-backed late/early canvas renders; montage written');
})().catch(e=>{console.error(e);process.exitCode=1});

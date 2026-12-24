'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),D=require('../test-dream.cjs');
for(let f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'])if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'Noto Sans CJK SC');
let cache=new Map();async function asset(im){if(!cache.has(im.src))cache.set(im.src,await loadImage(path.resolve(__dirname,'../dist',im.src)));return cache.get(im.src)}
async function draw(g){if(g.scene?.src)g.scene=await asset(g.scene);if(g.art?.src)g.art=await asset(g.art);for(let k of Object.keys(g.sprites))if(g.sprites[k].src)g.sprites[k]=await asset(g.sprites[k]);let c=createCanvas(480,680);g.draw(c.getContext('2d'));A.ok(c.toBuffer('image/png').length>9000);return c}
function tap(g,n){let p=Dream.pos(g.grid,n);g.pointer('down',p.x,p.y,2);g.pointer('up',p.x,p.y,2)}
(async()=>{let c=createCanvas(480*3,680),ctx=c.getContext('2d'),count=0,notes=0,contradictions=0;
for(let stage=1;stage<=6;stage++)for(let mode of ['casual','normal','expert']){
 let x=D.build('nonogram',stage,mode),g=x.g,entry=await draw(g);count++;let i=g.board.findIndex(v=>!v);g.action('note');tap(g,i);g.inspectLine(0,Math.floor(i/g.n));A.ok(g.notes.has(i));notes++;let mid=await draw(g);count++;
 // Fill one publicly impossible whole row as a temporary render test,
 // not a valid route or player outcome.
 let row=g.rows.findIndex(q=>q.length!==1||q[0]!==g.n),saved=g.board.slice();A.ok(row>=0);for(let j=0;j<g.n;j++)g.board[row*g.n+j]=1;
 g.inspect={axis:0,index:row};A.equal(g.lineAnalysis(0,row).count,0);let conflict=await draw(g);contradictions++;count++;g.board=saved;g.inspect=null;
 D.solve(x);if(stage===6&&mode==='expert'){ctx.drawImage(entry,0,0);ctx.drawImage(mid,480,0);ctx.drawImage(conflict,960,0)}
}
A.equal(count,54);A.equal(notes,18);A.equal(contradictions,18);fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/LittleWorlds-16.0-nonogram-scenes.jpg',c.toBuffer('image/jpeg',91));console.log('PASS',count,'real canvas states, including',notes,'notes and',contradictions,'contradictory line inspections');
})().catch(e=>{console.error(e);process.exitCode=1});

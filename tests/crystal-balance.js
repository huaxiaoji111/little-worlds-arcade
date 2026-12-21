'use strict';
global.window=global;require('../dist/crystal-rework.js');
const assert=require('assert');
const C=global.ArcadeNew.crystal;
function build(stage=1,difficulty='normal',seed=1){return new C({difficulty,seed,scenario:{stage},toast(){},sfx(){},end(...a){this.result=a}})}
const empties=g=>g.board.flatMap((v,i)=>v===0?[i]:[]);
function quality(g,b,craft,rocks){
  const seen=new Set();let q=0;
  for(let i=0;i<b.length;i++){if(b[i]>0&&!seen.has(i)){const group=g.group(i,b);for(const k of group)seen.add(k);let frontier=new Set();for(let k of group)for(let n of g.neighbors(k))if(b[n]===0)frontier.add(n);
    if(group.length>=2)q+=14+Math.min(3,frontier.size)*4+b[i]*2;
    q+=Math.min(3,frontier.size)*1.7;
    if(frontier.size===0&&b[i]===1)q-=11;
    if(b[i]===g.contractTier&&craft[i])q+=g.orders<g.rules.orders?45:20;
  }else if(b[i]<0)q-=4+rocks[i]*2;
  }
  q+=b.filter(v=>v===0).length*12;q+=b.filter(v=>v>0).reduce((n,v)=>n+v*.6,0);return q;
}
function planned(g){
  // Pure landing evaluation: immediate merges, connected clusters, open space and order needs.
  const old=quality(g,g.board,g.crafted,g.rocks),moves=empties(g).map(i=>{
    let a=g.resolve(i,g.queue[0]);let value=a.score*.18+quality(g,a.board,a.crafted,a.rocks)-old+a.dust*4+a.energy*.12+a.chain*8+(a.maxTier>g.craftedMaxTier&&a.chain?30:0);
    return [i,value,a];
  }).sort((a,b)=>b[1]-a[1]);
  if(!moves.length)return -1;
  // Two-ply peek using the queued next gem, preserving real board/state.
  const board=g.board,crafted=g.crafted,rocks=g.rocks;
  for(const m of moves.slice(0,7)){
    const a=m[2];g.board=a.board;g.crafted=a.crafted;g.rocks=a.rocks;
    let candidates=empties(g),origin=quality(g,a.board,a.crafted,a.rocks),v=-Infinity;
    for(const i of candidates){let b=g.resolve(i,g.queue[1]);v=Math.max(v,b.score*.18+quality(g,b.board,b.crafted,b.rocks)-origin+b.dust*4+b.energy*.12+b.chain*8+(b.maxTier>g.craftedMaxTier&&b.chain?25:0))}
    m[1]+=Math.max(-100,v)*.65;
  }
  g.board=board;g.crafted=crafted;g.rocks=rocks;
  return moves.sort((a,b)=>b[1]-a[1])[0][0];
}
function simulate(stage,dif,seed,plan,stopAtClear=false,n=200){
  const g=build(stage,dif,seed);let rr=(seed*123456789+39137)>>>0;
  function rnd(n){rr^=rr<<13;rr^=rr>>>17;rr^=rr<<5;return (rr>>>0)%n}
  let ops=0,qualifiedAt=null,scoreAt=null;
  while(ops<n&&!g.ended){
    ops++;
    let empty=empties(g);
    if(g.canDeliver()){g.action('order')}
    else if(g.rescueTech()&&g.tools.hammer===0&&(empty.length<=2||!empty.length)){g.buyTech(2)}
    else if(g.canResonateFree()&&empty.length<=2){g.action('resonate');let choices=Array.from({length:g.n},(_,i)=>i*g.n).map(i=>[i,g.board.filter((v,k)=>Math.floor(k/g.n)===Math.floor(i/g.n)&&(v===1||v===2||v===-1)).length]);let c=plan?choices.sort((a,b)=>b[1]-a[1])[0][0]:choices[rnd(choices.length)][0];g.use(c)}
    else if(empty.length)g.use(plan?planned(g):empty[rnd(empty.length)]);
    else if(g.tools.hammer){g.action('hammer');let choices=g.board.flatMap((v,i)=>v!==0?[i]:[]);let c=plan?choices.sort((a,b)=>(g.board[a]===-1?0:g.board[a])-(g.board[b]===-1?0:g.board[b]))[0]:choices[rnd(choices.length)];g.use(c)}
    else if(g.tools.undo&&g.snapshot){g.action('undo')}
    else {for(let i=0;i<32;i++)g.update(.1);break}
    if(g.campaignReady()&&qualifiedAt===null){qualifiedAt=ops;scoreAt=g.score;if(stopAtClear)break}
  }
  return {score:g.score,qualified:qualifiedAt!==null,qualifiedAt,scoreAt,alive:!g.ended&&ops>=n,ops,turns:g.turns,merges:g.merges,tier:g.craftedMaxTier,orders:g.orders}
}
function median(a){a=a.filter(x=>x!==null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:null}
function regression(){
 let g=build();assert(!g.canDeliver());g.action('order');g.action('order');assert.equal(g.score,0);assert.equal(g.turns,0);assert(!g.campaignReady());g.finish();assert.equal(g.api.result[4].campaignQualified,false);
 g=build();g.board.fill(0);g.crafted.fill(false);g.board[1]=1;g.board[2]=1;g.board[24]=5;g.maxTier=5;g.craftedMaxTier=5;g.queue[0]=1;g.use(0);assert(g.banner.includes('萤晶 Lv.2'),g.banner);
 g=build();g.board.fill(1);g.tools={swap:0,hammer:0,undo:0};g.snapshot=null;g.dust=5;g.energy=0;g.advance();assert(g.canSave());for(let i=0;i<42;i++)g.update(.1);assert(!g.ended);g.buyTech(2);assert.equal(g.tools.hammer,1);g.action('hammer');g.use(0);assert.equal(g.board[0],0);
 g=build();g.board.fill(1);g.tools={swap:0,hammer:0,undo:0};g.snapshot=null;g.dust=0;g.energy=0;g.advance();for(let i=0;i<32;i++)g.update(.1);assert(g.ended);
 g=build();let i=empties(g)[0],now=()=>JSON.stringify([g.board,g.crafted,g.queue,g.bag,g.rng,g.score,g.dust,g.energy,g.turns,g.orders,g.merges]);let before=now();g.use(i);let after=now();g.action('undo');assert.equal(now(),before);g.use(i);assert.equal(now(),after);
 g=build();let p=empties(g).find(i=>g.resolve(i,g.queue[0]).chain>0);let pos=g.pos(p);g.pointer('down',...pos);assert.strictEqual(g.turns,0);assert(g.preview&&g.preview.chain>0);let predicted=JSON.stringify(g.preview.board),gain=g.preview.score;g.pointer('down',...pos);assert.strictEqual(g.turns,1);assert.equal(JSON.stringify(g.board),predicted);assert.equal(g.score,gain);

 g=build(5,'normal',41);g.turns=6;let storm=empties(g)[0],original=JSON.stringify([g.board,g.rng,g.bag,g.queue]);g.previewAt(storm);assert(g.preview.storm>=0);let frozen=g.preview.storm;assert.equal(JSON.stringify([g.board,g.rng,g.bag,g.queue]),original);g.confirm();assert.equal(g.board[frozen],-1);assert.equal(g.storms,1);g.action('undo');assert.equal(JSON.stringify([g.board,g.rng,g.bag,g.queue]),original);g.previewAt(storm);assert.equal(g.preview.storm,frozen);
 let cache={};global.localStorage={getItem:k=>cache[k]||null,setItem:(k,v)=>cache[k]=v};g=build();g.finish();assert(cache['odyssey-crystal-balanced-campaign-records-v1']);assert(!cache['odyssey-crystal-balanced-records-v1']);delete global.localStorage;
 const ctx=new Proxy({}, {get:(o,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>true});g.draw(ctx);g.action('tech');g.draw(ctx);new C({toast(){},sfx(){},end(){}}).draw(ctx);
 console.log('Regression passed: seed delivery, actual banner, full-board rescue upgrade, true game over, RNG+bag undo, tap preview, exact placement, deterministic storm forecast+undo, isolated campaign records, canvas smoke.');
}
if(require.main===module){
 regression();let count=Number(process.argv[2]||10),max=Number(process.argv[3]||200);
 for(let stage=1;stage<=6;stage++)for(const dif of ['casual','normal','expert']){let r=[],p=[];
  for(let seed=1;seed<=count;seed++){r.push(simulate(stage,dif,seed,false,false,max));p.push(simulate(stage,dif,seed,true,true,max))}
  console.log([stage,dif,'random alive',r.filter(x=>x.alive).length+'/'+count,'median score',median(r.map(x=>x.score)),'random qualified',r.filter(x=>x.qualified).length+'/'+count,'planned qualified',p.filter(x=>x.qualified).length+'/'+count,'median ops',median(p.map(x=>x.qualifiedAt)),'median score at clear',median(p.map(x=>x.scoreAt)), 'planned max tiers',p.map(x=>x.tier).join(',')].join(' | '))
 }
}
module.exports={simulate,build,median,planned};

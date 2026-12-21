/* STARCORE — original procedural ship and pickup art.
   All angles point along +X; time is measured in seconds. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const colors = {
    drone: ['#220f28', '#ff465f', '#ffb36d', '#693044'],
    shooter: ['#23103b', '#a985ff', '#f7b8ff', '#532d83'],
    fast: ['#0d2d2d', '#aafa62', '#e6ffb1', '#357e59'],
    tank: ['#2b201e', '#ffbc4c', '#ffe6aa', '#98612e'],
    boss: ['#281133', '#ff60c6', '#ffecff', '#763b94']
  };
  function path(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
  }
  function poly(ctx, pts, fill, stroke, width = 0.7) {
    path(ctx, pts);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function line(ctx, pts, stroke, width = 0.7) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
  }
  function circle(ctx, x, y, r, fill, stroke, width = 0.7) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(.01, r), 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function arc(ctx,x,y,r,start,end,stroke,width) {
    ctx.beginPath(); ctx.arc(x,y,r,start,end);
    ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke();
  }
  function normalType(type) {
    const t=String(type || 'drone').toLowerCase();
    if (t.includes('boss') || t.includes('queen') || t.includes('elite')) return 'boss';
    if (t.includes('tank') || t.includes('heavy') || t.includes('brute')) return 'tank';
    if (t.includes('fast') || t.includes('swift') || t.includes('dash') || t.includes('charger')) return 'fast';
    if (t.includes('shoot') || t.includes('gun') || t.includes('snipe') || t.includes('range')) return 'shooter';
    return 'drone';
  }

  function player(ctx, x, y, angle=0, time=0, scale=1, invulnerable=false) {
    const wave = .5 + .5*Math.sin(time*27);
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle); ctx.scale(scale,scale);
    // Thrusters: layered flame taper with faint exhausted energy.
    for (let side of [-1,1]) {
      ctx.globalAlpha=.9;
      poly(ctx,[-10,side*6,-28-wave*7,side*7,-12,side*10], '#154f9c');
      ctx.shadowBlur=12; ctx.shadowColor='#16c8ff';
      poly(ctx,[-10,side*6,-23-wave*6,side*7,-11,side*9], '#00a1fc');
      ctx.shadowBlur=0;
      poly(ctx,[-10,side*6,-17-wave*3,side*7,-10,side*8], '#d1ffff');
    }
    ctx.globalAlpha=1;
    // Angular split wings around a central fusion core.
    ctx.shadowBlur=13; ctx.shadowColor='#22cefda8';
    poly(ctx,[13,0,3,-8,-7,-17,-14,-13,-9,-5,-15,0,-9,5,-14,13,-7,17,3,8], '#06304a', '#59e3ff', 1.15);
    ctx.shadowBlur=0;
    for (let side of [-1,1]) {
      poly(ctx,[9,side*2,0,side*7,-7,side*14,-11,side*12,-6,side*3], '#237f9e','#83e8ff',.8);
      poly(ctx,[-3,side*9,-8,side*14,-11,side*12,-8,side*8], '#dbffff');
      line(ctx,[-5,side*7,1,side*5,7,side*3], '#00b8ee',1.4);
      line(ctx,[-10,side*5,-12,side*6,-12,side*9], '#061a33',1.2);
      circle(ctx,-8,side*11,1.4,'#c8fffa');
    }
    poly(ctx,[19,0,5,-5,-10,-4,-13,0,-10,4,5,5], '#c5faff','#4ecbff',1.2);
    poly(ctx,[14,0,4,-3,-5,-2,-7,0,-5,2,4,3], '#12436a');
    circle(ctx,0,0,5.1,'#092b50','#53e7ff',1.25);
    ctx.shadowBlur=12+wave*5; ctx.shadowColor='#5bf6ff';
    circle(ctx,0,0,3.6,'#b9ffff');
    ctx.shadowBlur=0;
    circle(ctx,1,-.6,1.6,'#ffffff');
    // Dynamic ion shield when invulnerable after damage.
    if (invulnerable) {
      ctx.globalAlpha=.65+.3*Math.sin(time*16);
      arc(ctx,0,0,22, time*2,time*2+1.4,'#b9ffff',2.1);
      arc(ctx,0,0,22, time*2+Math.PI,time*2+Math.PI+1.4,'#5ce1ff',2.1);
      circle(ctx,0,0,23,'#4ce9ff10','#6be0ff66',.8);
    }
    ctx.restore();
  }

  function enemy(ctx,x,y,r,type,angle=0,time=0,hit=false) {
    const kind=normalType(type);
    const [dark,edge,light,mid]=colors[kind];
    const scale=Math.max(.05, r/(kind==='boss'? 40:13));
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle); ctx.scale(scale,scale);
    // No large blur on swarms: a translucent aura makes silhouettes clear.
    if (kind!=='boss') circle(ctx,0,0,15,edge+'12');
    switch(kind) {
      case 'fast': {
        poly(ctx,[16,0,-11,-8,-6,0,-11,8],dark,edge,1.3);
        poly(ctx,[13,0,-6,-4,-3,0,-6,4],mid,edge,.7);
        line(ctx,[-12,-8,-7,-5,-13,-4], light,1.15);
        line(ctx,[-12,8,-7,5,-13,4], light,1.15);
        const tail=17+4*Math.sin(time*32);
        poly(ctx,[-7,-2,-tail,0,-7,2],edge);
        circle(ctx,3,0,2.3,hit?'#fff':light);
        break;
      }
      case 'shooter': {
        poly(ctx,[10,-8,2,-12,-8,-8,-11,0,-8,8,2,12,10,8,12,0],dark,edge,1.1);
        for(let s of [-1,1]) {
          poly(ctx,[7,s*5,16,s*8,16,s*11,1,s*12,-4,s*8],mid,edge,.9);
          line(ctx,[7,s*8,15,s*9],light,1.6);
          circle(ctx,15,s*9,1.8,hit?'#fff':light);
        }
        circle(ctx,0,0,6,mid,edge,1.4);
        circle(ctx,1,0,3.3,hit?'#fff':light);
        line(ctx,[-9,-2,-9,2],edge,1.5);
        break;
      }
      case 'tank': {
        poly(ctx,[12,-10,1,-14,-11,-10,-14,-3,-14,3,-11,10,1,14,12,10,15,3,15,-3],dark,edge,1.3);
        for(let s of [-1,1]){
          poly(ctx,[3,s*7,10,s*7,12,s*10,2,s*12,-8,s*8,-7,s*5],mid,edge,.9);
          line(ctx,[-7,s*8,-2,s*10,3,s*10],light,1.25);
        }
        poly(ctx,[15,-3,7,-6,-4,-5,-8,0,-4,5,7,6,15,3],mid,edge,1.1);
        circle(ctx,5,0,3,hit?'#fff':light);
        line(ctx,[10,-2,15,-2],light,1.2);
        line(ctx,[10,2,15,2],light,1.2);
        break;
      }
      case 'boss': {
        // Orbital dreadnought: independently rotating rings, four armored arms.
        ctx.rotate(-angle);
        circle(ctx,0,0,47,edge+'16');
        ctx.shadowColor=edge; ctx.shadowBlur=12;
        for(let i=0;i<3;i++){
          let a=time*.75+i*TAU/3;
          arc(ctx,0,0,42,a,a+1.2,edge,2.8);
          arc(ctx,0,0,47,-a,-a+.55,light,1.3);
        }
        ctx.shadowBlur=0;
        ctx.rotate(time*.32);
        for(let i=0;i<6;i++){
          ctx.rotate(TAU/6);
          poly(ctx,[15,-7,28,-16,38,-11,33,-3,34,3,38,11,28,16,15,7],dark,edge,1.3);
          poly(ctx,[22,-6,29,-11,33,-8,27,-2,33,8,29,11,22,6],mid,light,.65);
          line(ctx,[32,-11,37,-8,33,-3],light,1.7);
          line(ctx,[32,11,37,8,33,3],light,1.7);
          circle(ctx,28,0,2.6,hit?'#fff':light);
        }
        circle(ctx,0,0,25,dark,edge,1.7);
        circle(ctx,0,0,19,mid,edge,1.5);
        ctx.rotate(-time*.8);
        for(let i=0;i<6;i++){
          ctx.rotate(TAU/6);
          line(ctx,[14,0,20,0,23,4],light,1.1);
        }
        const pulse=.5+.5*Math.sin(time*5);
        ctx.shadowColor=edge; ctx.shadowBlur=14+8*pulse;
        circle(ctx,0,0,11+1.5*pulse,hit?'#fff':edge,light,1.3);
        ctx.shadowBlur=0;
        circle(ctx,0,0,6.5,light);
        circle(ctx,1.5,-1.5,3.3,'#fff');
        break;
      }
      default: {
        poly(ctx,[14,0,4,-7,-7,-12,-10,-8,-7,-3,-12,0,-7,3,-10,8,-7,12,4,7],dark,edge,1.2);
        for(let s of [-1,1]){
          poly(ctx,[4,s*2,-2,s*6,-8,s*10,-7,s*5,-3,s*2],mid,edge,.65);
          line(ctx,[-8,s*10,-3,s*7,2,s*4],light,1.1);
        }
        poly(ctx,[12,0,3,-5,-5,0,3,5],mid,edge,.8);
        circle(ctx,4,0,2.5,hit?'#fff':light);
        line(ctx,[-9,-1,-12,-1],edge,1.5);
        line(ctx,[-9,1,-12,1],edge,1.5);
      }
    }
    if (hit) {
      circle(ctx,0,0,kind==='boss'?14:5,'#ffffff85');
    }
    ctx.restore();
  }

  function gem(ctx,x,y,r=5,time=0,kind='xp') {
    const k=String(kind).toLowerCase();
    const hp=k==='heal'||k==='health'||k==='heart'||k==='hp';
    const bomb=k==='bomb'||k==='nuke';
    const shield=k==='shield';
    const coin=k==='coin'||k==='gold';
    const tint=hp?'#ff7185':bomb?'#ffad62':shield?'#a5b9ff':coin?'#ffd66b':'#47ffdf';
    const pale=hp?'#ffd5da':bomb?'#ffe3b7':shield?'#e9ebff':coin?'#fff5be':'#d5fff5';
    const low=hp?'#5c1b3c':bomb?'#63351e':shield?'#283e82':coin?'#7b4a1c':'#0c695d';
    ctx.save();ctx.translate(x,y);
    const scale=Math.max(.15,r/6);
    ctx.scale(scale,scale);
    const pulse=.5+.5*Math.sin(time*5+x*.04+y*.03);
    circle(ctx,0,0,8+2*pulse,tint+'1d');
    ctx.rotate(hp?0:time*1.5+x*.025);
    if(hp){
      poly(ctx,[-4,-1,-4,-4,-1,-5,0,-3,1,-5,4,-4,4,-1,0,5],low,tint,1.15);
      line(ctx,[-2,0,2,0],pale,1.5);
      line(ctx,[0,-2,0,2],pale,1.5);
    } else if(bomb || shield || coin) {
      poly(ctx,[0,-6,5,-3,5,3,0,6,-5,3,-5,-3],low,tint,1.2);
      circle(ctx,0,0,2.6,pale);
      if(bomb) line(ctx,[0,-7,0,-10],pale,1.4);
      if(shield) circle(ctx,0,0,3.8,null,pale,.8);
    } else {
      poly(ctx,[0,-6,4,0,0,6,-4,0],low,tint,1.05);
      poly(ctx,[0,-5,2.8,0,0,1,-2.8,0],pale);
      poly(ctx,[0,1,2.8,0,0,5,-2.8,0],tint);
    }
    ctx.restore();
  }

  window.Ships=Object.freeze({ player, enemy, gem });
})();

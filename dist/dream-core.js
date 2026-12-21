/*! 10.0 · shared geometry, deterministic generators and accessible game surfaces. */
(function(g){
'use strict';
const F=g.Frontier,{rect,txt,bar,clamp}=F;
const seq=n=>Array.from({length:n},(_,i)=>i),DIRS=[[0,-1],[-1,0],[0,1],[1,0]],KEYS=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const rand=(r,n)=>Math.floor(r()*n);
function neighbor(n,d,w,h=w){let x=n%w+DIRS[d][0],y=Math.floor(n/w)+DIRS[d][1];return x>=0&&x<w&&y>=0&&y<h?y*w+x:-1}
function neighbors(n,w,h=w){return seq(4).map(d=>neighbor(n,d,w,h)).filter(n=>n>=0)}
function move(n,k,w,h=w){let d=KEYS.indexOf(k),v=d<0?-1:neighbor(n,d,w,h);return v<0?n:v}
function layout(w,h,ox,oy,maxW,maxH){let s=Math.floor(Math.min(maxW/w,maxH/h));return {w,h,s,x:ox+Math.floor((maxW-s*w)/2),y:oy+Math.floor((maxH-s*h)/2)}}
function at(l,x,y){let a=Math.floor((x-l.x)/l.s),b=Math.floor((y-l.y)/l.s);return a>=0&&a<l.w&&b>=0&&b<l.h?b*l.w+a:-1}
function pos(l,n){return {x:l.x+(n%l.w+.5)*l.s,y:l.y+(Math.floor(n/l.w)+.5)*l.s}}
function panel(c,col){rect(c,15,91,450,514,20,'#14233699',col+'8a')}
function header(c,a,b,col,p){txt(c,a,29,117,18,col);txt(c,b,452,117,15,'#e9f2fd','right');if(p!==undefined)bar(c,29,137,422,6,p,col)}
function cell(c,l,n,fill,stroke,r=6,lw=1){let p=pos(l,n),s=l.s;rect(c,p.x-s/2+2,p.y-s/2+2,s-4,s-4,r,fill,stroke,lw);return p}
function hit(x,y,a,b,w,h){return x>=a&&x<=a+w&&y>=b&&y<=b+h}
function angle(a){return Math.atan2(Math.sin(a),Math.cos(a))}
function lineAngle(a,b){return Math.abs(angle(a-b))}
function button(c,x,y,w,h,label,col,active=false){rect(c,x,y,w,h,9,active?col:'#1d3045',col,active?2:1);txt(c,label,x+w/2,y+h/2,15,active?'#142539':'#d9ecf6','center',800)}
g.Dream={...F,seq,shuffle,rand,neighbor,neighbors,move,KEYS,layout,at,pos,panel,header,cell,hit,angle,lineAngle,button};
})(typeof window==='undefined'?globalThis:window);

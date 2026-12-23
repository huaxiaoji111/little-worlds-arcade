const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('build-output/微光游乐场14.0-星鲸航图网页版.html','utf8');
const css=fs.readFileSync('dist/style.css','utf8');
assert(html.length>50000000,'offline HTML missing bundled assets');
for(const x of ['contain:layout paint size','content-visibility:auto','prefers-reduced-data:reduce'])assert(css.includes(x),x);
assert((html.match(/id="cards"/g)||[]).length===1);assert(html.includes('tribute.js'));assert(!html.includes('<script src='));
console.log('PASS RC10 performance audit: bundled offline assets, isolated stage, lazy card rendering, low-data fallback, no external script tags');

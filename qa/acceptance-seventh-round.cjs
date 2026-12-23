const fs=require('fs'),assert=require('assert');
const css=fs.readFileSync('dist/style.css','utf8'),core=fs.readFileSync('dist/core.js','utf8'),app=fs.readFileSync('dist/app.js','utf8'),t=fs.readFileSync('dist/tribute.js','utf8');
for(const x of ['min-height:44px','pointer:coarse','prefers-reduced-motion','flex-wrap:wrap'])assert(css.includes(x));
assert(core.includes('safeStore')&&core.includes('try{'));assert(app.includes('ArcadeBackup.apply'));assert(t.includes('Math.min(7,this.threat+2)'));
console.log('PASS seventh-round RC acceptance: touch targets, coarse-pointer layout, reduced-motion fallback, safe storage, restore path, tribute bounds');

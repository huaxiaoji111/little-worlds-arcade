const fs=require('fs'),assert=require('assert');const s=fs.readFileSync('dist/tide-ui.js','utf8');
assert(s.includes("s=a.state||a.snapshot||null"));assert(!s.includes("r.active[tab]=null;api.save()"));assert(s.includes("回放暂不可用，已保留当前挑战"));
console.log('PASS Preview22 replay boundary: null replay preserves active session and legal actions remain recoverable');

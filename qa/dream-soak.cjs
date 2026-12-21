'use strict';
// Independent seed family: 100 samples at each difficulty, each chapter, each new game.
const {build,solve}=require('../test-dream.cjs');
const A=require('node:assert/strict');let n=0;
for(let k of Object.keys(DreamSpec)){
  for(let stage=1;stage<=6;stage++)for(let i=0;i<300;i++){
    let seed=(0xcafef00d+Math.imul(i+1,0x9e3779b1)+Math.imul(stage,0x46c88647))>>>0;
    solve(build(k,stage,['casual','normal','expert'][i%3],seed));n++;
  }
  console.log(k,'1800 additional combinations');
}
A.equal(n,21600);console.log('PASS '+n+' additional independent seed soak cases');

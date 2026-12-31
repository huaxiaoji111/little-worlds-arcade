'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),C=require('../test-constellation.cjs'),H=require('../test-horizon.cjs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../qa/browser-quality-wave4.cjs'),'utf8');
const keys=['constella','lantern','cargo','weave','bridges','sudoku','slide','maze','gridpower','convoy','observatory','habitat'];
// Extract the exact published browser planning callback; run through real game
// touch/action handlers, verify control-enabled state, no DOM/Chromium claim.
const st=source.indexOf('({id,mode})=>{let g=new ArcadeNew[id]'),en=source.indexOf('},{id,mode});',st)+1;
assert(st>=0&&en>st);const plan=eval(source.slice(st,en));
for(let mode of ['casual','normal','expert'])for(let id of keys){let r=(keys.indexOf(id)<4?C:H).run(id,5,mode),g=r.g,inputs=0;for(let [type,v] of plan({id,mode})){if(g.done)break;if(type==='tap'){g.pointer('down',v.x,v.y,1);g.pointer('up',v.x,v.y,1)}else{let m=g.control().match(new RegExp('<button[^>]*data-action="'+v+'"[^>]*>'));assert.ok(m&&!/\bdisabled\b/.test(m[0]),id+' '+mode+' disabled/missing '+v+' '+g.control());g.action(v)}g.update(.025);inputs++}assert(g.done&&r.result?.ok,id+' '+mode+' '+JSON.stringify(g.hud()));console.log('PASS',id,mode,inputs)}

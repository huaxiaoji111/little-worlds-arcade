'use strict';
const assert = require('node:assert/strict');
global.window = global;
require('../dist/tide-core');
const T = TideCity;

assert.equal(T.clockForecastRisk(null), null);
for (const n of [4, 5, 6]) {
  for (let seed = 0; seed < 24; seed++) {
    const state = T.clockCreate({n, seed});
    assert.equal(T.clockForecastRisk(T.clockForecast(state)), null);
    state.program = [{cmd:'W',count:1}, {cmd:'P',count:1}];
    const before = JSON.stringify(state);
    assert.deepEqual(T.clockForecastRisk(T.clockForecast(state)), {
      step:2, pos:state.p.start, cmd:'P', overBudget:false
    });
    assert.equal(JSON.stringify(state), before);
    state.program = state.witness;
    assert.equal(T.clockForecast(state).won, true);
    assert.equal(T.clockForecastRisk(T.clockForecast(state)), null);
  }
}

const state = T.clockCreate(T.clockChapter(1));
let remaining = state.budget + 1;
while (remaining > 0) {
  assert.equal(T.clockApply(state, ['add','W']), true);
  const count = Math.min(remaining, 4);
  if (count > 1) assert.equal(T.clockApply(state, ['count',state.program.length-1,count]), true);
  remaining -= count;
}
const unchanged = JSON.stringify(state);
const forecast = T.clockForecast(state);
assert.equal(forecast.steps, state.budget+1);
assert.equal(forecast.trace.at(-2).crash, false);
assert.deepEqual(T.clockForecastRisk(forecast), {
  step:state.budget+1, pos:state.p.start, cmd:'W', overBudget:true
});
assert.equal(JSON.stringify(state), unchanged);
assert.equal(T.clockApply(state,['run']), true);
assert.equal(state.attempts, 1);
assert.equal(state.phase, 'playing');
console.log('PASS 72 seeded clock programs and legal over-budget wait sequence');

'use strict';
const assert = require('node:assert/strict');
require('../dist/tide-core');
const T = globalThis.TideCity;
const {diveStep, raceStep, clockWitness} = require('./tide-policy.cjs');
const corrupt = [null, ['unsupported'], ['drive', 0, {toString: 3}], ['move', 999]];
const rules = {
  dive: {create: T.diveCreate, apply: T.diveApply, next: diveStep, who: 'panda'},
  race: {create: T.raceCreate, apply: T.raceDrive, next: raceStep, who: 'manta'},
  clock: {create: T.clockCreate, apply: T.clockApply, next: () => ['add', 'L']}
};
let cases = 0;
for (const [kind, rule] of Object.entries(rules)) {
  for (let seed = 1; seed <= 96; seed++) {
    const options = kind === 'clock' ? {n: 4 + seed % 4, seed}
      : {region: 'library', mode: Object.keys(T.MODES)[seed % 3], who: rule.who, seed};
    const record = T.normalize({points: 13});
    assert.ok(T.start(record, kind, options));
    const expected = rule.create(record.active[kind].spec);
    for (let j = 0; j < 1 + seed % 5; j++) {
      const step = rule.next(expected);
      assert.ok(rule.apply(expected, step));
      assert.equal(T.operate(record, kind, step).done, false);
    }
    const live = record.active[kind];
    const damaged = structuredClone(record);
    // The suffix also includes a legal operation. It must never be applied out of order.
    damaged.active[kind].log.push(corrupt[seed % corrupt.length], rule.next(expected));
    damaged.active[kind].state = {phase: 'won', score: 999999};
    const before = JSON.stringify(damaged);
    assert.equal(T.replay(kind, damaged.active[kind]), null);
    const restored = T.normalize(damaged);
    assert.equal(JSON.stringify(damaged), before);
    assert.deepEqual(restored.active[kind], {...live, recovered: 2});
    assert.deepEqual(T.replay(kind, restored.active[kind]), expected);
    assert.deepEqual(T.normalize(restored), restored);
    assert.equal(restored.points, 13);
    assert.equal(T.totalStars(restored), 0);
    assert.equal(T.operate(restored, kind, ['unsupported']), null);
    assert.equal(restored.active[kind].recovered, 2);
    assert.ok(T.operate(restored, kind, rule.next(expected)));
    assert.equal(restored.active[kind].recovered, undefined);
    assert.deepEqual(T.normalize(record), record);
    cases++;
  }
}
const state = T.clockCreate(T.clockChapter(1));
const completed = [...clockWitness(state), ['unsupported']];
for (const log of [completed, [null], Array(501).fill(['add', 'F'])]) {
  const recovered = T.normalize({points: 13, active: {clock: {spec: state.spec, log}}});
  assert.equal(recovered.active.clock, null);
  assert.equal(recovered.points, 13);
  assert.equal(T.totalStars(recovered), 0);
}
console.log('PASS', cases, 'damaged save cases across dive, race and clock, plus terminal and invalid boundary checks');

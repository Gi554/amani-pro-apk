import test from 'node:test';
import assert from 'node:assert/strict';
import { markTraced, shouldTrace, stretch, traceMs } from '../src/screens/day/threadMotion.ts';

test('le tracé passe d’une séance à l’autre sans trou ni retour en arrière', () => {
  for (const current of [0, 1, 4]) {
    let last = 0;
    for (let index = 0; index <= current; index += 1) {
      const { before, after } = stretch(index, current);
      assert.ok(Math.abs(before[0] - last) < 1e-9);
      assert.equal(before[1], after[0]);
      assert.ok(before[0] < before[1] && after[0] < after[1]);
      last = after[1];
    }
    assert.ok(Math.abs(last - 1) < 1e-9);
  }
});

test('une journée chargée ne fait pas durer le tracé', () => {
  assert.equal(traceMs(0), 420);
  assert.ok(traceMs(30) <= 1100);
});

test('le fil se trace une seule fois par séance', () => {
  assert.equal(shouldTrace(undefined), false);
  assert.equal(shouldTrace(3), true);
  markTraced(3);
  assert.equal(shouldTrace(3), false);
  assert.equal(shouldTrace(4), true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRange, dayCount, inRange, MAX_DAYS, rangeEnd } from '../src/screens/absence/absenceRules.ts';

const day = (n) => new Date(2026, 11, n).getTime();
const today = day(17);

test('compte les jours, bornes comprises', () => {
  assert.equal(dayCount({ from: day(18), to: day(18) }), 1);
  assert.equal(dayCount({ from: day(18), to: day(24) }), 7);
  assert.equal(dayCount({ from: day(30), to: new Date(2027, 0, 2).getTime() }), 4);
});

test('refuse une période à l’envers, passée ou trop longue', () => {
  assert.equal(checkRange({ from: day(20), to: day(18) }, today), 'order');
  assert.equal(checkRange({ from: day(16), to: day(18) }, today), 'past');
  assert.equal(checkRange({ from: day(17), to: day(17) }, today), undefined);
  const far = new Date(2026, 11, 18 + MAX_DAYS).getTime();
  assert.equal(checkRange({ from: day(18), to: far }, today), 'long');
});

test('une séance touche la période si elle commence avant sa fin et finit après son début', () => {
  const range = { from: day(18), to: day(20) };
  assert.equal(rangeEnd(range), day(21));
  const at = (d, h) => day(d) + h * 3_600_000;
  assert.equal(inRange({ id: 1, start: at(18, 9), end: at(18, 10) }, range), true);
  assert.equal(inRange({ id: 2, start: at(20, 23), end: null }, range), true);
  assert.equal(inRange({ id: 3, start: at(21, 0), end: at(21, 1) }, range), false);
  assert.equal(inRange({ id: 4, start: at(17, 23), end: at(18, 1) }, range), true);
  assert.equal(inRange({ id: 5, start: at(17, 9), end: at(17, 10) }, range), false);
  assert.equal(inRange({ id: 6, start: null, end: null }, range), false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { bars, isFuture, monthOf, sessionsText, shiftMonth } from '../src/screens/activity/activityRules.ts';

test('passe d’un mois à l’autre, années comprises', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-05', 0), '2026-05');
  assert.equal(monthOf(new Date(2026, 11, 31, 23).getTime()), '2026-12');
});

test('ne propose pas un mois à venir', () => {
  const now = new Date(2026, 11, 17).getTime();
  assert.equal(isFuture('2026-12', now), false);
  assert.equal(isFuture('2027-01', now), true);
  assert.equal(isFuture('2025-12', now), false);
});

test('dessine douze barres, à zéro quand le serveur ne donne rien de positif', () => {
  const list = bars({ year: 2026, months: [{ month: 3, net: '100' }, { month: 4, net: '50' }, { month: 5, net: 'x' }] });
  assert.equal(list.length, 12);
  assert.deepEqual(list.slice(2, 5).map(({ share }) => share), [1, 0.5, 0]);
  assert.ok(bars({ year: 2026, months: [] }).every(({ share }) => share === 0));
});

test('distingue zéro d’une valeur non lue', () => {
  assert.equal(sessionsText(null), 'Non disponible');
  assert.equal(sessionsText(0), 'Aucune');
  assert.equal(sessionsText(1), '1 séance');
  assert.equal(sessionsText(7), '7 séances');
});

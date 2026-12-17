import test from 'node:test';
import assert from 'node:assert/strict';
import { byMonth, filters, lasted, pageSpan } from '../src/screens/history/historyRules.ts';
import {
  cancelledText,
  historyStatus,
  monthName,
  toHistoryError,
} from '../src/screens/history/historyMessages.ts';

const at = (month, day) => new Date(2026, month, day, 10).getTime();
const entry = (id, start, change = {}) => ({ id, code: 'COMPLETED', start, mode: 'Vidéo', ...change });

test('propose seulement les filtres que le serveur sait appliquer', () => {
  assert.deepEqual(filters.map(({ value }) => value), ['COMPLETED', 'CANCELLED', 'NO_SHOW']);
});

test('range par mois, la plus récente d’abord, sans perdre une séance sans date', () => {
  const rows = [entry(1, at(10, 3)), entry(2, null), entry(3, at(11, 9)), entry(4, at(11, 2))];
  const { months, undated } = byMonth(rows);
  assert.deepEqual(months.map(({ entries }) => entries.map(({ id }) => id)), [[3, 4], [1]]);
  assert.deepEqual(undated.map(({ id }) => id), [2]);
  assert.equal(rows[0].id, 1);
});

test('la période annoncée est celle de la page, pas de tout l’historique', () => {
  assert.deepEqual(pageSpan([entry(1, at(11, 9)), entry(2, null), entry(3, at(10, 3))]), {
    from: at(10, 3),
    to: at(11, 9),
  });
  assert.equal(pageSpan([entry(1, null)]), undefined);
  assert.equal(pageSpan([]), undefined);
});

test('préfère la durée mesurée à la durée prévue', () => {
  const start = at(11, 9);
  assert.deepEqual(lasted(entry(1, start, { startedAt: start, endedAt: start + 47 * 60_000, durationMinutes: 45 })), {
    minutes: 47,
    measured: true,
  });
  assert.deepEqual(lasted(entry(1, start, { durationMinutes: 45 })), { minutes: 45, measured: false });
  assert.equal(lasted(entry(1, start, { startedAt: start, endedAt: start })), undefined);
});

test('garde des textes sûrs', () => {
  assert.equal(historyStatus('NO_SHOW'), 'Absence');
  assert.equal(historyStatus('toString'), 'Statut inconnu');
  assert.equal(cancelledText('you'), 'Annulée par vous');
  assert.equal(cancelledText(), undefined);
  assert.equal(monthName(at(11, 1)), 'Décembre 2026');
  assert.equal(toHistoryError('cancelled'), undefined);
  assert.equal(toHistoryError('valueOf'), 'unavailable');
});

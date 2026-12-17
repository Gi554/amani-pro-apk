import test from 'node:test';
import assert from 'node:assert/strict';
import { isUrgent, longestFirst, nextStanding } from '../src/screens/alerts/alertRules.ts';
import {
  alertErrorMessage,
  alertName,
  pendingCount,
  standingText,
  toAlertError,
} from '../src/screens/alerts/alertMessages.ts';

const alert = { id: 5, time: 1000, escalated: false };
const answer = (id, result) => ({ items: [], receipt: { id, result } });

test('ne confirme une prise en charge que sur réponse du serveur pour cette alerte', () => {
  assert.equal(nextStanding('pending', { items: [alert] }, 5), 'pending');
  assert.equal(nextStanding('pending', answer(5, 'mine'), 5), 'mine');
  assert.equal(nextStanding('pending', answer(5, 'other'), 5), 'other');
  assert.equal(
    nextStanding('pending', { items: [alert], receipt: { id: 6, result: 'mine' } }, 5),
    'pending',
  );
});

test('une confirmation reste vraie quand la liste est relue ou perdue', () => {
  for (const known of ['mine', 'other']) {
    assert.equal(nextStanding(known, { items: [] }, 5), known);
    assert.equal(nextStanding(known, undefined, 5), known);
  }
});

test('un doute ne devient jamais une confirmation ni une simple disparition', () => {
  const unknown = nextStanding('pending', answer(5, 'unknown'), 5);
  assert.equal(unknown, 'unknown');
  assert.equal(nextStanding(unknown, { items: [alert] }, 5), 'pending');
  const unsure = nextStanding(unknown, { items: [] }, 5);
  assert.equal(unsure, 'unsure');
  assert.equal(nextStanding(unsure, { items: [] }, 5), 'unsure');
  assert.equal(nextStanding(unsure, answer(5, 'mine'), 5), 'mine');
  assert.equal(nextStanding('pending', { items: [] }, 5), 'gone');
});

test('reste urgent tant que la personne attend peut-être', () => {
  const urgent = Object.keys(standingText).filter(isUrgent);
  assert.deepEqual(urgent, ['pending', 'unknown', 'unsure']);
});

test('montre la plus ancienne d’abord sans changer la liste reçue', () => {
  const rows = [{ ...alert, id: 2, time: 20 }, { ...alert, id: 1, time: 10 }];
  assert.deepEqual(longestFirst(rows).map((row) => row.id), [1, 2]);
  assert.equal(rows[0].id, 2);
});

test('garde des textes sûrs', () => {
  assert.equal(alertName('  '), 'Personne en détresse');
  assert.equal(pendingCount(0), 'Aucune alerte en attente');
  assert.equal(pendingCount(1), '1 alerte en attente');
  assert.equal(pendingCount(3), '3 alertes en attente');
  assert.equal(toAlertError('busy'), undefined);
  assert.equal(toAlertError('toString'), 'unavailable');
  assert.match(alertErrorMessage('alert-refresh'), /Vérifiez/);
});

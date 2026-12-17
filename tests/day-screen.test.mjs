import test from 'node:test';
import assert from 'node:assert/strict';
import { initials } from '../src/components/identity/initials.ts';
import {
  ago,
  clock,
  dayErrorMessage,
  daySummary,
  delay,
  describeEntry,
  greeting,
  nextEntry,
  onThread,
  toDayError,
} from '../src/screens/day/dayRules.ts';

const at = (hour, minute = 0) => new Date(2030, 0, 15, hour, minute).getTime();
const entry = (id, start, code = 'CONFIRMED', more = {}) => ({
  id,
  code,
  start,
  end: null,
  mode: 'Vidéo',
  ...more,
});

test('la séance en cours passe avant la prochaine', () => {
  const list = [entry(1, at(10)), entry(2, at(9), 'IN_PROGRESS')];
  assert.equal(nextEntry(list, at(9, 30))?.id, 2);
  assert.equal(nextEntry([list[0]], at(9, 30))?.id, 1);
});

test('une demande non confirmée n’est jamais la prochaine séance', () => {
  const list = [entry(1, at(10), 'REQUESTED'), entry(2, at(11), 'SCHEDULED')];
  assert.equal(nextEntry(list, at(9))?.id, 2);
  assert.equal(nextEntry(list.slice(0, 1), at(9)), undefined);
});

test('une séance en retard reste affichée quinze minutes', () => {
  const list = [entry(1, at(10)), entry(2, at(12))];
  assert.equal(nextEntry(list, at(10, 15))?.id, 1);
  assert.equal(nextEntry(list, at(10, 16))?.id, 2);
});

test('le fil suit l’heure et ignore une entrée sans date', () => {
  const list = [entry(1, at(14)), entry(2, null), entry(3, at(9))];
  assert.deepEqual(onThread(list).map(({ id }) => id), [3, 1]);
});

test('le résumé n’annonce que ce qui est certain', () => {
  const one = { entries: [entry(1, at(14))], partial: false };
  assert.equal(daySummary(one, 'PROFESSIONAL', at(9)), 'Encore 1 séance aujourd’hui');
  assert.equal(daySummary({ ...one, partial: true }, 'VOLUNTEER', at(9)), 'Au moins 1 entretien aujourd’hui');
  assert.equal(daySummary(one, 'PROFESSIONAL', at(18)), 'Aucune autre séance aujourd’hui');
  assert.equal(daySummary({ entries: [], partial: true }, 'PROFESSIONAL', at(9)), undefined);
  assert.equal(daySummary({ entries: null, partial: false }, 'PROFESSIONAL', at(9)), undefined);
  const asked = { entries: [entry(1, at(14), 'REQUESTED')], partial: false };
  assert.equal(daySummary(asked, 'PROFESSIONAL', at(9)), undefined);
});

test('les heures et les délais se lisent en français', () => {
  assert.equal(clock(at(9, 5)), '9 h 05');
  assert.equal(delay(at(10, 30), at(9, 41)), 'dans 49 min');
  assert.equal(delay(at(12, 5), at(10)), 'dans 2 h 05');
  assert.equal(delay(at(10), at(10)), 'maintenant');
  assert.equal(delay(at(10), at(10, 7)), 'en retard de 7 min');
  assert.equal(ago(at(10), at(10, 2)), 'il y a 2 min');
  assert.equal(greeting(at(9), 'Aïcha'), 'Bonjour Aïcha');
  assert.equal(greeting(at(19)), 'Bonsoir');
});

test('la durée n’est donnée que si elle est connue', () => {
  assert.equal(describeEntry(entry(1, at(10))), 'Vidéo');
  assert.equal(describeEntry(entry(1, at(10), 'CONFIRMED', { end: at(10, 45) })), 'Vidéo, 45 min');
});

test('les initiales viennent du pseudonyme', () => {
  assert.equal(initials('Baobab 12'), 'B12');
  assert.equal(initials('Nuit claire'), 'NC');
  assert.equal(initials('  étoile '), 'É');
  assert.equal(initials(''), '');
});

test('un code inconnu ne montre jamais le message reçu', () => {
  assert.equal(toDayError('cancelled'), undefined);
  assert.equal(toDayError('détail interne'), 'unavailable');
  for (const code of ['offline', 'timeout', 'limited', 'denied', 'unavailable']) {
    assert.ok(dayErrorMessage(toDayError(code)).length > 20);
  }
});

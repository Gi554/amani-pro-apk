import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  byDay,
  canEditSlot,
  dayName,
  durationText,
  freeSlots,
  fullDate,
  lookOf,
  meetingSteps,
  parseTime,
  slotTimes,
  startOfDay,
  statusLabel,
} from '../src/screens/agenda/agendaRules.ts';
import {
  agendaErrorMessage,
  consequence,
  mustReload,
  stepLabel,
  toAgendaError,
} from '../src/screens/agenda/agendaMessages.ts';

const at = (day, hour, minute = 0) => new Date(2030, 0, day, hour, minute).getTime();
const entry = (id, code, start, end = null) => ({ id, code, start, end, mode: 'Vidéo' });

test('les actions suivent le statut du rendez-vous', () => {
  const steps = (code, now) => meetingSteps(entry(1, code, at(15, 14)), now).steps;
  assert.deepEqual(steps('REQUESTED', at(15, 9)), ['confirm', 'move', 'cancel']);
  assert.deepEqual(steps('REQUESTED', at(15, 13, 50)), ['confirm', 'start', 'move', 'cancel']);
  assert.deepEqual(steps('CONFIRMED', at(15, 9)), ['start', 'move', 'cancel']);
  assert.deepEqual(steps('IN_PROGRESS', at(15, 14)), ['complete']);
  for (const code of ['COMPLETED', 'CANCELLED', 'NO_SHOW', 'UNKNOWN']) {
    assert.deepEqual(steps(code, at(15, 14)), []);
  }
});

test('démarrer n’est mis en avant qu’à l’heure', () => {
  const meeting = entry(1, 'CONFIRMED', at(15, 14));
  assert.equal(meetingSteps(meeting, at(15, 13, 44)).lead, false);
  assert.equal(meetingSteps(meeting, at(15, 13, 45)).lead, true);
});

test('un rendez-vous sans date ne se confirme pas', () => {
  assert.ok(!meetingSteps(entry(1, 'REQUESTED', null), at(15, 9)).steps.includes('confirm'));
});

test('seul un créneau libre et à venir se modifie ou reçoit un rendez-vous', () => {
  const now = at(15, 9);
  const list = [
    entry(1, 'AVAILABLE', at(15, 8)),
    entry(2, 'BOOKED', at(15, 10)),
    entry(3, 'CANCELLED', at(15, 11)),
    entry(4, 'AVAILABLE', at(15, 12)),
  ];
  assert.deepEqual(freeSlots(list, now).map(({ id }) => id), [4]);
  assert.deepEqual(list.map((slot) => canEditSlot(slot, now)), [false, false, false, true]);
  assert.equal(lookOf(entry(5, 'NOUVEAU', at(15, 12)), now), 'closed');
  assert.equal(statusLabel('NOUVEAU'), 'Statut inconnu');
});

test('les entrées sont rangées par jour, sans date à la fin', () => {
  const days = byDay([
    entry(1, 'CONFIRMED', null),
    entry(2, 'CONFIRMED', at(16, 9)),
    entry(3, 'CONFIRMED', at(15, 14)),
    entry(4, 'CONFIRMED', at(15, 10)),
  ]);
  assert.deepEqual(days.map(({ entries }) => entries.map(({ id }) => id)), [[4, 3], [2], [1]]);
  assert.equal(days.at(-1).day, null);
});

test('les jours se lisent en français', () => {
  const now = at(15, 9);
  assert.equal(dayName(at(15, 23), now), 'Aujourd’hui');
  assert.equal(dayName(at(16, 1), now), 'Demain');
  assert.equal(dayName(at(14, 1), now), 'Hier');
  assert.equal(fullDate(new Date(2030, 1, 1).getTime(), now), 'Vendredi 1er février');
  assert.equal(fullDate(new Date(2031, 0, 2).getTime(), now), 'Jeudi 2 janvier 2031');
});

test('l’heure se tape de plusieurs façons', () => {
  for (const text of ['9h30', '9 h 30', '09:30', '0930', '9.30', '930']) {
    assert.equal(parseTime(text), 570, text);
  }
  assert.equal(parseTime('9'), 540);
  assert.equal(parseTime('9h'), 540);
  for (const text of ['', 'abc', '24h', '9h75', '9h3', '-9']) {
    assert.equal(parseTime(text), undefined, text);
  }
});

test('un créneau passé ou illisible n’est pas publié', () => {
  const day = startOfDay(at(15, 9));
  const now = at(15, 9);
  assert.deepEqual(slotTimes({ day, time: '8h', minutes: 45 }, now), { problem: 'past' });
  assert.deepEqual(slotTimes({ day, time: 'midi', minutes: 45 }, now), { problem: 'time' });
  assert.deepEqual(slotTimes({ day: addDays(day, 1), time: '8h', minutes: 90 }, now), {
    start: at(16, 8),
    end: at(16, 9, 30),
  });
  assert.equal(durationText(90), '1 h 30');
});

test('un résultat incertain impose une relecture', () => {
  for (const code of ['agenda-conflict', 'agenda-unknown', 'reload-agenda']) {
    assert.equal(mustReload(toAgendaError(code)), true);
  }
  for (const code of ['overlap', 'offline', 'limited', undefined]) assert.equal(mustReload(code), false);
  assert.equal(toAgendaError('cancelled'), undefined);
  assert.equal(toAgendaError('détail interne'), 'unavailable');
  assert.ok(agendaErrorMessage('unavailable').length > 20);
});

test('un référent lit « entretien » et « personne »', () => {
  for (const step of ['confirm', 'start', 'complete', 'move', 'cancel']) {
    const text = `${stepLabel(step, 'VOLUNTEER')} ${consequence(step, 'VOLUNTEER')}`;
    assert.doesNotMatch(text, /séance|patient/i);
  }
  assert.match(consequence('cancel', 'PROFESSIONAL'), /^Le patient sera prévenu/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { byDay, choices, targetOf, targetText } from '../src/screens/notices/noticeRules.ts';
import { noticeErrorMessage, toNoticeError } from '../src/screens/notices/noticeMessages.ts';

const at = (day, hour) => new Date(2026, 11, day, hour).getTime();
const item = (id, time, target) => ({ id, label: 'Nouveau message', read: false, time, target });

test('range par jour, la plus récente d’abord, sans changer la liste reçue', () => {
  const items = [item(1, at(16, 9)), item(2, at(17, 8)), item(3, at(17, 20))];
  const days = byDay(items);
  assert.deepEqual(days.map(({ items: list }) => list.map(({ id }) => id)), [[3, 2], [1]]);
  assert.equal(days[0].day, at(17, 0));
  assert.equal(items[0].id, 1);
  assert.deepEqual(byDay([]), []);
});

test('un référent lit une notification de groupe sans pouvoir l’ouvrir', () => {
  const group = item(1, 0, 'groups');
  assert.equal(targetOf(group, 'PROFESSIONAL'), 'groups');
  assert.equal(targetOf(group, 'VOLUNTEER'), undefined);
  assert.equal(targetOf(item(1, 0, 'agenda'), 'VOLUNTEER'), 'agenda');
  assert.equal(targetOf(item(1, 0), 'PROFESSIONAL'), undefined);
  assert.deepEqual(Object.keys(targetText), ['messages', 'agenda', 'groups']);
});

test('les réglages fins suivent celui des rendez-vous', () => {
  const on = { inApp: true, messages: true, appointments: true, updates: true, reminders: true };
  assert.deepEqual(choices(on).map(({ key }) => key), [
    'messages', 'appointments', 'updates', 'reminders',
  ]);
  assert.deepEqual(choices({ ...on, appointments: false }).map(({ key }) => key), [
    'messages', 'appointments',
  ]);
});

test('garde des erreurs lisibles', () => {
  assert.equal(toNoticeError('busy'), undefined);
  assert.equal(toNoticeError('__proto__'), 'unavailable');
  assert.match(noticeErrorMessage('notice-settings'), /confirmé/);
});

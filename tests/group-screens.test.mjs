import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canWrite,
  checkGroup,
  invitable,
  isFull,
  membersOf,
  sortGroups,
} from '../src/screens/groups/groupRules.ts';
import {
  confirmText,
  groupErrorMessage,
  people,
  toGroupError,
} from '../src/screens/groups/groupMessages.ts';

const contacts = [
  { user: 1, label: 'Baobab 12' },
  { user: 2, label: 'Calebasse 5' },
];
const group = {
  id: 1, title: 'Cercle', schedule: '', languages: '', capacity: 2,
  live: false, archived: false, members: [1],
};

test('montre la séance en cours d’abord et sépare les archives', () => {
  const rows = [
    group,
    { ...group, id: 2, live: true },
    { ...group, id: 3, live: true, archived: true },
  ];
  const { open, archived } = sortGroups(rows);
  assert.deepEqual(open.map(({ id }) => id), [2, 1]);
  assert.deepEqual(archived.map(({ id }) => id), [3]);
  assert.equal(rows[0].id, 1);
});

test('nomme les participants par pseudonyme, et garde anonyme un compte inconnu', () => {
  assert.deepEqual(membersOf({ ...group, members: [1, 9] }, contacts), [
    { user: 1, label: 'Baobab 12', known: true },
    { user: 9, label: 'Participant', known: false },
  ]);
  assert.deepEqual(invitable(group, contacts).map(({ user }) => user), [2]);
  assert.equal(isFull(group), false);
  assert.equal(isFull({ ...group, members: [1, 9] }), true);
});

test('n’écrit que pendant une séance, avec quelqu’un pour lire', () => {
  assert.equal(canWrite(group), false);
  assert.equal(canWrite({ ...group, live: true }), true);
  assert.equal(canWrite({ ...group, live: true, members: [] }), false);
  assert.equal(canWrite({ ...group, live: true, archived: true }), false);
});

test('vérifie un nouveau groupe', () => {
  const draft = { title: ' Cercle ', schedule: ' jeudi ', languages: '', capacity: '8' };
  assert.deepEqual(checkGroup(draft), {
    group: { action: 'create', title: 'Cercle', schedule: 'jeudi', languages: '', capacity: 8 },
  });
  assert.deepEqual(checkGroup({ ...draft, title: ' ' }).problems, ['title']);
  for (const capacity of ['', '1', '31', '2.5', '-4', 'six']) {
    assert.deepEqual(checkGroup({ ...draft, capacity }).problems, ['capacity'], capacity);
  }
});

test('prévient de ce que chaque action change pour les autres', () => {
  assert.match(confirmText('add', 'Baobab 12').message, /tous les messages déjà échangés/);
  assert.match(confirmText('remove', 'Baobab 12').title, /Baobab 12/);
  assert.match(confirmText('start', '').message, /prévenus/);
  assert.equal(people(0), 'Aucun participant');
  assert.equal(people(1), '1 participant');
  assert.equal(people(4), '4 participants');
  assert.equal(toGroupError('busy'), undefined);
  assert.equal(toGroupError('valueOf'), 'unavailable');
  assert.match(groupErrorMessage('group-check'), /Relisez/);
});

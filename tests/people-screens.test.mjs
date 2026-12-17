import test from 'node:test';
import assert from 'node:assert/strict';
import {
  describePoints,
  latestFirst,
  nothingShared,
  parseDay,
  pointsOf,
  runs,
  shortDate,
  split,
} from '../src/screens/people/peopleRules.ts';
import {
  decisionText,
  doneMessage,
  mustReread,
  peopleErrorMessage,
  peopleWords,
  toPeopleError,
} from '../src/screens/people/peopleMessages.ts';

const now = new Date(2030, 0, 30, 9).getTime();
const entry = (date, mood = 3) => ({
  id: 1, date, mood, energy: 2, anxiety: 4, sleep: 5, emotions: [], context: [],
});

test('sépare les demandes des personnes suivies', () => {
  const rows = [
    { id: 1, label: 'Calebasse 5', pending: true },
    { id: 2, label: 'Baobab 12', pending: false },
  ];
  const { requests, people } = split(rows);
  assert.deepEqual(requests.map(({ id }) => id), [1]);
  assert.deepEqual(people.map(({ id }) => id), [2]);
});

test('refuse une date impossible', () => {
  assert.equal(parseDay('2030-02-30'), undefined);
  assert.equal(parseDay('2030-01-05T10:00'), undefined);
  assert.equal(shortDate(parseDay('2030-01-01'), now), '1er janvier');
  assert.equal(shortDate(parseDay('2029-12-31'), now), '31 décembre 2029');
});

test('garde les trente derniers jours et les valeurs de 1 à 5', () => {
  const points = pointsOf(
    [
      entry('2030-01-30', 4),
      entry('2030-01-01', 2),
      entry('2029-12-31'),
      entry('2030-01-31'),
      entry('2030-01-10', 0),
      entry('2030-01-11', 6),
      entry('2030-01-12', null),
    ],
    'mood',
    now,
  );
  assert.deepEqual(points, [{ day: 0, value: 2 }, { day: 29, value: 4 }]);
});

test('ne relie que des jours qui se suivent', () => {
  const points = [1, 2, 5, 8, 9].map((day) => ({ day, value: 3 }));
  assert.deepEqual(runs(points).map((run) => run.map(({ day }) => day)), [[1, 2], [5], [8, 9]]);
});

test('décrit le graphique sans interpréter', () => {
  assert.equal(describePoints([]), 'Aucun relevé partagé sur 30 jours.');
  assert.equal(
    describePoints([{ day: 1, value: 2 }, { day: 2, value: 4 }]),
    '2 relevés sur 30 jours, de 2 à 4 sur 5. Dernier : 4 sur 5.',
  );
  assert.match(describePoints([{ day: 1, value: 2 }]), /^1 relevé sur 30 jours, toujours 2 sur 5/);
});

test('trie les jours sans modifier la liste reçue', () => {
  const entries = [entry('2030-01-02'), entry('non'), entry('2030-01-09')];
  assert.deepEqual(latestFirst(entries).map(({ date }) => date), ['2030-01-09', '2030-01-02']);
  assert.equal(entries[0].date, '2030-01-02');
});

test('ne dit « rien de partagé » que si tout a été lu', () => {
  assert.equal(nothingShared({ entries: [], results: [] }), true);
  assert.equal(nothingShared({ entries: null, results: [] }), false);
  assert.equal(nothingShared({ entries: [], results: null }), false);
  assert.equal(nothingShared({ entries: [entry('2030-01-02')], results: [] }), false);
});

test('impose une relecture après une décision incertaine', () => {
  assert.equal(mustReread('link-check'), true);
  assert.equal(mustReread('link-changed'), true);
  assert.equal(mustReread('offline'), false);
  assert.equal(mustReread(undefined), false);
});

test('ne montre jamais un texte technique', () => {
  assert.equal(toPeopleError('cancelled'), undefined);
  assert.equal(toPeopleError('toString'), 'unavailable');
  assert.equal(toPeopleError('HTTP 500'), 'unavailable');
  assert.equal(toPeopleError('link-check'), 'link-check');
  assert.match(peopleErrorMessage('access'), /plus accès/);
});

test('rappelle que le suivi ne vaut pas partage, et nomme chaque rôle justement', () => {
  assert.match(decisionText.accept.message, /choisit elle-même ce qu’elle partage/);
  assert.equal(peopleWords.VOLUNTEER.title, 'Personnes');
  assert.doesNotMatch(Object.values(peopleWords.VOLUNTEER).join(' '), /patient/i);
  assert.equal(doneMessage('accept'), 'Demande acceptée.');
});

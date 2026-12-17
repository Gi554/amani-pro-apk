import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkProfile,
  draftOf,
  experience,
  listLanguages,
  sameProfile,
} from '../src/screens/profile/profileRules.ts';
import { toProfileError } from '../src/screens/profile/profileMessages.ts';

const base = {
  bio: 'J’accompagne les adultes en deuil ou anxieux.',
  specialty: 'Psychologie',
  languages: ['français', 'fon'],
  country: 'Bénin',
  years_of_experience: 8,
};
const empty = { bio: '', specialty: '', languages: [], country: '', years_of_experience: 0 };
const edit = (change, from = base, role = 'PROFESSIONAL') =>
  checkProfile(from, { ...draftOf(from), ...change }, role);

test('un brouillon non modifié redonne le même profil', () => {
  assert.equal(sameProfile(edit({}).profile, base), true);
  assert.equal(sameProfile(edit({}, empty).profile, empty), true);
});

test('refuse seulement les champs modifiés', () => {
  assert.deepEqual(edit({ bio: 'court', years: '0' }).problems, ['bio', 'years']);
  assert.deepEqual(edit({ languages: ' , ' }).problems, ['languages']);
  assert.equal(edit({ country: 'Togo' }, empty).profile.country, 'Togo');
  for (const years of ['', '2.5', '-1', 'huit']) {
    assert.deepEqual(edit({ years }).problems, ['years'], years);
  }
});

test('un référent ne modifie ni spécialité ni expérience', () => {
  const { profile } = edit({ specialty: 'Autre', years: '40' }, base, 'VOLUNTEER');
  assert.equal(profile.specialty, 'Psychologie');
  assert.equal(profile.years_of_experience, 8);
});

test('lit les langues sans doublon et reconnaît un profil identique', () => {
  assert.deepEqual(listLanguages('français, fon , français,,'), ['français', 'fon']);
  assert.equal(sameProfile(base, { ...base, bio: ` ${base.bio} ` }), true);
  assert.equal(sameProfile(base, { ...base, languages: ['fon'] }), false);
  assert.equal(experience(1), '1 an');
  assert.equal(experience(0), '');
  assert.equal(toProfileError('experience'), 'bad-profile');
  assert.equal(toProfileError('cancelled'), undefined);
});

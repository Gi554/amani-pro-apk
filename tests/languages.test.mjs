import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasLanguage,
  languageList,
  languageOptions,
  languages,
  splitLanguages,
  toggleLanguage,
} from '../src/components/forms/languages.ts';

test('propose les langues du site, en minuscules et sans doublon', () => {
  assert.deepEqual([...languages], ['français', 'anglais', 'fon', 'wolof', 'swahili']);
  assert.equal(new Set(languages.map((name) => name.toLowerCase())).size, languages.length);
  for (const name of languages) assert.equal(name, name.toLowerCase());
});

test('ajoute et retire une langue sans toucher aux autres', () => {
  assert.deepEqual(toggleLanguage([], 'fon'), ['fon']);
  assert.deepEqual(toggleLanguage(['français', 'fon'], 'français'), ['fon']);
  assert.deepEqual(toggleLanguage(['fr', 'goun'], 'fon'), ['fr', 'goun', 'fon']);
});

test('reconnaît les anciennes écritures', () => {
  assert.equal(hasLanguage(['fr'], 'français'), true);
  assert.equal(hasLanguage([' FRANÇAIS '], 'français'), true);
  assert.equal(hasLanguage(['toString'], 'français'), false);
  assert.deepEqual(toggleLanguage(['fr', 'Français'], 'français'), []);
  assert.equal(languageList(['fr', 'français', 'fon', ' ']), 'Français, Fon');
});

test('garde visible une langue déjà enregistrée hors de la liste', () => {
  assert.deepEqual(languageOptions(['fr', 'Goun', 'goun']), [...languages, 'goun']);
  assert.deepEqual(languageOptions([]), [...languages]);
  assert.deepEqual(splitLanguages('français, fon , ,'), ['français', 'fon']);
});

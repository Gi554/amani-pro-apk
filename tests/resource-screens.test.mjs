import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkDraft,
  emptyDraft,
  findResources,
  fits,
  linkSite,
  statusOf,
} from '../src/screens/resources/resourceRules.ts';
import {
  kindOf,
  kinds,
  mustReread,
  toResourceError,
} from '../src/screens/resources/resourceMessages.ts';

const row = (id, change = {}) => ({
  id, title: `Ressource ${id}`, description: '', kind: 'VIDEO', published: false, active: true,
  stamp: new Date(2026, 11, id).toISOString(), ...change,
});

test('une archive reste une archive, même si elle était publiée', () => {
  assert.equal(statusOf({ active: true, published: false }), 'draft');
  assert.equal(statusOf({ active: true, published: true }), 'published');
  assert.equal(statusOf({ active: false, published: true }), 'archived');
});

test('cherche sans accents ni ordre, la plus récente d’abord', () => {
  const rows = [row(1, { title: 'Été serein' }), row(2, { description: 'Serein en été' }), row(3)];
  assert.deepEqual(findResources(rows, 'draft', 'SEREIN ete').map(({ id }) => id), [2, 1]);
  assert.deepEqual(findResources(rows, 'draft', '').map(({ id }) => id), [3, 2, 1]);
  assert.deepEqual(findResources(rows, 'published', ''), []);
  assert.equal(rows[0].id, 1);
});

test('n’accepte qu’un lien sûr et complet', () => {
  assert.equal(linkSite(' https://video.exemple.org/a?b=1 '), 'video.exemple.org');
  for (const link of [
    '', 'video.exemple.org', 'http://exemple.org', 'https://nom:code@exemple.org',
    'javascript:alert(1)', 'https://localhost', 'content://fichier',
  ]) {
    assert.equal(linkSite(link), undefined, link);
  }
});

test('vérifie que le fichier va avec le format', () => {
  assert.equal(fits('PODCAST', 'audio/mpeg'), true);
  assert.equal(fits('DOCUMENT', 'application/pdf'), true);
  assert.equal(fits('DOCUMENT', 'image/png'), false);
  assert.equal(fits('IMAGE', 'audio/mpeg'), false);
});

test('demande un titre et un seul contenu', () => {
  const file = { type: 'file', name: 'a.mp4', mime: 'video/mp4', size: 10 };
  const titled = { ...emptyDraft, title: 'Dormir' };
  assert.deepEqual(checkDraft('VIDEO', emptyDraft, undefined, false), ['content', 'title']);
  assert.deepEqual(checkDraft('VIDEO', titled, file, false), []);
  assert.deepEqual(checkDraft('VIDEO', { ...titled, link: 'exemple' }, undefined, false), ['link']);
  assert.deepEqual(checkDraft('AUDIO', { ...titled, link: 'https://a.org' }, undefined, false), [
    'content',
  ]);
  assert.deepEqual(checkDraft('IMAGE', titled, file, false), ['format']);
  assert.deepEqual(checkDraft('AUDIO', titled, { type: 'voice', durationMs: 10 }, false), []);
  assert.deepEqual(checkDraft('VIDEO', titled, undefined, true), []);
});

test('garde des textes sûrs pour un format ou un code inconnu', () => {
  assert.equal(kindOf('INCONNU'), kinds.DOCUMENT);
  assert.equal(kindOf('toString'), kinds.DOCUMENT);
  assert.equal(toResourceError('busy'), undefined);
  assert.equal(toResourceError('hasOwnProperty'), 'unavailable');
  assert.equal(mustReread('draft-check'), true);
  assert.equal(mustReread('offline'), false);
});

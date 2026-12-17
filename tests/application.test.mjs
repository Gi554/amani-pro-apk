import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { applicationErrorMessage, toApplicationError } from '../src/screens/application/applicationErrors.ts';
import { applicationSteps, countDocuments, titleProblem } from '../src/screens/application/applicationRules.ts';

const labels = (role, status) =>
  applicationSteps(role, status).map(({ label, state }) => `${label} : ${state}`);

test('un référent voit l’entretien à venir, un professionnel non', () => {
  assert.ok(labels('VOLUNTEER', 'pending').includes('Entretien avec l’équipe Amani : next'));
  assert.ok(!labels('PROFESSIONAL', 'pending').some((label) => label.startsWith('Entretien')));
  assert.ok(labels('VOLUNTEER', 'interview').includes('Entretien avec l’équipe Amani : current'));
});

test('le compte n’est jamais annoncé ouvert avant la validation', () => {
  for (const role of ['PROFESSIONAL', 'VOLUNTEER']) {
    for (const status of ['pending', 'interview']) {
      const steps = applicationSteps(role, status);
      assert.equal(steps.at(-1).label, 'Compte ouvert');
      assert.equal(steps.at(-1).state, 'next');
      assert.equal(steps.filter(({ state }) => state === 'current').length, 1);
    }
  }
});

test('une liste illisible n’est pas une liste vide', () => {
  assert.equal(countDocuments(null), 'Liste indisponible');
  assert.equal(countDocuments([]), 'Aucun document');
  assert.equal(countDocuments([{ id: 1, title: 'Exemple' }]), '1 document reçu');
  assert.equal(countDocuments([{ id: 1, title: 'A' }, { id: 2, title: 'B' }]), '2 documents reçus');
});

test('le nom du document est contrôlé avant l’envoi', () => {
  const documents = [{ id: 1, title: 'Diplôme fictif' }];
  assert.equal(titleProblem('Attestation d’exercice (2026)', documents), undefined);
  assert.match(titleProblem(' ', documents), /2 à 100/);
  assert.match(titleProblem('x'.repeat(101), documents), /2 à 100/);
  assert.match(titleProblem('exemple.test', documents), /sans point/);
  assert.match(titleProblem(' diplôme  FICTIF ', documents), /déjà ce nom/);
});

test('une erreur inconnue ne montre jamais de détail technique', () => {
  assert.equal(toApplicationError('SQLSTATE 42P01'), 'unavailable');
  assert.equal(toApplicationError('busy'), undefined);
  for (const code of ['title', 'duplicate', 'document', 'list', 'limited', 'offline']) {
    assert.equal(toApplicationError(code), code);
    assert.ok(applicationErrorMessage(code));
  }
});

test('les écrans de suivi prennent leurs couleurs dans le thème', () => {
  const root = new URL('../src/screens/application/', import.meta.url);
  for (const name of readdirSync(root)) {
    const source = readFileSync(new URL(name, root), 'utf8');
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b|rgba?\(|italic|Gradient|fontWeight|console\./i, name);
  }
});

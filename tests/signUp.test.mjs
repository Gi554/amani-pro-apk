import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describeDocument } from '../src/components/forms/describeDocument.ts';
import { signUpProblem, toSignUpError } from '../src/screens/signup/signUpErrors.ts';
import { emptySignUp, signUpProblems, signUpSteps } from '../src/screens/signup/signUpRules.ts';
import { prepareRegistration } from '../src/services/registration.ts';

const file = { uri: 'content://picker/demo.pdf', type: 'application/pdf', size: 128 };
const filled = {
  ...emptySignUp('Africa/Porto-Novo'),
  email: 'demo@example.invalid', phone: '+229 01 00 00 00 00', firstName: 'Démo', lastName: 'Fictif',
  gender: 'FEMALE', country: 'Bénin', languages: 'français, fon', specialty: 'Exemple', years: '3',
  bio: 'Une présentation fictive pour les tests.', availability: 'Soirs',
  motivation: 'Une motivation rédigée uniquement pour ce test.',
  password: 'fiction1', confirmation: 'fiction1',
};
const problems = (role, values, document) =>
  signUpSteps.flatMap((step) => Object.keys(signUpProblems(step, role, values, !!document)));

test('un dossier complet passe l’écran et le service', (t) => {
  t.mock.method(FormData.prototype, 'append', () => {});
  assert.deepEqual(problems('PROFESSIONAL', filled, file), []);
  prepareRegistration({ ...filled, role: 'PROFESSIONAL', document: file });
  const volunteer = { ...filled, specialty: '', years: '' };
  assert.deepEqual(problems('VOLUNTEER', volunteer), []);
  prepareRegistration({ ...volunteer, role: 'VOLUNTEER' });
});

test('ce que le service refuse est signalé par l’écran, sur un champ', (t) => {
  t.mock.method(FormData.prototype, 'append', () => {});
  const both = [
    ['email', 'demo'], ['phone', '12'], ['firstName', 'x'], ['lastName', ' '], ['gender', ''],
    ['country', ' '], ['timezone', ''], ['languages', ' , '], ['bio', 'court'],
    ['password', ' fiction1'], ['confirmation', 'autre'],
  ];
  const cases = [
    ...both.flatMap(([field, value]) => [
      ['PROFESSIONAL', field, value], ['VOLUNTEER', field, value],
    ]),
    ['PROFESSIONAL', 'specialty', ''], ['PROFESSIONAL', 'years', '0'], ['PROFESSIONAL', 'years', ''],
    ['VOLUNTEER', 'motivation', 'court'], ['VOLUNTEER', 'availability', ' '],
  ];
  for (const [role, field, value] of cases) {
    const values = { ...filled, [field]: value };
    assert.throws(() => prepareRegistration({ ...values, role, document: file }));
    assert.ok(problems(role, values, file).includes(field), `${role} ${field}`);
  }
  assert.throws(() => prepareRegistration({ ...filled, role: 'PROFESSIONAL' }));
  assert.deepEqual(problems('PROFESSIONAL', filled), ['document']);
});

test('une erreur d’envoi rouvre l’étape à corriger', () => {
  assert.equal(signUpProblem('document').step, 'document');
  assert.equal(signUpProblem('existing').field, 'email');
  assert.equal(toSignUpError('SQLSTATE 42P01'), 'unavailable');
  assert.equal(toSignUpError('busy'), undefined);
});

test('le document est décrit en français', () => {
  assert.equal(describeDocument('application/pdf', 2.4 * 1024 * 1024), 'PDF, 2,4 Mo');
  assert.equal(describeDocument('image/png', 20 * 1024), 'Image, 20 Ko');
  assert.equal(describeDocument('text/plain', 1), 'Texte, 1 Ko');
});

test('les écrans d’inscription prennent leurs couleurs dans le thème', () => {
  const root = new URL('../src/screens/signup/', import.meta.url);
  for (const name of readdirSync(root)) {
    const source = readFileSync(new URL(name, root), 'utf8');
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b|rgba?\(|italic|Gradient|fontWeight|console\./i, name);
  }
});

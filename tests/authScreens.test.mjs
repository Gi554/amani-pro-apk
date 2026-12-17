import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { authErrorMessage, isConnectionError, toAuthError } from '../src/screens/auth/authErrors.ts';
import { isCode, isEmail, isNewPassword } from '../src/screens/auth/validation.ts';

test('une erreur inconnue ne montre jamais de détail technique', () => {
  assert.equal(toAuthError('credentials'), 'credentials');
  assert.equal(toAuthError('SQLSTATE 42P01'), 'unavailable');
  assert.equal(toAuthError('toString'), 'unavailable');
  assert.equal(toAuthError(undefined), 'unavailable');
  assert.equal(toAuthError('cancelled'), undefined);
  assert.equal(toAuthError('busy'), undefined);
});

test('chaque erreur de connexion ou de verrouillage a son message', () => {
  const codes = [
    'credentials', 'email', 'code', 'reset-code', 'password', 'mismatch', 'denied', 'limited',
    'offline', 'timeout', 'locked', 'expired', 'unconfirmed', 'save-unknown', 'storage',
  ];
  for (const code of codes) {
    assert.equal(toAuthError(code), code);
    assert.notEqual(authErrorMessage(code), authErrorMessage('unavailable'));
  }
});

test('seule une coupure du réseau conserve la saisie', () => {
  assert.equal(isConnectionError('offline'), true);
  assert.equal(isConnectionError('timeout'), true);
  for (const code of ['credentials', 'code', 'limited', undefined]) {
    assert.equal(isConnectionError(code), false);
  }
});

test('la saisie est contrôlée avant l’envoi', () => {
  assert.equal(isEmail(' aicha@exemple.test '), true);
  assert.equal(isEmail('aicha@exemple'), false);
  assert.equal(isEmail(''), false);
  assert.equal(isCode('123456'), true);
  assert.equal(isCode('12345'), false);
  assert.equal(isNewPassword('12345678'), true);
  assert.equal(isNewPassword(' 12345678'), false);
  assert.equal(isNewPassword('1234567'), false);
});

test('les écrans prennent leurs couleurs dans le thème', () => {
  const root = new URL('../src/screens/auth/', import.meta.url);
  for (const file of readdirSync(root)) {
    const source = readFileSync(new URL(file, root), 'utf8');
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b|rgba?\(|italic|Gradient|fontWeight|console\./i, file);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { cleanCode } from '../src/components/forms/cleanCode.ts';
import { hideOnInterruption } from '../src/components/forms/hideOnInterruption.ts';
import { iconPaths } from '../src/components/icons/iconPaths.ts';
import { frenchSpacing } from '../src/components/text/frenchSpacing.ts';

test('un code collé garde ses chiffres, sans dépasser la longueur', () => {
  assert.equal(cleanCode('123 456', 6), '123456');
  assert.equal(cleanCode('Code : 123-456.', 6), '123456');
  assert.equal(cleanCode('1234567', 6), '123456');
  assert.equal(cleanCode('abc', 6), '');
});

test('un mot de passe affiché est masqué dès que l’application est interrompue', () => {
  const listeners = new Map();
  const app = {
    currentState: 'active',
    addEventListener: (event, listener) => {
      listeners.set(event, listener);
      return { remove: () => listeners.delete(event) };
    },
  };
  let hidden = 0;
  const stop = hideOnInterruption(app, () => hidden++);
  assert.equal(hidden, 0);
  listeners.get('blur')();
  listeners.get('change')();
  assert.equal(hidden, 2);
  stop();
  assert.equal(listeners.size, 0);

  app.currentState = 'background';
  hideOnInterruption(app, () => hidden++);
  assert.equal(hidden, 3);
});

test('les heures et la ponctuation ne se coupent pas en fin de ligne', () => {
  assert.equal(frenchSpacing('Séance à 10 h 30 ?'), 'Séance à 10 h 30 ?');
});

test('chaque icône a un tracé', () => {
  for (const [name, path] of Object.entries(iconPaths)) assert.match(path, /^M[\d\s.]/, name);
});

test('les composants prennent leurs couleurs dans le thème, sans italique ni dégradé', () => {
  const root = new URL('../src/components/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.tsx$/.test(file)) continue;
    const source = readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8');
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b|rgba?\(|italic|Gradient/i, file);
    assert.doesNotMatch(source, /fontWeight/, file);
  }
});

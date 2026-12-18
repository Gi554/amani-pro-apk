import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('seules les scènes qui closent une action arrivent en mouvement', () => {
  const list = /arrivals[^=]*= new Set\(\[([^\]]+)\]/.exec(read('components/desk/DeskScene.tsx'))?.[1] ?? '';
  const names = [...list.matchAll(/'([^']+)'/g)].map(([, name]) => name);
  assert.deepEqual(names.sort(), ['claim', 'finished', 'leave', 'report', 'transfer']);
  // Une panne ou une alerte doit se lire tout de suite.
  for (const name of ['unplugged', 'bell', 'locked']) assert.equal(names.includes(name), false);
});

test('l’arrivée respecte les animations réduites et finit toujours complète', () => {
  const source = read('components/motion/useArrival.ts');
  assert.match(source, /reduced === false/);
  assert.match(source, /moves \? 0 : 1/);
  assert.match(source, /progress\.setValue\(1\)/);
});

test('les alertes et les montants restent immobiles', () => {
  for (const file of ['screens/alerts/AlertScreen.tsx', 'screens/alerts/AlertsScreen.tsx', 'screens/finance/Money.tsx', 'components/feedback/AlertBand.tsx']) {
    assert.doesNotMatch(read(file), /Animated|useArrival|useCycle/, file);
  }
});

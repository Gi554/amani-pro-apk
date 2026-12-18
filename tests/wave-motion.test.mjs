import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('la sonnerie reste calme : moins d’un battement par seconde', () => {
  const source = read('screens/calls/CallingWaves.tsx');
  const cycle = Number(/CYCLE_MS = (\d+)/.exec(source)?.[1]);
  assert.ok(cycle >= 1000);
  // L'onde s'atténue sans jamais disparaître : pas de clignotement.
  assert.match(source, /outputRange: \[1, 0\.25, 0\.25, 1\]/);
});

test('les ondes s’arrêtent avec l’appel et avec le micro', () => {
  assert.match(read('screens/calls/IncomingCallScreen.tsx'), /active=\{!answering && !failed\}/);
  assert.match(read('screens/resources/RecordingView.tsx'), /<RecordingWave active=\{recording\}/);
});

test('une boucle s’arrête quand l’écran se ferme et respecte les animations réduites', () => {
  const source = read('components/motion/useCycle.ts');
  assert.match(source, /reduced !== false\) return/);
  assert.match(source, /animation\.stop\(\)/);
});

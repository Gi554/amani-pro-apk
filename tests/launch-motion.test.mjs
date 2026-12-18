import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLaunchClock, LAUNCH_MS } from '../src/components/motion/launch.ts';

test('l’ouverture reprend où elle en est quand l’écran change', () => {
  const clock = createLaunchClock();
  assert.equal(clock.elapsed(5000), 0);
  assert.equal(clock.start(5000), 0);
  assert.equal(clock.start(5400), 400);
  assert.equal(clock.elapsed(5600), 600);
});

test('elle ne se rejoue pas pendant le même lancement', () => {
  const clock = createLaunchClock();
  clock.start(0);
  assert.equal(clock.start(LAUNCH_MS + 1), LAUNCH_MS);
  assert.equal(clock.elapsed(86_400_000), LAUNCH_MS);
});

test('une heure du téléphone qui recule ne bloque rien', () => {
  const clock = createLaunchClock();
  clock.start(5000);
  assert.equal(clock.elapsed(1000), 0);
});

test('elle reste courte et ne fait attendre aucun écran', () => {
  assert.ok(LAUNCH_MS <= 1500);
  const source = readFileSync(new URL('../src/components/motion/useLaunch.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /onFinish/);
});

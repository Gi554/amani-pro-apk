import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Mon espace affiche la version installée, et rien si elle est inconnue', () => {
  const screen = read('../src/screens/space/SpaceScreen.tsx');
  assert.match(screen, /\{version \? \(/);
  assert.match(screen, /\{version\}\s*<\/ProText>/);
  assert.doesNotMatch(screen, /\d+\.\d+\.\d+/);
  assert.match(read('../App.tsx'), /<SpaceScreen[^>]*version=\{versionLabel\}/);
});

test('une compilation part de main, réserve son numéro et vérifie celui de l’APK', () => {
  const workflow = read('../.github/workflows/android-preview.yml');
  assert.doesNotMatch(workflow, /pull_request/);
  assert.match(workflow, /if: github\.ref == 'refs\/heads\/main'/);
  assert.ok(workflow.indexOf('android-version.cjs reserve') < workflow.indexOf('assembleRelease'));
  assert.match(workflow, /manifest version-code "\$apk"\)" = "\$VERSION_CODE"/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const {expo} = read('../app.json');

test('professional preview has a separate Android identity and consistent version', () => {
  assert.equal(expo.name, 'Amani Pro');
  assert.equal(expo.android.package, 'com.gi554.amani.pro.preview');
  assert.notEqual(expo.android.package, 'com.gi554.amani.preview');
  assert.equal(expo.version, read('../package.json').version);
  assert.deepEqual(expo.platforms, ['android']);
});

test('preview excludes Android backup, overlays and broad storage permissions', () => {
  assert.equal(expo.android.allowBackup, false);
  for (const name of ['SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE']) {
    assert.ok(expo.android.blockedPermissions.includes('android.permission.' + name));
  }
});

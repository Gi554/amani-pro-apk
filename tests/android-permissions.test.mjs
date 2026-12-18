import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkPermissions} from '../scripts/check-permissions.mjs';

const android=JSON.parse(readFileSync(new URL('../app.json',import.meta.url))).expo.android;
const entry=name=>({$:{'android:name':name}});
const manifest={$:{package:android.package},application:[{$:{'android:allowBackup':String(android.allowBackup)}}],
  'uses-permission':[...android.permissions,'android.permission.INTERNET','android.permission.USE_BIOMETRIC'].map(entry)};

test('permissions for calls and authentication without broad storage or overlay access',()=>{
  for(const name of ['READ_EXTERNAL_STORAGE','WRITE_EXTERNAL_STORAGE','SYSTEM_ALERT_WINDOW']){
    assert.ok(android.blockedPermissions.includes('android.permission.'+name));
  }
  checkPermissions(manifest);
  assert.throws(()=>checkPermissions({...manifest,$:{package:'com.gi554.amani.preview'}}),/package/);
  for(const name of ['debuggable','usesCleartextTraffic']){
    assert.throws(()=>checkPermissions({...manifest,application:[{$:{'android:allowBackup':'false',['android:'+name]:'true'}}]}));
  }
  assert.throws(()=>checkPermissions({...manifest,application:[{$:{'android:allowBackup':'true'}}]}),/backup/);
  assert.throws(()=>checkPermissions({...manifest,'uses-permission-sdk-23':[entry('android.permission.READ_MEDIA_AUDIO')]}),/Unexpected/);
  assert.throws(()=>checkPermissions({...manifest,'uses-permission':[]}),/Missing/);
});

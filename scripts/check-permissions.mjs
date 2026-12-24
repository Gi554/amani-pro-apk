import deployment from '../deployment.cjs';
import assert from 'node:assert/strict';
import {globSync} from 'node:fs';
import {createRequire} from 'node:module';
const {AndroidConfig}=createRequire(import.meta.url)('expo/config-plugins');

const required=['INTERNET','CAMERA','RECORD_AUDIO','MODIFY_AUDIO_SETTINGS','ACCESS_NETWORK_STATE','USE_BIOMETRIC'];
export function checkPermissions(manifest){
  assert.equal(manifest.$.package,deployment.androidPackage,'Unexpected Android package');
  const app=manifest.application[0].$;
  assert.notEqual(app['android:usesCleartextTraffic'],'true','Cleartext traffic enabled');
  assert.notEqual(app['android:debuggable'],'true','Debuggable release');
  assert.equal(app['android:allowBackup'],'false','Android backup must stay disabled');
  const allowed=new Set([...required,'USE_FINGERPRINT','VIBRATE','WAKE_LOCK'].map(name=>'android.permission.'+name));
  allowed.add(manifest.$.package+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION');
  const requested=new Set();
  for(const [tag,entries] of Object.entries(manifest)){
    if(!tag.startsWith('uses-permission'))continue;
    for(const entry of entries)requested.add(entry.$['android:name']);
  }
  if(import.meta.main)console.log('Android permissions',Array.from(requested).sort());
  for(const name of requested)assert.ok(allowed.has(name),'Unexpected permission '+name);
  for(const name of required)assert.ok(requested.has('android.permission.'+name),'Missing permission '+name);
}
if(import.meta.main){
  const paths=globSync('android/app/build/intermediates/**/processReleaseMainManifest/**/AndroidManifest.xml');
  assert.ok(paths.length,'Missing merged release manifest');
  for(const path of paths){
    const {manifest}=await AndroidConfig.Manifest.readAndroidManifestAsync(path);
    checkPermissions(manifest);
    if(process.env.EXPECTED_VERSION_CODE){
      assert.equal(manifest.$['android:versionCode'],process.env.EXPECTED_VERSION_CODE);
      assert.equal(manifest.$['android:versionName'],createRequire(import.meta.url)('../package.json').version);
    }
  }
}

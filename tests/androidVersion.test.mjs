import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import versioning from '../scripts/android-version.cjs';
import plugin from '../scripts/with-pro-version.cjs';

const {reserve,consume,releaseName}=versioning;
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const {expo}=JSON.parse(read('app.json'));
const pkg=JSON.parse(read('package.json'));
const prefix='refs/tags/android-build/';

test('versions agree and names include the native build number',()=>{
  assert.equal(expo.version,pkg.version);
  const lock=JSON.parse(read('package-lock.json'));
  assert.equal(lock.version,pkg.version);
  assert.equal(lock.packages[''].version,pkg.version);
  assert.equal(releaseName(12),'Amani-Pro-'+pkg.version+'-12');
  assert.throws(()=>releaseName(1));
  assert.throws(()=>releaseName(3.5));
});

test('fresh workflows and reruns share one append-only sequence even on the same commit',()=>{
  const refs=['refs/tags/v0.1.0'];
  const run=()=>reserve(()=>[...refs],ref=>refs.push(ref));
  assert.equal(run(),2);
  assert.equal(run(),3);
  refs.push(prefix+'10',prefix+'9');
  assert.equal(run(),11);
});

test('a collision or a lost response burns the number even when the SHA is identical',()=>{
  const refs=[];
  const code=reserve(()=>[...refs],ref=>{
    refs.push(ref);
    if(refs.length===1)throw Error('conflict');
  });
  assert.equal(code,3);
  assert.deepEqual(refs,[prefix+'2',prefix+'3']);
});

test('no fallback to a static number on failure or overflow',()=>{
  assert.throws(()=>reserve(()=>[],()=>{throw Error('denied')}),/denied/);
  assert.throws(()=>reserve(()=>[prefix+'2100000000'],assert.fail),/versionCode/);
  assert.throws(()=>reserve(()=>[prefix+'oops'],assert.fail),/reference/);
});

test('Gradle reservation is single use and scoped to the selected commit',t=>{
  const dir=mkdtempSync(join(tmpdir(),'amani-version-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'ticket');
  const create=()=>writeFileSync(file,JSON.stringify({code:12,sha:'demo',version:pkg.version}));
  create();
  assert.equal(consume(file,'demo'),12);
  assert.throws(()=>consume(file,'demo'),/ENOENT/);
  create();
  assert.throws(()=>consume(file,'other'),/Stale/);
});

test('Expo replaces the generated versionCode and fails on an unknown Gradle template',()=>{
  const output=plugin.inject('defaultConfig {\n    versionCode 2\n    versionName "0.2.0"\n}');
  assert.match(output,/scripts\/android-version\.cjs/);
  assert.equal(plugin.inject(output),output);
  assert.throws(()=>plugin.inject('defaultConfig {}'),/versionCode/);
});

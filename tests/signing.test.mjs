import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateKey} from 'node:crypto';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import signing from '../scripts/with-pro-signing.cjs';
import {createKey, files, fingerprint, sendKey} from '../scripts/create-signing-key.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const gradle=`    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution!
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }`;

test('la version diffusée utilise la clé permanente, jamais la clé de débogage',()=>{
  const output=signing.inject(gradle);
  assert.match(output,/release \{\s*\/\/ Caution!\s*signingConfig signingConfigs\.amaniPro/);
  assert.match(output,/debug \{\s*signingConfig signingConfigs\.debug/);
  assert.equal(output.match(/signingConfigs\.debug/g).length,1);
  assert.equal(signing.inject(output),output);
  assert.match(output,/':app:packageRelease'[\s\S]*throw new GradleException/);
  assert.throws(()=>signing.inject('android {}'),/template/);
});

test('une clé est créée hors du dépôt, sans copie en clair, et n’est jamais remplacée',t=>{
  const root=mkdtempSync(join(tmpdir(),'amani-cle-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const folder=join(root,'cle');
  createKey(folder);
  assert.deepEqual(readdirSync(folder).sort(),Object.values(files).sort());
  assert.match(readFileSync(join(folder,files.password),'utf8'),/^[\w-]{32}$/);
  assert.match(fingerprint(folder),/^[0-9a-f]{64}$/);
  const before=readFileSync(join(folder,files.key));
  assert.throws(()=>createKey(folder),/EEXIST/);
  assert.deepEqual(readFileSync(join(folder,files.key)),before);
  assert.throws(()=>createPrivateKey(before));
});

test('l’envoi refuse d’écraser une clé et ne met aucun secret dans les arguments',t=>{
  const root=mkdtempSync(join(tmpdir(),'amani-cle-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  createKey(join(root,'cle'));
  const folder=join(root,'cle');
  const calls=[];
  sendKey(folder,(args,input)=>{calls.push({args,input});return '';});
  const password=readFileSync(join(folder,files.password),'utf8');
  assert.ok(calls.every(({args})=>!args.join(' ').includes(password)));
  assert.equal(calls.at(-1).args[2],'AMANI_PRO_KEYSTORE_BASE64');
  const refused=[];
  assert.throws(()=>sendKey(folder,args=>{refused.push(args);return 'AMANI_PRO_KEYSTORE_BASE64\t2027';}),/déjà/);
  assert.equal(refused.length,1);
});

test('la compilation exige la clé, vérifie le certificat et n’en fabrique pas d’autre',()=>{
  const workflow=read('../.github/workflows/android-preview.yml');
  assert.doesNotMatch(workflow,/keytool|androiddebugkey|debug\.keystore/);
  assert.ok(workflow.indexOf('Require the permanent signing key')<workflow.indexOf('npm ci'));
  assert.match(workflow,/certificate SHA-256 digest: \$EXPECTED_CERT/);
  assert.match(workflow,/trap 'rm -f/);
  for(const path of ['p12','keystore','jks'])assert.match(read('../.gitignore'),new RegExp('^\\*\\.'+path+'$','m'));
});

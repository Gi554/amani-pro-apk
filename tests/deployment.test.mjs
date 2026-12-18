import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import deployment from '../deployment.cjs';
import configure from '../app.config.js';
import {payoutTestEnabled,resourceUploadsEnabled,createProApi} from '../src/api/proApi.ts';
import {alertsEnabled} from '../src/navigation/alertAccess.ts';

const {expo:config}=JSON.parse(readFileSync(new URL('../app.json',import.meta.url),'utf8'));

test('preview keeps a separate session, known API origin and test-only features',async()=>{
  assert.equal(deployment.name,'preview');
  assert.equal(deployment.testOnly,true);
  assert.equal(deployment.sessionKey,'amani.pro.preview.session.v1');
  assert.equal(deployment.androidPackage,config.android.package);
  assert.equal(deployment.apiOrigin,'https://api-test.amanibj.com');
  assert.ok(payoutTestEnabled);
  assert.equal(resourceUploadsEnabled,false);
  assert.equal(alertsEnabled,false);
  const api=createProApi(async url=>{
    assert.equal(new URL(url).origin,deployment.apiOrigin);
    return Response.json([]);
  });
  await api.agenda('fake','slots',1,2,new AbortController().signal);
});

test('Expo rejects mismatched Android identity, backup and unconfigured environments',t=>{
  const previous=process.env.AMANI_PRO_ENV;
  t.after(()=>{
    if(previous===undefined)delete process.env.AMANI_PRO_ENV;
    else process.env.AMANI_PRO_ENV=previous;
  });
  delete process.env.AMANI_PRO_ENV;
  assert.equal(configure({config}),config);
  process.env.AMANI_PRO_ENV='preview';
  for(const change of [{package:'org.example.other'},{allowBackup:true}]){
    assert.throws(()=>configure({config:{...config,android:{...config.android,...change}}}),/paquet Android/);
  }
  for(const name of ['production','unknown','']){
    process.env.AMANI_PRO_ENV=name;
    assert.throws(()=>configure({config}),/indisponible/);
  }
});

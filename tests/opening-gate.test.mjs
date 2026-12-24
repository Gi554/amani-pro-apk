import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningGate,openingAllowed} from '../src/navigation/openingGate.ts';

const store=(value=null)=>{
  const box={value,writes:0};
  return {box,read:async()=>box.value,write:async next=>{box.value=next;box.writes++;}};
};

test('l’ouverture se montre une seule fois par téléphone',async()=>{
  const phone=store();
  const first=createOpeningGate(phone,()=>true);
  assert.equal(first.snapshot(),'reading');
  await Promise.all([first.load(),first.load()]);
  assert.equal(first.snapshot(),'show');
  assert.equal(phone.box.writes,0,'pas encore vue');
  first.finish();first.finish();
  assert.equal(first.snapshot(),'done');
  assert.equal(phone.box.writes,1);
  const second=createOpeningGate(phone,()=>true);
  await second.load();
  assert.equal(second.snapshot(),'done');
});

test('hors saison, rien n’est lu ni montré',async()=>{
  let reads=0;
  const gate=createOpeningGate({read:async()=>{reads++;return null;},write:async()=>{}},()=>false);
  assert.equal(gate.snapshot(),'done');
  await gate.load();
  assert.equal(reads,0);
});

test('un stockage illisible ou bloqué laisse passer la connexion',async()=>{
  const broken=createOpeningGate({read:async()=>{throw Error('x');},write:async()=>{}},()=>true);
  await broken.load();
  assert.equal(broken.snapshot(),'done');
  const stuck=createOpeningGate({read:()=>new Promise(()=>{}),write:async()=>{}},()=>true,10);
  await stuck.load();
  assert.equal(stuck.snapshot(),'done');
});

test('un échec d’écriture ne bloque rien et prévient les écrans',async()=>{
  const gate=createOpeningGate({read:async()=>null,write:async()=>{throw Error('x');}},()=>true);
  const seen=[];
  const stop=gate.subscribe(()=>seen.push(gate.snapshot()));
  await gate.load();
  gate.finish();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(seen,['show','done']);
  stop();
});

test('jamais dans un espace déverrouillé, là où arrivent appels et alertes',()=>{
  for(const step of ['loading','login','locked'])assert.equal(openingAllowed(step,false),true);
  for(const step of ['verified','code','recovery','clear-failed'])assert.equal(openingAllowed(step,false),false);
  assert.equal(openingAllowed('login',true),false);
});

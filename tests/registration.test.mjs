import test from 'node:test';
import assert from 'node:assert/strict';
import {createProSession} from '../src/services/proSession.ts';
import {createProApi} from '../src/api/proApi.ts';
import {prepareRegistration} from '../src/services/registration.ts';

const email='demo@example.invalid';
const input={email,role:'PROFESSIONAL',firstName:'Démo',lastName:'Fictif',gender:'FEMALE',
  phone:'+229 01 00 00 00 00',languages:'FR, fon, FR',bio:'Une présentation fictive pour les tests.',
  country:'Bénin',timezone:'Africa/Porto-Novo',specialty:'Exemple',years:'3',password:'fiction1',
  confirmation:'fiction1',motivation:'Une motivation rédigée uniquement pour ce test.',availability:'Soirs',
  document:{uri:'content://picker/demo.pdf',type:'application/pdf',size:128},title:'Diplôme'};
const volunteer={...input,role:'VOLUNTEER',document:undefined,years:'',specialty:''};
async function setup(steps){
  const calls=[],stored=[];
  const api=createProApi(async(url,init)=>{
    calls.push({path:new URL(url).pathname,...init});
    const response=await steps.shift();
    if(!response)throw Error('offline');
    return Response.json(response[1],{status:response[0]});
  });
  const session=createProSession(api,{read:async()=>null,write:async s=>stored.push(s),clear:async()=>{}},
    async()=>true,()=>true);
  await session.restore();
  return {calls,stored,session};
}
test('specialist registration submits one neutral file and deduplicated languages',async t=>{
  const append=t.mock.method(FormData.prototype,'append',()=>{});
  const {calls,session,stored}=await setup([[201,{email,recovery_code:'secret'}]]);
  const data=prepareRegistration(input);
  const values=Object.fromEntries(append.mock.calls.map(c=>c.arguments));
  assert.deepEqual(values.certification_document,{uri:input.document.uri,name:'justificatif.pdf',type:'application/pdf'});
  assert.equal(values.role,'PROFESSIONAL');
  assert.equal(values.languages,'["fr","fon"]');
  assert.equal(values.years_of_experience,'3');
  for(const key of ['confirmation','availability','motivation'])assert.ok(!(key in values));
  const first=session.register(data);
  await assert.rejects(session.register(data),/busy/);
  await first;
  assert.equal(calls.length,1);
  assert.equal(calls[0].path,'/api/pro/register/');
  assert.equal(calls[0].headers['Content-Type'],undefined);
  assert.equal(calls[0].body,data.form);
  assert.deepEqual(session.snapshot(),{step:'code',purpose:'ACCOUNT_VERIFICATION'});
  assert.deepEqual(stored,[]);
});
test('volunteer can apply without a diploma and then activate the matching role',async()=>{
  const {calls,session}=await setup([[201,{email}],[200,{access:'test',refresh:'demo'}],
    [200,{user_id:4,id:3,email,role:'VOLUNTEER',certification_status:'PENDING'}]]);
  await session.register(prepareRegistration(volunteer));
  assert.equal(calls[0].path,'/api/volunteer/register/');
  for(const key of ['role','specialty','years_of_experience','certification_document'])assert.equal(calls[0].body.has(key),false);
  assert.equal(calls[0].body.get('motivation'),input.motivation);
  await session.verify('123456');
  assert.equal(JSON.parse(calls[1].body).purpose,'ACCOUNT_VERIFICATION');
  assert.equal(session.snapshot().approved,false);
});
test('validation prevents incomplete applications and unsupported uploads',()=>{
  for(const patch of [{years:'0'},{document:null},{gender:''},{languages:','},{bio:'abc'},{specialty:''},
    {email:'invalid'},{phone:'1'},{confirmation:'wrong'},{firstName:'x'}]){
    assert.throws(()=>prepareRegistration({...input,...patch}));
  }
  for(const patch of [{size:0},{size:10485761},{uri:'https://example.invalid/'},{type:'text/html'}]){
    assert.throws(()=>prepareRegistration({...input,document:{...input.document,...patch}}),/document/);
  }
  for(const patch of [{motivation:'short'},{availability:''}]){
    assert.throws(()=>prepareRegistration({...volunteer,...patch}),/commitment/);
  }
});
test('a lost response offers code verification without replaying the file',async()=>{
  for(const reply of [null,[502,{}],[201,{email:'other@example.invalid'}]]){
    const {session,calls}=await setup([reply]);
    const data=prepareRegistration(volunteer);
    await session.register(data);
    assert.equal(session.snapshot().uncertain,true);
    await assert.rejects(session.register(data),/denied/);
    assert.equal(calls.length,1);
  }
});
test('a role change never authorizes a different profile',async()=>{
  const {session,stored}=await setup([[201,{email}],[200,{access:'a',refresh:'r'}],
    [200,{id:1,user_id:2,email,role:'PROFESSIONAL'}]]);
  await session.register(prepareRegistration(volunteer));
  await assert.rejects(session.verify('123456'),/denied/);
  assert.deepEqual(stored,[]);
});
test('a background transition retires the pending submission and preserves the activation step',async()=>{
  const gate=Promise.withResolvers();
  const {session,calls}=await setup([gate.promise]);
  const task=session.register(prepareRegistration(volunteer));
  session.lock();
  gate.resolve([201,{email}]);
  await assert.rejects(task,/cancelled/);
  assert.equal(session.snapshot().uncertain,true);
  assert.equal(calls.length,1);
});
test('server validation remains correctable without exposing the response',async()=>{
  for(const [status,data,reason] of [[400,{email:['private']},/existing/],[413,{},/document/],[429,{},/limited/]]){
    const {session}=await setup([[status,data]]);
    await assert.rejects(session.register(prepareRegistration(volunteer)),reason);
    assert.equal(session.snapshot().step,'login');
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createProSession} from '../src/services/proSession.ts';
import {createProApi} from '../src/api/proApi.ts';

const email='demo@example.invalid';
const login={email,'2fa_required':true};
const pair={access:'short',refresh:'long'};
const profile={email,user_id:5,id:9,role:'PROFESSIONAL',certification_status:'APPROVED'};
const saved=JSON.stringify({...pair,userId:5,profileId:9,role:'PROFESSIONAL'});
const active=()=>true;
async function setup(steps,initial=null,auth=active){
  const calls=[];
  const vault={value:initial,read:async()=>vault.value,write:async value=>{vault.value=value;},clear:async()=>{vault.value=null;}};
  const api=createProApi(async(url,init)=>{
    calls.push([new URL(url).pathname,init.method,init.headers.Authorization,init.body&&JSON.parse(init.body)]);
    const [status,data]=await steps.shift();
    return Response.json(data,{status});
  });
  const session=createProSession(api,vault,auth,active);
  await session.restore();
  return {session,vault,calls};
}

for(const role of ['PROFESSIONAL','VOLUNTEER']){
  test('OTP then role verification for '+role,async()=>{
    const {session,calls,vault}=await setup([[200,login],[200,pair],[200,{...profile,role}]]);
    await session.login(' Demo@example.invalid ','fiction');
    assert.equal(session.snapshot().step,'code');
    await assert.rejects(session.resend(),/denied/);
    assert.equal(vault.value,null);
    await session.verify('123456');
    assert.deepEqual(calls,[
      ['/api/pro/login/','POST',undefined,{email,password:'fiction'}],
      ['/api/verify-otp/','POST',undefined,{email,purpose:'LOGIN_2FA',code:'123456'}],
      ['/api/pro/profile/','GET','Bearer short',undefined],
    ]);
    assert.deepEqual(session.snapshot(),{step:'verified',identity:{userId:5,profileId:9,role},approved:true,application:{status:'approved',documents:null}});
    assert.doesNotMatch(vault.value,/123456|fiction|demo@/);
    await session.logout();
    assert.equal(vault.value,null);
    assert.equal(session.snapshot().step,'login');
  });
}

test('activation is explicit and distinct from professional approval',async()=>{
  const {session,calls}=await setup([[403,{verification_required:true,email}],[200,{message:'ok'}],
    [200,pair],[200,{...profile,certification_status:'PENDING'}]]);
  await session.login(email,'fiction');
  await session.resend();
  await session.verify('123456');
  assert.equal(calls[1][0],'/api/resend-otp/');
  assert.equal(calls[1][3].purpose,'ACCOUNT_VERIFICATION');
  assert.equal(calls[2][3].purpose,'ACCOUNT_VERIFICATION');
  assert.equal(session.snapshot().approved,false);
});

test('refusal, throttling and suspicious challenges never advance',async()=>{
  for(const [status,data,error] of [[403,{},/denied/],[401,{},/credentials/],[429,{},/limited/],
    [503,{},/unavailable/],[200,pair,/unavailable/],[200,{...login,email:'other@example.invalid'},/denied/]]){
    const {session,vault,calls}=await setup([[status,data]]);
    await assert.rejects(session.login(email,'fiction'),error);
    assert.equal(session.snapshot().step,'login');
    assert.equal(vault.value,null);
    assert.equal(calls.length,1);
  }
});
test('invalid or expired codes remain retryable without persistence',async()=>{
  const {session,vault,calls}=await setup([[200,login],[400,{}]]);
  await session.login(email,'fiction');
  await assert.rejects(session.verify('abc'),/code/);
  await assert.rejects(session.verify('123456'),/code/);
  assert.equal(calls.length,2);
  assert.equal(vault.value,null);
  assert.equal(session.snapshot().step,'code');
});
test('patient, missing profile or mismatched identity never create a session',async()=>{
  for(const response of [[200,{...profile,role:'PATIENT'}],[404,{}],[403,{}],
    [200,{...profile,email:'wrong@example.invalid'}],[200,{...profile,id:0}]]){
    const {session,vault}=await setup([[200,login],[200,pair],response]);
    await session.login(email,'fiction');
    await assert.rejects(session.verify('123456'),/denied/);
    assert.equal(session.snapshot().step,'login');
    assert.equal(vault.value,null);
  }
});

test('restart requires device approval and a fresh profile after a single renewal',async()=>{
  let allowed=false;
  const {session,calls,vault}=await setup([[401,{}],[200,{access:'next',refresh:'rotated'}],[200,profile]],saved,()=>allowed);
  assert.equal(session.snapshot().step,'locked');
  await assert.rejects(session.unlock(),/locked/);
  assert.equal(calls.length,0);
  allowed=true;
  await session.unlock();
  assert.equal(session.snapshot().step,'verified');
  assert.equal(calls[1][0],'/api/pro/token/refresh/');
  assert.deepEqual(calls[1][3],{refresh:'long'});
  assert.equal(calls[2][2],'Bearer next');
  assert.equal(JSON.parse(vault.value).refresh,'rotated');
  session.lock();
  assert.deepEqual(session.snapshot(),{step:'locked'});
});
test('session revocation clears storage, temporary outages keep the lock',async()=>{
  for(const [steps,clear] of [[[[401,{}],[401,{}]],true],[[[503,{}]],false],
    [[[200,{...profile,user_id:12}]],true],[[[200,{...profile,role:'VOLUNTEER'}]],true]]){
    const {session,vault}=await setup(steps,saved);
    await assert.rejects(session.unlock());
    assert.equal(vault.value===null,clear);
    assert.equal(session.snapshot().step,clear?'login':'locked');
  }
});
test('a delayed verification cannot open a locked or replaced session',async()=>{
  for(const action of ['lock','logout']){
    const reply=Promise.withResolvers();
    const {session,vault}=await setup([[200,login],reply.promise]);
    await session.login(email,'fiction');
    const pending=session.verify('123456');
    await assert.rejects(session.verify('123456'),/busy/);
    await session[action]();
    reply.resolve([200,pair]);
    await assert.rejects(pending,/cancelled/);
    assert.equal(vault.value,null);
    assert.notEqual(session.snapshot().step,'verified');
  }
});
test('logout waits for a secure write in flight then clears it',async()=>{
  const {session,vault}=await setup([[200,login],[200,pair],[200,profile]]);
  const started=Promise.withResolvers(),gate=Promise.withResolvers();
  vault.write=async value=>{started.resolve();await gate.promise;vault.value=value;};
  await session.login(email,'fiction');
  const verifying=session.verify('123456');
  await started.promise;
  const done=session.logout();
  gate.resolve();
  await assert.rejects(verifying,/cancelled/);
  await done;
  assert.equal(vault.value,null);
  assert.equal(session.snapshot().step,'login');
});
test('failed removal blocks both unlock and sign-in until cleanup succeeds',async()=>{
  const {vault,session,calls}=await setup([],saved);
  const clear=vault.clear;
  vault.clear=async()=>{throw Error('device');};
  await assert.rejects(session.logout(),/storage/);
  assert.equal(session.snapshot().step,'clear-failed');
  await assert.rejects(session.unlock(),/denied/);
  await assert.rejects(session.login(email,'fiction'),/denied/);
  assert.equal(calls.length,0);
  vault.clear=clear;
  await session.logout();
  assert.equal(vault.value,null);
  assert.equal(session.snapshot().step,'login');
});
test('an unavailable secure store cannot silently create a session',async()=>{
  const {vault,session}=await setup([[200,login],[200,pair],[200,profile]]);
  vault.write=async()=>{throw Error('device');};
  await session.login(email,'fiction');
  await assert.rejects(session.verify('123456'),/device/);
  assert.equal(session.snapshot().step,'login');
  assert.equal(vault.value,null);
});
test('a lost response is not replayed and transport errors are sanitized',async()=>{
  let attempts=0;
  const api=createProApi(async()=>{attempts++;throw Error('private');});
  await assert.rejects(api.login(email,'fiction',new AbortController().signal),{message:'offline'});
  assert.equal(attempts,1);
});

test('reset uses its own code and cannot create or persist a session',async()=>{
  const {session,calls,vault}=await setup([[200,{message:'ok'}],[200,{message:'ok',...pair}]]);
  await session.forgot(' Demo@example.invalid ');
  assert.deepEqual(session.snapshot(),{step:'recovery'});
  await assert.rejects(session.verify('123456'),/denied/);
  await assert.rejects(session.resend(),/denied/);
  await session.reset('012345','fiction1','fiction1');
  assert.equal(session.snapshot().step,'login');
  assert.equal(vault.value,null);
  assert.deepEqual(calls,[
    ['/api/forgot-password/','POST',undefined,{email}],
    ['/api/reset-password/','POST',undefined,{email,code:'012345',new_password:'fiction1'}]
  ]);
});

test('invalid recovery input stays local and expired codes never succeed',async()=>{
  const {session,calls,vault}=await setup([[200,{message:'ok'}],[400,{error:'expired'}]]);
  await session.forgot(email);
  await assert.rejects(session.reset('abc','fiction1','fiction1'),/reset-code/);
  await assert.rejects(session.reset('123456','short','short'),/password/);
  await assert.rejects(session.reset('123456','fiction1','fiction2'),/mismatch/);
  assert.equal(calls.length,1);
  await assert.rejects(session.reset('123456','fiction1','fiction1'),/reset-code/);
  assert.equal(session.snapshot().step,'recovery');
  assert.equal(vault.value,null);
});
test('ambiguous or throttled reset is never replayed and a late reply is ignored',async()=>{
  for(const step of [[429,{}],[503,{}],[200,{}]]){
    const {session,calls}=await setup([[200,{message:'ok'}],step]);
    await session.forgot(email);
    await assert.rejects(session.reset('123456','fiction1','fiction1'),/limited|unavailable/);
    assert.equal(calls.length,2);
    assert.equal(session.snapshot().step,'recovery');
  }
  const gate=Promise.withResolvers();
  const {session}=await setup([[200,{message:'ok'}],gate.promise]);
  await session.forgot(email);
  const pending=session.reset('123456','fiction1','fiction1');
  await session.logout();
  gate.resolve([200,{message:'ok'}]);
  await assert.rejects(pending,/cancelled/);
  assert.equal(session.snapshot().step,'login');
});

test('refresh reads only the profile and keeps document links out of the session and vault',async()=>{
  const certifications=[{id:1,name:'Diplôme',document:'https://secret.invalid'},{id:2,name:'file:///secret'}];
  const {session,calls,vault}=await setup([[200,{...profile,certification_status:'PENDING',certifications}],
    [200,{...profile,certifications:[]}]],saved);
  await assert.rejects(session.refresh(),/denied/);
  await session.unlock();
  assert.deepEqual(session.snapshot().application,{status:'pending',documents:[{id:1,title:'Diplôme'},{id:2,title:'Justificatif'}]});
  assert.equal(vault.value,saved);
  await session.refresh();
  assert.deepEqual(session.snapshot().application,{status:'approved',documents:[]});
  assert.deepEqual(calls.map(c=>c.slice(0,2)),Array(2).fill(['/api/pro/profile/','GET']));
});

test('interview, refusal, invalid states and validation follow the volunteer dossier',async()=>{
  const role='VOLUNTEER';
  const cases=[['PENDING','DOSSIER','pending'],['PENDING','INTERVIEW','interview'],
    ['APPROVED','INTERVIEW','unknown'],['APPROVED','REJECTED','rejected'],['REJECTED',null,'rejected'],
    ['OTHER',null,'unknown'],['APPROVED','VALIDATED','approved']];
  const {session}=await setup(cases.map(([certification_status,volunteer_application_stage])=>
    [200,{...profile,role,certification_status,volunteer_application_stage,certifications:[{id:0}]}]),
    JSON.stringify({...JSON.parse(saved),role}));
  for(const [i,[,,status]] of cases.entries()){
    await (i===0?session.unlock():session.refresh());
    assert.deepEqual(session.snapshot().application,{status,documents:null});
    assert.equal(session.snapshot().approved,status==='approved');
  }
});

test('account changes in secure storage stop refresh before another request',async()=>{
  const {session,calls,vault}=await setup([[200,profile]],saved);
  await session.unlock();
  vault.value=JSON.stringify({...JSON.parse(saved),profileId:10});
  await assert.rejects(session.refresh(),/denied/);
  assert.equal(calls.length,1);
  assert.equal(vault.value,null);
  assert.equal(session.snapshot().step,'login');
});

test('refresh never restores stale approval after a server failure or denial',async()=>{
  for(const status of [503,403]){
    const {session}=await setup([[200,profile],[status,{}]],saved);
    await session.unlock();
    await assert.rejects(session.refresh());
    assert.deepEqual(session.snapshot(),{step:status===503?'locked':'login'});
  }
});

test('locking during refresh discards the late dossier',async()=>{
  let finish;
  const pending=new Promise(resolve=>{finish=resolve;});
  const {session,calls}=await setup([[200,profile],pending],saved);
  await session.unlock();
  const attempt=session.refresh();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,2);
  await assert.rejects(session.refresh(),/busy/);
  session.lock();
  finish([200,profile]);
  await assert.rejects(attempt);
  assert.deepEqual(session.snapshot(),{step:'locked'});
});

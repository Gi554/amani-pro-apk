import test from 'node:test';
import assert from 'node:assert/strict';
import {turnLease} from '../src/services/turnLease.ts';
import {createCalls} from '../src/services/calls.ts';

const id='00000000-0000-4000-8000-000000000001';
const data={call_id:id,ttl_seconds:600,urls:['turn:relay.invalid:3478?transport=udp',
  'turns:relay.invalid:443?transport=tcp'],username:'demo',credential:'example'};
const reply={status:200,data};

test('credentials are scoped to a validated call and use the authenticated transport',async()=>{
  const seen=[];
  const calls=createCalls(async(path,signal)=>{seen.push({path,signal});return reply;},assert.fail);
  const signal=new AbortController().signal;
  assert.throws(()=>calls.relay('../',signal),/invalid-call-id/);
  assert.equal(await calls.relay(id,signal),reply);
  assert.deepEqual(seen,[{path:'/api/calls/turn-credentials/'+id+'/',signal}]);
});

test('renew at 80 percent and pass only WebRTC fields to the peer',async()=>{
  let now=0;
  const installed=[];
  const lease=turnLease(async()=>reply,s=>installed.push(s),()=>now);
  await lease.update(id);
  now=479999;await lease.update(id);
  assert.deepEqual(installed,[{urls:data.urls,username:'demo',credential:'example'}]);
  now++;await lease.update(id);
  assert.equal(installed.length,2);
});

test('refused or closed calls terminate negotiation',async()=>{
  for(const status of [401,403,404,410]){
    await assert.rejects(turnLease(async()=>({status}),assert.fail).update(id),/call-closed/);
  }
  await assert.rejects(turnLease(async()=>{throw Error('denied')},assert.fail).update(id),/call-closed/);
});

test('ignore malformed, mismatched or non-TURN endpoints',async()=>{
  const installed=[];
  for(const patch of [{call_id:'other'},{ttl_seconds:0},{ttl_seconds:86401},{username:''},{credential:'a b'},
    {urls:[]},...['https://bad.invalid','turn:a@b:3478','turn:b:99999','turns:b:443?transport=udp',
      'turn:host:3478/extra','turn:b:443?secret=test'].map(url=>({urls:[...data.urls,url]}))]){
    await turnLease(async()=>({status:200,data:{...data,...patch}}),s=>installed.push(s)).update(id);
  }
  assert.deepEqual(installed,[]);
});

test('a stalled endpoint cannot block starting and retries are spaced out',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let now=0,attempts=0,signal;
  const lease=turnLease(async(_,s)=>{signal=s;attempts++;return new Promise(()=>{});},assert.fail,()=>now);
  const first=lease.update(id);
  await lease.update(id);
  t.mock.timers.tick(3500);
  await first;
  assert.ok(signal.aborted);
  now=29999;await lease.update(id);
  assert.equal(attempts,1);
  now++;const next=lease.update(id);
  assert.equal(attempts,2);
  lease.cancel();await next;
});

test('late responses after pause are discarded and resume can retry',async()=>{
  let resolve;
  const installed=[];
  const lease=turnLease(()=>new Promise(r=>resolve=r),s=>installed.push(s));
  const first=lease.update(id);
  lease.cancel();resolve(reply);await first;
  assert.deepEqual(installed,[]);
  const second=lease.update(id);
  resolve(reply);await second;
  assert.equal(installed.length,1);
});

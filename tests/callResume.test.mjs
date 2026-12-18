import test from 'node:test';
import assert from 'node:assert/strict';
import {callResume} from '../src/services/callResume.ts';
import {createCalls} from '../src/services/calls.ts';

const id='10000000-0000-0000-0000-000000000001';
const call={id,media:'video',caller:7,receiver:9,consultationId:12,status:'pending'};
const current={...call,status:'active'};
const active=()=>true;

test('resume verifies the existing call without accepting, restarting, ending or sending signals',async()=>{
  const paths=[],listening=[];
  const api=createCalls(async path=>{
    paths.push(path);
    return {status:200,data:{id,call_type:'video',caller:7,receiver:9,consultation:12,status:'active'}};
  },assert.fail);
  const guard=callResume(api.detail,active,on=>listening.push(on));
  assert.equal(await guard.resume(call,active),'cancelled');
  guard.pause();
  assert.equal(await guard.resume(call,()=>false),'cancelled');
  assert.deepEqual(listening,[false]);
  assert.equal(await guard.resume(call,active),'resumed');
  assert.equal(await guard.resume(call,active),'cancelled');
  assert.deepEqual(paths,['/api/calls/call_detail/'+id+'/']);
  assert.deepEqual(listening,[false,true]);
});

test('a different room, participant, media or closed appointment never restores sound',async()=>{
  for(const patch of [{id:'other'},{caller:1},{receiver:7},{consultationId:null},{media:'audio'},
    {status:'ended'},{status:'pending'},{status:'rejected'}]){
    const guard=callResume(async()=>({...current,...patch}),active,on=>assert.equal(on,false));
    guard.pause();
    assert.equal(await guard.resume(call,active),'closed');
    assert.equal(await guard.resume(call,active),'cancelled');
  }
});

test('a second interruption, lock or hangup cancels late replies and blocks duplicate taps',async()=>{
  for(const action of ['pause','stop','lock']){
    const gate=Promise.withResolvers();
    let visible=true,requests=0;
    const guard=callResume(async()=>{requests++;return gate.promise;},active,on=>assert.equal(on,false));
    guard.pause();
    const attempt=guard.resume(call,()=>visible);
    assert.equal(await guard.resume(call,active),'cancelled');
    if(action==='lock')visible=false;
    else guard[action]();
    gate.resolve(current);
    assert.equal(await attempt,'cancelled');
    assert.equal(requests,1);
  }
});

test('after network loss only an explicit check with recovered WebRTC restores the session',async()=>{
  let online=false,connected=false;
  const listening=[];
  const guard=callResume(async()=>{if(!online)throw Error('offline');return current;},
    ()=>connected,on=>listening.push(on));
  guard.pause();
  assert.equal(await guard.resume(call,active),'offline');
  online=true;
  assert.equal(await guard.resume(call,active),'offline');
  connected=true;
  assert.deepEqual(listening,[false]);
  assert.equal(await guard.resume(call,active),'resumed');
  guard.pause();
  assert.equal(await guard.resume(call,active),'resumed');
  assert.deepEqual(listening,[false,true,false,true]);
});

test('access revoked during pause is terminal, unlike a temporary server failure',async()=>{
  for(const status of [401,403,404,410,503]){
    const api=createCalls(async()=>({status}),assert.fail);
    const guard=callResume(api.detail,active,enabled=>assert.equal(enabled,false));
    guard.pause();
    assert.equal(await guard.resume(call,active),status===503?'offline':'closed');
    if(status!==503)assert.equal(await guard.resume(call,active),'cancelled');
  }
});

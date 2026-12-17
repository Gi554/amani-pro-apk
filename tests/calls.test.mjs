import test from 'node:test';
import assert from 'node:assert/strict';
import { createCalls } from '../src/services/calls.ts';
const id='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002';
const row={id,call_type:'audio',status:'pending',caller_email:'private'};
test('appointment call is anonymous and excludes email from the model',async()=>{
  const service=createCalls(null,async(path,data)=>{
    assert.equal(path,'/api/calls/initiate_call/');assert.equal(data.consultation_id,7);
    assert.equal(data.is_anonymous,true);assert.equal(data.call_context,'appointment');
    return {status:201,data:row};
  });
  const first=service.start(4,'audio',7);
  await assert.rejects(service.start(4,'audio',7),/in-progress/);
  assert.equal('caller_email' in await first,false);
});
test('checks call identity on responses',async()=>{
  const service=createCalls(null,async()=>({status:200,data:row}));
  await assert.rejects(service.action(other,'accept'),/invalid-call/);
  await assert.rejects(service.action('../','end'),/invalid-call-id/);
});
test('isolates signaling by call and relays ICE',async()=>{
  const data={candidate:'demo'};
  const sample={call:id,id:other,signal_type:'ice_candidate',sender:1,data};
  const service=createCalls(async()=>({status:200,data:{results:[sample]}}),async(path,body)=>{
    assert.equal(path,'/api/calls/'+id+'/add_signal/');
    assert.deepEqual(body,{signal_type:'ice_candidate',data});
    return {status:201,data:sample};
  });
  await assert.rejects(service.signals(other),/invalid-signal/);
  assert.equal((await service.sendSignal(id,'ice_candidate',data)).sender,1);
});

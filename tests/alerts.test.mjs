import test from 'node:test';
import assert from 'node:assert/strict';
import {createProSession} from '../src/services/proSession.ts';
import {createProApi} from '../src/api/proApi.ts';
const base={bio:'Une présentation fictive suffisamment longue.',specialty:'Démo',country:'Bénin',languages:['fr'],years_of_experience:2};
const profile={...base,id:8,user_id:2,role:'PROFESSIONAL',certifications:[],certification_status:'APPROVED'};
async function setup(initial,...steps){
  steps.unshift([200,initial]);
  let stored=JSON.stringify({profileId:8,userId:2,role:initial.role,access:'test',refresh:'renew'});
  const calls=[];
  const api=createProApi(async(url,options)=>{
    calls.push({path:url,...options});
    const [status,data]=await steps.shift();
    return Response.json(data,{status});
  });
  const session=createProSession(api,{read:async()=>stored,write:async s=>{stored=s;},clear:async()=>{stored=null;}},
    async()=>true,()=>true);
  await session.restore();
  await session.unlock();
  return {session,calls,stored:()=>stored};
}




const pending={alerts:[{id:7,created_at:'2026-01-01T12:00:00Z',patient_name:'private',escalated:true}]};
const ack={status:'ACKNOWLEDGED',by_me:true,already_acknowledged:false};
async function opened(...steps){
  const ctx=await setup(profile,[200,profile],[200,pending],[200,profile],...steps);
  await ctx.session.openAlerts();
  assert.doesNotMatch(JSON.stringify(ctx.session.snapshot()),/private/);
  return ctx;
}
test('explicit confirmation only, distinguishes prior responder and lost replies',async()=>{
  for(const [result,expected] of [[[200,ack],'mine'],[[200,{...ack,already_acknowledged:true,by_me:false}],'other'],
    [[200,{...ack,by_me:false}],'unknown'],[[502,{}],'unknown'],[undefined,'unknown']]){
    const {session,calls}=await opened([200,pending],result);
    const task=session.acknowledgeAlert(7);
    await assert.rejects(session.acknowledgeAlert(7),/busy/);
    await task;
    assert.deepEqual(session.snapshot().alerts.receipt,{id:7,result:expected});
    assert.equal(calls.filter(c=>c.method==='POST').length,1);
    session.lock();
    assert.deepEqual(session.snapshot(),{step:'locked'});
  }
});
test('withdrawn or reassigned alert cannot be acknowledged',async()=>{
  const {session,calls}=await opened([200,{alerts:[]}]);
  await assert.rejects(session.acknowledgeAlert(7),/alert-refresh/);
  assert.ok(calls.every(c=>c.method==='GET'));
});

test('only a confirmed patient ID can open an existing verified private thread',async()=>{
  const id='00000000-0000-4000-8000-000000000001';
  const thread={id,type:'PRIVATE',participants:[{id:2},{id:4}],unread_count:1};
  const link={id:2,patient:15,patient_user_id:4,professional_id:8,is_active:true,status:'ACCEPTED'};
  const {session,calls}=await opened([200,pending],[200,{...ack,patient:{id:15,name:'private'}}],
    [200,profile],[200,[link]],[200,[thread]],[200,thread],[200,[]]);
  await session.acknowledgeAlert(7);
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/private/);
  await session.openAlertChat(7);
  assert.equal(session.snapshot().chat.thread.id,id);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});
test('a receipt cannot be reused for a different alert, guessed from a name or used after revocation',async()=>{
  for(const [selected,patient] of [[8,{id:15}],[7,{name:'private'}],[7,{id:15}]]){
    const {session,calls}=await opened([200,pending],[200,{...ack,patient}],[200,profile],[200,[]]);
    await session.acknowledgeAlert(7);
    await assert.rejects(session.openAlertChat(selected),/chat-access/);
    assert.ok(!calls.some(c=>c.path.includes('/messaging/')));
  }
});

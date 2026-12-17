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



const slot={id:1,professional:8,status:'AVAILABLE',starts_at:'2099-12-16T23:30:00Z',ends_at:'2099-12-17T01:00:00+01:00',
  professional_email:'private@example.invalid',notes:'private'};
const meeting={id:2,connection_detail:{professional_id:8,patient_detail:{name:'private'}},
  scheduled_for:slot.starts_at,status:'CONFIRMED',mode:'VIDEO',payment_reference:'private'};



const pending={...meeting,status:'REQUESTED'};
async function opened(...steps){
  const ctx=await setup(profile,[200,profile],[200,[pending]],[200,profile],...steps);
  await ctx.session.openAgenda('consultations');
  return ctx;
}
test('confirm or cancel only after checking owner, time and status',async()=>{
  for(const action of ['confirm','cancel']){
    const updated={...pending,status:action==='confirm'?'CONFIRMED':'CANCELLED'};
    const {session,calls}=await opened([200,pending],[200,updated],[200,[updated]]);
    await session.changeMeeting({id:2,action});
    assert.equal(session.snapshot().agenda.entries[0].code,updated.status);
    assert.ok(calls.at(-2).path.endsWith('/consultations/2/'+action+'/'));
    assert.equal(calls.at(-2).method,'POST');
  }
});
test('moves to a freshly checked slot and verifies confirmed response',async()=>{
  const updated={...meeting,availability_slot:1,scheduled_for:slot.starts_at};
  const {session,calls}=await opened([200,[slot]],[200,profile],[200,pending],[200,slot],[200,updated],[200,[updated]]);
  await session.chooseSlot(2);
  await session.changeMeeting({id:2,action:'reschedule',slotId:1});
  assert.deepEqual(JSON.parse(calls.at(-2).body),{availability_slot:1});
  assert.equal(session.snapshot().agenda.entries[0].code,'CONFIRMED');
});
test('stale appointment or booked slot prevents a write',async()=>{
  for(const [row,option] of [[meeting,slot],[pending,{...slot,status:'BOOKED'}],[{...pending,connection_detail:{}},slot]]){
    const {session,calls}=await opened([200,[slot]],[200,profile],[200,row],[200,option]);
    await session.chooseSlot(2);
    await assert.rejects(session.changeMeeting({id:2,action:'reschedule',slotId:1}),/agenda-conflict/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});
test('unconfirmed cancellation is never retried',async()=>{
  const {session,calls}=await opened([200,pending],[503,{}]);
  await assert.rejects(session.changeMeeting({id:2,action:'cancel'}),/agenda-unknown/);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});
test('start and complete are separate transitions with a confirmed refresh',async()=>{
  const active={...pending,status:'IN_PROGRESS'};
  const done={...pending,status:'COMPLETED'};
  const {session,calls}=await opened([200,pending],[200,active],[200,[active]],
    [200,profile],[200,active],[200,done],[200,[done]]);
  await session.changeMeeting({id:2,action:'start'});
  assert.equal(session.snapshot().agenda.entries[0].code,'IN_PROGRESS');
  await session.changeMeeting({id:2,action:'complete'});
  assert.equal(session.snapshot().agenda.entries[0].code,'COMPLETED');
  assert.deepEqual(calls.filter(c=>c.method==='POST').map(c=>new URL(c.path).pathname),
    ['/api/consultations/2/start/','/api/consultations/2/complete/']);
});
test('no premature closure or second start of a changed appointment',async()=>{
  for(const action of ['complete','start']){
    const {session,calls}=await opened([200,{...pending,status:'IN_PROGRESS'}]);
    await assert.rejects(session.changeMeeting({id:2,action}));
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});

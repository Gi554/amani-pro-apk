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



const slot={id:1,professional:8,status:'AVAILABLE',starts_at:'2026-12-16T23:30:00Z',ends_at:'2026-12-17T01:00:00+01:00',
  professional_email:'private@example.invalid',notes:'private'};
const meeting={id:2,connection_detail:{professional_id:8,patient_detail:{name:'private'}},
  scheduled_for:slot.starts_at,status:'CONFIRMED',mode:'VIDEO',payment_reference:'private'};


const visit={...meeting,status:'IN_PROGRESS',payment_required:false,
  connection_detail:{professional_id:8,patient_user_id:4,is_active:true,status:'ACCEPTED'}};
async function opened(detail){
  const ctx=await setup(profile,[200,profile],[200,[visit]],[200,profile],[200,detail]);
  await ctx.session.openAgenda('consultations');
  return ctx;
}
test('room checks selected appointment before opening transport, lock revokes it',async()=>{
  const {session,calls}=await opened(visit);
  let api;
  await session.prepareRoom(2,(room,transport)=>{
    assert.deepEqual(room,{id:2,user:2,peer:4,media:'video'});
    api=transport;
  });
  session.lock();
  assert.throws(()=>api.get('/api/calls/incoming/'),/denied/);
  assert.ok(calls.every(c=>c.method==='GET'));
});
test('no call if payment, modality, active assignment or appointment is missing',async()=>{
  for(const override of [{id:1},{payment_required:true},{status:'CANCELLED'},{mode:'CHAT'},
    {connection_detail:{...visit.connection_detail,is_active:false}},
    {connection_detail:{...visit.connection_detail,professional_id:9}}]){
    const {session}=await opened({...visit,...override});
    await assert.rejects(session.prepareRoom(2,()=>assert.fail()),/room-denied/);
  }
});

test('withdrawing a ring uses authenticated signaling, never completes a visit',async t=>{
  const original=globalThis.WebSocket;
  let socket;
  globalThis.WebSocket=class{
    constructor(url,protocols,options){socket=this;this.url=url;this.options=options;}
    send(value){this.frame=JSON.parse(value);}
    close(){this.closed=true;}
  };
  t.after(()=>{globalThis.WebSocket=original;});
  const {session,calls}=await opened(visit);
  let transport;
  await session.prepareRoom(2,(_,api)=>{transport=api;});
  const id='00000000-0000-4000-8000-000000000010';
  const attempt=transport.withdraw(id);
  assert.ok(socket.url.endsWith('/ws/call/'+id+'/'));
  assert.equal(socket.options.headers.Authorization,'Bearer test');
  socket.onopen();
  assert.deepEqual(socket.frame,{type:'call.ended',duration:0});
  socket.onmessage({data:'{"type":"call.ended"}'});
  await attempt;
  assert.ok(socket.closed);
  const late=transport.withdraw(id);
  session.lock();
  socket.onopen();
  await assert.rejects(late,/cancel-unconfirmed/);
  assert.equal(socket.frame,undefined);
  assert.ok(calls.every(c=>c.method==='GET'));
});

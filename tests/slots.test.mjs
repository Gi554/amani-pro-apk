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


const start=Date.parse(slot.starts_at),end=Date.parse(slot.ends_at);
async function opened(...steps){
  const ctx=await setup(profile,[200,profile],[200,[slot]],[200,profile],...steps);
  await ctx.session.openAgenda('slots');
  return ctx;
}
test('creates a future adjacent slot once and refreshes',async()=>{
  const added={...slot,id:2,starts_at:new Date(end),ends_at:new Date(end+60000)};
  const {session,calls}=await opened([200,[slot]],[201,added],[200,[slot,added]]);
  const input={action:'create',start:end,end:end+60000};
  const task=session.changeSlot(input);
  await assert.rejects(session.changeSlot(input),/busy/);
  await task;
  assert.equal(session.snapshot().agenda.entries.length,2);
  assert.deepEqual(calls.filter(c=>c.method!=='GET').map(c=>c.method),['POST']);
});
test('only free slots may change, including a new booking on another device',async()=>{
  for(const row of [{...slot,status:'BOOKED'},{...slot,professional:7},{...slot,ends_at:'2099-12-17T04:00:00Z'}]){
    const {session,calls}=await opened([200,[row]]);
    await assert.rejects(session.changeSlot({action:'remove',id:1}),/agenda-conflict/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});
test('check all pages for conflicts before publishing',async()=>{
  const {session,calls}=await opened([200,{results:[],next:'next'}],[200,[slot]]);
  await assert.rejects(session.changeSlot({action:'create',start,end}),/overlap/);
  assert.match(calls.at(-1).path,/page=2$/);
});
test('patch and withdrawal only address selected slot',async()=>{
  for(const action of ['edit','remove']){
    const edited={...slot,ends_at:new Date(end+60000)};
    const {session,calls}=await opened([200,[slot]],[200,action==='edit'?edited:{message:'ok'}],[200,[]]);
    await session.changeSlot({action,id:1,start,end:end+60000});
    assert.equal(calls.at(-2).method,action==='edit'?'PATCH':'DELETE');
    assert.match(calls.at(-2).path,/availability-slots\/1\/$/);
  }
});
test('no replay on ambiguous server error',async()=>{
  const {session,calls}=await opened([200,[slot]],[503,{}]);
  await assert.rejects(session.changeSlot({action:'remove',id:1}),/agenda-unknown/);
  assert.equal(calls.filter(c=>c.method==='DELETE').length,1);
  assert.equal(session.snapshot().agenda,undefined);
});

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


test('local day excludes tomorrow and hides patient details',async()=>{
  const d=new Date();d.setHours(12,0,0,0);
  const first={...meeting,scheduled_for:d.toISOString()};
  d.setDate(d.getDate()+1);
  const {session,calls}=await setup(profile,[200,profile],[200,[first,{...first,id:3,scheduled_for:d.toISOString()}]],
    [200,{results:[{professional_id:8,status:'PENDING',is_active:true}],next:'page'}]);
  await session.openDay();
  const {day}=session.snapshot();
  assert.equal(day.entries.length,1);
  assert.equal(day.pending,1);
  assert.equal(day.more,true);
  assert.doesNotMatch(JSON.stringify(day),/private/);
  assert.match(calls[2].path,/calendar\/\?start=.*&end=/);
  session.lock();
  assert.equal(session.snapshot().day,undefined);
});
test('missing calendar differs from an empty day',async()=>{
  const {session}=await setup(profile,[200,profile],[502,{}],[200,[]],[200,profile],[200,[]],[500,{}]);
  await session.openDay();
  assert.equal(session.snapshot().day.entries,null);
  assert.equal(session.snapshot().day.pending,0);
  await session.openDay();
  assert.deepEqual(session.snapshot().day.entries,[]);
  assert.equal(session.snapshot().day.pending,null);
});

test('day opens the selected appointment only after fresh ownership check',async()=>{
  for(const owner of [8,9]){
    const row={...meeting,scheduled_for:new Date().toISOString(),connection_detail:{professional_id:8}};
    const {session,calls}=await setup(profile,[200,profile],[200,[row]],[200,[]],[200,profile],
      [200,{...row,connection_detail:{professional_id:owner}}]);
    await session.openDay();
    if(owner===8){
      await session.openEntry(row.id);
      assert.equal(session.snapshot().agenda.entries[0].id,row.id);
    }else{
      await assert.rejects(session.openEntry(row.id),/agenda-conflict/);
      assert.equal(session.snapshot().agenda,undefined);
    }
    assert.ok(calls.at(-1).path.endsWith('/consultations/'+row.id+'/'));
  }
});

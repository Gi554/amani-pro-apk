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




const item={id:7,reference:'DIS-123',type:'COMMISSION',status:'IN_PROGRESS',created_at:'2026-12-16T14:00:00Z',
  amount_claimed:'1200.00',amount_recovered:null,currency:'XOF',patient_name:'private',resolution_note:'private',
  description:'private',transaction_reference:'private'};
test('dispute tracking follows fixed routes and keeps no patient data or free text',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,{results:[item],next:'https://private.invalid'}],
    [200,profile],[200,{results:[{...item,status:'RESOLVED',amount_recovered:0}]}]);
  await session.openDisputes();
  const data=session.snapshot().disputes;
  assert.equal(data.rows[0].status,'En cours');
  assert.equal(data.rows[0].claimed,'1200 XOF');
  assert.equal(data.rows[0].recovered,null);
  assert.equal(data.more,true);
  assert.doesNotMatch(JSON.stringify(data),/private/);
  await session.openDisputes(2);
  assert.ok(calls.at(-1).path.endsWith('/api/pro/disputes/?page=2'));
  assert.ok(calls.every(call=>!call.method||call.method==='GET'));
  assert.equal(session.snapshot().disputes.rows[0].recovered,'0 XOF');
  session.lock();
  assert.equal(session.snapshot().disputes,undefined);
});
test('malformed disputes stay partial, access loss clears all rows',async()=>{
  const {session}=await setup(profile,[200,profile],[200,{results:[null,{...item,amount_claimed:-2,status:'private'},item]}],
    [200,profile],[403,{}]);
  await session.openDisputes();
  const data=session.snapshot().disputes;
  assert.equal(data.partial,true);
  assert.equal(data.rows.length,1);
  assert.equal(data.rows[0].claimed,null);
  assert.equal(data.rows[0].status,'Statut inconnu');
  await assert.rejects(session.openDisputes(),/denied/);
  assert.deepEqual(session.snapshot(),{step:'locked'});
});

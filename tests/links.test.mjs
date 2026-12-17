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




const link={id:3,patient_user_id:4,professional_id:8,is_active:true,status:'PENDING',
  patient_detail:{use_pseudonym:true,pseudonym:'Fleur',email:'private@example.invalid'}};
const accepted={...link,status:'ACCEPTED'};
async function opened(...steps){
  const ctx=await setup(profile,[200,profile],[200,[link]],[200,profile],...steps);
  await ctx.session.openLinks();
  return ctx;
}
test('only active assigned links, never raw identity',async()=>{
  const {session}=await setup(profile,[200,profile],[200,[link,{...link,id:6,is_active:false},
    {...link,id:7,professional_id:9},{...accepted,id:4,patient_detail:{use_pseudonym:false,pseudonym:'private'}}]]);
  await session.openLinks();
  assert.deepEqual(session.snapshot().links.rows.map(item=>item.label),['Fleur','Contact 4']);
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/private/);
});
test('accept or refuse once then reload',async()=>{
  for(const action of ['accept','reject']){
    const yes=action==='accept';
    const {session,calls}=await opened([200,link],[200,yes?accepted:{...link,status:'REJECTED',is_active:false}],[200,yes?[accepted]:[]]);
    const task=session.decideLink(3,action);
    await assert.rejects(session.decideLink(3,action),/busy/);
    await task;
    assert.ok(calls.at(-2).path.endsWith('/connections/3/'+action+'/'));
    assert.equal(session.snapshot().links.rows.length,yes?1:0);
    assert.ok(!session.snapshot().links.rows[0]?.pending);
  }
});
test('another decision or changed patient blocks the write',async()=>{
  for(const row of [accepted,{...link,patient_user_id:9},{...link,is_active:false}]){
    const {session,calls}=await opened([200,row]);
    await assert.rejects(session.decideLink(3,'accept'),/link-changed/);
    assert.ok(calls.every(call=>call.method==='GET'));
    assert.equal(session.snapshot().links,undefined);
  }
});

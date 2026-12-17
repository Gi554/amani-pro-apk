import test from 'node:test';
import assert from 'node:assert/strict';
import {createProSession} from '../src/services/proSession.ts';
import {createProApi} from '../src/api/proApi.ts';
const base={bio:'Une présentation fictive suffisamment longue.',specialty:'Démo',country:'Bénin',languages:['fr'],years_of_experience:2};
const profile={...base,id:8,user_id:2,role:'PROFESSIONAL',certifications:[],certification_status:'PENDING'};
async function setup(initial,...steps){
  steps.unshift([200,initial]);
  let stored=JSON.stringify({profileId:8,userId:2,role:initial.role,access:'test',refresh:'renew'});
  const calls=[];
  const api=createProApi(async(url,options)=>{
    calls.push({path:new URL(url).pathname,...options});
    const [status,data]=await steps.shift();
    return Response.json(data,{status});
  });
  const session=createProSession(api,{read:async()=>stored,write:async s=>{stored=s;},clear:async()=>{stored=null;}},
    async()=>true,()=>true);
  await session.restore();
  await session.unlock();
  return {session,calls,stored:()=>stored};
}


test('presentation sends only edited fields and clears on lock',async()=>{
  const {session,calls,stored}=await setup(profile,[200,profile],[200,{...profile,country:'Togo'}]);
  assert.deepEqual(session.snapshot().presentation,base);
  await session.savePresentation(base,{...base,country:' Togo ',public_profile_enabled:true,consultation_price:2000});
  assert.equal(session.snapshot().presentation.country,'Togo');
  const last=calls.at(-1);
  assert.equal(last.method,'PATCH');
  assert.equal(last.path,'/api/pro/profile/');
  assert.deepEqual(JSON.parse(last.body),{country:'Togo'});
  assert.doesNotMatch(stored(),/Togo|Démo/);
  session.lock();
  assert.deepEqual(session.snapshot(),{step:'locked'});
});

test('volunteer cannot change professional fields, sends normalized languages',async()=>{
  const v={...profile,role:'VOLUNTEER'};
  const {session,calls}=await setup(v,[200,v],[200,{...v,languages:['fr','fon']}]);
  await session.savePresentation(base,{...base,specialty:'Autre',years_of_experience:10,languages:['fr',' fon ','fon']});
  assert.deepEqual(JSON.parse(calls.at(-1).body),{languages:['fr','fon']});
});

test('no write if invalid, unchanged or newer remote profile',async()=>{
  const {session,calls}=await setup(profile,[200,{...profile,country:'Togo'}]);
  for(const change of [{},{bio:'x'},{languages:[]},{country:' '},{years_of_experience:-2}]){
    await assert.rejects(session.savePresentation(base,{...base,...change}));
  }
  await assert.rejects(session.savePresentation(base,{...base,country:'Ghana'}),/conflict/);
  assert.deepEqual(calls.map(c=>c.method),['GET','GET']);
});

test('no retry on ambiguous update or identity mismatch',async()=>{
  for(const [status,data,step] of [[503,{},'locked'],[200,{...profile,id:4},'login'],[400,{},'verified']]){
    const {session,calls}=await setup(profile,[200,profile],[status,data]);
    await assert.rejects(session.savePresentation(base,{...base,country:'Togo'}));
    assert.equal(session.snapshot().step,step);
    assert.equal(calls.length,3);
  }
});

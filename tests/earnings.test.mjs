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




const stats={month:'2026-12',gross:'6000.00',net:5000,commission:1000,currency:'XOF',
  wallet:{currency:'XOF',available:0,pending:4000,payout_requested:0,withdrawn:1000,total_earned:5000}};
const tx={id:1,purpose:'CONSULTATION',status:'SUCCESS',patient_name:'private',reference:'private',
  currency:'XOF',amount:'6000.00',net_amount:'5000.00',created_at:'2026-12-12T02:00:00Z'};
test('wallet, net and gross remain distinct without storing identifiers or submitting payments',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,stats],[200,{results:[tx,{...tx,id:2,status:'REFUNDED'}],next:'next'}]);
  await session.openEarnings(2);
  const data=session.snapshot().earnings;
  assert.equal(data.wallet.available,'0');
  assert.equal(data.summary.net,'5000');
  assert.equal(data.rows[1].net,null);
  assert.doesNotMatch(JSON.stringify(data),/private/);
  assert.ok(calls.every(c=>c.method==='GET'));
  assert.match(calls.at(-1).path,/transactions\/\?page=2/);
  session.lock();
  assert.equal(session.snapshot().earnings,undefined);
});
test('missing values never become zero and access loss clears the view',async()=>{
  const {session}=await setup(profile,[200,profile],[200,{...stats,net:null,wallet:null}],[503,{}],
    [200,profile],[403,{}],[200,[]]);
  await session.openEarnings();
  const data=session.snapshot().earnings;
  assert.equal(data.summary,null);
  assert.equal(data.wallet,null);
  assert.equal(data.rows,null);
  await assert.rejects(session.openEarnings(),/denied/);
  assert.equal(session.snapshot().step,'locked');
});

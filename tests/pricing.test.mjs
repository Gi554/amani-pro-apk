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




const priced={...profile,consultation_price:'5000.00',current_price:'5000.00',price_currency:'XOF',
  promo_price:null,promo_ends_at:null,is_promo_active:false,has_active_promo:false,chat_mode:'FREEMIUM'};
const until='2099-01-01T12:00:00.000Z';
test('promotion posts only validated prices and confirms the effective amount',async()=>{
  const reduced={...priced,promo_price:'4000.00',current_price:'4000.00',is_promo_active:true,has_active_promo:true,promo_ends_at:until};
  const {session,calls}=await setup(priced,[200,priced],[200,reduced]);
  await session.savePrice(session.snapshot().pricing,{normal:'5000',promotion:{price:'4000',until}});
  assert.equal(session.snapshot().pricing.current,'4000.00');
  assert.deepEqual(JSON.parse(calls.at(-1).body),{consultation_price:'5000.00',promo_price:'4000.00',promo_ends_at:until,is_promo_active:true});
});
test('fixed price stays on server for volunteers, only chat mode can change',async()=>{
  const v={...priced,role:'VOLUNTEER'};
  const {session,calls}=await setup(v,[200,v],[200,{...v,chat_mode:'FREE'}]);
  await assert.rejects(session.savePrice(session.snapshot().pricing,{normal:'1000'}),/denied/);
  await session.savePrice(session.snapshot().pricing,{chat:'FREE'});
  assert.deepEqual(JSON.parse(calls.at(-1).body),{chat_mode:'FREE'});
  assert.equal(session.snapshot().pricing.chat,'FREE');
});
test('no write after remote change or invalid price',async()=>{
  const {session,calls}=await setup(priced,[200,{...priced,current_price:'2000',consultation_price:'2000'}]);
  for(const change of [{chat:'FREE'},{normal:'-1'},{normal:'1',promotion:{price:'2',until}},{normal:'4',promotion:{price:'1',until:'2000-01-01'}}]){
    await assert.rejects(session.savePrice(session.snapshot().pricing,change));
  }
  await assert.rejects(session.savePrice(session.snapshot().pricing,{normal:'1500'}),/conflict/);
  assert.ok(calls.every(c=>c.method==='GET'));
});

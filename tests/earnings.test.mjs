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

const claim={operation:1,reason:'COMMISSION',amount:'500',description:'  Commission fictive  '};
const record={id:11,reference:'DIS-11',payment_transaction:1,type:'COMMISSION',currency:'XOF',amount_claimed:'500.00',
  status:'OPEN',patient_name:'private'};
async function ready(fresh,...more){
  const ctx=await setup(profile,[200,profile],[200,stats],[200,{results:[tx]}],
    [200,profile],[200,stats],[200,{results:[fresh]}],...more);
  await ctx.session.openEarnings();
  return ctx;
}
test('claim requires a current operation and sends only the confirmed fields',async()=>{
  const {session,calls}=await ready(tx,[200,{results:[]}],[201,record]);
  await session.fileClaim(claim);
  assert.equal(session.snapshot().claimReceipt,'DIS-11');
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/private|Commission fictive/);
  assert.equal(calls.at(-1).method,'POST');
  assert.ok(calls.at(-1).path.endsWith('/api/pro/disputes/'));
  assert.deepEqual(JSON.parse(calls.at(-1).body),{payment_transaction:1,type:'COMMISSION',amount_claimed:'500',description:'Commission fictive'});
  session.lock();
  assert.equal(session.snapshot().claimReceipt,undefined);
});
test('changed operation or active dispute on a later page prevents submission',async()=>{
  const changed=await ready({...tx,status:'REFUNDED'});
  await assert.rejects(changed.session.fileClaim(claim),/claim-changed/);
  const existing=await ready(tx,[200,{results:[],next:'https://private.invalid'}],[200,{results:[record]}]);
  await assert.rejects(existing.session.fileClaim(claim),/claim-existing/);
  assert.ok(existing.calls.at(-1).path.endsWith('/api/pro/disputes/?page=2'));
  assert.ok([...existing.calls,...changed.calls].every(c=>c.method==='GET'));
});
test('ambiguous response never triggers a retry or a receipt',async()=>{
  for(const response of [[502,{}],[201,{...record,payment_transaction:3}]]){
    const {session,calls}=await ready(tx,[200,{results:[]}],response);
    await assert.rejects(session.fileClaim(claim),/claim-check/);
    assert.equal(calls.filter(c=>c.method==='POST').length,1);
    assert.equal(session.snapshot().claimReceipt,undefined);
  }
});
test('zero cannot fall back to the full net amount on the server',async()=>{
  const {session,calls}=await ready(tx);
  await assert.rejects(session.fileClaim({...claim,amount:'0'}),/claim-invalid/);
  assert.ok(calls.every(c=>c.method==='GET'));
});

const wallet={...stats.wallet,available:'7500.00'};
const payout={amount:'1500',number:'0100000012',network:'MTN'};
const requestRow={id:8,momo_number:payout.number,momo_network:payout.network,currency:'XOF',amount:'1500.00',
  status:'REQUESTED',created_at:'2026-12-12T02:00:00Z'};
async function funded(...steps){
  const ctx=await setup(profile,[200,profile],[200,{...stats,wallet}],[200,[]],[200,profile],...steps);
  await ctx.session.openEarnings();
  return ctx;
}
test('test withdrawal is rechecked and recorded only after matching receipt, history retains two digits',async()=>{
  const {session,calls,stored}=await funded([200,wallet],[201,requestRow],[200,profile],[200,{results:[requestRow]}]);
  await session.submitWithdrawal(payout);
  assert.equal(session.snapshot().payout,'recorded');
  assert.deepEqual(JSON.parse(calls.at(-1).body),{amount:'1500',momo_number:payout.number,momo_network:'MTN'});
  assert.ok(calls.at(-1).path.endsWith('/api/pro/payouts/'));
  await session.openWithdrawals();
  assert.equal(session.snapshot().withdrawals.rows[0].number,'12');
  assert.equal(session.snapshot().withdrawals.rows[0].status,'REQUESTED');
  assert.ok(!(stored()+JSON.stringify(session.snapshot())).includes(payout.number));
});
test('invalid input and falling balance block a withdrawal',async()=>{
  for(const change of [{amount:'0'},{amount:'1500.5'},{number:'01'},{network:'x'},{}]){
    const {session,calls}=await funded([200,{...wallet,available:1}]);
    await assert.rejects(session.submitWithdrawal({...payout,...change}),/payout-refused/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});
test('unknown or mismatched withdrawal response never triggers a second submission',async()=>{
  for(const reply of [[502,{}],[201,{...requestRow,amount:2}],[201,{...requestRow,status:'PAID'}]]){
    const {session,calls}=await funded([200,wallet],reply,[200,profile]);
    await session.submitWithdrawal(payout);
    assert.equal(session.snapshot().payout,'unknown');
    await assert.rejects(session.submitWithdrawal(payout),/payout-refused/);
    assert.equal(calls.filter(c=>c.method==='POST').length,1);
  }
});
test('a rejected amount can be corrected against a freshly verified operation',async()=>{
  const {session}=await ready(tx,[200,{results:[]}],[400,{}],[200,profile],[200,stats],[200,{results:[tx]}],[200,{results:[]}],[201,record]);
  await assert.rejects(session.fileClaim({...claim,amount:'250'}),/claim-invalid/);
  assert.ok(session.snapshot().earnings);
  await session.fileClaim(claim);
  assert.equal(session.snapshot().claimOperation,claim.operation);
  assert.equal(session.snapshot().claimReceipt,record.reference);
});

const sampleMonth={month:'2025-01',currency:'XOF',gross:0,net:'0.00',commission:null,
  billed_sessions:0,refunded_count:-1,patient:'private',wallet:{reference:'private'}};
const months=Array.from({length:12},(_,index)=>({month:index+1,net:index*10,patient:'private'}));
test('activity keeps genuine zeroes and discards sensitive and invalid fields',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,sampleMonth],[200,{year:2025,months}]);
  await session.openActivity('2025-01');
  const {activity,series}=session.snapshot().activity;
  assert.deepEqual(activity,{month:'2025-01',currency:'XOF',net:'0',gross:'0',commission:null,paidSessions:0,refunds:null});
  assert.equal(series.months.length,12);
  assert.deepEqual(series.months[0],{month:1,net:'0'});
  assert.doesNotMatch(JSON.stringify(session.snapshot().activity),/private|wallet/);
  assert.ok(calls.at(-2).path.endsWith('/earnings/summary/?month=2025-01'));
  assert.ok(calls.at(-1).path.endsWith('/earnings/monthly/?year=2025'));
  assert.ok(calls.every(c=>c.method==='GET'));
  session.lock();
  assert.equal(session.snapshot().activity,undefined);
});
test('missing, duplicate, invalid or foreign months disable the chart only',async()=>{
  for(const response of [[503,{}],[200,{year:2024,months}],[200,{year:2025,months:months.slice(1)}],
    [200,{year:2025,months:[months[1],...months.slice(1)]}],
    [200,{year:2025,months:[{month:1,net:null},...months.slice(1)]}],[200,{year:2025,months,currency:'USD'}]]){
    const {session}=await setup(profile,[200,profile],[200,sampleMonth],response);
    await session.openActivity('2025-01');
    assert.deepEqual(session.snapshot().activity.series,{year:2025,months:[]});
    assert.equal(session.snapshot().activity.activity.paidSessions,0);
  }
});
test('activity rejects wrong periods and locks on revoked annual access',async()=>{
  const {session}=await setup(profile,[200,profile],[200,sampleMonth],[200,{year:2025,months}],
    [200,profile],[200,sampleMonth],[403,{}]);
  await assert.rejects(session.openActivity('2025-02'),/unavailable/);
  assert.equal(session.snapshot().activity,undefined);
  await assert.rejects(session.openActivity('2025-01'),/denied/);
  assert.equal(session.snapshot().step,'locked');
  const api=createProApi(()=>assert.fail('unexpected request'));
  for(const month of ['9999-09','2025-13','2025-01&page=2'])
    await assert.rejects(api.activity('demo',month,new AbortController().signal),/unavailable/);
});

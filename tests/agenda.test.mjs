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

test('slot list filters ownership and malformed intervals, keeps no private data',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,[slot,{...slot,id:2,professional:7},
    {...slot,id:3,ends_at:slot.starts_at}]]);
  await session.openAgenda('slots');
  assert.match(calls.at(-1).path,/\/api\/availability-slots\/\?page=1$/);
  const {agenda}=session.snapshot();
  assert.equal(agenda.partial,true);
  assert.equal(agenda.entries.length,1);
  assert.equal(agenda.entries[0].end-agenda.entries[0].start,1800000);
  assert.doesNotMatch(JSON.stringify(agenda),/private/);
  session.lock();
  assert.deepEqual(session.snapshot(),{step:'locked'});
});

test('consultations only use fixed page endpoints, including empty results',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,{next:'https://private.invalid',results:[meeting]}],
    [200,profile],[200,{next:null,results:[]}]);
  await session.openAgenda('consultations');
  const {agenda}=session.snapshot();
  assert.equal(agenda.next,true);
  assert.equal(agenda.entries[0].mode,'Vidéo');
  assert.doesNotMatch(JSON.stringify(agenda),/private/);
  await session.openAgenda('consultations',2);
  assert.match(calls.at(-1).path,/^https:\/\/api-test\.amanibj\.com\/api\/consultations\/\?page=2$/);
  assert.deepEqual(session.snapshot().agenda.entries,[]);
});

test('no agenda request after approval withdrawal or for a locked profile',async()=>{
  const {session,calls}=await setup(profile,[200,{...profile,certification_status:'REJECTED'}]);
  await assert.rejects(session.openAgenda('slots'),/denied/);
  session.lock();
  await assert.rejects(session.openAgenda('consultations'),/denied/);
  assert.equal(calls.length,2);
});

test('late and malformed replies never fabricate an empty schedule',async()=>{
  let finish;
  const late=new Promise(resolve=>{finish=resolve;});
  const {session}=await setup(profile,[200,profile],[200,{}],[200,profile],late);
  await assert.rejects(session.openAgenda('slots'),/unavailable/);
  assert.equal(session.snapshot().agenda,undefined);
  const attempt=session.openAgenda('consultations');
  await new Promise(resolve=>setImmediate(resolve));
  session.lock();
  finish([200,[meeting]]);
  await assert.rejects(attempt);
  assert.deepEqual(session.snapshot(),{step:'locked'});
});

test('agenda retains only explicitly enabled safe pseudonyms',async()=>{
  const results=[{use_pseudonym:true,pseudonym:'  Étoile  '},{pseudonym:'private'},
    {use_pseudonym:true,pseudonym:'private@example.invalid'}].map((patient,id)=>({
      ...meeting,id:id+1,connection_detail:{professional_id:8,patient_detail:{name:'private',...patient}}
    }));
  const {session}=await setup(profile,[200,profile],[200,{results,next:null}]);
  await session.openAgenda('consultations');
  const {agenda}=session.snapshot();
  assert.deepEqual(agenda.entries.map(row=>row.label),['Étoile',undefined,undefined]);
  assert.doesNotMatch(JSON.stringify(agenda),/private/);
});

test('past consultations filter owner, status and duplicates and only expose allowed fields',async()=>{
  const row={...meeting,status:'CANCELLED',cancelled_by:2,notes:'private',cancellation_reason:'private',duration_minutes:30};
  const {session,calls}=await setup(profile,[200,profile],[200,{next:'https://example.invalid',results:[
    row,row,meeting,{...row,id:4,connection_detail:{professional_id:99}},null
  ]}],[200,profile],[200,row],[200,profile]);
  await session.openHistory('CANCELLED',2);
  assert.ok(calls.at(-1).path.endsWith('/consultations/?status=CANCELLED&page=2'));
  const {history}=session.snapshot();
  assert.equal(history.entries.length,1);
  assert.ok(history.more&&history.partial);
  assert.equal(history.entries[0].cancelledBy,'you');
  await session.openHistory('CANCELLED',2,2);
  assert.ok(calls.at(-1).path.endsWith('/consultations/2/'));
  assert.equal(session.snapshot().historyEntry.durationMinutes,30);
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/private/);
  await assert.rejects(session.openHistory('CANCELLED',2,4),/unavailable/);
  assert.ok(calls.every(call=>call.method==='GET'&&!call.path.endsWith('/4/')));
  session.lock();
  assert.equal(session.snapshot().history,undefined);
});
test('history detail rejects reassigned, changed or mismatched appointments',async()=>{
  const row={...meeting,status:'COMPLETED'};
  for(const changed of [{id:3},{status:'SCHEDULED'},{connection_detail:{professional_id:99}}]){
    const {session}=await setup(profile,[200,profile],[200,[row]],[200,profile],[200,{...row,...changed}]);
    await session.openHistory('COMPLETED');
    await assert.rejects(session.openHistory('COMPLETED',1,2),/unavailable/);
    assert.equal(session.snapshot().historyEntry,undefined);
  }
});

const tomorrow=new Date();
tomorrow.setDate(tomorrow.getDate()+1);
const range={from:tomorrow.setHours(0,0,0,0),to:tomorrow.getTime()};
const free={...slot,starts_at:new Date(range.from+3600000).toISOString(),ends_at:new Date(range.from+7200000).toISOString()};
const later={...free,id:3,starts_at:free.ends_at,ends_at:new Date(range.from+10800000).toISOString()};
const appointment={...meeting,scheduled_for:free.starts_at};

test('absence reads both lists, protects appointments and stops after a lost confirmation',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,{next:'https://example.invalid/',results:[free]}],
    [200,[later,{...free,id:5,status:'BOOKED'}]],[200,[appointment]],
    [200,profile],[200,[free,later]],[200,{message:'ok'}],[200,[later]],[503,{}],[200,profile]);
  await session.absence(range);
  const {check}=session.snapshot().absence;
  assert.ok(check.complete);
  assert.deepEqual(check.slots.map(row=>row.id),[1,3]);
  assert.deepEqual(check.meetings.map(row=>row.id),[2]);
  assert.ok(calls.some(c=>c.path.endsWith('availability-slots/?page=2')));
  assert.ok(calls.every(c=>c.method==='GET'));
  await session.absence(range,[1,3]);
  assert.deepEqual(session.snapshot().absence.result,{closed:1,left:1});
  await assert.rejects(session.absence(range,[1,3]),/agenda-conflict/);
  assert.deepEqual(calls.filter(c=>c.method!=='GET').map(c=>c.path.split('/api/')[1]),['availability-slots/1/','availability-slots/3/']);
  session.lock();
  assert.equal(session.snapshot().absence,undefined);
});

test('absence refuses partial reviews, changed ranges and extra ids',async()=>{
  for(const [rows,requested,ids] of [[[free,{...later,professional:99}],range,[1]],[[free],range,[1,2]],[[free],{...range,to:new Date(range.to).setDate(tomorrow.getDate()+1)},[1]]]){
    const {session,calls}=await setup(profile,[200,profile],[200,rows],[200,[]],[200,profile]);
    await session.absence(range);
    await assert.rejects(session.absence(requested,ids),/agenda-conflict/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});

test('a slot booked or moved after review cannot be removed',async()=>{
  for(const changed of [{...free,status:'BOOKED'},{...later,id:1}]){
    const {session,calls}=await setup(profile,[200,profile],[200,[free]],[200,[]],[200,profile],[200,[changed]]);
    await session.absence(range);
    await session.absence(range,[1]);
    assert.deepEqual(session.snapshot().absence.result,{closed:0,left:1});
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});

test('opening an absence conflict rereads that appointment and invalidates the review',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,[free]],[200,[appointment]],[200,profile],[200,appointment]);
  await session.absence(range);
  await session.absenceMeeting(2);
  assert.equal(session.snapshot().absence,undefined);
  assert.equal(session.snapshot().agenda.entries[0].id,2);
  assert.ok(calls.at(-1).path.endsWith('/consultations/2/'));
  assert.ok(calls.every(c=>c.method==='GET'));
});

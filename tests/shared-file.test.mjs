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




const link={id:5,patient:18,patient_user_id:34,professional_id:8,is_active:true,status:'ACCEPTED'};
const visibility='SHARED_WITH_PRO';
const entry={id:12,local_date:'2026-12-10',mood_score:4,energy_level:3,sleep_quality:2,anxiety_level:1,
  emotions:['Calme'],context_tags:['Travail'],visibility,note:'private'};
const result={id:8,test_title:'Test fictif',interpretation_label:'Exemple',completed_at:'2026-12-10T15:00:00Z',
  visibility,responses:['private'],professional_name:'private'};
const initial=[[200,profile],[200,{results:[link]}],[200,profile],[200,link]];
test('active relationship is rechecked, only shared fields reach the file',async()=>{
  const {session,calls,stored}=await setup(profile,...initial,
    [200,[entry,{...entry,id:13,visibility:'PRIVATE'}]],[200,[result,{...result,id:9,visibility:undefined}]],
    [200,profile],[200,link],[200,[entry]],[403,{}]);
  await session.openLinks();
  await session.openShared(5);
  const {file}=session.snapshot().shared;
  assert.equal(file.entries.length,1);
  assert.equal(file.entries[0].energy,3);
  assert.equal(file.results.length,1);
  assert.doesNotMatch(JSON.stringify(file),/private|responses|note/);
  assert.doesNotMatch(stored(),/Travail|Calme|fictif/);
  assert.ok(calls.at(-2).path.endsWith('/api/pro/patients/18/emotional-entries/'));
  await assert.rejects(session.openShared(5),/access/);
  assert.equal(session.snapshot().step,'verified');
  assert.equal(session.snapshot().shared,undefined);
});
test('a reassigned link blocks both patient requests',async()=>{
  const {session,calls}=await setup(profile,...initial.slice(0,3),[200,{...link,patient:19}]);
  await session.openLinks();
  await assert.rejects(session.openShared(5),/access/);
  assert.ok(calls.at(-1).path.endsWith('/api/connections/5/'));
});
test('partial data never means an empty file, locking clears it',async()=>{
  const {session}=await setup(profile,...initial,[503,{}],[200,[]]);
  await session.openLinks();
  await session.openShared(5);
  assert.deepEqual(session.snapshot().shared.file,{entries:null,results:[]});
  session.lock();
  assert.deepEqual(session.snapshot(),{step:'locked'});
});
test('pending request cannot open a shared file',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,{results:[{...link,status:'PENDING'}]}],[200,profile]);
  await session.openLinks();
  await assert.rejects(session.openShared(5),/access/);
  assert.equal(calls.some(c=>c.path.includes('/pro/patients/')),false);
});

const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('visible file drops revoked data, then closes on loss of the relationship',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {session,calls}=await setup(profile,...initial,[200,[entry]],[200,[result]],
    [200,profile],[200,link],[200,[{...entry,visibility:'PRIVATE'}]],[200,[result]],
    [200,profile],[200,{...link,is_active:false}]);
  await session.openLinks();
  await session.openShared(5);
  const errors=[];
  t.after(session.watchShared(5,reason=>errors.push(reason)));
  const count=calls.length;
  t.mock.timers.tick(59999);await flush();
  assert.equal(calls.length,count);
  t.mock.timers.tick(1);await flush();
  assert.deepEqual(session.snapshot().shared.file.entries,[]);
  assert.equal(session.snapshot().shared.file.results.length,1);
  t.mock.timers.tick(60000);await flush();
  assert.deepEqual(errors,['access']);
  assert.equal(session.snapshot().shared,undefined);
  assert.ok(calls.every(call=>call.method==='GET'));
  const after=calls.length;
  t.mock.timers.tick(120000);await flush();
  assert.equal(calls.length,after);
});

test('an unavailable profile hides the file rather than retaining previous content',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {session}=await setup(profile,...initial,[200,[entry]],[200,[result]],[503,{}]);
  await session.openLinks();await session.openShared(5);
  const reasons=[];
  t.after(session.watchShared(5,code=>reasons.push(code)));
  t.mock.timers.tick(60000);await flush();
  assert.deepEqual(reasons,['unavailable']);
  assert.equal(session.snapshot().shared,undefined);
});

test('leaving or locking cancels scheduled checks',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {session,calls}=await setup(profile,...initial,[200,[entry]],[200,[]]);
  await session.openLinks();await session.openShared(5);
  const count=calls.length;
  session.watchShared(5,assert.fail)();
  t.mock.timers.tick(60000);await flush();
  session.watchShared(5,assert.fail);
  session.lock();
  t.mock.timers.tick(60000);await flush();
  assert.equal(calls.length,count);
  assert.equal(session.snapshot().shared,undefined);
});

const closed={...link,status:'CLOSED',is_active:false};
async function withFile(...steps){
  const ctx=await setup(profile,...initial,[200,[entry]],[200,[result]],[200,profile],...steps);
  await ctx.session.openLinks();
  await ctx.session.openShared(5);
  return ctx;
}
test('closing a follow-up checks the link, submits once and clears the shared file',async()=>{
  const {session,calls}=await withFile([200,link],[200,closed],[200,[]]);
  const attempt=session.closeLink(5);
  await assert.rejects(session.closeLink(5),/busy/);
  await attempt;
  assert.equal(session.snapshot().shared,undefined);
  assert.deepEqual(session.snapshot().links.rows,[]);
  assert.deepEqual(calls.filter(row=>row.method!=='GET').map(row=>[row.method,row.path.split('/api/')[1]]),
    [['POST','connections/5/close/']]);
});
test('a different patient, professional or inactive link cannot be closed',async()=>{
  for(const change of [{patient:22},{patient_user_id:10},{professional_id:33},{status:'PENDING'},{is_active:false}]){
    const {session,calls}=await withFile([200,{...link,...change}]);
    await assert.rejects(session.closeLink(5),/access/);
    assert.ok(calls.every(row=>row.method==='GET'));
  }
});
test('refused, ambiguous and stale closures cannot be replayed from the previous file',async()=>{
  for(const [reply,rows,error] of [[[400,{}],[],/close-refused/],[[502,{}],[],/link-check/],
    [[200,{...closed,id:9}],[],/link-check/],[[200,closed],[link],/link-check/]]){
    const {session,calls}=await withFile([200,link],reply,...(rows.length?[[200,rows]]:[]),[200,profile]);
    await assert.rejects(session.closeLink(5),error);
    assert.equal(session.snapshot().shared,undefined);
    await assert.rejects(session.closeLink(5),/access/);
    assert.equal(calls.filter(row=>row.method==='POST').length,1);
  }
});

const thread={id:'00000000-0000-4000-8000-000000000005',type:'PRIVATE',participants:[{id:2},{id:34}]};
test('write opens only an existing private thread for the verified link',async()=>{
  const {session,calls}=await withFile(
    [200,{results:[{...thread,type:'GROUP'}],next:'https://example.invalid'}],
    [200,[thread]],[200,[{...link,patient_detail:{use_pseudonym:true,pseudonym:'Alias'}}]],
    [200,thread],[200,[]]);
  await session.openPersonChat(5);
  assert.equal(session.snapshot().chat.thread.id,thread.id);
  assert.equal(session.snapshot().chat.label,'Alias');
  assert.equal(session.snapshot().shared,undefined);
  assert.ok(calls.some(c=>c.path.endsWith('/conversations/?page=2')));
  assert.ok(calls.every(c=>c.method==='GET'&&!c.path.includes('example.invalid')));
});
test('no automatic conversation creation or access after reassignment',async()=>{
  const other={...thread,participants:[{id:2},{id:99}]};
  for(const [steps,error] of [
    [[[200,[other]]],/no-conversation/],
    [[[200,[thread]],[200,[{...link,patient:99}]]],/access/],
    [[[200,[thread]],[200,[link]],[200,other]],/chat-access/],
  ]){
    const {session,calls}=await withFile(...steps);
    await assert.rejects(session.openPersonChat(5),error);
    assert.equal(session.snapshot().chat,undefined);
    assert.ok(calls.every(c=>c.method==='GET'&&!c.path.endsWith('/messages/')));
  }
});

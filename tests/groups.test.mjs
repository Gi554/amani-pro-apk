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




const channel={created_by:2,type:'GROUP',participants:[{id:2,email:'private'}]};
const group={id:3,conversation:channel,is_live:false,is_archived:false,capacity:1,title:'Demo',languages:'fr',schedule_label:'Lundi',updated_at:'2026-12-01T12:00:00Z'};
const link={id:8,professional_id:8,patient:33,patient_user_id:4,status:'ACCEPTED',is_active:true};
const joined={...group,conversation:{...channel,participants:[{id:2},{id:4,email:'private'}]}};
async function opened(...steps){
  const ctx=await setup(profile,[200,profile],[200,[group]],[200,[link]],[200,profile],...steps);
  await ctx.session.openGroups();
  return ctx;
}
test('adding requires an active link and sends the patient profile ID only',async()=>{
  const {session,calls}=await opened([200,[group]],[200,[link]],[200,joined],[200,[joined]],[200,[link]]);
  await session.openGroups({action:'add',id:3,user:4});
  assert.deepEqual(JSON.parse(calls.find(c=>c.method==='POST').body),{patient_id:33});
  assert.deepEqual(session.snapshot().groups.rows[0].members,[4]);
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/private/);
});
test('no action after reassignment or revocation',async()=>{
  for(const [row,contacts] of [[group,[]],[{...group,conversation:{...channel,created_by:9}},[link]],[joined,[link]]]){
    const {session,calls}=await opened([200,[row]],[200,contacts]);
    await assert.rejects(session.openGroups({action:'add',id:3,user:4}),/group-check/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});
test('no repeated start after lost response',async()=>{
  const {session,calls}=await opened([200,[group]],[200,[link]],[503,{}]);
  await assert.rejects(session.openGroups({action:'start',id:3}),/group-check/);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});
test('volunteer cannot create a professional group',async()=>{
  const v={...profile,role:'VOLUNTEER'};
  const {session,calls}=await setup(v,[200,v]);
  await assert.rejects(session.openGroups(),/group-check/);
  assert.equal(calls.length,2);
});

const channelId='00000000-0000-4000-8000-000000000003';
const live={...joined,is_live:true,conversation:{...joined.conversation,id:channelId}};
const message={id:'00000000-0000-4000-8000-000000000004',conversation:channelId,sender_id:4,type:'TEXT',
  created_at:'2026-12-16T09:00:00Z',content:'Bonjour',sender_name:'private'};
async function discussion(...steps){
  const socket=steps[0]==='socket';
  if(socket)steps.shift();
  const ctx=await setup(profile,[200,profile],[200,[live]],[200,[link]],[200,profile],[200,[live]],[200,[link]],
    [200,[message,{...message,id:channelId,sender_id:10,content:'private'}]],...(socket?[]:[[200,profile]]),...steps);
  await ctx.session.openGroups();
  await ctx.session.openGroupThread(3);
  return ctx;
}
test('group messages use only the verified channel and pseudonyms',async()=>{
  const sent={...message,sender_id:2,content:'Test'};
  const {session,calls}=await discussion([200,[live]],[200,[link]],[201,sent],[200,[sent]]);
  const thread=session.snapshot().groups.thread;
  assert.equal(thread.messages.length,1);
  assert.equal(thread.messages[0].author,'Contact 8');
  assert.equal(thread.messages[0].mine,false);
  assert.doesNotMatch(JSON.stringify(thread),/private/);
  await session.openGroupThread(3,' Test ');
  assert.deepEqual(JSON.parse(calls.at(-2).body),{type:'TEXT',content:'Test',conversation:channelId});
  assert.equal(session.snapshot().groups.thread.messages[0].author,'Vous');
  assert.equal(session.snapshot().groups.thread.messages[0].mine,true);
  session.lock();
  assert.equal(session.snapshot().groups,undefined);
});
test('membership and session changes block group sends',async()=>{
  for(const row of [{...live,is_live:false},{...live,is_archived:true},
    {...live,conversation:{...live.conversation,participants:[{id:2},{id:7}]}}]){
    const {session,calls}=await discussion([200,[row]],[200,[link]]);
    await assert.rejects(session.openGroupThread(3,'Test'),/group-check/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});
test('an ambiguous group send clears history and never retries',async()=>{
  const {session,calls}=await discussion([200,[live]],[200,[link]],[502,{}]);
  await assert.rejects(session.openGroupThread(3,'Test'),/group-message-check/);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
  assert.equal(session.snapshot().groups,undefined);
});

test('live group frames trigger scoped reads, never direct rendering or replays',async t=>{
  let socket;
  const original=globalThis.WebSocket;
  globalThis.WebSocket=class{
    constructor(url,protocols,options){socket=this;this.url=url;this.options=options;}
    close(){this.closed=true;}
  };
  t.after(()=>{globalThis.WebSocket=original;});
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const {session,calls}=await discussion('socket',[200,[live]],[200,[link]],[200,[{...message,content:'Relu'}]],
    [200,[{...live,is_archived:true}]],[200,[link]]);
  const stop=session.watchGroup(3);
  t.after(stop);
  await tick();
  assert.ok(socket.url.endsWith('/ws/chat/'+channelId+'/'));
  assert.equal(socket.options.headers.Authorization,'Bearer test');
  socket.onopen();await tick();
  assert.equal(session.snapshot().live,true);
  assert.equal(session.snapshot().groups.thread.messages[0].text,'Relu');
  socket.onmessage({data:JSON.stringify({type:'message.created',content:'private'})});
  await tick();
  assert.equal(session.snapshot().step,'locked');
  assert.ok(socket.closed);
  assert.ok(calls.every(call=>call.method==='GET'));
});
test('a group report rechecks ownership and membership before sending',async()=>{
  for(const allowed of [true,false]){
    const current=allowed?live:{...live,conversation:{...channel,id:channelId}};
    const {session,calls}=await discussion([200,[current]],[200,[link]],[200,message],[201,{report_id:1}]);
    const attempt=session.reportMessage(channelId,message.id,'Contenu inapproprié');
    if(allowed)await attempt;else await assert.rejects(attempt,/chat-access/);
    assert.equal(calls.filter(c=>c.method==='POST').length,allowed?1:0);
  }
});

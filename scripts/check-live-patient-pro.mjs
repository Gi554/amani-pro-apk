import assert from 'node:assert/strict';
import {createCalls} from '../../amani-apk/src/services/calls.ts';
import {createGroupDetail,createSupportGroups} from '../../amani-apk/src/services/supportGroups.ts';
import {createProApi} from '../src/api/proApi.ts';
import {createProSession} from '../src/services/proSession.ts';
import {createVisibility} from '../../amani-apk/src/services/visibility.ts';
import {sameCall as patientMatches} from '../../amani-apk/src/services/callResume.ts';
import {sameCall as proMatches} from '../src/services/callResume.ts';

globalThis.fetch=()=>assert.fail('Unexpected network request');
const id='00000000-0000-4000-8000-000000000001',groupId=12,signal=new AbortController().signal;
const channel={id,type:'GROUP',created_by:2,name:'Test',participants:[{id:2},{id:4}]};
const group={id:groupId,title:'Test',conversation:channel,capacity:5,members_count:1,languages:'fr',schedule_label:'Test',
  is_live:true,is_archived:false,updated_at:'2026-12-17T12:00:00Z'};
let call;
let rows=[];
const profile={id:8,user_id:2,role:'PROFESSIONAL',certification_status:'APPROVED',certifications:[]};
const visit={id:11,status:'CONFIRMED',payment_required:false,connection_detail:{professional_id:8,patient_user_id:4,
  is_active:true,status:'ACCEPTED'}};
const patient=createCalls(async path=>{assert.ok(path.endsWith('/call_detail/'+id+'/'));return {status:200,data:call}},
  async(path,b)=>{assert.equal(path,'/api/calls/initiate_call/');call={id,status:'pending',media:b.call_type,call_type:b.call_type,
    consultation:b.consultation_id,caller:4,receiver:b.receiver_id};return {status:201,data:call}});
const api=createProApi(async(url,o)=>{
  const path=new URL(url).pathname;
  if(path==='/api/calls/incoming/')return Response.json([call]);
  if(path==='/api/consultations/11/')return Response.json({...visit,mode:call.call_type.toUpperCase()});
  if(path==='/api/calls/accept_call/'+id+'/'){
    assert.equal(o.method,'POST');
    assert.equal(call.status,'pending');
    call.status='active';
    return Response.json(call);
  }
  if(path.endsWith('/messages/'))return Response.json(rows);
  if(path==='/api/support-groups/')return Response.json([group]);
  if(path==='/api/connections/')return Response.json([]);
  assert.equal(o.method,'GET');
  assert.equal(path,'/api/pro/profile/');
  return Response.json(profile);
});
const initialVault=JSON.stringify({userId:2,profileId:8,role:'PROFESSIONAL',access:'test',refresh:'test'});
let vault=initialVault;
const session=createProSession(api,{read:async()=>vault,write:async v=>vault=v,clear:async()=>{vault=null;}},async()=>true,()=>true);
await session.restore();await session.unlock();
for(const media of ['audio','video']){
  const outbound=await patient.start(2,media,11);
  const invitation=await api.incomingVisit('test',8,2,signal);
  assert.equal(invitation.media,media);
  let joined;
  await session.answerIncoming(invitation,'accept',v=>joined=v);
  assert.equal(joined.peer,4);
  const active=await patient.detail(id);
  assert.equal(active.status,'active');
  for(const matches of [patientMatches,proMatches]){
    assert.ok(matches(outbound,active));
    assert.ok(!matches(outbound,{...active,consultationId:99}));
    assert.ok(!matches(outbound,{...active,receiver:99}));
  }
  console.log(media,'Patient > Pro > Patient OK');
}
const groups=await api.groups('test',2,8,signal);
const row=groups.rows[0];
const [invite]=await createSupportGroups(async()=>({status:200,data:[channel]}))([{kind:'SUPPORT_GROUP_SESSION_STARTED',conversationId:row.channel,groupId:row.id}]);
const details=createGroupDetail(async()=>({status:200,data:group}));
assert.equal((await details(invite)).live,true);
const {createLiveChat}=await import('../../amani-apk/src/services/liveChat.ts');
let socket,client,events=[];
const originalSocket=globalThis.WebSocket;
globalThis.WebSocket=class {constructor(url){this.url=url;socket=this;}close(){this.closed=true;}};
const tick=()=>new Promise(r=>setImmediate(r));
const sub=createLiveChat(async()=>({status:200,data:{ticket:'test'}}),'https://example.invalid',url=>client={url,close(){this.closed=true;}});
const stopClient=sub(invite.conversationId,e=>events.push(e));
await session.openGroups();
await session.openGroupThread(groupId);
const stop=session.watchGroup(groupId);
await tick();
assert.equal(new URL(socket.url).pathname,new URL(client.url).pathname);
client.onopen();socket.onopen();await tick();
rows=[{id:'00000000-0000-4000-8000-000000000005',conversation:id,sender_id:4,type:'TEXT',content:'Test',created_at:'2026-12-17T12:00:00Z'}];
const frame={data:JSON.stringify({type:'message.created',message:rows[0],conversation_id:id})};
client.onmessage(frame);socket.onmessage(frame);await tick();
assert.equal(session.snapshot().groups.thread.messages[0].text,'Test');
assert.ok(events.includes('message.created'));
stopClient();stop();globalThis.WebSocket=originalSocket;assert.ok(socket.closed&&client.closed);
console.log('Group live events Patient and Pro OK');
group.is_live=false;
assert.equal((await details(invite)).live,false);
console.log('Group invitation and end of session OK');
session.lock();

// The mock deliberately returns private rows as well. The Pro client must filter them.
const link={id:12,patient:18,patient_user_id:4,professional_id:8,status:'ACCEPTED',is_active:true};
const day={id:7,local_date:'2026-12-10',mood_score:4,energy_level:3,sleep_quality:2,anxiety_level:1,
  visibility:'PRIVATE',note:'hidden'};
const result={id:9,test_title:'Demo',completed_at:'2026-12-10T15:00:00Z',
  visibility:'PRIVATE',responses:['hidden']};
const visibility=createVisibility(async(path,body)=>{
  const row=new Map([
    ['/api/patients/me/emotional-entries/7/',day],
    ['/api/patients/me/psychological-results/9/visibility/',result],
  ]).get(path);
  assert.ok(row);
  assert.deepEqual(Object.keys(body),['visibility']);
  row.visibility=body.visibility;
  return {status:200,data:{id:row.id,visibility:row.visibility}};
});
const files=createProApi(async(url,options)=>{
  assert.equal(options.method,'GET');
  const data=new Map([
    ['/api/connections/12/',link],
    ['/api/pro/patients/18/emotional-entries/',[day]],
    ['/api/pro/patients/18/psychological-results/',[result]],
  ]).get(new URL(url).pathname);
  assert.ok(data);
  return Response.json(data);
});
async function verifyFile(dayCount,resultCount){
  const file=await files.shared('demo',8,{id:12,patient:18,user:4,pending:false},signal);
  assert.deepEqual([file.entries.length,file.results.length],[dayCount,resultCount]);
  assert.doesNotMatch(JSON.stringify(file),/hidden|responses|note/);
}
await verifyFile(0,0);
await visibility('day',7,true);
await verifyFile(1,0);
await visibility('result',9,true);
await verifyFile(1,1);
await visibility('day',7,false);
await verifyFile(0,1);
await visibility('result',9,false);
await verifyFile(0,0);
link.is_active=false;
await assert.rejects(verifyFile(0,0),/access/);
console.log('Patient choices, Pro disclosure and revocation OK');

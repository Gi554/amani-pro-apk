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




const notice={id:7,recipient:2,is_read:false,message:'private',notification_type:'MESSAGE',created_at:'2026-12-12T02:00:00Z'};
test('only shows categories addressed to the active account and verifies read receipts',async()=>{
  const read={...notice,is_read:true};
  const {session,calls}=await setup(profile,[200,profile],[200,[notice,{...notice,id:8,recipient:9}]],[200,profile],[200,read],[200,[read]]);
  await session.openNotices();
  assert.equal(session.snapshot().notices.items.length,1);
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/private/);
  await session.openNotices(1,7);
  assert.equal(session.snapshot().notices.items[0].read,true);
  assert.ok(calls.at(-2).path.endsWith('/notifications/7/mark_read/'));
});
test('no mark on an unknown item and no stale data after lock',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,[notice]],[200,profile]);
  await session.openNotices();
  await assert.rejects(session.openNotices(1,9),/notice-check/);
  assert.ok(calls.every(c=>c.method==='GET'));
});
test('foreground notifications signal only arrival, socket closed on lock',async t=>{
  let socket,count=0;
  const original=globalThis.WebSocket;
  globalThis.WebSocket=class{
    constructor(url){this.url=url;socket=this;}
    close(){this.closed=true;}
  };
  t.after(()=>{globalThis.WebSocket=original;});
  const {session}=await setup(profile);
  const stop=session.watchNotices(()=>count++);
  t.after(stop);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(socket.url.endsWith('/ws/notifications/'));
  socket.onopen();
  assert.equal(count,0);
  socket.onmessage({data:'{"type":"notification.created"}'});
  assert.equal(count,1);
  session.lock();
  assert.ok(socket.closed);
});
const preferences={user:2,in_app_enabled:true,appointment_notifications_enabled:true,
  appointment_updates_enabled:true,appointment_reminders_enabled:true,message_notifications_enabled:true};
test('only the selected setting is patched and its stored value must be confirmed',async()=>{
  const next={...preferences,message_notifications_enabled:false};
  const {session,calls}=await setup(profile,[200,profile],[200,preferences],[200,profile],[200,preferences],[200,next],[200,next]);
  await session.noticePreferences();
  assert.equal(session.snapshot().preferences.messages,true);
  await session.noticePreferences('messages');
  assert.equal(session.snapshot().preferences.messages,false);
  assert.deepEqual(calls.slice(-3).map(c=>c.method),['GET','PATCH','GET']);
  assert.deepEqual(JSON.parse(calls.at(-2).body),{message_notifications_enabled:false});
  assert.ok(calls.slice(-3).every(c=>c.path.endsWith('/notifications/preferences/')));
  session.lock();
  assert.equal(session.snapshot().preferences,undefined);
});
test('stale, disabled or foreign settings cannot be edited',async()=>{
  for(const changed of [{user:3},{in_app_enabled:false},{appointment_updates_enabled:false},{message_notifications_enabled:null}]){
    const {session,calls}=await setup(profile,[200,profile],[200,preferences],[200,profile],[200,{...preferences,...changed}]);
    await session.noticePreferences();
    await assert.rejects(session.noticePreferences('reminders'));
    assert.equal(calls.filter(c=>c.method==='PATCH').length,0);
    if(changed.user)assert.equal(session.snapshot().step,'locked');
  }
});
test('an uncertain write is never replayed and a stale response is not shown as success',async()=>{
  for(const replies of [[],[[200,{...preferences,appointment_reminders_enabled:false}],[200,preferences]]]){
    const {session,calls}=await setup(profile,[200,profile],[200,preferences],[200,profile],[200,preferences],...replies);
    await session.noticePreferences();
    await assert.rejects(session.noticePreferences('reminders'),/notice-settings/);
    assert.equal(calls.filter(c=>c.method==='PATCH').length,1);
    assert.equal(session.snapshot().preferences,undefined);
  }
});
test('destinations are allowlisted and never retain payloads or duplicate ids',async()=>{
  const rows=['MESSAGE','APPOINTMENT_CONFIRMED','SUPPORT_GROUP_SESSION_STARTED','APPOINTMENT_BAD','MODERATION_WARNING']
    .map((notification_type,id)=>({...notice,id:id+1,notification_type,data:{url:'https://private.invalid'},actor_email:'private'}));
  const {session,calls}=await setup(profile,[200,profile],[200,[...rows,rows[0]]],[200,profile]);
  await session.openNotices();
  const {items}=session.snapshot().notices;
  assert.deepEqual(items.map(item=>item.target),['messages','agenda','groups',undefined,undefined]);
  assert.doesNotMatch(JSON.stringify(items),/private/);
  await assert.rejects(session.openNotices(2,1),/notice-check/);
  assert.ok(calls.every(c=>c.method==='GET'));
});
test('reconnect recovers only missed unread notices for the current account with GET',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const sockets=[];
  const original=globalThis.WebSocket;
  globalThis.WebSocket=class{
    constructor(){sockets.push(this);}
    close(){this.closed=true;}
  };
  t.after(()=>{globalThis.WebSocket=original;});
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const {session,calls}=await setup(profile,
    [200,[{...notice,recipient:3},{...notice,is_read:true}]],
    [200,{results:[notice]}]);
  let count=0;
  const stop=session.watchNotices(()=>count++);
  t.after(stop);
  await tick();
  sockets[0].onopen();
  await tick();
  assert.equal(count,0);
  sockets[0].onerror();
  sockets[0].onclose();
  t.mock.timers.tick(1500);
  await tick();
  assert.equal(sockets.length,2);
  sockets[1].onopen();
  await tick();
  assert.equal(count,1);
  assert.equal(session.snapshot().notices,undefined);
  assert.ok(calls.slice(-2).every(c=>c.method==='GET'&&c.path.endsWith('/notifications/?is_read=false')));
  session.lock();
  assert.equal(sockets[1].closed,true);
});

test('locking cancels a pending notification check and suppresses late signals',async t=>{
  let socket,count=0;
  const original=globalThis.WebSocket;
  globalThis.WebSocket=class{constructor(){socket=this;}close(){}};
  t.after(()=>{globalThis.WebSocket=original;});
  const {session,calls}=await setup(profile,[200,[notice]]);
  const stop=session.watchNotices(()=>count++);
  t.after(stop);
  await new Promise(resolve=>setImmediate(resolve));
  socket.onopen();
  session.lock();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.at(-1).signal.aborted,true);
  assert.equal(count,0);
});

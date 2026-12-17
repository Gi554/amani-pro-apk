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

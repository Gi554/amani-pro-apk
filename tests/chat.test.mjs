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




const id='00000000-0000-4000-8000-000000000001';
const thread={id,type:'PRIVATE',participants:[{id:2},{id:4,email:'hidden'}],unread_count:1};
const links=[{id:3,patient_user_id:4,professional_id:8,status:'ACCEPTED',is_active:true}];
const message={id:'00000000-0000-4000-8000-000000000002',type:'TEXT',sender_id:4,conversation:id,
  content:'Bonjour',created_at:'2026-10-14T12:00:00Z'};
async function opened(...steps){
  const ctx=await setup(profile,[200,profile],[200,[thread]],[200,links],[200,profile],[200,links],[200,thread],
    [200,[message,{...message,sender_id:3,content:'hidden'}]],[200,profile],[200,links],...steps);
  await ctx.session.openInbox();
  assert.equal(ctx.session.snapshot().inbox.threads[0].label,'Contact 3');
  assert.doesNotMatch(JSON.stringify(ctx.session.snapshot()),/hidden/);
  await ctx.session.openChat(id);
  assert.equal(ctx.session.snapshot().chat.messages.length,1);
  return ctx;
}
test('text addressed to the selected discussion and erased on lock',async()=>{
  const sent={...message,id:'00000000-0000-4000-8000-000000000003',sender_id:2,content:'Réponse'};
  const {session,calls,stored}=await opened([200,thread],[201,sent],[200,[sent]]);
  await session.openChat(id,' Réponse ');
  assert.deepEqual(JSON.parse(calls.at(-2).body),{conversation:id,type:'TEXT',content:'Réponse'});
  assert.equal(session.snapshot().chat.messages[0].mine,true);
  session.lock();
  assert.doesNotMatch(stored()+JSON.stringify(session.snapshot()),/Bonjour|Réponse|hidden/);
});
test('inactive links block access to history',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,[thread]],[200,links],[200,profile],[200,[{...links[0],is_active:false}]]);
  await session.openInbox();
  await assert.rejects(session.openChat(id),/chat-access/);
  assert.equal(calls.length,6);
  assert.ok(!calls.some(c=>c.path.endsWith('/messages/')));
});
test('membership or recipient changes block sending',async()=>{
  for(const participants of [[{id:2},{id:5}],[{id:4},{id:5}]]){
    const {session,calls}=await opened([200,{...thread,participants}]);
    await assert.rejects(session.openChat(id,'Test'),/chat-access/);
    assert.ok(calls.every(c=>c.method==='GET'));
    assert.equal(session.snapshot().chat,undefined);
  }
});
test('no resubmission after ambiguous response',async()=>{
  const {session,calls}=await opened([200,thread],[502,{}]);
  await assert.rejects(session.openChat(id,'Test'),/chat-check/);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});

test('live events reload verified history and close on lock without leaking the token',async t=>{
  let socket;
  const old=globalThis.WebSocket;
  globalThis.WebSocket=class{
    constructor(url,protocols,options){Object.assign(this,{url,options});socket=this;}
    close(){this.closed=true;}
  };
  t.after(()=>{globalThis.WebSocket=old;});
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const {session,calls}=await setup(profile,[200,profile],[200,[thread]],[200,links],[200,profile],[200,links],[200,thread],
    [200,[message]],[200,links],[200,thread],[200,[{...message,content:'Reçu'}]]);
  await session.openInbox();
  await session.openChat(id);
  const stop=session.watchChat(id);
  t.after(stop);
  await tick();
  assert.ok(socket.url.endsWith('/ws/chat/'+id+'/'));
  assert.doesNotMatch(socket.url,/\?/);
  assert.equal(socket.options.headers.Authorization,'Bearer test');
  socket.onmessage({data:'bad'});
  socket.onmessage({data:JSON.stringify({type:'message.created',message:{content:'ignored'}})});
  await tick();
  assert.equal(session.snapshot().live,true);
  assert.equal(session.snapshot().chat.messages[0].body,'Reçu');
  socket.onclose();
  assert.equal(session.snapshot().live,false);
  const stopAgain=session.watchChat(id);
  t.after(stopAgain);
  assert.equal(session.snapshot().live,undefined);
  await tick();
  const count=calls.length;
  session.lock();
  assert.ok(socket.closed);
  socket.onopen();
  await tick();
  assert.equal(calls.length,count);
  stop();
});

test('media upload is scoped to the open private thread, without storing signed links',async()=>{
  const sent={...message,sender_id:2,type:'AUDIO',file:'https://private.invalid/signed'};
  const {session,calls}=await opened([200,thread],[201,sent],[200,[sent]]);
  await session.openChat(id,{kind:'AUDIO',part:{uri:'content://demo/voice',name:'piece.m4a',type:'audio/mp4'}});
  const form=calls.at(-2).body;
  assert.equal(form.get('conversation'),id);
  assert.equal(form.get('type'),'AUDIO');
  assert.ok(form.has('file'));
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/signed|content:\/\//);
});

test('uncertain send allows a verified read without replay or old message retention',async()=>{
  const {session,calls}=await opened([200,thread],[502,{}],[200,profile],[200,links],[200,thread],[200,[message]]);
  await assert.rejects(session.openChat(id,'Test'),/chat-check/);
  assert.equal(session.snapshot().chat,undefined);
  assert.equal(session.snapshot().retryChat.id,id);
  await session.openChat(id);
  assert.equal(session.snapshot().retryChat,undefined);
  assert.equal(session.snapshot().chat.messages[0].body,'Bonjour');
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});
test('revocation during verification closes the conversation',async()=>{
  const {session,calls}=await opened([200,thread],[502,{}],[200,profile],[200,[]]);
  await assert.rejects(session.openChat(id,'Test'),/chat-check/);
  await assert.rejects(session.openChat(id),/chat-access/);
  assert.equal(session.snapshot().retryChat,undefined);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});

async function received(type,connected=links){
  const media={...message,type,file:'https://private.invalid/file'};
  const ctx=await setup(profile,[200,profile],[200,[thread]],[200,links],[200,profile],[200,links],
    [200,thread],[200,[media]],[200,connected]);
  await ctx.session.openInbox();
  await ctx.session.openChat(id);
  return ctx;
}
test('private attachments use the open thread and a fresh access check without storing URLs',async()=>{
  for(const [kind,mime] of [['IMAGE','image/png'],['FILE','application/pdf'],['FILE','text/plain'],['VIDEO','video/mp4']]){
    const {session,stored}=await received(kind);
    const chat=session.snapshot().chat;
    assert.equal(chat.messages[0].attachment,kind);
    const factory=()=>async(threadId,messageId)=>{
      assert.equal(threadId,id);
      assert.equal(messageId,message.id);
      return {mime,bytes:new Uint8Array([1,2])};
    };
    const result=await session.messageFile(message.id,kind,factory,new AbortController().signal);
    assert.equal(result.mime,mime);
    assert.doesNotMatch(stored()+JSON.stringify(session.snapshot()),/private.invalid/);
  }
});
test('revoked access, mismatched content and a lock during download never open a file',async()=>{
  const signal=new AbortController().signal;
  const {session}=await received('IMAGE',[]);
  await assert.rejects(session.messageFile(message.id,'IMAGE',()=>assert.fail(),signal),/chat-access/);
  for(const lock of [false,true]){
    const ctx=await received('FILE');
    const bytes=new Uint8Array([1,2]);
    const factory=()=>async()=>{
      if(lock)ctx.session.lock();
      return {mime:lock?'text/plain':'video/mp4',bytes};
    };
    await assert.rejects(ctx.session.messageFile(message.id,'FILE',factory,signal),/denied/);
    assert.deepEqual([...bytes],[0,0]);
  }
});
test('reporting a received message sends only a reason, requires a receipt and never repeats',async()=>{
  const reason='Harcèlement ou menace';
  for(const [status,body,confirmed] of [[201,{report_id:7},true],[201,{},false],[201,{report_id:0},false],[500,{},false]]){
    const {session,calls,stored}=await opened([200,message],[status,body]);
    const first=session.reportMessage(id,message.id,reason);
    await assert.rejects(session.reportMessage(id,message.id,reason),/busy/);
    if(confirmed)await first;else await assert.rejects(first,/report-unknown/);
    await assert.rejects(session.reportMessage(id,message.id,reason),confirmed?/report-sent/:/report-unknown/);
    const posts=calls.filter(c=>c.method==='POST');
    assert.equal(posts.length,1);
    assert.ok(posts[0].path.endsWith('/messages/'+message.id+'/report/'));
    assert.deepEqual(JSON.parse(posts[0].body),{reason});
    assert.doesNotMatch(stored(),/report|menace|Bonjour/);
    assert.equal(session.snapshot().chat.thread.id,id);
  }
});
test('the selected message must still be received, belong to this conversation and match its displayed text',async()=>{
  for(const change of [{sender_id:2},{sender_id:8},{conversation:message.id},{content:'Autre'},{id}]){
    const {session,calls}=await opened([200,{...message,...change}]);
    await assert.rejects(session.reportMessage(id,message.id,'Contenu inapproprié'),/chat-access/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
  const {session,calls}=await opened();
  await assert.rejects(session.reportMessage(id,id,'Contenu inapproprié'),/chat-access/);
  await assert.rejects(session.reportMessage(id,message.id,'texte libre'),/chat-access/);
  assert.ok(calls.every(c=>c.method==='GET'));
});

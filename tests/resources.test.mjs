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




const item={id:1,title:'Test',description:'Demo',content_type:'VIDEO',is_published:false,is_active:true,
  created_by:2,updated_at:'2026-12-12T02:00:00Z'};
const draft={title:'Test',description:'Demo',kind:'VIDEO',video:'https://example.invalid/demo'};
test('author filter on every page and explicit unpublished request',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,{results:[{...item,created_by:9}],next:'https://untrusted.invalid'}],
    [200,[item]],[200,profile],[201,{...item,id:2}]);
  await session.openLibrary();
  assert.equal(session.snapshot().library.rows.length,1);
  assert.match(calls.at(-1).path,/contents\/\?page=2/);
  await session.saveDraft(draft);
  assert.equal(JSON.parse(calls.at(-1).body).is_published,false);
  assert.equal(session.snapshot().library.rows.length,2);
});
test('cannot patch a published or reassigned document',async()=>{
  for(const change of [{created_by:9},{is_published:true}]){
    const {session,calls}=await setup(profile,[200,profile],[200,[item]],[200,profile],[200,{...item,...change}]);
    await session.openLibrary();
    await assert.rejects(session.saveDraft({...draft,id:1,stamp:item.updated_at}),/draft-conflict/);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});
test('link draft has explicit visibility and no replay after a timeout',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,[]],[200,profile],[503,{}]);
  await session.openLibrary();
  await assert.rejects(session.saveDraft(draft),/draft-check/);
  assert.equal(JSON.parse(calls.at(-1).body).is_published,false);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});

test('unpublishing affects only visibility for a live owned resource',async()=>{
  const published={...item,is_published:true};
  const {session,calls}=await setup(profile,[200,profile],[200,[published]],[200,profile],[200,published],[200,item]);
  await session.openLibrary();
  await session.unpublish(1);
  assert.deepEqual(JSON.parse(calls.at(-1).body),{is_published:false});
  assert.equal(calls.at(-1).method,'PATCH');
  assert.equal(session.snapshot().library.rows[0].published,false);
});
test('unpublishing requires the same author and version and never retries',async()=>{
  const published={...item,is_published:true};
  for(const change of [{created_by:3},{is_active:false},{updated_at:'2026-12-16T03:00:00Z'},{}]){
    const {session,calls}=await setup(profile,[200,profile],[200,[published]],[200,profile],[200,{...published,...change}],[502,{}]);
    await session.openLibrary();
    const stale=Object.keys(change).length>0;
    await assert.rejects(session.unpublish(1),stale?/draft-conflict/:/resource-check/);
    assert.equal(calls.filter(c=>c.method==='PATCH').length,stale?0:1);
  }
});

test('archiving verifies soft deletion and only targets the selected owned draft',async()=>{
  const {session,calls}=await setup(profile,[200,profile],[200,[item]],[200,profile],[200,item],[200,{}],
    [200,{...item,is_active:false}]);
  await session.openLibrary();
  await session.archiveResource(1);
  assert.equal(session.snapshot().library.rows[0].active,false);
  assert.equal(calls.at(-2).method,'DELETE');
  assert.ok(calls.at(-2).path.endsWith('/api/contents/1/'));
  assert.equal(calls.at(-1).method,'GET');
});
test('archiving refuses reassignment and publication, never repeats an unconfirmed request',async()=>{
  for(const change of [{created_by:8},{is_published:true},{is_active:false},{}]){
    const {session,calls}=await setup(profile,[200,profile],[200,[item]],[200,profile],[200,{...item,...change}],[200,{}],[200,item]);
    await session.openLibrary();
    const stale=Object.keys(change).length>0;
    await assert.rejects(session.archiveResource(1),stale?/draft-conflict/:/resource-check/);
    assert.equal(calls.filter(c=>c.method==='DELETE').length,stale?0:1);
  }
});
import {downloadResource} from '../src/services/attachment.ts';
const video={...item,file_url:'/api/media/signature/clip.mp4'};
test('resource preview checks detail and uses a credential-free signed download',async()=>{
  const {session,calls,stored}=await setup(profile,[200,profile],[200,[video]],[200,profile],[200,video]);
  await session.openLibrary();
  const file=await session.resourceFile(1,(url,origin,s)=>downloadResource(url,origin,s,async(path,opts)=>{
    assert.equal(path,origin+video.file_url);
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'error');
    return new Response('demo',{headers:{'content-type':'video/mp4'}});
  }),new AbortController().signal);
  assert.equal(file.bytes.length,4);
  assert.match(calls.at(-1).path,/contents\/1\/$/);
  assert.doesNotMatch(stored()+JSON.stringify(session.snapshot()),/signature/);
});
test('changed, reassigned or archived content is never downloaded',async()=>{
  for(const change of [{created_by:5},{is_active:false},{is_published:true},{title:'Changed'},{id:8},{content_type:'IMAGE'},{updated_at:'2026-12-14T02:00:00Z'}]){
    const {session}=await setup(profile,[200,profile],[200,[video]],[200,profile],[200,{...video,...change}]);
    await session.openLibrary();
    let downloaded=false;
    await assert.rejects(session.resourceFile(1,async()=>{downloaded=true},new AbortController().signal));
    assert.equal(downloaded,false);
  }
});
test('wrong format or lock during resource opening clears bytes',async()=>{
  for(const lock of [true,false]){
    const {session}=await setup(profile,[200,profile],[200,[video]],[200,profile],[200,video]);
    await session.openLibrary();
    const bytes=new Uint8Array([8]);
    await assert.rejects(session.resourceFile(1,async()=>{
      if(lock)session.lock();
      return {mime:lock?'video/mp4':'image/png',bytes};
    },new AbortController().signal));
    assert.equal(bytes[0],0);
  }
});
test('external video retains only host and cannot trigger download',async()=>{
  const {session}=await setup(profile,[200,profile],[200,[{...item,url:'https://example.invalid/?secret'}]]);
  await session.openLibrary();
  assert.equal(session.snapshot().library.rows[0].linkHost,'example.invalid');
  assert.doesNotMatch(JSON.stringify(session.snapshot()),/secret/);
  await assert.rejects(session.resourceFile(1,downloadResource,new AbortController().signal));
});
test('library accepts the server content path but never a different storage folder or host',async()=>{
  const origin='https://example.invalid',signal=new AbortController().signal;
  const path='/media/contents/files/s%C3%A9ance.pdf';
  for(const source of [path,origin+path]){
    const result=await downloadResource(source,origin,signal,async(url,options)=>{
      assert.equal(url,origin+path);
      assert.equal(options.credentials,'omit');
      return new Response('demo',{headers:{'content-type':'application/pdf'}});
    });
    assert.equal(result.extension,'pdf');
  }
  for(const invalid of ['https://outside.invalid'+path,'/media/messages/demo.pdf',path+'?x',path+'%2Fmore',path+'%255Cmore']){
    await assert.rejects(downloadResource(invalid,origin,signal,()=>assert.fail()),/invalid-media-url/);
  }
});
test('a refreshed library cannot overwrite a newer edit with an earlier form',async()=>{
  const newer={...item,title:'Autre',updated_at:'2026-12-13T02:00:00Z'};
  const {session,calls}=await setup(profile,[200,profile],[200,[item]],[200,profile],[200,[newer]],[200,profile]);
  await session.openLibrary();
  const original=session.snapshot().library.rows[0];
  await session.openLibrary();
  await assert.rejects(session.saveDraft({...draft,id:1,stamp:original.stamp}),/draft-conflict/);
  assert.ok(calls.every(c=>c.method==='GET'));
});
test('draft update confirms the saved description and never repeats an uncertain edit',async()=>{
  for(const saved of [item,{...item,description:'Nouvelle'}]){
    const {session,calls}=await setup(profile,[200,profile],[200,[item]],[200,profile],[200,item],[200,saved]);
    await session.openLibrary();
    const update=session.saveDraft({...draft,id:1,stamp:item.updated_at,description:'Nouvelle'});
    if(saved===item)await assert.rejects(update,/draft-check/);
    else{await update;assert.equal(session.snapshot().library.rows[0].description,'Nouvelle');}
    assert.equal(calls.filter(c=>c.method==='PATCH').length,1);
  }
});
import {findResources as visibleResources} from '../src/screens/resources/resourceRules.ts';
test('library filters by status before accent-insensitive multiword search',()=>{
  const rows=[{...item,active:true,published:false,title:'Écoute',description:'Au réveil'},
    {id:2,active:true,published:true,title:'Écoute',description:'Jour'},
    {id:3,active:false,published:true,title:'Écoute',description:'Archives'}];
  assert.deepEqual(visibleResources(rows,'draft',' REVEIL ecoute '),[rows[0]]);
  assert.deepEqual(visibleResources(rows,'published','ecoute'),[rows[1]]);
  assert.deepEqual(visibleResources(rows,'archived',''),[rows[2]]);
  assert.deepEqual(visibleResources(rows,'published','réveil'),[]);
  assert.equal(rows.length,3);
});
test('local media cannot be transmitted by the draft API even if navigation is bypassed',async()=>{
  let sent=0;
  const api=createProApi(async()=>{sent++;throw Error('network')});
  for(const [kind,media] of [['VIDEO','VIDEO'],['PODCAST','AUDIO'],['AUDIO','AUDIO'],['IMAGE','IMAGE'],['DOCUMENT','FILE']]){
    const file={kind:media,part:{uri:'content://picker/demo',type:'audio/mp4',name:'demo'}};
    await assert.rejects(api.draft('demo',2,{kind,title:'Test',description:'',file},new AbortController().signal),/local-preview/);
  }
  assert.equal(sent,0);
});
test('a revoked approval, foreign session or denied profile stops before any file or detail access',async()=>{
  for(const role of ['PROFESSIONAL','VOLUNTEER']){
    const owner={...profile,role,volunteer_application_stage:role==='VOLUNTEER'?'VALIDATED':null};
    const changes=[[401,{}],[403,{}],[200,{...owner,id:9}],[200,{...owner,user_id:3}],
      [200,{...owner,role:'PATIENT'}],[200,{...owner,certification_status:'PENDING'}],
      [200,{...owner,certification_status:'REJECTED'}]];
    if(role==='VOLUNTEER')changes.push([200,{...owner,volunteer_application_stage:'INTERVIEW'}]);
    for(const response of changes){
      const {session,calls}=await setup(owner,[200,owner],[200,[video]],response);
      await session.openLibrary();
      let downloaded=false;
      await assert.rejects(session.resourceFile(1,async()=>{downloaded=true},new AbortController().signal),/denied/);
      assert.equal(downloaded,false);
      assert.equal(session.snapshot().step,'locked');
      assert.match(calls.at(-1).path,/pro\/profile\/$/);
      assert.equal(calls.length,4);
    }
  }
});
test('both approved roles save only unpublished drafts, even with extra visibility input',async()=>{
  for(const role of ['PROFESSIONAL','VOLUNTEER']){
    const owner={...profile,role,volunteer_application_stage:role==='VOLUNTEER'?'VALIDATED':null};
    const {session,calls}=await setup(owner,[200,owner],[200,[]],[200,owner],[201,item]);
    await session.openLibrary();
    await session.saveDraft({...draft,is_published:true,published:true,created_by:999,is_active:true});
    const body=JSON.parse(calls.at(-1).body);
    assert.deepEqual(body,{title:draft.title,description:draft.description,content_type:'VIDEO',is_published:false,url:draft.video});
  }
});
test('lost approval prevents all library changes even with the original list still displayed',async()=>{
  for(const action of [s=>s.saveDraft(draft),s=>s.archiveResource(1),s=>s.unpublish(2)]){
    const {session,calls}=await setup(profile,[200,profile],[200,[item,{...item,id:2,is_published:true}]],[200,{...profile,certification_status:'REJECTED'}]);
    await session.openLibrary();
    await assert.rejects(action(session),/denied/);
    assert.equal(session.snapshot().library,undefined);
    assert.ok(calls.every(c=>c.method==='GET'));
  }
});

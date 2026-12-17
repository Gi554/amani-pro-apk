import test from 'node:test';
import assert from 'node:assert/strict';
import {createAttachment} from '../src/services/attachment.ts';
const thread='00000000-0000-0000-0000-000000000001',id='00000000-0000-0000-0000-000000000002';
const origin='https://example.org',signal=new AbortController().signal;
const row={conversation:thread,id,type:'FILE',file:'/api/media/demo:a:b/private.pdf'};
test('obtains a fresh link and downloads without credentials or redirects',async()=>{
  const load=createAttachment(async path=>{
    assert.equal(path,'/api/messaging/messages/'+id+'/');
    return {status:200,data:row};
  },origin,async(url,options)=>{
    assert.equal(url,origin+row.file);
    assert.deepEqual(options,{credentials:'omit',signal,redirect:'error'});
    return new Response('demo',{headers:{'content-type':'application/pdf'}});
  });
  const file=await load(thread,id,signal);
  assert.equal(file.extension,'pdf');
  assert.equal('url' in file,false);
});
test('refuses a different conversation, unrelated routes, external origins or active content',async()=>{
  for(const change of [{conversation:id},{file:'https://other.example/api/media/demo/file'},{file:'/api/private/'},{file:'/media/contents/files/demo.pdf'}]){
    await assert.rejects(createAttachment(async()=>({status:200,data:{...row,...change}}),origin,()=>assert.fail())(thread,id,signal),/invalid/);
  }
  const loader=createAttachment(async()=>({status:200,data:row}),origin,async()=>new Response('demo',{headers:{'content-type':'text/html'}}));
  await assert.rejects(loader(thread,id,signal),/unsupported/);
});

import assert from 'node:assert/strict';
import {createProApi} from '../src/api/proApi.ts';
import {createResources} from '../../amani-apk/src/services/resources.ts';
import {createNotifications} from '../../amani-apk/src/services/notifications.ts';

// In-memory transport only. A broken mock must never fall back to a network request.
globalThis.fetch=()=>assert.fail('Unexpected network access');
const signal=new AbortController().signal;
const owned=(created_by,id,is_published,is_active=true)=>({id,created_by,is_published,is_active,title:'Demo '+id,description:'Test',content_type:'VIDEO',url:'https://example.invalid/demo',updated_at:'2026-12-12T00:00:00Z'});
const rows=[owned(2,1,true),owned(3,2,false),owned(2,3,false,false),owned(3,4,true)];
const pro=createProApi(async (url,opts)=>{
  if(opts.method==='POST'){
    const fields=JSON.parse(opts.body);
    assert.equal(fields.is_published,false);
    const item={...owned(2,5,false),...fields};
    rows.push(item);return Response.json(item,{status:201});
  }
  const n=Number(new URL(url).searchParams.get('page'));
  return Response.json({results:rows.slice(2*n-2,2*n),next:n*2<rows.length?'ignored':null});
});
await pro.draft('demo',2,{title:'Brouillon',description:'Test',kind:'VIDEO',video:'https://example.invalid/demo'},signal);
assert.deepEqual((await pro.library('demo',2,signal)).rows.map(r=>r.id),[1,3,5]);
assert.deepEqual((await pro.library('demo',3,signal)).rows.map(r=>r.id),[2,4]);
const patient=createResources(async path=>{
  const visible=rows.filter(r=>r.is_active&&r.is_published);
  if(path==='/api/contents/')return {status:200,data:visible};
  const row=visible.find(r=>path==='/api/contents/'+r.id+'/');
  return {status:row?200:404,data:row};
},()=>assert.fail());
assert.deepEqual((await patient.list()).map(r=>r.id),[1,4]);
await assert.rejects(patient.detail(5));
console.log('Pro authors isolated, draft hidden in filtered patient list and detail OK');
const unfiltered=createResources(async path=>{
  if(path==='/api/contents/')return {status:200,data:rows};
  if(path==='/api/favorites/')return {status:200,data:rows.map(content=>({content}))};
  const row=rows.find(r=>path==='/api/contents/'+r.id+'/');
  assert.ok(row);
  return {status:200,data:row};
},()=>assert.fail('No favorite write on unpublished content'));
const ids=(await unfiltered.list()).map(r=>r.id);
assert.deepEqual(ids,[1,4]);
assert.deepEqual(await unfiltered.favorites(ids),ids);
for(const id of [2,3,5]){
  await assert.rejects(unfiltered.detail(id),/resource-unavailable/);
  await assert.rejects(unfiltered.toggle(id),/resource-unavailable/);
}
console.log('Patient rejected hidden content in unfiltered lists, details and favorites OK');
const event=(recipient,id)=>({recipient,id,is_read:false,notification_type:'MESSAGE',created_at:'2026-12-12T02:00:00Z',
  title:'Test',message:'Fictif',actor_email:'private@example.invalid',data:{url:'https://example.invalid'}});
const inbox=[event(2,7),event(4,8)];
const api=createProApi(async(url,options)=>{
  const path=new URL(url).pathname;
  if(options.method==='GET'){
    assert.equal(path,'/api/notifications/');
    // Deliberately return both recipients to test the Pro client filter.
    return Response.json(inbox);
  }
  assert.equal(options.method,'POST');
  assert.equal(path,'/api/notifications/7/mark_read/');
  inbox[0].is_read=true;
  return Response.json(inbox[0]);
});
const patientNotices=createNotifications(async path=>{
  assert.equal(path,'/api/notifications/');
  return {status:200,data:inbox.filter(row=>row.recipient===4)};
},async path=>{
  assert.equal(path,'/api/notifications/8/mark_read/');
  inbox[1].is_read=true;
  return {status:200,data:inbox[1]};
});
const proList=await api.notices('demo',2,1,signal);
assert.deepEqual(proList.items.map(item=>item.id),[7]);
assert.doesNotMatch(JSON.stringify(proList),/example.invalid|Fictif/);
assert.equal((await api.notices('demo',2,1,signal,7)).items[0].read,true);
const patientList=await patientNotices.list();
assert.deepEqual(patientList.map(row=>[row.id,row.read]),[[8,false]]);
assert.equal((await patientNotices.markRead(8)).read,true);
console.log('Patient and Pro read receipts isolated OK');

// Keep the standalone scenarios isolated from this file's mock variables.
await import('./check-live-patient-pro.mjs');

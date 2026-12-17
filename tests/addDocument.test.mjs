import test from 'node:test';
import assert from 'node:assert/strict';
import {createProSession} from '../src/services/proSession.ts';
import {createProApi} from '../src/api/proApi.ts';
import {evidencePart} from '../src/services/registration.ts';

const file=evidencePart({uri:'content://picker/demo',type:'application/pdf',size:32});
const profile={id:8,user_id:2,role:'PROFESSIONAL',certifications:[],certification_status:'PENDING'};
const item={id:1,name:'Diplôme',document:'https://secret.invalid'};
async function setup(...steps){
  let stored=JSON.stringify({profileId:8,userId:2,role:profile.role,access:'test',refresh:'renew'});
  const calls=[];
  const api=createProApi(async(url,options)=>{
    calls.push({path:new URL(url).pathname,...options});
    const [status,data]=await steps.shift();
    return Response.json(data,{status});
  });
  const session=createProSession(api,{read:async()=>stored,write:async s=>{stored=s;},clear:async()=>{stored=null;}},
    async()=>true,()=>true);
  await session.restore();
  await session.unlock();
  return {session,calls,stored:()=>stored};
}

test('one authenticated multipart deposit after fresh profile, no stored links',async()=>{
  const {session,calls,stored}=await setup([200,profile],[401,{}],[200,{access:'new'}],[200,profile],[201,item]);
  const attempt=session.addDocument('  Diplôme ',file);
  await assert.rejects(session.addDocument('Diplôme',file),/busy/);
  await attempt;
  const post=calls.at(-1);
  assert.equal(post.path,'/api/pro/certifications/');
  assert.equal(post.method,'POST');
  assert.equal(post.headers.Authorization,'Bearer new');
  assert.equal(post.headers['Content-Type'],undefined);
  assert.deepEqual([...post.body.keys()],['name','document']);
  assert.equal(post.body.get('name'),'Diplôme');
  assert.deepEqual(session.snapshot().application.documents,[{id:1,title:'Diplôme'}]);
  assert.doesNotMatch(stored()+JSON.stringify(session.snapshot()),/secret|picker/);
});

test('invalid titles, missing list and switched account never send a file',async()=>{
  for(const changed of [{certifications:null},{id:7}]){
    const {session,calls}=await setup([200,profile],[200,{...profile,...changed}]);
    await assert.rejects(session.addDocument('https://invalid',file),/title/);
    await assert.rejects(session.addDocument('Diplôme',file),/list|denied/);
    assert.deepEqual(calls.map(c=>c.method),['GET','GET']);
  }
});

test('ambiguous deposit requires unlock and checks remote duplicates before retry',async()=>{
  const received={...profile,certifications:[item]};
  const {session,calls}=await setup([200,profile],[200,profile],[502,{}],[200,received],[200,received]);
  await assert.rejects(session.addDocument('Diplôme',file),/unconfirmed/);
  assert.equal(session.snapshot().step,'locked');
  await session.unlock();
  await assert.rejects(session.addDocument(' DIPLÔME ',file),/duplicate/);
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
});

test('locking during upload prevents late confirmation from reopening a profile',async()=>{
  let finish;
  const late=new Promise(resolve=>{finish=resolve;});
  const {session,calls}=await setup([200,profile],[200,profile],late);
  const attempt=session.addDocument('Diplôme',file);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.at(-1).method,'POST');
  session.lock();
  finish([201,item]);
  await assert.rejects(attempt);
  assert.deepEqual(session.snapshot(),{step:'locked'});
});

test('no silent retry on rejected files or expired credentials',async()=>{
  for(const [status,step] of [[400,'verified'],[401,'locked'],[403,'login'],[429,'verified'],[201,'locked']]){
    const {session,calls}=await setup([200,profile],[200,profile],[status,{}]);
    await assert.rejects(session.addDocument('Diplôme',file));
    assert.equal(session.snapshot().step,step);
    assert.equal(calls.length,3);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

// Exercise the real peer lifecycle, substituting only the React Native device bridge.
import {pc,setRequest,MediaStream} from './fakeWebRTC.mjs';
const hooks=registerHooks({
  resolve(name,context,next){
    if(name==='react-native-webrtc')return {shortCircuit:true,url:new URL('./fakeWebRTC.mjs',import.meta.url).href};
    if(context.parentURL?.endsWith('/nativePeer.ts')&&name.startsWith('./'))return next(name+'.ts',context);
    return next(name,context);
  }
});
const {createPeer}=await import('../src/services/nativePeer.ts');
hooks.deregister();

const call={id:'demo',caller:1,receiver:2,media:'video',consultationId:3,status:'active'};
function setup(t,status='active'){
  t.mock.timers.enable({apis:['setTimeout']});
  const sources=[],failures=[],states=[];
  setRequest(async()=>{const source=new MediaStream();sources.push(source);return source;});
  const peer=createPeer({
    detail:async()=>({...call,status}),signals:async()=>[],sendSignal:async()=>{}
  },true,{
    state:value=>states.push(value),remote:()=>{},failed:()=>{failures.push(true);peer.stop();}
  });
  t.after(()=>peer.stop());
  return {peer,sources,failures,states,tick:ms=>t.mock.timers.tick(ms)};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

for(const [status,deadline] of [['pending',90000],['active',30000]]){
  test('a stalled '+status+' call releases both devices once',async t=>{
    const {peer,sources,failures,tick}=setup(t,status);
    await peer.toggle('audio');
    await peer.toggle('video');
    await peer.start({id:'demo',status},true,2);
    await flush();
    tick(deadline-1);
    await flush();
    assert.equal(failures.length,0);
    tick(1);
    assert.equal(failures.length,1);
    assert.ok(pc.closed);
    assert.equal(sources.length,2);
    for(const source of sources){
      assert.ok(source.released);
      assert.ok(source.track.stopped);
      assert.equal(source.track.enabled,false);
    }
    tick(100000);
    assert.equal(failures.length,1);
  });
}

test('a connected peer survives startup deadlines and a short interruption',async t=>{
  const {peer,failures,tick,states}=setup(t);
  await peer.start({id:'demo',status:'pending'},true,2);
  await flush();
  pc.change('connected');
  tick(95000);
  pc.change('disconnected');
  tick(19000);
  await flush();
  pc.change('connected');
  tick(31000);
  assert.equal(failures.length,0);
  pc.change('disconnected');
  tick(20000);
  assert.equal(failures.length,0);
  assert.equal(states.at(-1),'paused');
  assert.ok(pc.getReceivers().every(r=>!r.track.enabled));
  assert.equal(await peer.rejoin(call,()=>true),'offline');
  pc.change('connected');
  assert.equal(states.at(-1),'paused');
  assert.equal(await peer.rejoin(call,()=>true),'resumed');
  assert.equal(states.at(-1),'connected');
  assert.ok(pc.getReceivers().every(r=>r.track.enabled));
  pc.change('disconnected');
  tick(20000);
  assert.equal(states.at(-1),'paused');
});

test('backgrounding silences both sides and rejoining never reopens local capture',async t=>{
  const {peer,sources,states}=setup(t);
  await peer.toggle('audio');
  await peer.toggle('video');
  await peer.start(call,true,2);
  await flush();
  pc.change('connected');
  peer.pause();
  assert.equal(states.at(-1),'paused');
  assert.ok(sources.every(s=>s.released&&s.track.stopped));
  assert.ok(pc.getReceivers().every(r=>!r.track.enabled));
  await peer.toggle('audio');
  assert.equal(sources.length,2);
  assert.equal(await peer.rejoin(call,()=>false),'cancelled');
  assert.equal(await peer.rejoin(call,()=>true),'resumed');
  assert.deepEqual(peer.media(),{audio:false,video:undefined});
  assert.equal(sources.length,2);
  await peer.toggle('audio');
  assert.equal(peer.media().audio,true);
  assert.equal(sources.length,3);
});

test('denied microphone and camera granted after pause leave capture disabled',async t=>{
  const {peer}=setup(t);
  const camera=Promise.withResolvers();
  setRequest(async options=>{
    if(options.audio)throw Error('denied');
    return camera.promise;
  });
  await assert.rejects(peer.toggle('audio'),/denied/);
  const opening=peer.toggle('video');
  peer.silence();
  const late=new MediaStream();
  camera.resolve(late);
  await opening;
  assert.ok(late.released);
  assert.deepEqual(peer.media(),{audio:false,video:undefined});
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextPhase} from '../src/screens/calls/roomRules.ts';

const source=readFileSync(new URL('../src/navigation/AppointmentRoom.tsx',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
}});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function room(accepted,remoteStatus="active"){
  let cursor=0,events;
  const memory=[],actions=[],out={};
  const call={id:'test',caller:2,receiver:4,consultationId:8,status:'pending',media:'video'};
  const api={detail:async()=>{actions.push('detail');return {...call,caller:4,receiver:2,status:remoteStatus};},
    incoming:async()=>[],start:async()=>{if(accepted)actions.push('dial');return call;},withdraw:async()=>actions.push('withdraw'),
    action:async(_,kind)=>{actions.push(kind);return {...call,status:'completed'};}};
  const deps={nextPhase,AppState:{currentState:'active'},jsx:(_,props)=>props,useEffect:()=>{},
    useRef:value=>memory[cursor++]??={current:value},
    useState:value=>{
      const i=cursor++;
      if(!(i in memory))memory[i]=value;
      return [memory[i],v=>memory[i]=typeof v==='function'?v(memory[i]):v];
    },
    createPeer:(_,__,hooks)=>{
      events=hooks;
      return {start:async()=>{},stop:()=>actions.push('stop'),toggle:async()=>{},
        media:()=>({audio:true}),rejoin:async()=>{events.state('connected');return 'resumed';}};
    }};
  new Function('require','exports',outputText)(()=>deps,out);
  const render=()=>{
    cursor=0;
    return out.AppointmentRoom({room:{accepted,api,user:2,peer:4,id:8,media:'video'},leave:()=>actions.push('leave')});
  };
  return {actions,render,emit:event=>events.state(event)};
}
test('late server events cannot hide controls or reopen a finished room',async()=>{
  const {render,emit,actions}=room();
  render().onJoin();await tick();
  emit('connected');emit('answered');
  assert.equal(render().phase,'connected');
  render().onToggle('audio');await tick();
  assert.equal(render().local.audio,true);
  emit('paused');emit('answered');
  assert.equal(render().phase,'paused');
  render().onRejoin();await tick();
  assert.deepEqual(render().local,{audio:false,video:false});
  render().onFinish();await tick();emit('connected');
  assert.equal(render().phase,'finished');
  assert.deepEqual(actions,['stop','end']);
});
test('leaving never ends a visit, only an unanswered outgoing call is withdrawn',async()=>{
  for(const answered of [true,false]){
    const {render,emit,actions}=room();
    render().onJoin();await tick();
    if(answered)emit('connected');
    render().onLeave();await tick();
    assert.deepEqual(actions,answered?['stop','leave']:['stop','withdraw','leave']);
  }
});
test('peer failure releases capture and ignores late callbacks',async()=>{
  const {render,emit,actions}=room();
  render().onJoin();await tick();
  emit('connected');emit('failed');emit('connected');
  assert.deepEqual(actions,['stop']);
  assert.equal(render().phase,'failed');
});

test('an accepted incoming call never dials or accepts a second time',async()=>{
  for(const status of ['active','cancelled']){
    const {render,actions}=room('test',status);
    render().onJoin();await tick();
    assert.deepEqual(actions,['detail']);
    assert.equal(render().phase,status==='active'?'calling':'failed');
    assert.deepEqual(render().local,{audio:false,video:false});
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const source=readFileSync(new URL('../src/navigation/reportMessage.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
test('report requires an explicit reason and confirmation in the original account',async()=>{
  for(const action of ['confirm','cancel','lock','change','background']){
    const sent=[],dialogs=[],out={};
    let state={step:'verified',identity:{userId:7},approved:true};
    const deps={AppState:{currentState:'active'},Alert:{alert:(title,detail,buttons)=>dialogs.push({title,buttons})},
      session:{snapshot:()=>state,reportMessage:async(...args)=>sent.push(args)}};
    new Function('require','exports',outputText)(()=>deps,out);
    out.requestReport('thread','message');
    dialogs[0].buttons[1].onPress();
    assert.equal(sent.length,0);
    if(action==='lock')state={step:'locked'};
    if(action==='change')state={...state,identity:{userId:8}};
    if(action==='background')deps.AppState.currentState='background';
    dialogs[1].buttons[action==='cancel'?0:1].onPress?.();
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(sent,action==='confirm'?[['thread','message','Harcèlement ou menace']]:[]);
    assert.equal(dialogs.length,action==='confirm'?3:2);
  }
});

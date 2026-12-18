import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const source=readFileSync(new URL('../src/navigation/reportMessage.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
for(const group of [false,true]){
  test('report quotes only a received message and rejects stale review: '+(group?'group':'private'),async()=>{
    for(const action of ['confirm','lock','change','background','reload']){
      const sent=[],out={};
      const item={id:'m',time:10,mine:false,secret:'hidden'};
      const messages=[group?{...item,author:'Alias',text:'Bonjour'}:{...item,body:'Bonjour'}, {...item,mine:true,id:'mine'}];
      let state={step:'verified',identity:{userId:7,role:'PROFESSIONAL'},approved:true,
        ...(group?{groups:{rows:[{id:4,channel:'c'}],thread:{id:4,messages}}}:{chat:{thread:{id:'c'},label:'Alias',messages}})};
      const deps={AppState:{currentState:'active'},session:{snapshot:()=>state,reportMessage:async(...args)=>sent.push(args)}};
      new Function('require','exports',outputText)(()=>deps,out);
      assert.equal(out.selectReport(state,'other','m'),undefined);
      assert.equal(out.selectReport(state,'c','mine'),undefined);
      const selection=out.selectReport(state,'c','m');
      assert.deepEqual(selection.message,{id:'m',time:10,text:'Bonjour',author:'Alias'});
      assert.equal(sent.length,0);
      if(action==='lock')state={step:'locked'};
      if(action==='change')state={...state,identity:{userId:8}};
      if(action==='background')deps.AppState.currentState='background';
      if(action==='reload')state={...state,chat:undefined,groups:undefined};
      const result=selection.submit('Contenu inapproprié');
      if(action==='confirm')await result;
      else await assert.rejects(result,/chat-access/);
      assert.deepEqual(sent,action==='confirm'?[['c','m','Contenu inapproprié']]:[]);
    }
  });
}

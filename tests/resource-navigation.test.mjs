import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {resourceUploadsEnabled} from '../src/api/proApi.ts';
import * as rules from '../src/screens/resources/resourceRules.ts';
import * as messages from '../src/screens/resources/resourceMessages.ts';
import {describeAttachment} from '../src/services/messaging.ts';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(overrides={}){
  const code=readFileSync(new URL('../src/navigation/ResourcePanel.tsx',import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}});
  const memory=[],out={},calls=[];
  let cursor=0;
  const jsx=(type,props)=>({type,props});
  const deps=new Proxy({...rules,...messages,resourceUploadsEnabled,describeAttachment,jsx,jsxs:jsx,useVoiceRecorder:()=>null,
    useRef:value=>memory[cursor++]??={current:value},
    useState:initial=>{
      const i=cursor++;
      if(!(i in memory))memory[i]=initial;
      return [memory[i],value=>memory[i]=value];
    }},{get:(obj,key)=>obj[key]??key});
  new Function('require','exports',outputText)(()=>deps,out);
  const row={id:5,kind:'DOCUMENT',stamp:'v1',active:true,published:false,title:'Test',description:''};
  const props={data:{rows:[row]},remove:()=>{},save:async input=>{calls.push(input);return true},...overrides};
  const screen=name=>{
    cursor=0;
    const page=out.ResourcePanel(props);
    assert.equal(page.type,name);
    return page.props;
  };
  return {screen,props,calls};
}
test('returning to an edit and retrying an uncertain save never overwrites another version',async()=>{
  const {screen,props,calls}=setup();
  screen('ResourcesScreen').onOpen(5);
  screen('ResourceScreen').onEdit();
  screen('ComposeScreen').onChangeDraft({...rules.emptyDraft,title:'Copiable'});
  props.data=undefined;props.reason='draft-check';
  const edit=screen('ComposeScreen');
  assert.equal(edit.draft.title,'Copiable');
  assert.equal(edit.error,'draft-check');
  edit.onSave();await tick();
  assert.equal(calls.length,0);
});
test('editing keeps the original stamp and does not upload another file',async()=>{
  const {screen,calls}=setup();
  screen('ResourcesScreen').onOpen(5);
  screen('ResourceScreen').onEdit();
  screen('ComposeScreen').onChangeDraft({...rules.emptyDraft,title:'Modifié'});
  screen('ComposeScreen').onSave();await tick();
  assert.deepEqual(calls,[{id:5,kind:'DOCUMENT',stamp:'v1',title:'Modifié',description:''}]);
  assert.equal(screen('ResourcesScreen').done,'saved');
});
test('format selection keeps the local preview without sending the picked file',async()=>{
  let initial;
  const {screen}=setup({pick:value=>initial=value});
  screen('ResourcesScreen').onCreate();
  screen('FormatScreen').onChoose('PODCAST');
  screen('ComposeScreen').onChangeDraft({...rules.emptyDraft,title:'Test'});
  screen('ComposeScreen').onPickFile();
  const file={name:'test.mp3',uri:'content://demo/clip',type:'audio/mpeg',size:200};
  const restored=setup({initial,file});
  const page=restored.screen('ComposeScreen');
  assert.equal(page.file.mime,file.type);
  assert.equal(page.draft.title,'Test');
  page.onSave();page.onSave();await tick();
  assert.equal(page.localFilesOnly,true);
  assert.equal(page.kind,'PODCAST');
  assert.deepEqual(restored.calls,[]);
});
test('cancel from composition clears the picker and does not submit',()=>{
  let removed=0;
  const {screen,calls}=setup({initial:{draft:rules.emptyDraft,kind:'VIDEO'},remove:()=>removed++});
  screen('ComposeScreen').onLeave();
  screen('ResourcesScreen');
  assert.equal(removed,1);
  assert.equal(calls.length,0);
});
test('a video link can still be saved and double taps send it only once',async()=>{
  const link='https://example.invalid/demo';
  const {screen,calls}=setup({initial:{kind:'VIDEO',draft:{...rules.emptyDraft,title:'Test',link}}});
  const page=screen('ComposeScreen');
  page.onSave();page.onSave();await tick();
  assert.deepEqual(calls,[{title:'Test',description:'',kind:'VIDEO',video:link}]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import * as list from '../src/navigation/resourceList.ts';

test('separate list, edit, preview and exit confirmation retain text across a failed refresh',()=>{
  const code=readFileSync(new URL('../src/navigation/ResourcePanel.tsx',import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}});
  const memory=[],out={};
  let cursor=0;
  const jsx=(type,props)=>({type,props});
  const deps=new Proxy({...list,jsx,jsxs:jsx,useVoiceRecorder:()=>null,videoHost:()=> 'example.invalid',
    useState:initial=>{
      const i=cursor++;
      if(!(i in memory))memory[i]=initial;
      return [memory[i],value=>memory[i]=value];
    }},{get:(obj,key)=>obj[key]??key});
  new Function('require','exports',outputText)(()=>deps,out);
  const props={data:{rows:[]},remove:()=>{},save:()=>assert.fail()};
  function find(node,name){
    if(!node)return;
    if(Array.isArray(node))return node.map(child=>find(child,name)).find(Boolean);
    if(node.type===name||node.props?.label===name)return node.props;
    return find(node.props?.children,name);
  }
  const screen=name=>{cursor=0;return find(out.ResourcePanel(props),name)};
  screen('Créer une ressource').onPress();
  screen('Titre de la ressource').onChangeText('Test');
  screen('Lien vidéo HTTPS').onChangeText('https://example.invalid');
  screen('Prévisualiser').onPress();
  assert.ok(screen('Enregistrer en brouillon'));
  screen('ObjectPage').onBack();
  assert.equal(screen('Titre de la ressource').value,'Test');
  props.data=undefined;
  screen('ObjectPage').onBack();
  screen('ConfirmPanel').onCancel();
  props.data={rows:[]};
  assert.equal(screen('Titre de la ressource').value,'Test');
  screen('Annuler').onPress();
  screen('ConfirmPanel').onConfirm();
  assert.ok(screen('Créer une ressource'));
});

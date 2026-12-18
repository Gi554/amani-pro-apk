import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as rules from '../src/screens/report/reportRules.ts';

function load(path,deps){
  const source=readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
  }});
  const out={};
  new Function('require','exports',outputText)(()=>deps,out);
  return out;
}

test('only the visible page can handle Android back',()=>{
  let listener,presses=0;
  const {useBack}=load('components/layout/useBack.ts',{
    useEffect:fn=>fn(),BackHandler:{addEventListener:(_,fn)=>{listener=fn;return {remove(){}};}}
  });
  useBack(()=>presses++,false);
  assert.equal(listener,undefined);
  useBack(()=>presses++);
  assert.equal(listener(),true);
  assert.equal(presses,1);
});

test('report review exposes the complete quote and announces changes of step',()=>{
  let cursor=0;
  const memory=[];
  const jsx=(type,props)=>typeof type==='function'?type(props):{type,props};
  const deps=new Proxy({...rules,jsx,jsxs:jsx,clock:()=>'',dateName:()=>'',useBack:()=>{},
    useTheme:()=>({colors:{}}),spacing:{},radii:{},useEffect:()=>{},useCallback:fn=>fn,
    useState:value=>{
      const index=cursor++;
      if(!(index in memory))memory[index]=value;
      return [memory[index],v=>memory[index]=v];
    }
  },{get:(obj,key)=>obj[key]??key});
  const {ReportScreen}=load('screens/report/ReportScreen.tsx',deps);
  const text='Une ligne de texte.\n'.repeat(15);
  function render(){
    cursor=0;
    const rows=[];
    function collect(node){
      if(Array.isArray(node))return node.forEach(collect);
      if(!node?.props)return;
      rows.push(node.props);
      collect(node.props.children);
    }
    collect(ReportScreen({message:{id:'1',text,time:1}}));
    return rows;
  }
  const initial=render();
  assert.equal(initial.find(row=>row.children===text).numberOfLines,undefined);
  const reason=rules.reportReasons[0].value;
  initial.find(row=>row.options).onChange(reason);
  render().find(row=>row.label==='Continuer').onPress();
  const review=render();
  assert.ok(review.some(row=>row.children==='Vérifier le signalement'&&row.accessibilityLiveRegion==='polite'));
  assert.ok(review.some(row=>row.accessibilityLabel==='Motif choisi, '+reason));
});

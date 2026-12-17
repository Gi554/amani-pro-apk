import {useContext,useEffect,useRef,useState} from 'react';
import {AppState,Pressable} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {ProText} from '../components';
import {createAttachment} from '../services/attachment';
import {CallCover} from './CallCover';
import {session} from './proRuntime';

const reader=requireOptionalNativeModule<{
  open:(key:string,mime:string,bytes:Uint8Array)=>Promise<void>;
  close:(key:string)=>Promise<void>;
}>('AmaniAttachment');
let sequence=0;
const labels={IMAGE:'Voir l’image',VIDEO:'Lire la vidéo',FILE:'Ouvrir le document'};
export function AttachmentButton({id,kind,mine,load}:{load?:import('../services/attachment').PreviewLoader;id:string;kind:keyof typeof labels;mine:boolean}){
  const [busy,setBusy]=useState(false);
  const [failed,warn]=useState(false);
  const task=useRef<{key:string;ctrl:AbortController}|undefined>(undefined);
  const covered=useContext(CallCover);
  function close(){
    const job=task.current;
    task.current=undefined;
    if(!job)return;
    job.ctrl.abort();
    void reader?.close(job.key).catch(()=>{});
  }
  useEffect(()=>{
    if(covered){close();setBusy(false);return;}
    const sub=AppState.addEventListener('change',value=>{if(value!=='active')close();});
    return ()=>{sub.remove();close();};
  },[covered,id,kind]);
  async function open(){
    if(!reader||busy||covered||AppState.currentState!=='active')return;
    close();
    const job={key:'document-'+(++sequence),ctrl:new AbortController()};
    task.current=job;
    setBusy(true);warn(false);
    try{
      const file=load?await load(job.ctrl.signal):await session.messageFile(id,kind,createAttachment,job.ctrl.signal);
      try{
        if(task.current!==job||AppState.currentState!=='active')return;
        await reader.open(job.key,file.mime,file.bytes);
        if(task.current!==job)await reader.close(job.key);
      }finally{file.bytes.fill(0);}
    }catch{if(task.current===job)warn(true);}
    finally{if(task.current===job)setBusy(false);}
  }
  return <Pressable accessibilityRole="button" disabled={busy||!reader||covered} onPress={()=>void open()}
    style={{minHeight:48,justifyContent:'center'}}>
    <ProText variant="bodyStrong" color={mine?'onAction':'ink'}>
      {!reader?'Lecteur indisponible':busy?'Ouverture…':failed?'Lecture impossible · Réessayer':labels[kind]}
    </ProText>
  </Pressable>;
}

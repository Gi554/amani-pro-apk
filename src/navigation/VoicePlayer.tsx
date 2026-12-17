import {CallCover} from './CallCover';
import {useContext,useEffect,useRef,useState} from 'react';
import {requireOptionalNativeModule} from 'expo';
import {AppState} from 'react-native';
import {VoiceMessage} from '../screens/messages';
import {session} from './proRuntime';
import {createAttachment} from '../services/attachment';

type Position={playing:boolean;position:number;duration:number};
const player=requireOptionalNativeModule<{
  prepare:(key:string,bytes:Uint8Array)=>Promise<void>;
  control:(key:string,action:string,position:number)=>Promise<Position>;
  stop:(key:string)=>Promise<void>;
}>('AmaniPlayback');
let serial=0;


export function VoicePlayer({id,mine,load}:{load?:import('../services/attachment').PreviewLoader;id:string;mine:boolean}){
  const covered=useContext(CallCover);
  const [position,report]=useState<Position>();
  const [busy,setBusy]=useState(false);
  const [failed,warn]=useState(false);
  const job=useRef<{key:string;abort:AbortController}|undefined>(undefined);
  const clear=()=>{
    const current=job.current;
    job.current=undefined;
    if(!current)return;
    current.abort.abort();
    void player?.stop(current.key).catch(()=>{});
  };
  useEffect(()=>{
    if(covered){clear();report(undefined);return;}
    const change=AppState.addEventListener('change',s=>{if(s!=='active')clear();});
    return ()=>{change.remove();clear();};
  },[covered]);
  useEffect(()=>{
    if(!position?.playing)return;
    const current=job.current;
    if(!current||!player)return;
    const timer=setInterval(()=>{
      void player.control(current.key,'sample',0).then(value=>{
        if(current===job.current)report(value);
      }).catch(()=>{if(current===job.current){clear();report(undefined);}});
    },500);
    return ()=>clearInterval(timer);
  },[position?.playing]);
  async function toggle(){
    if(!player||busy||covered||AppState.currentState!=='active')return;
    setBusy(true);warn(false);
    const current=job.current??{key:'voice-'+(++serial),abort:new AbortController()};
    job.current=current;
    try{
      if(!position){
        const data=load?(await load(current.abort.signal)).bytes:await session.audio(id,createAttachment,current.abort.signal);
        try{
          if(current!==job.current)return;
          await player.prepare(current.key,data);
        }finally{data.fill(0);}
      }
      if(current!==job.current||AppState.currentState!=='active'){
        await player.stop(current.key);return;
      }
      const value=await player.control(current.key,position?.playing?'pause':'play',0);
      if(current===job.current)report(value);
    }catch{
      if(current===job.current){clear();report(undefined);warn(true);}
    }finally{setBusy(false);}
  }
  return <VoiceMessage mine={mine} positionMs={position?.position} durationMs={position?.duration}
    status={!player?'unavailable':busy?'loading':failed?'failed':position?.playing?'playing':position?'paused':'idle'}
    onToggle={()=>void toggle()}/>;
}

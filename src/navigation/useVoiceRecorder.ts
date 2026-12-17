import {CallCover} from './CallCover';
import {useContext,useEffect,useRef,useState} from 'react';
import {AppState,PermissionsAndroid} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {getContentUriAsync} from 'expo-file-system/legacy';
import {createVoiceRecorder,type VoiceDevice,type VoiceState,voiceLimitMs} from '../services/voiceRecorder';

const device=requireOptionalNativeModule<VoiceDevice>('AmaniVoice');

async function permission(){
  const mic=PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  const allowed=await PermissionsAndroid.check(mic)||
    await PermissionsAndroid.request(mic)===PermissionsAndroid.RESULTS.GRANTED;
  return allowed && AppState.currentState==='active';
}

// Mount inside the keyed conversation. Only invoke sendConfirmed after explicit confirmation.
export function useVoiceRecorder(){
  const [state,setState]=useState<VoiceState>({phase:'idle'});
  const mounted=useRef(false);
  const covered=useContext(CallCover);
  const [recorder]=useState(()=>device?createVoiceRecorder(device,permission,getContentUriAsync,next=>{
    if(mounted.current)setState(next);
  }):null);
  useEffect(()=>{
    mounted.current=true;
    const sub=AppState.addEventListener('change',status=>{
      if(status!=='active')void recorder?.hold();
    });
    return ()=>{
      mounted.current=false;
      sub.remove();
      void recorder?.cancel();
    };
  },[recorder]);
  useEffect(()=>{
    // The app may have left the foreground while the microphone was opening.
    if(covered||(state.phase==='recording'&&AppState.currentState!=='active'))void recorder?.hold();
  },[state.phase,recorder,covered]);
  return recorder?{state,limitMs:voiceLimitMs,...recorder}:null;
}

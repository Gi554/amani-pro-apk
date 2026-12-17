import {useEffect,useState} from 'react';
import {Button,Text,View} from 'react-native';
import {useVoiceRecorder} from './useVoiceRecorder';
import {describeAttachment,type SelectedFile} from '../services/messaging';
import type {Upload} from '../api/proApi';

type Props={busy:boolean;pick:()=>void;remove:()=>void;file?:SelectedFile&{name:string};
  send:(value:Upload)=>Promise<boolean>};
export function MediaControls({busy,pick,remove,file,send}:Props){
  const recorder=useVoiceRecorder();
  const [problem,warn]=useState(false);
  const state=recorder?.state;
  const button=(title:string,onPress:()=>void)=><Button title={title} disabled={busy} onPress={onPress} color="#174D43"/>;
  useEffect(()=>{warn(false);},[file]);
  if(file)return <View style={{gap:8}}>
    <Text>{file.name} · {Math.ceil(file.size/1024)} Ko</Text>
    {button('Envoyer la pièce jointe',()=>void send(describeAttachment(file)).then(ok=>{if(ok)remove();}))}
    {button('Retirer la pièce',remove)}
  </View>;
  if(recorder&&state?.phase==='recording')return button('Arrêter l’enregistrement',()=>void recorder.finish());
  if(recorder&&state?.phase==='ready')return <View style={{gap:8}}>
    <Text>Message vocal · {Math.ceil(state.clip.durationMs/1000)} s</Text>
    {button('Écouter ou suspendre',()=>void recorder.monitor('toggle').catch(()=>warn(true)))}
    {problem&&<Text>Écoute indisponible.</Text>}
    {button('Envoyer ce vocal',()=>void recorder.sendConfirmed(clip=>send(describeAttachment(clip))))}
    {button('Supprimer le vocal',()=>void recorder.cancel())}
  </View>;
  if(state&&state.phase!=='idle'&&state.phase!=='error')return <Text>Préparation du vocal…</Text>;
  return <View style={{gap:8}}>
    {button('Joindre un fichier',pick)}
    {recorder?button('Enregistrer un vocal',()=>{warn(false);void recorder.start();}):<Text>Micro indisponible sur cette version.</Text>}
    {state?.phase==='error'&&<Text>{state.reason==='permission'?'Accès au micro refusé.':'Enregistrement impossible.'}</Text>}
  </View>;
}

import {useEffect,useState} from 'react';
import {Linking} from 'react-native';
import {ConversationScreen,toChatError,type ChatFile} from '../screens/messages';
import type {Chat,Upload} from '../api/proApi';
import {describeAttachment} from '../services/messaging';
import {useVoiceRecorder} from './useVoiceRecorder';
import {AttachmentButton} from './AttachmentButton';
import {VoicePlayer} from './VoicePlayer';

import {session} from './proRuntime';

type Props={
  reporting:boolean;onReport:(id:string)=>void;
  id:string;chat?:Chat;live?:boolean;busy:boolean;reason:string;draft:string;file?:ChatFile&{uri:string};
  change:(text:string)=>void;send:(body:string|Upload)=>Promise<boolean>;reload:()=>void;
  back:()=>void;pick:()=>void;remove:()=>void;
};
export function Conversation({reporting,onReport,id,chat,live,busy,reason,draft,file,change,send,reload,back,pick,remove}:Props){
  const voice=useVoiceRecorder();
  const [problem,warn]=useState('');
  const ready=!!chat&&!busy&&!reporting;
  useEffect(()=>{if(ready)return session.watchChat(id);},[ready,id]);
  useEffect(()=>{warn('');},[file,busy]);
  function sendFile(){
    if(!file)return;
    try{void send(describeAttachment(file)).then(ok=>{if(ok)remove();});}
    catch{warn('file');}
  }
  return <ConversationScreen covered={reporting} onReport={ready&&voice?.state.phase!=='recording'?onReport:undefined} chat={chat} busy={busy} live={live}
    error={problem||reason?toChatError(problem||reason):undefined} onBack={back} onReload={reload}
    draft={draft} onChangeDraft={change} onSend={text=>void send(text).then(ok=>{if(ok)change('');})}
    file={file} onPickFile={pick} onRemoveFile={remove} onSendFile={sendFile}
    onOpenSettings={()=>void Linking.openSettings().catch(()=>warn('unavailable'))}
    renderAttachment={message=>message.attachment&&<AttachmentButton id={message.id} kind={message.attachment} mine={message.mine}/>}
    renderVoice={message=><VoicePlayer id={message.id} mine={message.mine}/>}
    recorder={voice?{state:voice.state,limitMs:voice.limitMs,
      onStart:()=>void voice.start(),onFinish:()=>void voice.finish(),onCancel:()=>void voice.cancel(),
      onListen:()=>void voice.monitor('toggle').catch(()=>warn('unavailable')),
      onSend:()=>void voice.sendConfirmed(clip=>send(describeAttachment(clip)))}:undefined}/>;
}

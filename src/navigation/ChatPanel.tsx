import {useEffect,type Dispatch,type SetStateAction} from 'react';
import {Button,Text,TextInput,View} from 'react-native';
import {VoicePlayer} from './VoicePlayer';
import type {Chat,Inbox} from '../api/proApi';

type Props={drafts:Record<string,string>;set:Dispatch<SetStateAction<Record<string,string>>>;live:boolean;watch:(id:string)=>()=>void;inbox:Inbox|undefined;chat:Chat|undefined;busy:boolean;open:(page:number)=>void;read:(id:string,text?:string,done?:()=>void)=>void};
export function ChatPanel({drafts,set,live,watch,inbox,chat,busy,open,read}:Props){

  const id=chat?.thread.id??'';
  useEffect(()=>{if(id)return watch(id);},[id,watch]);
  const draft=drafts[id]??'';
  const button=(label:string,press:()=>void)=><Button title={label} disabled={busy} onPress={press} color="#174D43"/>;
  const time=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  return <View style={{gap:10}}>
    {button('Messages privés',()=>open(1))}
    {inbox&&<>
      {!inbox.threads.length&&<Text>Aucune discussion privée sur cette page.</Text>}
      {inbox.threads.map(item=><View key={item.id}>
        {button('Discussion '+item.id.slice(0,8)+(item.unread?' · '+item.unread+' non lus':''),()=>read(item.id))}
      </View>)}
      {inbox.page>1&&button('Discussions précédentes',()=>open(inbox.page-1))}
      {inbox.more&&button('Discussions suivantes',()=>open(inbox.page+1))}
    </>}
    {chat&&<>
      <Text accessibilityRole="header">{chat.label}</Text>
      <Text accessibilityLiveRegion="polite">{live?'En direct':'Connexion en cours · actualisation manuelle disponible'}</Text>
      {button('Actualiser la conversation',()=>read(id))}
      {!chat.messages.length&&<Text>Aucun message.</Text>}
      {chat.messages.map(message=><View key={message.id}>
        <Text>{message.mine?'Vous':'Contact'} · {time.format(message.time)}</Text>
        {message.audio?<VoicePlayer id={message.id}/>:<Text style={{fontSize:17}}>{message.body}</Text>}
      </View>)}
      <TextInput accessibilityLabel="Votre message" multiline editable={!busy} placeholder="Votre message"
        autoCorrect={false} value={draft} onChangeText={value=>set(old=>({...old,[id]:value}))}/>
      <Button title="Envoyer" color="#174D43" disabled={busy||!draft.trim()} onPress={()=>{
        read(id,draft,()=>set(old=>({...old,[id]:''})));
      }}/>
    </>}
  </View>;
}

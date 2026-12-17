import {useState} from 'react';
import {Alert,Button,Text,TextInput,View} from 'react-native';
import type {Library,ResourceDraft,Resource} from '../api/proApi';
import {describeAttachment} from '../services/messaging';
import {useVoiceRecorder} from './useVoiceRecorder';
import type {File} from 'expo-file-system';

import {videoHost} from '../api/proApi';
import {downloadResource,type PreviewLoader} from '../services/attachment';
import {session} from './proRuntime';
import {VoicePlayer} from './VoicePlayer';
import {AttachmentButton} from './AttachmentButton';

function media(kind:string,id:string,load:PreviewLoader){
  if(kind==='AUDIO'||kind==='PODCAST')return <VoicePlayer key={id} id={id} mine={false} load={load}/>;
  return <AttachmentButton key={id} id={id} mine={false} kind={kind==='IMAGE'||kind==='VIDEO'?kind:'FILE'} load={load}/>;
}
function saved(row:Resource){
  return row.linkHost?<Text>Vidéo externe · {row.linkHost}</Text>:
    media(row.kind,row.id+'-'+row.stamp,s=>session.resourceFile(row.id,downloadResource,s));
}
export type ResourceForm={title:string;description:string;podcast:boolean;video:string};
type Props={initial?:ResourceForm;archive:(id:number)=>void;unpublish:(id:number)=>void;data?:Library;file?:File;busy:boolean;load:()=>void;pick:(form:ResourceForm)=>void;remove:()=>void;
  save:(input:ResourceDraft)=>Promise<boolean>};
export function ResourcePanel({initial,archive,unpublish,data,file,busy,load,pick,remove,save}:Props){
  const [title,setTitle]=useState(initial?.title??'');
  const [description,setDescription]=useState(initial?.description??'');
  const [video,setVideo]=useState(initial?.video??'');
  const [editing,edit]=useState<Resource>();
  const [selected,select]=useState<number>();
  const conflict=editing&&data&&!data.rows.some(row=>row.id===editing.id&&row.active&&!row.published&&row.stamp===editing.stamp);
  const [preview,check]=useState(false);
  const [podcast,toggle]=useState(initial?.podcast??false);
  const [problem,warn]=useState('');
  const recorder=useVoiceRecorder();
  const voice=recorder?.state.phase==='ready';
  const recording=recorder?.state.phase==='recording';
  let upload:ReturnType<typeof describeAttachment>|undefined;
  try{if(file)upload=describeAttachment(file);}catch{/* Android may have withdrawn URI access. */}
  const type=voice?'AUDIO':upload?.kind;
  const kind=editing?.kind??(type==='AUDIO'&&podcast?'PODCAST':type==='FILE'?'DOCUMENT':type??'VIDEO');
  const button=(label:string,action:()=>void)=><Button title={label} onPress={action} color="#174D43" disabled={busy}/>;
  function reset(row?:Resource){
    setTitle(row?.title??'');setDescription(row?.description??'');edit(row);
    select(undefined);toggle(false);setVideo('');check(false);warn('');remove();void recorder?.cancel();
  }
  function submit(){
    if(file&&!upload){check(false);warn('Choisissez de nouveau le fichier.');return;}
    const draft={title,description,kind};
    const send=async(input:ResourceDraft)=>{const ok=await save(input);if(ok)reset();return ok;};
    if(editing)void send({...draft,id:editing.id,stamp:editing.stamp});
    else if(voice)void recorder?.sendConfirmed(clip=>send({...draft,file:describeAttachment(clip)}));
    else void send({...draft,file:upload,video:upload?undefined:video});
  }
  return <View style={{gap:10}}>
    {button('Mes ressources',load)}
    {file&&!data&&<Text>Fichier sélectionné. Ouvrez Mes ressources pour préparer le brouillon.</Text>}
    {data&&<>
      <Text>Utilisez uniquement des contenus fictifs, sans information personnelle.</Text>
      {!data.rows.length&&<Text>Aucune ressource enregistrée.</Text>}
      {data.rows.map(item=><View key={item.id}>
        <Text>{item.title} · {!item.active?'Archivé':item.published?'Publié':'Brouillon'}</Text>
        {item.active&&!preview&&!editing&&!voice&&!recording&&<>
          {button(selected===item.id?'Fermer l’aperçu':'Voir la ressource',()=>select(selected===item.id?undefined:item.id))}
          {selected===item.id&&<><Text>{item.description}</Text>{saved(item)}</>}
        </>}
        {item.active&&item.published&&!recording&&!editing&&button('Dépublier',()=>Alert.alert(
          'Retirer cette ressource de la publication ?',item.title+' restera dans vos brouillons.',
          [{text:'Annuler',style:'cancel'},{text:'Dépublier',onPress:()=>unpublish(item.id)}]))}
        {item.active&&!item.published&&!recording&&!editing&&button('Archiver ce brouillon',()=>Alert.alert(
          'Archiver ce brouillon ?',item.title+' sera désactivé. Le serveur conservera le fichier. Vous ne pourrez plus le modifier dans l’application.',
          [{text:'Annuler',style:'cancel'},{text:'Archiver',style:'destructive',onPress:()=>archive(item.id)}]))}
        {item.active&&!item.published&&!editing&&!preview&&!voice&&!recording&&button('Modifier le titre et la description',()=>reset(item))}
      </View>)}
      {conflict?<View style={{gap:8}}>
        <Text accessibilityRole="alert">Cette ressource a changé. Copiez vos modifications avant de revenir à la liste.</Text>
        <Text selectable>{title}</Text><Text selectable>{description}</Text>
        {button('Revenir à la liste',()=>reset())}
      </View>:preview?<>
        <Text accessibilityRole="header">Aperçu · {kind}</Text>
        <Text>{title}</Text><Text>{description}</Text>
        {editing?saved(editing):voice?
          button('Écouter ou mettre en pause',()=>void recorder?.monitor('toggle').catch(()=>warn('Lecture indisponible.'))):
          file&&upload?<><Text>{file.name}</Text>{media(kind,file.uri,async signal=>{
            const size=file.size;
            if(signal.aborted||describeAttachment(file).part.type!==upload.part.type)throw Error('invalid-file');
            const bytes=await file.bytes();
            if(signal.aborted||bytes.length!==size){bytes.fill(0);throw Error('invalid-size');}
            return {bytes,mime:upload.part.type};
          })}</>:<Text>Vidéo externe · {videoHost(video)}</Text>}
        {button('Enregistrer en brouillon',submit)}
        {button('Corriger',()=>check(false))}
      </>:<>
        {!editing&&<>
          {!recording&&!voice&&button(file?'Remplacer le fichier':'Choisir un fichier',()=>pick({title,description,podcast,video}))}
          {file&&<><Text>{upload?file.name+' · '+Math.ceil(file.size/1024)+' Ko':'Fichier inaccessible. Choisissez-le de nouveau.'}</Text>{button('Retirer le fichier',remove)}</>}
          {!file&&!voice&&!recording&&<>
            <TextInput value={video} onChangeText={setVideo} accessibilityLabel="Lien vidéo HTTPS" placeholder="Ou lien vidéo HTTPS"/>
            {recorder&&button('Enregistrer un audio',()=>void recorder.start())}
          </>}
          {recording&&button('Arrêter',()=>void recorder?.finish())}
          {voice&&<>
            {button('Écouter ou mettre en pause',()=>void recorder?.monitor('toggle').catch(()=>warn('Lecture indisponible.')))}
            {button('Supprimer cet enregistrement',()=>void recorder?.cancel())}
          </>}
          {recorder?.state.phase==='error'&&<Text>Micro indisponible ou autorisation refusée.</Text>}
          {type==='AUDIO'&&button(podcast?'Podcast · passer en audio':'Audio · passer en podcast',()=>toggle(!podcast))}
        </>}
        <TextInput accessibilityLabel="Titre de la ressource" placeholder="Titre" value={title} onChangeText={setTitle} maxLength={255}/>
        <TextInput accessibilityLabel="Description" placeholder="Description" value={description} onChangeText={setDescription} multiline/>
        {button('Prévisualiser',()=>{
          if(file&&!upload){warn('Choisissez de nouveau le fichier.');return;}
          if(!title.trim()||recording||(!editing&&!file&&!voice&&!video.trim())){warn('Ajoutez un titre et un contenu.');return;}
          if(!editing&&!voice&&!file&&!videoHost(video)){warn('Vérifiez le lien vidéo HTTPS.');return;}
          select(undefined);warn('');check(true);
        })}
        {button('Annuler',()=>reset())}
      </>}
      {!!problem&&<Text>{problem}</Text>}
    </>}
  </View>;
}

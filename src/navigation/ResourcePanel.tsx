import {useState} from 'react';
import {Alert,View} from 'react-native';
import {Button,ConfirmPanel,ObjectPage,ProText as Text,SegmentedControl,TextField} from '../components';
import {categories,visibleResources,type Category} from './resourceList';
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
type Props={back:()=>void;message:string;initial?:ResourceForm;archive:(id:number)=>void;unpublish:(id:number)=>void;data?:Library;file?:File;busy:boolean;load:()=>void;pick:(form:ResourceForm)=>void;remove:()=>void;
  save:(input:ResourceDraft)=>Promise<boolean>};
export function ResourcePanel({back,message,initial,archive,unpublish,data,file,busy,load,pick,remove,save}:Props){
  const [category,filter]=useState<Category>('draft');
  const [query,search]=useState('');
  const [composing,compose]=useState(!!initial||!!file);
  const [leaving,confirm]=useState(false);
  const rows=visibleResources(data?.rows??[],category,query);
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
  const preparing=recorder&&['permission','finishing','sending'].includes(recorder.state.phase);
  let upload:ReturnType<typeof describeAttachment>|undefined;
  try{if(file)upload=describeAttachment(file);}catch{/* Android may have withdrawn URI access. */}
  const type=voice?'AUDIO':upload?.kind;
  const kind=editing?.kind??(type==='AUDIO'&&podcast?'PODCAST':type==='FILE'?'DOCUMENT':type??'VIDEO');
  const button=(label:string,action:()=>void)=><Button label={label} onPress={action} variant={['Enregistrer en brouillon','Prévisualiser'].includes(label)?'primary':'outline'} disabled={busy}/>;
  function leave(){
    if(busy||preparing)return;
    if(recording){void recorder?.finish();return;}
    if(voice)void recorder?.monitor('stop').catch(()=>{});
    if(leaving){confirm(false);return;}
    if(!composing){back();return;}
    if(preview){check(false);return;}
    if(file||voice||recording||video||title!==(editing?.title??'')||description!==(editing?.description??'')){
      confirm(true);return;
    }
    reset();
  }
  function reset(row?:Resource){
    compose(!!row);confirm(false);
    setTitle(row?.title??'');setDescription(row?.description??'');edit(row);
    select(undefined);toggle(false);setVideo('');check(false);warn('');remove();void recorder?.cancel();
  }
  function submit(){
    if(file&&!upload){check(false);warn('Choisissez de nouveau le fichier.');return;}
    const draft={title,description,kind};
    const send=async(input:ResourceDraft)=>{const ok=await save(input);if(ok){filter('draft');search('');reset();}return ok;};
    if(editing)void send({...draft,id:editing.id,stamp:editing.stamp});
    else if(voice)void recorder?.sendConfirmed(clip=>send({...draft,file:describeAttachment(clip)}));
    else void send({...draft,file:upload,video:upload?undefined:video});
  }
  return <ObjectPage title={preview?'Aperçu':composing?'Mon brouillon':'Mes ressources'} object="notebook"
    heading={composing?'Mes ressources':'Espace'} summary="N’incluez aucune donnée personnelle ou information sur un patient."
    refreshing={busy} onRefresh={()=>{if(!busy&&!recording&&!preparing)load();}} onBack={leave}>
    {!!message&&<Text accessibilityLiveRegion="polite">{message}</Text>}
    {leaving&&<ConfirmPanel title="Quitter ce brouillon ?" message="Les modifications non enregistrées seront perdues."
      confirmLabel="Quitter sans enregistrer" busy={busy} onConfirm={()=>reset()} onCancel={()=>confirm(false)}/>}
    {!data&&!busy&&!leaving&&button('Recharger mes ressources',load)}

    {data&&!leaving&&<>
      {!composing&&<>
      <Button label="Créer une ressource" disabled={busy} onPress={()=>{select(undefined);compose(true);}}/>
      <SegmentedControl options={categories} value={category} disabled={busy} onChange={value=>{select(undefined);filter(value);}}/>
      <TextField disabled={busy} label="Rechercher dans cette liste" value={query} onChangeText={value=>{select(undefined);search(value);}}/>
      {!!data.rows.length&&!rows.length&&<Text>{query.trim()?'Aucun résultat.':'Cette liste est vide.'}</Text>}
      {!data.rows.length&&<Text>Aucune ressource enregistrée.</Text>}
      {rows.map(item=><View key={item.id} style={{gap:8}}>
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
      </>}
      {composing&&(conflict?<View style={{gap:8}}>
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
        {preparing&&<Text>Préparation de l’audio…</Text>}
        {!editing&&!preparing&&<>
          {!recording&&!voice&&button(file?'Remplacer le fichier':'Choisir un fichier',()=>pick({title,description,podcast,video}))}
          {file&&<><Text>{upload?file.name+' · '+Math.ceil(file.size/1024)+' Ko':'Fichier inaccessible. Choisissez-le de nouveau.'}</Text>{button('Retirer le fichier',remove)}</>}
          {!file&&!voice&&!recording&&<>
            <TextField disabled={busy} label="Lien vidéo HTTPS" value={video} onChangeText={setVideo} accessibilityLabel="Lien vidéo HTTPS" placeholder="Ou lien vidéo HTTPS"/>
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
        <TextField disabled={busy} label="Titre de la ressource" placeholder="Titre" value={title} onChangeText={setTitle} maxLength={255}/>
        <TextField disabled={busy} label="Description" placeholder="Description" value={description} onChangeText={setDescription} multiline/>
        {button('Prévisualiser',()=>{
          if(file&&!upload){warn('Choisissez de nouveau le fichier.');return;}
          if(!title.trim()||preparing||recording||(!editing&&!file&&!voice&&!video.trim())){warn('Ajoutez un titre et un contenu.');return;}
          if(!editing&&!voice&&!file&&!videoHost(video)){warn('Vérifiez le lien vidéo HTTPS.');return;}
          select(undefined);warn('');check(true);
        })}
        {button('Annuler',leave)}
      </>)}
      {!!problem&&<Text>{problem}</Text>}
    </>}
  </ObjectPage>;
}

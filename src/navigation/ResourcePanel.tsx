import {mustReread} from '../screens/resources/resourceMessages';
import {useRef,useState} from 'react';
import {Linking} from 'react-native';
import type {File} from 'expo-file-system';
import {resourceUploadsEnabled,type Library,type ResourceDraft as Input,type Resource} from '../api/proApi';
import {describeAttachment} from '../services/messaging';
import {downloadResource,type PreviewLoader} from '../services/attachment';
import {useVoiceRecorder} from './useVoiceRecorder';
import {session} from './proRuntime';
import {VoicePlayer} from './VoicePlayer';
import {AttachmentButton} from './AttachmentButton';
import {ComposeScreen,FormatScreen,ResourceScreen,ResourcesScreen,emptyDraft,toResourceError,
  type ResourceDraft,type ResourceKind,type ResourceContent} from '../screens/resources';

export type ResourceForm={kind:ResourceKind;draft:ResourceDraft};
export type FileProblem='unsupported'|'too-large'|'lost';
type Props={back:()=>void;reason:string;initial?:ResourceForm;data?:Library;file?:File;problem?:FileProblem;busy:boolean;
  archive:(id:number)=>Promise<boolean>;unpublish:(id:number)=>Promise<boolean>;
  load:()=>void;pick:(form:ResourceForm)=>void;remove:()=>void;save:(input:Input)=>Promise<boolean>};

function media(kind:string,id:string,load:PreviewLoader){
  if(kind==='AUDIO'||kind==='PODCAST')return <VoicePlayer key={id} id={id} mine={false} load={load}/>;
  return <AttachmentButton key={id} id={id} mine={false} kind={kind==='IMAGE'||kind==='VIDEO'?kind:'FILE'} load={load}/>;
}
function saved(row:Resource){
  return row.linkHost?null:media(row.kind,row.id+'-'+row.stamp,s=>session.resourceFile(row.id,downloadResource,s));
}

export function ResourcePanel({back,reason,initial,data,file,problem,busy,archive,unpublish,load,pick,remove,save}:Props){
  const [route,go]=useState<'list'|'format'|'detail'|'compose'>(initial?'compose':'list');
  const [selected,select]=useState<Resource>();
  const [kind,choose]=useState<ResourceKind>(initial?.kind??'VIDEO');
  const [draft,change]=useState<ResourceDraft>(initial?.draft??emptyDraft);
  const [done,report]=useState<'saved'|'archived'|'unpublished'>();
  const [local,warn]=useState<string>();
  const sending=useRef(false);
  const recorder=useVoiceRecorder();
  const error=toResourceError(local||reason||'cancelled');
  function close(result?:typeof done){
    remove();void recorder?.cancel();change(emptyDraft);select(undefined);warn(undefined);
    report(result);go('list');
  }
  function reload(){if(!busy){close();load();}}
  if(route==='list')return <ResourcesScreen resources={data?.rows} refreshing={busy} error={error} done={done}
    onRefresh={reload} onBack={back} onCreate={()=>{if(!busy&&data)go('format');}}
    onOpen={id=>{
      const row=data?.rows.find(item=>item.id===id);
      if(!busy&&row){select(row);go('detail');}
    }}/>;
  if(route==='format')return <FormatScreen onChoose={value=>{choose(value);go('compose');}} onBack={()=>close()}/>;
  if(route==='detail'&&selected){
    const row=selected;
    async function apply(action:'archive'|'unpublish'){
      if(busy||!row.active||row.published!==(action==='unpublish'))return;
      if(await (action==='archive'?archive:unpublish)(row.id))close(action==='archive'?'archived':'unpublished');
    }
    return <ResourceScreen key={row.id} resource={row} busy={busy} error={error}
      onBack={()=>{if(!busy){if(!data)reload();else close();}}} onReload={reload}
      renderContent={()=>saved(row)} onArchive={()=>void apply('archive')} onUnpublish={()=>void apply('unpublish')}
      onEdit={()=>{
        if(busy||!row.active||row.published)return;
        choose(row.kind as ResourceKind);change({title:row.title,description:row.description,link:''});go('compose');
      }}/>;
  }
  let picked:Extract<ResourceContent,{type:'file'}>|undefined;
  if(file)try{
    describeAttachment(file);
    picked={type:'file',name:file.name,mime:file.type,size:file.size};
  }catch{problem='lost';}
  const audio=kind==='AUDIO'||kind==='PODCAST';
  const ready=recorder?.state.phase==='ready';
  const previewOnly=!selected&&!resourceUploadsEnabled;
  async function submit(){
    if(busy||sending.current||mustReread(error)||(previewOnly&&(file||ready||kind!=='VIDEO')))return;
    sending.current=true;
    warn(undefined);
    const base={title:draft.title,description:draft.description,kind};
    let ok=false;
    try{
      if(selected)ok=await save({...base,id:selected.id,stamp:selected.stamp});
      else if(ready&&recorder)ok=await recorder.sendConfirmed(clip=>save({...base,file:describeAttachment(clip)}));
      else if(file&&picked)ok=await save({...base,file:describeAttachment(file)});
      else if(!file&&kind==='VIDEO'&&draft.link.trim())ok=await save({...base,video:draft.link});
      else warn('draft-invalid');
    }catch{warn('draft-invalid');}
    finally{sending.current=false;}
    if(ok)close('saved');
  }
  return <ComposeScreen localFilesOnly={previewOnly} kind={kind} editing={selected} draft={draft} onChangeDraft={change}
    file={picked} fileProblem={problem} onPickFile={()=>pick({kind,draft})} onRemoveFile={remove}
    recorder={audio&&recorder?{state:recorder.state,limitMs:recorder.limitMs,
      onStart:()=>void recorder.start(),onFinish:()=>void recorder.finish(),onCancel:()=>void recorder.cancel(),
      onListen:()=>void recorder.monitor('toggle').catch(()=>warn('unavailable'))}:undefined}
    onOpenSettings={()=>void Linking.openSettings().catch(()=>warn('unavailable'))}
    saving={busy} error={error} onSave={()=>void submit()} onReload={reload}
    onLeave={()=>{if(!busy){if(!data)reload();else close();}}}
    renderContent={()=>{
      if(selected)return saved(selected);
      if(!file||!picked)return null;
      const {size,mime}=picked;
      return media(kind,file.uri,async signal=>{
        if(signal.aborted||describeAttachment(file).part.type!==mime||file.size!==size)throw Error('invalid-file');
        const bytes=await file.bytes();
        if(signal.aborted||bytes.length!==size){bytes.fill(0);throw Error('invalid-size');}
        return {bytes,mime};
      });
    }}/>;
}

import {Alert,Button,Text,View} from 'react-native';
import {SlotControls} from './SlotControls';
import type {Agenda,AgendaKind,MeetingChange,SlotChange} from '../api/proApi';

type Props={join:(id:number)=>void;choose:(id:number,page:number)=>void;act:(change:MeetingChange)=>void;save:(change:SlotChange)=>void;agenda:Agenda|undefined;busy:boolean;open:(kind:AgendaKind,page:number)=>void};

export function AgendaPanel({join,agenda,busy,open,save,act,choose}:Props){
  const button=(title:string,kind:AgendaKind,page=1)=>
    <Button title={title} disabled={busy} color="#174D43" onPress={()=>open(kind,page)}/>;
  const format=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  function actions(entry:Agenda['entries'][number]){
    if(!agenda||!['REQUESTED','SCHEDULED','CONFIRMED','IN_PROGRESS'].includes(entry.code))return null;
    const id=entry.id;
    const options=agenda.moving===id?agenda.options:undefined;
    const available=options?.entries.filter(slot=>slot.code==='AVAILABLE'&&slot.start!==null&&slot.start>Date.now());
    const label=entry.start===null?'Sans date':format.format(entry.start);
    const action=(title:string,change:MeetingChange,message:string)=>
      <Button key={title} disabled={busy} title={title} onPress={()=>Alert.alert(title+' ?',label+' · '+message,[
        {text:'Retour',style:'cancel'},
        {text:'Valider',style:change.action==='cancel'?'destructive':'default',onPress:()=>act(change)}
      ])}/>;
    if(entry.code==='IN_PROGRESS')return <View style={{gap:8}}>
      {['Audio','Vidéo'].includes(entry.mode)&&<Button disabled={busy} title="Ouvrir la salle" onPress={()=>join(id)}/>}
      {action('Clôturer la séance',{id,action:'complete'},
      'Cette séance sera enregistrée comme terminée.')}</View>;
    return <View style={{gap:6}}>
      {action('Démarrer la séance',{id,action:'start'},
        'Cette action enregistre le début de la séance et accepte une éventuelle demande de mise en relation. Elle ne lance pas d’appel.')}
      {entry.code!=='CONFIRMED'&&entry.start!==null&&action('Confirmer le rendez-vous',{id,action:'confirm'},
        'Le patient sera prévenu et sa demande de mise en relation sera acceptée si elle est en attente.')}
      <Button title="Déplacer" disabled={busy} onPress={()=>choose(id,1)}/>
      {options&&<>
        <Text>Créneaux disponibles · page {options.page}</Text>
        {options.partial&&<Text>Liste partielle</Text>}
        {!available?.length&&<Text>Aucun créneau libre sur cette page.</Text>}
        {available?.map(slot=><View key={slot.id}>{action(format.format(slot.start!)+' – '+format.format(slot.end!),
          {id,action:'reschedule',slotId:slot.id},
          'Le nouvel horaire sera confirmé, toute demande de mise en relation en attente sera acceptée et le patient sera prévenu.')}</View>)}
        {options.page>1&&<Button disabled={busy} title="Créneaux précédents" onPress={()=>choose(id,options.page-1)}/>}
        {options.next&&<Button disabled={busy} title="Créneaux suivants" onPress={()=>choose(id,options.page+1)}/>}
      </>}
      {action('Annuler le rendez-vous',{action:'cancel',id},'Le patient sera prévenu de l’annulation.')}
    </View>;
  }
  return <View style={{gap:12}}>
    {button('Mes créneaux','slots')}
    {button('Mes rendez-vous','consultations')}
    {agenda&&<>
      <Text accessibilityRole="header" style={{fontSize:19,fontWeight:'600'}}>
        {agenda.kind==='slots'?'Créneaux':'Rendez-vous'} · page {agenda.page}
      </Text>
      <Text>Heure du téléphone · {format.resolvedOptions().timeZone}</Text>
      {agenda.kind==='slots'&&<SlotControls save={save} busy={busy}/>}
      {agenda.partial&&<Text accessibilityRole="alert">Certaines informations sont indisponibles.</Text>}
      {!agenda.entries.length&&!agenda.partial&&<Text>
        {agenda.kind==='slots'?'Aucun créneau enregistré.':'Aucun rendez-vous enregistré.'}
      </Text>}
      {agenda.entries.map(entry=><View key={entry.id}>
        <Text style={{fontSize:17}}>{entry.status}{entry.mode?' · '+entry.mode:''}</Text>
        <Text style={{fontSize:16}}>{entry.start===null?'Date à préciser':format.format(entry.start)}
          {entry.end!==null?' – '+format.format(entry.end):''}</Text>
        {agenda.kind==='consultations'&&actions(entry)}
        {agenda.kind==='slots'&&<SlotControls save={save} entry={entry} busy={busy}/>}
      </View>)}
      {button('Actualiser cette page',agenda.kind,agenda.page)}
      {agenda.page>1&&button('Page précédente',agenda.kind,agenda.page-1)}
      {agenda.next&&button('Page suivante',agenda.kind,agenda.page+1)}
    </>}
  </View>;
}

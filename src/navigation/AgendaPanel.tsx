import {Button,Text,View} from 'react-native';
import {SlotControls} from './SlotControls';
import type {Agenda,AgendaKind,SlotChange} from '../api/proApi';

type Props={save:(change:SlotChange)=>void;agenda:Agenda|undefined;busy:boolean;open:(kind:AgendaKind,page:number)=>void};

export function AgendaPanel({agenda,busy,open,save}:Props){
  const button=(title:string,kind:AgendaKind,page=1)=>
    <Button title={title} disabled={busy} color="#174D43" onPress={()=>open(kind,page)}/>;
  const format=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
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
        {agenda.kind==='slots'&&<SlotControls save={save} entry={entry} busy={busy}/>}
      </View>)}
      {button('Actualiser cette page',agenda.kind,agenda.page)}
      {agenda.page>1&&button('Page précédente',agenda.kind,agenda.page-1)}
      {agenda.next&&button('Page suivante',agenda.kind,agenda.page+1)}
    </>}
  </View>;
}

import {useState} from 'react';
import {Alert,Button,Text,TextInput,View} from 'react-native';
import type {Agenda,SlotChange} from '../api/proApi';

function local(ms:number|null){
  if(ms===null)return '';
  const date=new Date(ms);
  return new Date(ms-date.getTimezoneOffset()*60000).toISOString().slice(0,16).replace('T',' ');
}
function parse(input:string){
  const ms=Date.parse(input.replace(' ','T'));
  return Number.isFinite(ms)&&local(ms)===input?ms:NaN;
}

export function SlotControls({entry,busy,save}:{entry?:Agenda['entries'][number];busy:boolean;save:(change:SlotChange)=>void}){
  const [editing,set]=useState(false);
  const [start,from]=useState(local(entry?.start??null));
  const [end,to]=useState(local(entry?.end??null));
  const [problem,warn]=useState(false);
  if(entry&&entry.code!=='AVAILABLE')return null;
  function confirm(change:SlotChange){
    const remove=change.action==='remove';
    if(!remove&&(!(change.start>Date.now())||!(change.end>change.start))){warn(true);return;}
    Alert.alert(remove?'Retirer ce créneau ?':'Publier ces horaires ?',
      remove?local(entry!.start)+' – '+local(entry!.end):start+' – '+end,
      [{text:'Retour',style:'cancel'},{text:remove?'Retirer':'Confirmer',style:remove?'destructive':'default',onPress:()=>save(change)}]);
  }
  const button=(title:string,onPress:()=>void)=><Button title={title} disabled={busy} onPress={onPress} color="#174D43"/>;
  return <View style={{gap:8}}>
    {!editing?<>
      {button(entry?'Modifier':'Créer un créneau',()=>set(true))}
      {entry&&button('Retirer',()=>confirm({action:'remove',id:entry.id}))}
    </>:<>
      <Text>Heure locale · AAAA-MM-JJ HH:MM</Text>
      <TextInput accessibilityLabel="Début" placeholder="Début" value={start} onChangeText={from} editable={!busy}/>
      <TextInput accessibilityLabel="Fin" placeholder="Fin" value={end} onChangeText={to} editable={!busy}/>
      {problem&&<Text accessibilityRole="alert">Vérifiez les dates et les heures. Le début doit être à venir et précéder la fin.</Text>}
      {button('Vérifier les horaires',()=>confirm({...(entry?{action:'edit' as const,id:entry.id}:{action:'create' as const}),start:parse(start),end:parse(end)}))}
      {button('Fermer',()=>set(false))}
    </>}
  </View>;
}

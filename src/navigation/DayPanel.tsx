import {useEffect,useState} from 'react';
import {Button,Text,View} from 'react-native';
import type {createProApi} from '../api/proApi';

type Props={day:Awaited<ReturnType<ReturnType<typeof createProApi>['day']>>|undefined;busy:boolean;refresh:()=>void};
export function DayPanel({day,busy,refresh}:Props){
  const [now,tick]=useState(Date.now);
  useEffect(()=>{
    if(!day)return;
    const timer=setInterval(()=>tick(Date.now()),15000);
    return ()=>clearInterval(timer);
  },[day]);
  useEffect(()=>{
    if(day&&!busy&&now>=day.until)refresh();
  },[now,busy,day,refresh]);
  const format=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'});
  const upcoming=day?.entries?.filter(row=>row.code==='IN_PROGRESS'||(row.start??0)>=now);
  return <View style={{gap:8}}>
    <Text accessibilityRole="header" style={{fontSize:21}}>Ma journée</Text>
    {day&&now<day.until&&<>
      <Text>{day.pending===null?'Demandes indisponibles':'Demandes en attente · '+day.pending+(day.more?'+':'')}</Text>
      {day.partial&&<Text>Agenda partiel</Text>}
      <Text>{!upcoming?'Agenda indisponible':upcoming.length?'En cours et à venir':'Aucun autre rendez-vous prévu aujourd’hui'}</Text>
      {upcoming?.map(row=><Text key={row.id}>{format.format(row.start!)} · {row.mode} · {row.status}</Text>)}
    </>}
    <Button color="#174D43" disabled={busy} title={day?'Actualiser la journée':'Afficher la journée'} onPress={refresh}/>
  </View>;
}

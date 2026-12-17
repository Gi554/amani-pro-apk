import {Button,Text,View} from 'react-native';
import type {Disputes} from '../api/proApi';

type Props={data?:Disputes;busy:boolean;open:(page:number)=>void};
const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric'});
export function DisputesPanel({data,busy,open}:Props){
  const button=(title:string,page:number)=><Button color="#174D43" disabled={busy} title={title} onPress={()=>open(page)}/>;
  return <View style={{gap:10}}>
    {button(data?'Actualiser mes réclamations':'Mes réclamations',data?.page??1)}
    {data&&<>
      <Text accessibilityRole="header">Réclamations · page {data.page}</Text>
      {data.partial&&<Text>Certains dossiers ou montants sont indisponibles.</Text>}
      {!data.partial&&!data.rows.length&&<Text>Aucune réclamation sur cette page.</Text>}
      {data.rows.map(item=><View key={item.id} style={{gap:4}}>
        <Text style={{fontSize:17}}>{item.reason} · {item.status}</Text>
        <Text>{date.format(item.time)}{item.reference?' · '+item.reference:''}</Text>
        {item.claimed!==null&&<Text>Montant réclamé · {item.claimed}</Text>}
        {item.recovered!==null&&<Text>Montant récupéré · {item.recovered}</Text>}
      </View>)}
      {data.page>1&&button('Réclamations précédentes',data.page-1)}
      {data.more&&button('Réclamations suivantes',data.page+1)}
    </>}
  </View>;
}

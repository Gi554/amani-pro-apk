import {Button,Text,View} from 'react-native';
import type {Notices} from '../api/proApi';
export function NoticesPanel({data,busy,open}:{data?:Notices;busy:boolean;open:(page:number,read?:number)=>void}){
  const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const button=(title:string,page:number,read?:number)=>
    <Button title={title} disabled={busy} onPress={()=>open(page,read)} color="#174D43"/>;
  return <View style={{gap:10}}>
    {button(data?'Actualiser les notifications':'Notifications',1)}
    {data&&<>
      {!data.items.length&&<Text>Aucune notification sur cette page.</Text>}
      {data.items.map(item=><View key={item.id} style={{gap:6}}>
        <Text style={{fontWeight:item.read?'normal':'bold'}}>{item.label} · {date.format(item.time)}</Text>
        {!item.read&&button('Marquer comme lue',data.page,item.id)}
      </View>)}
      {data.page>1&&button('Plus récentes',data.page-1)}
      {data.more&&button('Plus anciennes',data.page+1)}
    </>}
  </View>;
}

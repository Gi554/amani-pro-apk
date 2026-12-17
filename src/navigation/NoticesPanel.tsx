import {View} from 'react-native';
import {Button,MenuRow,ObjectPage,ProText} from '../components';
import type {Notices} from '../api/proApi';

const routes={messages:'Voir mes messages',agenda:'Voir mon agenda',groups:'Voir mes groupes'};
type Props={data?:Notices;busy:boolean;open:(page:number,read?:number)=>void;
  message:string;waiting:boolean;groups:boolean;settings:()=>void;back:()=>void;visit:(id:number)=>void};

export function NoticesPanel({data,busy,open,message,waiting,groups,settings,back,visit}:Props){
  const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  return <ObjectPage title="Notifications" object="envelope" summary="Les noms et les contenus des messages restent masqués."
    refreshing={busy} onRefresh={()=>open(1)} onBack={back}>
    <MenuRow label="Réglages des notifications" icon="settings" onPress={settings} disabled={busy}/>
    {!!message&&<ProText accessibilityLiveRegion="polite">{message}</ProText>}
    {(waiting||!data)&&<Button disabled={busy} label={waiting?'Afficher les nouveautés':'Actualiser'} onPress={()=>open(1)}/>}
    {data&&!data.items.length&&<ProText>Aucune notification sur cette page.</ProText>}
    {data?.items.map(item=>{
      const target=item.target==='groups'&&!groups?undefined:item.target;
      return <View key={item.id} style={{gap:6}}>
        <ProText variant="bodyStrong">{item.label}</ProText>
        <ProText>{item.read?'Lue':'Non lue'} · {date.format(item.time)}</ProText>
        {target&&<Button label={routes[target]} variant="outline" disabled={busy} onPress={()=>visit(item.id)}/>}
        {!item.read&&<Button label="Marquer comme lue" variant="outline" disabled={busy} onPress={()=>open(data.page,item.id)}/>}
      </View>;
    })}
    {data&&data.page>1&&<Button label="Plus récentes" disabled={busy} onPress={()=>open(data.page-1)}/>}
    {data?.more&&<Button label="Plus anciennes" disabled={busy} onPress={()=>open(data.page+1)}/>}
  </ObjectPage>;
}

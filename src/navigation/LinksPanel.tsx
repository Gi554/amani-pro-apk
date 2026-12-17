import {Alert,Button,Text,View} from 'react-native';
import type {Links} from '../api/proApi';

type Props={links:Links|undefined;busy:boolean;open:(page:number)=>void;decide:(id:number,decision:'accept'|'reject')=>void};
export function LinksPanel({links,busy,open,decide}:Props){
  const button=(title:string,onPress:()=>void)=><Button title={title} disabled={busy} color="#174D43" onPress={onPress}/>;
  return <View style={{gap:10}}>
    {button('Demandes et personnes accompagnées',()=>open(1))}
    {links&&<>
      <Text>Page {links.page}</Text>
      {!links.rows.length&&<Text>Aucun lien actif sur cette page.</Text>}
      {links.rows.map(row=>{
        function ask(choice:'accept'|'reject'){
          const label=choice==='accept'?'Accepter':'Refuser';
          Alert.alert(label+' la demande ?',row.label,[
            {text:'Retour',style:'cancel'},
            {text:label,style:choice==='reject'?'destructive':'default',onPress:()=>decide(row.id,choice)}
          ]);
        }
        return <View key={row.id} style={{gap:6}}>
          <Text style={{fontSize:17}}>{row.label} · {row.pending?'Demande reçue':'Lien actif'}</Text>
          {row.pending&&<>
            {button('Accepter',()=>ask('accept'))}
            {button('Refuser',()=>ask('reject'))}
          </>}
        </View>;
      })}
      {links.page>1&&button('Précédent',()=>open(links.page-1))}
      {links.more&&button('Suivant',()=>open(links.page+1))}
    </>}
  </View>;
}

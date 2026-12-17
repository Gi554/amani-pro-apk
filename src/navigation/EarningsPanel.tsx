import {Button,Text,View} from 'react-native';
import type {Earnings} from '../api/proApi';

export function EarningsPanel({data,busy,open}:{data?:Earnings;busy:boolean;open:(page:number)=>void}){
  const button=(title:string,page:number)=><Button title={title} color="#174D43" disabled={busy} onPress={()=>open(page)}/>;
  const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric'});
  const summary=data?.summary,wallet=data?.wallet;
  return <View style={{gap:10}}>
    {button(data?'Actualiser mes revenus':'Mes revenus',1)}
    {data&&<>
      {summary?<View>
        <Text style={{fontSize:19}}>Honoraires · {summary.month} · {summary.currency}</Text>
        <Text>Brut · {summary.gross}</Text>
        <Text>Commission · {summary.commission}</Text>
        <Text style={{fontSize:18}}>Net · {summary.net}</Text>
      </View>:<Text>Honoraires du mois indisponibles.</Text>}
      {wallet?<View>
        <Text style={{fontSize:19}}>Portefeuille · {wallet.currency}</Text>
        <Text>Disponible · {wallet.available}</Text>
        <Text>En attente · {wallet.pending}</Text>
        <Text>Retraits demandés · {wallet.requested}</Text>
        <Text>Déjà retiré · {wallet.withdrawn}</Text>
        <Text>Total gagné · {wallet.total}</Text>
      </View>:<Text>Solde indisponible.</Text>}
      <Text accessibilityRole="header">Opérations · page {data.page}</Text>
      {data.partial&&<Text>Historique partiel.</Text>}
      {data.rows===null?<Text>Historique indisponible.</Text>:!data.rows.length&&!data.partial?
        <Text>Aucune opération sur cette page.</Text>:data.rows.map(op=><View key={op.id}>
          <Text>{date.format(op.time)} · {op.purpose} · {op.status}</Text>
          <Text>{op.gross} {op.currency}{op.net!==null?' · Net '+op.net+' '+op.currency:''}</Text>
        </View>)}
      {data.page>1&&button('Page précédente',data.page-1)}
      {data.more&&button('Page suivante',data.page+1)}
    </>}
  </View>;
}

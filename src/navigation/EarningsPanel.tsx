import {useState} from 'react';
import {Alert,Button,Text,TextInput,View} from 'react-native';
import type {Earnings,Claim} from '../api/proApi';

export function EarningsPanel({data,busy,open,submit,receipt}:{submit:(input:Claim)=>void;receipt?:string;data?:Earnings;busy:boolean;open:(page:number)=>void}){
  const button=(title:string,page:number)=><Button title={title} color="#174D43" disabled={busy} onPress={()=>open(page)}/>;
  const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric'});
  const summary=data?.summary,wallet=data?.wallet;
  return <View style={{gap:10}}>
    {!!receipt&&<Text accessibilityRole="alert">Réclamation enregistrée · {receipt}. Suivez son traitement dans Mes réclamations.</Text>}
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
          <ClaimForm operation={op.id} currency={op.currency} busy={busy} submit={submit}/>
        </View>)}
      {data.page>1&&button('Page précédente',data.page-1)}
      {data.more&&button('Page suivante',data.page+1)}
    </>}
  </View>;
}

const reasons:Record<Claim['reason'],string>={
  WRONG_AMOUNT:'Montant incorrect',DOUBLE_CHARGE:'Double prélèvement',COMMISSION:'Commission contestée',
  SESSION_NOT_HELD:'Séance non réalisée',CONNECTION_ISSUE:'Problème de connexion',OTHER:'Autre motif',
};
function ClaimForm({operation,currency,busy,submit}:{
  operation:number;currency:string;busy:boolean;submit:(input:Claim)=>void;
}){
  const [open,show]=useState(false);
  const [reason,choose]=useState<Claim['reason']>();
  const [raw,edit]=useState('');
  const [description,describe]=useState('');
  const amount=raw.trim().replace(',','.');
  const valid=/^\d{1,10}(\.\d{1,2})?$/.test(amount)&&Number(amount)>0;
  function confirm(){
    if(!reason||busy||!valid)return;
    Alert.alert('Envoyer la réclamation ?',[
      'Opération n° '+operation,reasons[reason],amount+' '+currency,
      'La demande sera transmise à l’équipe. Aucun remboursement automatique.',
    ].join('\n'),[{text:'Revoir',style:'cancel'},{text:'Envoyer',onPress:()=>submit({operation,reason,amount,description})}]);
  }
  if(!open)return <Button title="Signaler un problème" color="#174D43" disabled={busy} onPress={()=>show(true)}/>;
  return <View style={{gap:8}}>
    <Text accessibilityRole="header">Réclamation · opération n° {operation}</Text>
    {(Object.keys(reasons) as Claim['reason'][]).map(key=><Button key={key} disabled={busy}
      title={(key===reason?'✓ ':'')+reasons[key]} color="#174D43" onPress={()=>choose(key)}/>)}
    <Text>Montant réclamé en {currency}</Text>
    <TextInput accessibilityLabel={'Montant en '+currency} keyboardType="decimal-pad" editable={!busy}
      value={raw} maxLength={13} onChangeText={edit} placeholder="Montant"/>
    {!!raw&&!valid&&<Text>Saisissez un montant positif avec deux décimales maximum.</Text>}
    <Text>Précisions {reason==='OTHER'?'obligatoires':'facultatives'}. Ne mentionnez ni nom ni donnée de santé.</Text>
    <TextInput multiline maxLength={1000} accessibilityLabel="Précisions" autoCorrect={false}
      value={description} onChangeText={describe} placeholder="Décrivez le problème" editable={!busy}/>
    <Button title="Vérifier la demande" color="#174D43" onPress={confirm}
      disabled={busy||!reason||!valid||(reason==='OTHER'&&!description.trim())}/>
    <Button title="Annuler" disabled={busy} onPress={()=>{choose(undefined);edit('');describe('');show(false);}}/>
  </View>;
}

import {useState} from 'react';
import {Alert,Button,Text,TextInput,View} from 'react-native';
import type {Claim} from '../api/proApi';
import {useTheme} from '../theme';
const reasons:Record<Claim['reason'],string>={
  WRONG_AMOUNT:'Montant incorrect',DOUBLE_CHARGE:'Double prélèvement',COMMISSION:'Commission contestée',
  SESSION_NOT_HELD:'Séance non réalisée',CONNECTION_ISSUE:'Problème de connexion',OTHER:'Autre motif',
};
export function ClaimForm({operation,currency,busy,submit,back}:{back:()=>void;
  operation:number;currency:string;busy:boolean;submit:(input:Claim)=>void;
}){
  const {colors}=useTheme();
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
  return <View style={{gap:8}}>
    <Text style={{color:colors.ink}} accessibilityRole="header">Réclamation · opération n° {operation}</Text>
    {(Object.keys(reasons) as Claim['reason'][]).map(key=><Button key={key} disabled={busy}
      title={(key===reason?'✓ ':'')+reasons[key]} color="#174D43" onPress={()=>choose(key)}/>)}
    <Text style={{color:colors.ink}}>Montant réclamé en {currency}</Text>
    <TextInput style={{color:colors.ink,minHeight:48}} placeholderTextColor={colors.inkMuted} accessibilityLabel={'Montant en '+currency} keyboardType="decimal-pad" editable={!busy}
      value={raw} maxLength={13} onChangeText={edit} placeholder="Montant"/>
    {!!raw&&!valid&&<Text style={{color:colors.ink}}>Saisissez un montant positif avec deux décimales maximum.</Text>}
    <Text style={{color:colors.ink}}>Précisions {reason==='OTHER'?'obligatoires':'facultatives'}. Ne mentionnez ni nom ni donnée de santé.</Text>
    <TextInput style={{color:colors.ink,minHeight:48}} placeholderTextColor={colors.inkMuted} multiline maxLength={1000} accessibilityLabel="Précisions" autoCorrect={false}
      value={description} onChangeText={describe} placeholder="Décrivez le problème" editable={!busy}/>
    <Button title="Vérifier la demande" color="#174D43" onPress={confirm}
      disabled={busy||!reason||!valid||(reason==='OTHER'&&!description.trim())}/>
    <Button title="Annuler" disabled={busy} onPress={()=>{choose(undefined);edit('');describe('');back();}}/>
  </View>;
}

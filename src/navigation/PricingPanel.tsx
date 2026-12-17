import {useState} from 'react';
import {Alert,Button,Switch,Text,TextInput,View} from 'react-native';
import type {Pricing,PriceChange} from '../services/proSession';

type Props={data:Pricing;volunteer:boolean;busy:boolean;submit:(input:PriceChange)=>void};
function local(end:string|null){
  if(!end)return '';
  const date=new Date(end);
  return new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16).replace('T',' ');
}
export function PricingPanel({data,volunteer,busy,submit}:Props){
  const [normal,setNormal]=useState(data.normal??'');
  const [promo,setPromo]=useState(data.promo??'');
  const [enabled,toggle]=useState(data.active);
  const [end,setEnd]=useState(local(data.until));
  const [free,setFree]=useState(data.chat==='FREE');
  const [error,warn]=useState('');
  function confirm(){
    warn('');
    const date=new Date(end.replace(' ','T'));
    if(!volunteer&&enabled&&(!Number.isFinite(+date)||local(date.toISOString())!==end||+date<=Date.now())){
      warn('Indiquez une date de fin future au format AAAA-MM-JJ HH:MM.');return;
    }
    const input:PriceChange=volunteer?{chat:free?'FREE':'FREEMIUM'}:enabled?
      {normal,promotion:{price:promo,until:date.toISOString()}}:{normal};
    const detail=volunteer?(free?'Gratuité illimitée des messages':'Retour au quota gratuit puis payant'):
      normal+' '+data.currency+(enabled?' · Promotion à '+promo+' '+data.currency+' jusqu’au '+end:
        data.enabled?' · Fin de la promotion':'');
    Alert.alert('Enregistrer ces conditions ?',detail,[{text:'Retour',style:'cancel'},{text:'Enregistrer',onPress:()=>submit(input)}]);
  }
  const field=(label:string,value:string,set:(v:string)=>void,time=false)=><View>
    <Text>{label}</Text>
    <TextInput style={{padding:12,borderWidth:1,borderRadius:10}} value={value} editable={!busy}
      accessibilityLabel={label} onChangeText={set} keyboardType={time?'default':'decimal-pad'}/>
  </View>;
  return <View style={{gap:10}}>
    <Text accessibilityRole="header" style={{fontSize:20}}>Tarifs et messagerie</Text>
    <Text>{data.current===null?'Consultation sans tarif renseigné':'Prix actuel · '+data.current+' '+data.currency}</Text>
    {volunteer?<>
      <Text>Le tarif de consultation est fixé par la plateforme.</Text>
      <Text>Messages gratuits illimités</Text>
      <Switch accessibilityLabel="Messages gratuits illimités" value={free} onValueChange={setFree} disabled={busy}/>
    </>:<>
      {field('Consultation en '+data.currency,normal,setNormal)}
      <Text>Activer une promotion</Text>
      <Switch accessibilityLabel="Promotion" value={enabled} onValueChange={toggle} disabled={busy}/>
      {enabled&&<>
        {field('Prix réduit en '+data.currency,promo,setPromo)}
        {field('Fin en heure locale · AAAA-MM-JJ HH:MM',end,setEnd,true)}
      </>}
    </>}
    {!!error&&<Text accessibilityRole="alert">{error}</Text>}
    <Button title="Vérifier les conditions" disabled={busy} onPress={confirm} color="#174D43"/>
  </View>;
}

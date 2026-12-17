import {Alert,Button,Text,View} from 'react-native';
import type {AlertDesk} from '../api/proApi';

// Activation after the team validates wording, responsibilities and escalation (#10).
export const alertsEnabled:boolean=false;
type Props={desk:AlertDesk|undefined;busy:boolean;refresh:()=>void;accept:(id:number)=>void};
export function AlertDeskPanel({desk,busy,refresh,accept}:Props){
  const format=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  return <View style={{gap:10}}>
    <Button disabled={busy} title="Vérifier les alertes attribuées" onPress={refresh}/>
    {desk?.receipt&&<Text accessibilityRole="alert">{{
      mine:'Le serveur confirme votre prise en charge.',
      other:'Un autre professionnel a déjà pris cette alerte en charge.',
      unknown:'Réponse incertaine. Vérifiez la situation avant toute nouvelle action.',
    }[desk.receipt]}</Text>}
    {desk&&!desk.receipt&&!desk.items.length&&<Text>Aucune alerte en attente lors de la dernière vérification.</Text>}
    {desk?.items.map(item=><View key={item.id}>
      <Text>{format.format(item.time)} · {item.escalated?'Alerte relayée':'Alerte en attente'}</Text>
      <Button disabled={busy||desk.receipt==='unknown'} title="Prendre en charge"
        onPress={()=>Alert.alert('Confirmer votre prise en charge ?','La personne sera prévenue.',[
          {text:'Retour',style:'cancel'},{text:'Confirmer',onPress:()=>accept(item.id)}
        ])}/>
    </View>)}
  </View>;
}

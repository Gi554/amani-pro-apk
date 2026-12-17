import {useState} from 'react';
import {Alert,Button,Text,TextInput,View} from 'react-native';
import type {Groups,GroupChange} from '../api/proApi';
type Props={data?:Groups;busy:boolean;open:()=>void;save:(input:GroupChange)=>void};

export function GroupsPanel({data,busy,open,save}:Props){
  const [title,name]=useState('');
  const [schedule,plan]=useState('');
  const [languages,speak]=useState('');
  const [capacity,size]=useState('6');
  const button=(label:string,press:()=>void)=><Button title={label} onPress={press} color="#174D43" disabled={busy}/>;
  function confirm(heading:string,text:string,input:GroupChange){
    Alert.alert(heading,text,[{text:'Retour',style:'cancel'},{text:'Confirmer',onPress:()=>save(input)}]);
  }
  return <View style={{gap:10}}>
    {button('Mes groupes de parole',open)}
    {data&&<>
      {data.rows.map(row=><View key={row.id} style={{gap:6}}>
        <Text style={{fontSize:18}}>{row.title} · {row.archived?'Archivé':row.live?'En cours':'Hors séance'}</Text>
        <Text>{row.members.length} / {row.capacity} · {row.schedule} · {row.languages}</Text>
        {!row.archived&&<>
          {button(row.live?'Terminer la séance':'Démarrer la séance',()=>confirm(row.title,
            row.live?'La séance de groupe sera terminée.':'Tous les membres seront prévenus du démarrage.',
            {id:row.id,action:row.live?'end':'start'}))}
          {data.contacts.map(person=>{
            const member=row.members.includes(person.user);
            if(!member&&row.members.length>=row.capacity)return null;
            const label=(member?'Retirer ':'Ajouter ')+person.label;
            return <View key={person.user}>{button(label,()=>confirm(label+' ?',row.title,
              {action:member?'remove':'add',id:row.id,user:person.user}))}</View>;
          })}
        </>}
      </View>)}
      <Text accessibilityRole="header">Nouveau groupe sans participants</Text>
      <TextInput placeholder="Nom du groupe" accessibilityLabel="Nom du groupe" value={title} onChangeText={name} maxLength={255}/>
      <TextInput placeholder="Horaires" accessibilityLabel="Horaires" value={schedule} onChangeText={plan} maxLength={255}/>
      <TextInput placeholder="Langues" accessibilityLabel="Langues" value={languages} onChangeText={speak} maxLength={255}/>
      <Text>Capacité</Text>
      <TextInput accessibilityLabel="Capacité" keyboardType="number-pad" value={capacity} onChangeText={size}/>
      {button('Créer le groupe',()=>confirm('Créer ce groupe ?',title,
        {action:'create',title,schedule,languages,capacity:Number(capacity)}))}
    </>}
  </View>;
}

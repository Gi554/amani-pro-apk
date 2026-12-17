import {useEffect,useState} from 'react';
import {Alert,Button,Text,TextInput,View} from 'react-native';
import type {Groups,GroupChange} from '../api/proApi';
type Props={live:boolean;watch:(id:number)=>()=>void;read:(id:number,text?:string)=>Promise<boolean>;data?:Groups;busy:boolean;open:()=>void;save:(input:GroupChange)=>void};

export function GroupsPanel({data,busy,open,save,read,watch,live}:Props){
  const selected=busy?undefined:data?.thread?.id;
  useEffect(()=>{if(selected!==undefined)return watch(selected);},[watch,selected]);
  const [drafts,change]=useState<Record<string,string>>({});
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
          {row.channel&&button(data.thread?.id===row.id?'Actualiser la discussion':'Lire la discussion',()=>void read(row.id))}
          {data.thread?.id===row.id&&row.channel&&<View style={{gap:8}}>
            <Text accessibilityLiveRegion="polite">{live?'En direct':'Connexion en cours · actualisation manuelle disponible'}</Text>
            {!data.thread.messages.length&&<Text>Aucun message à afficher.</Text>}
            {data.thread.messages.map(message=><View key={message.id}>
              <Text>{message.author} · {new Date(message.time).toLocaleString('fr-FR')}</Text>
              <Text style={{fontSize:17}}>{message.text}</Text>
            </View>)}
            {row.live&&row.members.length>0?<View style={{gap:6}}>
              <Text>Visible par les {row.members.length} membres du groupe.</Text>
              <TextInput multiline autoCorrect={false} editable={!busy} accessibilityLabel="Message au groupe"
                value={drafts[row.channel]??''} placeholder="Écrire au groupe"
                onChangeText={value=>change(old=>({...old,[row.channel!]:value}))}/>
              {!!drafts[row.channel]?.trim()&&button('Envoyer au groupe',()=>{
                const key=row.channel!;
                const value=drafts[key]!;
                Alert.alert('Envoyer à tout le groupe ?',row.title+' · '+row.members.length+' membre(s)',[
                  {text:'Annuler',style:'cancel'},
                  {text:'Envoyer',onPress:()=>void read(row.id,value).then(ok=>{
                    if(ok)change(old=>old[key]===value?{...old,[key]:''}:old);
                  })},
                ]);
              })}
            </View>:<Text>Envoi disponible pendant une séance avec des participants.</Text>}
          </View>}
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

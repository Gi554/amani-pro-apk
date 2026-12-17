import {useState} from 'react';
import {Button,Text,TextInput,View,StyleSheet} from 'react-native';
import {samePresentation,type Presentation} from '../services/proSession';

type Props={profile:Presentation;professional:boolean;busy:boolean;
  submit:(base:Presentation,next:Presentation,done:()=>void)=>void};

export function ProfileEditor({profile,professional,busy,submit}:Props){
  const [base,edit]=useState<Presentation>();
  const [values,set]=useState({bio:'',country:'',specialty:'',years:'',languages:''});
  const button=(title:string,onPress:()=>void)=>
    <Button title={title} color="#174D43" disabled={busy} onPress={onPress}/>;
  function start(){
    edit(profile);
    set({bio:profile.bio,country:profile.country,specialty:profile.specialty,
      years:String(profile.years_of_experience),languages:profile.languages.join(', ')});
  }
  function field(key:keyof typeof values,label:string){
    return <View>
      <Text style={styles.text}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} editable={!busy} multiline={key==='bio'}
        keyboardType={key==='years'?'number-pad':'default'} value={values[key]}
        onChangeText={value=>set(previous=>({...previous,[key]:value}))}/>
    </View>;
  }
  if(!base)return button('Modifier ma présentation',start);
  if(!samePresentation(base,profile))return <View>
    <Text style={styles.text}>Votre profil a changé. Rechargez les informations pour reprendre la modification.</Text>
    {button('Recharger la présentation',start)}
    {button('Fermer',()=>edit(undefined))}
  </View>;
  return <View style={{gap:12}}>
    <Text style={styles.text}>Ces informations peuvent apparaître dans l’annuaire. N’indiquez aucune donnée de patient.</Text>
    {field('bio','Présentation')}
    {field('country','Pays')}
    {field('languages','Langues séparées par des virgules')}
    {professional&&<>{field('specialty','Spécialité')}{field('years','Années d’expérience')}</>}
    {button('Enregistrer ma présentation',()=>submit(base,{
      bio:values.bio,country:values.country,languages:values.languages.split(','),
      specialty:values.specialty,years_of_experience:/^\d+$/.test(values.years)?Number(values.years):NaN,
    },()=>edit(undefined)))}
    {button('Annuler les modifications',()=>edit(undefined))}
  </View>;
}
const styles=StyleSheet.create({
  text:{fontSize:17,lineHeight:25,color:'#374D49'},
  input:{borderWidth:1,borderColor:'#46615A',borderRadius:12,padding:14,fontSize:17,color:'#173E36'},
});

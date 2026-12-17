import {useEffect,useRef,useState} from 'react';
import {BackHandler,Button,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {File} from 'expo-file-system';
import {evidencePart,evidenceTypes,prepareRegistration,type Registration} from '../services/registration';

type Props={visible:boolean;busy:boolean;notice:string;back:()=>void;
  submit:(prepare:()=>ReturnType<typeof prepareRegistration>)=>void};

// Temporary form for exercising the integration independently of the final screens.
export function RegistrationForm({visible,busy,back,submit,notice}:Props){
  const [role,choose]=useState<Registration['role']>();
  const [fields,set]=useState({
    email:'',phone:'',firstName:'',lastName:'',bio:'',languages:'',country:'',
    timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'',specialty:'',years:'',
    motivation:'',availability:'',title:'',password:'',confirmation:''
  });
  const [gender,select]=useState<Registration['gender']>('');
  const [file,attach]=useState<File>();
  const [problem,warn]=useState('');
  const picking=useRef(false);
  useEffect(()=>{
    if(!visible)set(old=>({...old,password:'',confirmation:''}));
  },[visible]);
  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(!busy)back();return true;});
    return ()=>sub.remove();
  },[busy,back]);
  async function pick(){
    if(picking.current||busy)return;
    picking.current=true;
    warn('');
    try{
      const result=await File.pickFileAsync({mimeTypes:evidenceTypes});
      if(result.canceled)return;
      evidencePart(result.result);
      attach(result.result);
    }catch{warn('Fichier indisponible ou supérieur à 10 Mo.');}
    finally{picking.current=false;}
  }
  function field(key:keyof typeof fields,label:string){
    const secret=key==='password'||key==='confirmation';
    return <View><Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} value={fields[key]} editable={!busy}
        autoCapitalize="none" autoCorrect={false} secureTextEntry={secret} autoComplete="off"
        multiline={key==='bio'||key==='motivation'}
        keyboardType={key==='email'?'email-address':key==='phone'?'phone-pad':key==='years'?'numeric':'default'}
        onChangeText={value=>set(old=>({...old,[key]:value}))}/>
    </View>;
  }
  function button(title:string,press:()=>void){
    return <Button color="#174D43" title={title} onPress={press} disabled={busy}/>;
  }
  if(!visible)return null;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.heading}>Créer un compte de test</Text>
    <Text style={styles.label}>Utilisez des informations et justificatifs fictifs uniquement.</Text>
    {!role?<>{button('Professionnel de santé mentale',()=>choose('PROFESSIONAL'))}
      {button('Référent spirituel',()=>choose('VOLUNTEER'))}</>:<>
      <Text style={styles.heading}>{role==='PROFESSIONAL'?'Professionnel':'Référent spirituel'}</Text>
      {field('firstName','Prénom')}{field('lastName','Nom')}
      <Text style={styles.label}>Genre</Text>
      {button((gender==='FEMALE'?'✓ ':'')+'Féminin',()=>select('FEMALE'))}
      {button((gender==='MALE'?'✓ ':'')+'Masculin',()=>select('MALE'))}
      {field('email','Adresse e-mail')}{field('phone','Téléphone avec indicatif')}
      {field('country','Pays')}{field('timezone','Fuseau horaire, par exemple Africa/Porto-Novo')}
      {field('languages','Langues séparées par des virgules')}{field('bio','Présentation (30 caractères minimum)')}
      {role==='PROFESSIONAL'?<>{field('specialty','Spécialité')}{field('years','Années d’expérience')}</>
        :<>{field('motivation','Motivation (30 caractères minimum)')}{field('availability','Disponibilités')}</>}
      <Text style={styles.label}>Justificatif {role==='VOLUNTEER'?'facultatif':'obligatoire'} · PDF, Word, texte ou image · 10 Mo maximum</Text>
      {button(file?'Remplacer le justificatif':'Choisir un justificatif',()=>void pick())}
      {file&&<><Text style={styles.label}>{file.name}</Text>{field('title','Intitulé du document')}
        {button('Retirer le fichier',()=>{attach(undefined);warn('');})}</>}
      {!!problem&&<Text accessibilityLiveRegion="polite">{problem}</Text>}
      {field('password','Mot de passe (8 caractères minimum)')}{field('confirmation','Confirmer le mot de passe')}
      {button(busy?'Envoi en cours…':'Envoyer le dossier de test',()=>{
        submit(()=>prepareRegistration({...fields,role,gender,document:file}));
      })}
      {!!notice&&<Text accessibilityLiveRegion="polite" style={styles.label}>{notice}</Text>}
    </>}
    {button('Retour à la connexion',back)}
  </ScrollView>;
}
const styles=StyleSheet.create({
  content:{gap:16,padding:24},heading:{fontSize:24,fontWeight:'700',color:'#173E36'},
  label:{fontSize:16,color:'#374D49'},input:{borderWidth:1,borderRadius:10,padding:12,fontSize:17,color:'#173E36'}
});

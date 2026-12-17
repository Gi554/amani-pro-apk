import {AgendaPanel} from './src/navigation/AgendaPanel';
import {ProfileEditor} from './src/navigation/ProfileEditor';
import {File} from 'expo-file-system';
import {evidencePart,evidenceTypes} from './src/services/registration';
import {RegistrationForm} from './src/navigation/RegistrationForm';
import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {AppState, Button, ScrollView, StatusBar, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {session} from './src/navigation/proRuntime';

const errors:Record<string,string>={
  'agenda-conflict':'Agenda modifié ou indisponible. Rouvrez la liste avant de continuer.',
  'agenda-unknown':'Résultat incertain. Vérifiez votre agenda avant toute nouvelle tentative.',
  'reload-agenda':'Modification enregistrée. Rouvrez votre agenda pour actualiser la liste.',
  interval:'Vérifiez le début et la fin du créneau.',
  overlap:'Un créneau existe déjà sur cette période.',
  country:'Indiquez votre pays.',
  languages:'Indiquez au moins une langue.',
  unchanged:'Aucune modification à enregistrer.',
  conflict:'Le profil a changé. Vérifiez les informations reçues avant de continuer.',
  'bad-profile':'Le serveur a refusé cette modification. Vérifiez les champs.',
  'save-unknown':'Modification non confirmée. Déverrouillez le dossier et vérifiez votre profil.',
  title:'Indiquez un intitulé de 2 à 100 caractères, sans lien ni point.',
  list:'La liste des pièces est indisponible. Actualisez le dossier avant de déposer un justificatif.',
  duplicate:'Une pièce porte déjà ce nom. Vérifiez la liste avant tout nouvel envoi.',
  expired:'Session expirée. Déverrouillez votre dossier pour vérifier les pièces reçues.',
  unconfirmed:'Envoi non confirmé. Vérifiez les pièces reçues après déverrouillage avant de réessayer.',
  phone:'Vérifiez le numéro et son indicatif, de 9 à 15 chiffres.',
  name:'Indiquez entre 2 et 150 caractères pour chaque nom et prénom.',
  gender:'Sélectionnez une valeur pour le genre.',
  location:'Complétez le pays, le fuseau horaire et au moins une langue.',
  bio:'Écrivez au moins 30 caractères de présentation.',
  experience:'Précisez votre spécialité et au moins un an d’expérience.',
  commitment:'Indiquez vos disponibilités et une motivation de 30 caractères minimum.',
  'required-document':'Ajoutez un justificatif pour cette inscription.',
  document:'Choisissez un document valide de 10 Mo maximum.',
  existing:'Vérifiez votre adresse. Si vous avez déjà un compte, essayez de vous connecter.',
  registration:'Vérifiez les informations du dossier avant de recommencer.',
  email:'Saisissez votre adresse e-mail.',
  'reset-code':'Code invalide ou expiré. Vérifiez le code ou demandez-en un nouveau depuis la connexion.',
  password:'Choisissez au moins huit caractères, sans espace au début ni à la fin.',
  mismatch:'Les deux mots de passe ne correspondent pas.',
  credentials:'Vérifiez votre adresse et votre mot de passe.',
  code:'Code incorrect ou expiré. Vérifiez le code ou recommencez la connexion.',
  denied:'Accès professionnel refusé. Vérifiez votre compte.',
  limited:'Trop de tentatives. Patientez avant de réessayer.',
  offline:'Connexion indisponible. Vérifiez votre réseau.',
  timeout:'Le serveur met trop de temps à répondre.',
  locked:'Déverrouillage annulé ou indisponible. Vous pouvez vous reconnecter.',
  storage:'Impossible de confirmer la déconnexion. Réessayez avant de changer de compte.',
};

// Temporary integration surface while the dedicated screens are being designed.
export default function App(){
  const state=useSyncExternalStore(session.subscribe,session.snapshot);
  const [registering,setRegistering]=useState(false);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [code,setCode]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [visible,setVisible]=useState(AppState.currentState==='active');
  const sequence=useRef(0);

  const [draft,setDraft]=useState<{owner:string;file:File;title:string}>();
  const picker=useRef(0);
  const owner=state.step==='verified'?JSON.stringify(state.identity):'';
  // Android can lock the session while its system file picker is open.
  useEffect(()=>{
    if(state.step!=='verified'&&state.step!=='locked'){
      picker.current++;
      setDraft(undefined);
    }
  },[state.step]);
  async function pickDocument(){
    const attempt=++picker.current;
    setNotice('');
    setDraft(undefined);
    try{
      const result=await File.pickFileAsync({mimeTypes:evidenceTypes});
      if(result.canceled||picker.current!==attempt)return;
      evidencePart(result.result);
      setDraft({owner,file:result.result,title:''});
    }catch{
      if(picker.current===attempt)setNotice(errors.document!);
    }
  }

  async function perform(action:()=>Promise<void>,success='',fallback=''){
    const version=++sequence.current;
    setBusy(true);setNotice('');
    try{
      await action();
      if(version===sequence.current)setNotice(success);
    }catch(error){
      if(version===sequence.current){
        const reason=error instanceof Error?error.message:'';
        setNotice(fallback||errors[reason]||'Vérification impossible. Réessayez dans un instant.');
      }
    }finally{
      if(version===sequence.current)setBusy(false);
    }
  }
  useEffect(()=>{
    function change(value:string|null|undefined){
      const active=value==='active';
      setVisible(active);
      if(!active){
        sequence.current++;
        session.lock();
        setBusy(false);setNotice('');setPassword('');setConfirmation('');setCode('');setEmail('');
      }else if(session.snapshot().step==='loading'){
        void perform(session.restore);
      }
    }
    const sub=AppState.addEventListener('change',change);
    change(AppState.currentState);
    return ()=>{sub.remove();sequence.current++;session.lock();};
  },[]);
  function logout(){
    picker.current++;
    setDraft(undefined);
    setPassword('');setConfirmation('');setCode('');setEmail('');
    setRegistering(false);
    void perform(session.logout,'',errors.storage);
  }
  const button=(title:string,onPress:()=>void)=>
    <Button title={title} color="#174D43" disabled={busy} onPress={onPress}/>;

  return <SafeAreaProvider><SafeAreaView style={styles.page}>
    <StatusBar barStyle="dark-content"/>
    {state.step==='login'&&registering&&<RegistrationForm visible={visible} busy={busy} notice={notice}
      back={()=>{setRegistering(false);setNotice('');}}
      submit={prepare=>void perform(async()=>{await session.register(prepare());setRegistering(false);})}/>}
    {visible&&!(registering&&state.step==='login')&&<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.brand}>Amani Pro</Text>
      <Text style={styles.text}>Préversion · Utilisez uniquement un compte de test.</Text>
      {state.step==='loading'&&!busy&&button('Réessayer',()=>void perform(session.restore))}
      {state.step==='login'&&<>
        <Text style={styles.title}>Connexion professionnelle</Text>
        <TextInput style={styles.input} accessibilityLabel="Adresse e-mail" placeholder="Adresse e-mail"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email}
          editable={!busy} onChangeText={setEmail}/>
        <TextInput style={styles.input} accessibilityLabel="Mot de passe" placeholder="Mot de passe"
          secureTextEntry autoComplete="off" value={password} editable={!busy} onChangeText={setPassword}/>
        {button('Recevoir le code',()=>{
          setPassword('');
          void perform(()=>session.login(email,password).then(()=>setEmail('')));
        })}
        {button('Mot de passe oublié',()=>{
          setPassword('');
          void perform(()=>session.forgot(email).then(()=>setEmail('')));
        })}
        {button('Créer un compte',()=>{setNotice('');setPassword('');setEmail('');setRegistering(true);})}
      </>}
      {state.step==='recovery'&&<>
        <Text style={styles.title}>Nouveau mot de passe</Text>
        <Text style={styles.text}>Si un compte existe pour cette adresse, vous recevrez un code à six chiffres.</Text>
        <TextInput style={styles.input} accessibilityLabel="Code de réinitialisation" placeholder="Code à six chiffres"
          keyboardType="number-pad" secureTextEntry maxLength={6} editable={!busy} value={code} onChangeText={setCode}/>
        <TextInput style={styles.input} accessibilityLabel="Nouveau mot de passe" placeholder="Nouveau mot de passe"
          secureTextEntry autoComplete="off" editable={!busy} value={password} onChangeText={setPassword}/>
        <TextInput style={styles.input} accessibilityLabel="Confirmer le nouveau mot de passe" placeholder="Confirmer le mot de passe"
          secureTextEntry autoComplete="off" editable={!busy} value={confirmation} onChangeText={setConfirmation}/>
        {button('Modifier mon mot de passe',()=>{
          setPassword('');setConfirmation('');setCode('');
          void perform(()=>session.reset(code,password,confirmation),'Mot de passe modifié. Connectez-vous pour continuer.');
        })}
        {button('Retour à la connexion',logout)}
      </>}
      {state.step==='code'&&<>
        <Text style={styles.title}>{state.purpose==='LOGIN_2FA'?'Confirmer la connexion':'Activer mon compte'}</Text>
        {state.uncertain&&<Text style={styles.text}>Envoi non confirmé. Vérifiez vos e-mails avant de déposer un autre dossier. Si aucun code n’arrive, essayez de vous connecter.</Text>}
        <Text style={styles.text}>Saisissez les six chiffres reçus par e-mail.</Text>
        <TextInput style={styles.input} accessibilityLabel="Code à six chiffres" keyboardType="number-pad"
          secureTextEntry maxLength={6} editable={!busy} value={code} onChangeText={setCode}/>
        {button('Valider',()=>{setCode('');void perform(()=>session.verify(code));})}
        {state.purpose==='ACCOUNT_VERIFICATION'&&button('Renvoyer le code',()=>void perform(session.resend,'Nouveau code envoyé.'))}
        {button('Recommencer la connexion',logout)}
      </>}
      {state.step==='clear-failed'&&<>
        <Text style={styles.title}>Déconnexion incomplète</Text>
        {button('Réessayer la déconnexion',logout)}
      </>}
      {state.step==='locked'&&<>
        <Text style={styles.title}>Espace verrouillé</Text>
        {button('Déverrouiller',()=>void perform(session.unlock))}
        {button('Changer de compte',logout)}
      </>}
      {state.step==='verified'&&<View style={styles.section}>
        <Text style={styles.title}>{state.identity.role==='VOLUNTEER'?'Référent spirituel':'Professionnel'}</Text>
        {state.approved&&<AgendaPanel agenda={state.agenda} busy={busy}
          choose={(id,page)=>void perform(()=>session.chooseSlot(id,page))}
          act={change=>{if(session.snapshot()===state)void perform(()=>session.changeMeeting(change),'Rendez-vous mis à jour.');}}
          save={change=>{if(session.snapshot()===state)void perform(()=>session.changeSlot(change),'Créneau mis à jour.');}}
          open={(kind,page)=>void perform(()=>session.openAgenda(kind,page))}/>}
        {state.presentation&&<ProfileEditor profile={state.presentation}
          professional={state.identity.role==='PROFESSIONAL'} busy={busy}
          submit={(base,next,done)=>void perform(async()=>{
            await session.savePresentation(base,next);
            done();
          },'Présentation enregistrée.')}/>}
        <Text style={styles.text} accessibilityLiveRegion="polite">{{
          approved:'Votre dossier est validé.',
          pending:'Votre dossier est en attente de validation.',
          interview:'Étape suivante, l’entretien. Consultez votre messagerie pour les modalités.',
          rejected:'Votre dossier a été refusé. Aucun motif n’est disponible dans l’application.',
          unknown:'Le statut du dossier est indisponible. Réessayez dans un instant.',
        }[state.application.status]}</Text>
        <Text accessibilityRole="header" style={styles.title}>Justificatifs reçus</Text>
        {state.application.documents===null?<Text style={styles.text}>Liste indisponible.</Text>:
          state.application.documents.length===0?<Text style={styles.text}>Aucun justificatif enregistré.</Text>:
          state.application.documents.map(item=><Text style={styles.text} key={item.id}>{item.title}</Text>)}
        {button('Actualiser le dossier',()=>void perform(session.refresh))}
        {state.application.documents!==null&&<>
          <Text style={styles.text}>Version de test. Utilisez uniquement des pièces fictives, de 10 Mo maximum.</Text>
          {draft&&draft.owner===owner?<>
            <Text style={styles.text}>{draft.file.name}</Text>
            <TextInput accessibilityLabel="Intitulé du justificatif" placeholder="Intitulé du justificatif"
              style={styles.input} editable={!busy} value={draft.title} maxLength={100}
              onChangeText={title=>setDraft({...draft,title})}/>
            {button('Envoyer ce justificatif',()=>void perform(async()=>{
              const file=evidencePart(draft.file);
              await session.addDocument(draft.title,file);
              setDraft(undefined);
            },'Justificatif reçu.'))}
            {button('Annuler le dépôt',()=>{setDraft(undefined);setNotice('');})}
          </>:button('Ajouter un justificatif',()=>void pickDocument())}
        </>}
        {button('Se déconnecter',logout)}
      </View>}
      {!!(notice||busy)&&<Text accessibilityLiveRegion="polite" style={styles.text}>{busy?'Vérification en cours…':notice}</Text>}
    </ScrollView>}
  </SafeAreaView></SafeAreaProvider>;
}

const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#FAF8F3'},
  content:{flexGrow:1,padding:28,gap:18,justifyContent:'center'},
  section:{gap:18},
  brand:{fontSize:30,fontWeight:'700',color:'#174D43'},
  title:{fontSize:24,fontWeight:'700',color:'#173E36'},
  text:{fontSize:17,lineHeight:25,color:'#374D49'},
  input:{borderWidth:1,borderColor:'#46615A',borderRadius:12,padding:14,fontSize:17,color:'#173E36'},
});

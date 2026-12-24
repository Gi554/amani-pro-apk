import deployment from './deployment.cjs';
import {useFonts} from 'expo-font';
import {ThemeProvider,fontAssets} from './src/theme';
import {CodeScreen,ForgotPasswordScreen,LockedScreen,LoginScreen,OpeningScreen,ResetPasswordScreen,
  SignOutFailedScreen,toAuthError,type AuthError} from './src/screens/auth';
import {selectReport,type Selection} from './src/navigation/reportMessage';
import {ReportScreen,toReportError,type ReportError,type ReportReason} from './src/screens/report';
import {Conversation} from './src/navigation/Conversation';
import {InboxScreen,toChatError} from './src/screens/messages';
import type {Upload} from './src/api/proApi';
import {attachmentTypes,describeAttachment} from './src/services/messaging';

import {PeopleScreen,RequestScreen,PersonScreen,toPeopleError,type PersonLink,type PeopleDone} from './src/screens/people';
import {ApplicationScreen,DocumentsScreen,toApplicationError} from './src/screens/application';
import {alertsEnabled} from './src/navigation/alertAccess';
import {AlertScreen,AlertsScreen,toAlertError,type DistressAlert} from './src/screens/alerts';
import {DayScreen,toDayError} from './src/screens/day';
import type {WorkspaceTab} from './src/components';
import {Workspace} from './src/navigation/DayPanel';
import {createCalls} from './src/services/calls';
import {AppointmentRoom,type Room} from './src/navigation/AppointmentRoom';
import {HistoryScreen,HistoryEntryScreen,toHistoryError,type HistoryFilter} from './src/screens/history';
import {AbsenceScreen,type AbsenceRange} from './src/screens/absence';
import {AgendaScreen,MeetingScreen,SlotScreen,toAgendaError,type AgendaKind,type AgendaDone,type AgendaEntry} from './src/screens/agenda';
type Editor={kind:'slots';entry?:AgendaEntry}|{kind:'consultations';entry:AgendaEntry};
import {NoticesScreen,NoticeSettingsScreen,toNoticeError} from './src/screens/notices';

import {ActivityScreen,monthOf} from './src/screens/activity';
import {AccountScreen} from './src/screens/account';
import {SpaceScreen,type SpacePage} from './src/screens/space';
import {ResourcePanel,type FileProblem,type ResourceForm} from './src/navigation/ResourcePanel';
import {GroupScreen,GroupsScreen,NewGroupScreen,GroupConversationScreen,toGroupError,type Group} from './src/screens/groups';
import {payoutTestEnabled} from './src/api/proApi';
import {WithdrawScreen,WithdrawalsScreen,EarningsScreen,ClaimsScreen,toFinanceError,type Operation} from './src/screens/finance';
import {NewClaimScreen,toClaimError} from './src/screens/finance';

import {PricingScreen,toPricingError,type Pricing} from './src/screens/pricing';
import {ProfileScreen,toProfileError,type Profile} from './src/screens/profile';
import {File} from 'expo-file-system';
import {evidencePart,evidenceTypes} from './src/services/registration';
import {RegistrationForm} from './src/navigation/RegistrationForm';
import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {IncomingCallScreen} from './src/screens/calls';
import type {Invitation} from './src/services/proSession';
import {CallCover} from './src/navigation/CallCover';
import {Modal, AppState, BackHandler, Button, ScrollView, StatusBar, StyleSheet, Text, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {session} from './src/navigation/proRuntime';
import {versionLabel} from './src/services/appVersion';
import {openingAllowed} from './src/navigation/openingGate';
import {opening} from './src/navigation/openingRuntime';
import {Opening2027} from './src/screens/opening';

const errors:Record<string,string>={
  'claim-changed':'L’opération a changé. Actualisez vos revenus avant de continuer.',
  'claim-invalid':'La réclamation a été refusée. Vérifiez le montant et le motif.',
  'claim-existing':'Une réclamation est déjà ouverte pour cette opération. Consultez Mes réclamations.',
  'claim-check':'Envoi non confirmé. Vérifiez Mes réclamations avant toute nouvelle tentative.',
  'agenda-conflict':'Agenda modifié ou indisponible. Rouvrez la liste avant de continuer.',
  'agenda-unknown':'Résultat incertain. Vérifiez votre agenda avant toute nouvelle tentative.',
  'reload-agenda':'Modification enregistrée. Rouvrez votre agenda pour actualiser la liste.',
  interval:'Vérifiez le début et la fin du créneau.',
  'link-check':'Décision à vérifier. Rechargez les demandes avant de réessayer.',
  'link-changed':'Cette demande a changé. Actualisez la liste.',
  'chat-access':'Cette conversation est inaccessible. Rechargez la messagerie.',
  'chat-empty':'Écrivez un message.',
  'chat-check':'Envoi à vérifier. Consultez la conversation avant de réécrire ce message.',
  'alert-refresh':'Alerte indisponible. Actualisez les demandes de prise en charge.',
  'room-denied':'Vérifiez le statut, le mode et le paiement de la séance avant de rejoindre la salle.',
  price:'Vérifiez les prix et leur devise. Deux décimales maximum.',
  promotion:'Le prix réduit doit être inférieur au tarif normal et la fin doit être à venir.',
  'notice-settings':'Réglages non confirmés. Actualisez avant de réessayer.',
  'notice-check':'Lecture non confirmée. Actualisez les notifications.',
  'draft-invalid':'Vérifiez le titre, le fichier ou le lien vidéo HTTPS.',
  'resource-check':'Modification non confirmée. Rechargez Mes ressources avant de réessayer.',
  'draft-conflict':'Ressource modifiée ou indisponible. Rechargez vos ressources.',
  'draft-check':'Enregistrement incertain. Vérifiez les brouillons avant de réessayer.',
  'group-message-check':'Envoi non confirmé. Rouvrez le groupe et vérifiez la discussion avant tout nouvel envoi.',
  'group-check':'Vérifiez la liste des groupes et leurs membres avant de réessayer.',
  'group-input':'Indiquez un titre et une capacité entière positive.',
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

// The signed-in workspace still uses temporary integration views.
export default function App(){
  const state=useSyncExternalStore(session.subscribe,session.snapshot);
  const openingStep=useSyncExternalStore(opening.subscribe,opening.snapshot);
  useEffect(()=>{void opening.load();},[]);
  const [registering,setRegistering]=useState(false);
  const [email,setEmail]=useState('');
  const [fontsLoaded,fontError]=useFonts(fontAssets);
  const [authError,setAuthError]=useState<AuthError>();
  const [forgot,setForgot]=useState(false);
  const [changed,setChanged]=useState(false);
  const [resending,setResending]=useState(false);
  const [resent,setResent]=useState(false);
  const [reasonCode,setReasonCode]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [visible,setVisible]=useState(AppState.currentState==='active');
  const sequence=useRef(0);
  const [report,setReport]=useState<{target:Selection;done?:boolean;error?:ReportError}>();
  const sendingReport=useRef(false);
  const activeReport=useRef<Selection|undefined>(undefined);
  function dismissReport(){activeReport.current=undefined;setReport(undefined);}
  function reviewMessage(channel:string,id:string){
    if(busy||room||report||sendingReport.current)return;
    const target=selectReport(state,channel,id);
    if(target){activeReport.current=target;setReport({target});}
  }
  async function submitReport(reason:ReportReason){
    if(!report||report.target!==activeReport.current||report.done||busy||room||sendingReport.current)return;
    const {target}=report;
    sendingReport.current=true;
    setBusy(true);
    const version=sequence.current;
    try{
      await target.submit(reason);
      if(version===sequence.current)setReport(old=>old?.target===target?{target,done:true}:old);
    }catch(error){
      const code=toReportError(error instanceof Error?error.message:'unavailable')??'unavailable';
      if(version===sequence.current)setReport(old=>old?.target===target?{target,error:code}:old);
    }finally{
      sendingReport.current=false;
      if(version===sequence.current)setBusy(false);
    }
  }

  const [panel,setPanel]=useState<'absence'|'account'|'accountProfile'|'accountPreferences'|'profile'|'pricing'|'resources'|'notices'|'preferences'|'history'>();
  const [past,setPast]=useState<{filter:HistoryFilter;page:number;id?:number}>({filter:'COMPLETED',page:1});
  const [tab,setTab]=useState<WorkspaceTab>('day');
  const [thread,enter]=useState<{id:string;page:number;fromPerson?:number}>();
  const [lastDrafts,setDrafts]=useState<Record<string,string>>({});
  const [groupsRoute,goGroups]=useState<'list'|'create'|{row:Group;chat:boolean}>();
  const [groupDrafts,draftGroup]=useState<Record<string,string>>({});
  const [desk,setDesk]=useState<'list'|DistressAlert>();
  const [accepting,setAccepting]=useState(false);
  const [activityMonth,chooseMonth]=useState('');
  const [finance,setFinance]=useState<'activity'|'earnings'|'claims'|'history'|{available:string}|Operation>();
  const [room,setRoom]=useState<Room>();
  const [offer,offerCall]=useState<Invitation>();
  const [answering,answer]=useState<'accept'|'reject'>();
  const [failedCall,failCall]=useState<string>();
  const responding=useRef(false);
  const [kind,setKind]=useState<AgendaKind>('consultations');
  const [editor,edit]=useState<Editor>();
  const [person,focusPerson]=useState<{link:PersonLink;page:number}>();
  const [decision,decided]=useState<PeopleDone>();
  const [done,setDone]=useState<AgendaDone>();
  useEffect(()=>{
    if(state.step!=='verified'||!state.approved){dismissReport();setPanel(undefined);edit(undefined);setDone(undefined);focusPerson(undefined);decided(undefined);enter(undefined);setFinance(undefined);setDesk(undefined);goGroups(undefined);}
  },[state]);
  const [section,show]=useState<'home'|'application'|'documents'|'profile'>('home');
  const [received,confirmReceipt]=useState(false);
  const [sending,setSending]=useState(false);
  const [draft,setDraft]=useState<{owner:string;file:File}>();
  function navigate(next:typeof section){
    setReasonCode('');setNotice('');confirmReceipt(false);
    show(next);
  }
  const [savingPrice,holdPrice]=useState<{owner:string;pricing:Pricing}>();
  const pricingPage=state.step==='verified'&&state.approved&&section==='home'&&tab==='space'&&panel==='pricing'&&!!state.pricing;
  const [savingProfile,holdProfile]=useState<{owner:string;profile:Profile}>();
  const profilePage=state.step==='verified'&&!!state.presentation&&
    (section==='profile'||(section==='home'&&tab==='space'&&(panel==='profile'||panel==='accountProfile')&&state.approved));
  const workspace=state.step==='verified'&&((state.approved&&section==='home')||section==='profile');
  useEffect(()=>{
    if(panel==='absence'||(panel==='account'&&section==='home')||panel==='accountPreferences'||panel==='history'||panel==='resources'||panel==='notices'||panel==='preferences'||pricingPage||profilePage||state.step!=='verified'||section==='documents'||(section==='home'&&(tab==='day'||!!room||!!editor||!!person||!!thread||!!finance||!!desk||!!groupsRoute)))return;
    const back=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(!busy){
        if(section==='home')select(tab==='space'&&panel?'space':'day');
        else if(section==='profile')navigate('application');
        else if(state.approved){navigate('home');if(panel!=='account')select('day');}
        else return false;
      }
      return true;
    });
    return ()=>back.remove();
  },[state,section,profilePage,pricingPage,busy,room,tab,panel,editor,person,thread,finance,desk,groupsRoute]);
  const [attachment,setAttachment]=useState<{owner:string;thread:string;file:File}>();
  const [resourceFile,chooseResource]=useState<{owner:string;file?:File;problem?:FileProblem}>();
  const pendingResource=useRef<{owner:string;form:ResourceForm;resume:boolean} | undefined>(undefined);
  const [restored,setRestored]=useState<{owner:string;form:ResourceForm}>();
  async function pickResource(form:ResourceForm){
    if(state.step!=='verified'||!state.approved||session.snapshot()!==state)return;
    pendingResource.current={owner,form,resume:false};
    const attempt=++mediaPicker.current;
    try{
      const result=await File.pickFileAsync({mimeTypes:attachmentTypes});
      if(result.canceled||attempt!==mediaPicker.current)return;
      describeAttachment(result.result);
      chooseResource({owner,file:result.result});
    }catch(error){
      if(attempt===mediaPicker.current){
        const reason=error instanceof Error?error.message:'';
        chooseResource({owner,problem:reason.startsWith('too-large')?'too-large':reason==='unsupported'?'unsupported':'lost'});
      }
    }
    finally{
      if(attempt===mediaPicker.current&&!pendingResource.current?.resume)pendingResource.current=undefined;
    }
  }
  const picker=useRef(0),mediaPicker=useRef(0);
  async function attach(thread:string){
    const attempt=++mediaPicker.current;
    setNotice('');
    try{
      const result=await File.pickFileAsync({mimeTypes:attachmentTypes});
      if(result.canceled||attempt!==mediaPicker.current)return;
      describeAttachment(result.result);
      setAttachment({owner,thread,file:result.result});
    }catch{
      if(attempt===mediaPicker.current)setReasonCode('file');
    }
  }
  const owner=state.step==='verified'?JSON.stringify(state.identity):'';
  // Android can lock the session while its system file picker is open.
  useEffect(()=>{
    if(state.step!=='verified'||!state.approved){
      holdPrice(undefined);
      if(state.step!=='verified')holdProfile(undefined);
      setRoom(undefined);offerCall(undefined);failCall(undefined);setDrafts({});draftGroup({});
      setRestored(undefined);
    }
    if(state.step==='locked'){
      if(pendingResource.current)pendingResource.current.resume=true;
      else chooseResource(undefined);
      return;
    }
    if(state.step==='verified'&&(!state.approved||
      (pendingResource.current&&pendingResource.current.owner!==owner))){
      mediaPicker.current++;
      pendingResource.current=undefined;chooseResource(undefined);setAttachment(undefined);
    }
    if(state.step!=='verified'){
      pendingResource.current=undefined;
      show('home');chooseResource(undefined);setDrafts({});draftGroup({});setTab('day');confirmReceipt(false);setAttachment(undefined);
      mediaPicker.current++;picker.current++;
      setDraft(undefined);
    }
  },[state.step,owner,state.step==='verified'&&state.approved]);
  async function pickDocument(){
    const attempt=++picker.current;
    setReasonCode('');confirmReceipt(false);
    setNotice('');
    setDraft(undefined);
    try{
      const result=await File.pickFileAsync({mimeTypes:evidenceTypes});
      if(result.canceled||picker.current!==attempt)return;
      evidencePart(result.result);
      setDraft({owner,file:result.result});
    }catch{
      if(picker.current===attempt)setReasonCode('document');
    }
  }

  async function perform(action:()=>Promise<void>,success='',fallback=''){
    const version=++sequence.current;
    setBusy(true);setReasonCode('');setNotice('');setAuthError(undefined);setChanged(false);setResent(false);
    try{
      await action();
      if(version===sequence.current)setNotice(success);
    }catch(error){
      if(version===sequence.current){
        const reason=error instanceof Error?error.message:'';
        setReasonCode(reason);
        setAuthError(toAuthError(reason));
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
        if(pendingResource.current)pendingResource.current.resume=true;
        sequence.current++;
        dismissReport();offerCall(undefined);failCall(undefined);setTab('day');setDrafts({});draftGroup({});setRoom(undefined);edit(undefined);setDone(undefined);focusPerson(undefined);decided(undefined);enter(undefined);setFinance(undefined);setDesk(undefined);goGroups(undefined);
        session.lock();
        setBusy(false);setNotice('');setEmail('');setAuthError(undefined);setChanged(false);setResent(false);
      }else if(session.snapshot().step==='loading'){
        void perform(session.restore);
      }
    }
    const sub=AppState.addEventListener('change',change);
    change(AppState.currentState);
    return ()=>{sub.remove();sequence.current++;session.lock();};
  },[]);
  function logout(){
    pendingResource.current=undefined;setRestored(undefined);chooseResource(undefined);setAttachment(undefined);
    mediaPicker.current++;picker.current++;
    setDraft(undefined);
    setEmail('');setAuthError(undefined);setChanged(false);setResent(false);
    setTab('day');setDrafts({});draftGroup({});setForgot(false);setRegistering(false);
    void perform(session.logout,'',errors.storage);
  }
  const button=(title:string,onPress:()=>void)=>
    <Button title={title} color="#174D43" disabled={busy} onPress={onPress}/>;

  const opened=useRef(false);
  useEffect(()=>{
    if(state.step!=='verified'||!state.approved){opened.current=false;return;}
    const pending=pendingResource.current;
    if(pending?.resume&&pending.owner===owner&&visible&&!busy){
      pendingResource.current=undefined;
      opened.current=true;
      setRestored(pending);show('home');setTab('space');setPanel('resources');
      void perform(session.openLibrary);
      return;
    }
    if(!busy&&!opened.current&&visible&&section==='home'&&tab==='day'){
      opened.current=true;
      void perform(session.openDay);
    }
  },[state,busy,visible,section,tab]);
  const noticeVersion=useRef(0);
  const [newNotice,signal]=useState(false);
  const watchOwner=visible&&state.step==='verified'&&state.approved?owner:'';
  useEffect(()=>{
    if(!watchOwner){signal(false);return;}
    return session.watchNotices(()=>{noticeVersion.current++;signal(true);});
  },[watchOwner]);
  const listening=watchOwner&&!room&&!busy&&!answering;
  useEffect(()=>{
    if(!listening){
      if(!answering)offerCall(undefined);
      return;
    }
    return session.watchIncoming(value=>{
      if(!responding.current)offerCall(value);
    });
  },[watchOwner,listening,answering]);
  function respond(choice:'accept'|'reject'){
    if(!offer||!listening||responding.current)return;
    responding.current=true;answer(choice);failCall(undefined);
    void session.answerIncoming(offer,choice,(visit,transport)=>{
      edit(undefined);focusPerson(undefined);enter(undefined);setFinance(undefined);setDesk(undefined);goGroups(undefined);setDone(undefined);
      dismissReport();navigate('home');setPanel(undefined);setKind('consultations');setTab('agenda');
      setRoom({...visit,accepted:visit.callId,api:createCalls(transport.get,transport.post,undefined,transport.withdraw)});
    }).then(()=>offerCall(undefined)).catch(()=>{
      if(session.snapshot().step==='verified')failCall(offer.callId);
      else offerCall(undefined);
    }).finally(()=>{responding.current=false;answer(undefined);});
  }
  function space(){
    if(state.step!=='verified'||!state.approved)return null;
    const pages:SpacePage[]=['earnings','activity','resources','pricing','claims','notices','account','application'];
    if(state.presentation)pages.push('profile');
    if(state.identity.role==='PROFESSIONAL')pages.push('groups');
    if(payoutTestEnabled)pages.push('withdrawals');
    if(alertsEnabled)pages.push('alerts');
    function open(page:SpacePage){
      if(busy||room||!pages.includes(page)||session.snapshot()!==state)return;
      setNotice('');setReasonCode('');
      switch(page){
        case 'application':return navigate('application');
        case 'activity':return showActivity(monthOf(Date.now()));
        case 'earnings':case 'claims':return showFinance(page);
        case 'withdrawals':return showFinance('history');
        case 'groups':return listGroups();
        case 'alerts':return showAlerts();
        case 'notices':return notifications();
        case 'resources':setPanel(page);void perform(session.openLibrary);return;
        default:setPanel(page);
      }
    }
    return <>

      <SpaceScreen role={state.identity.role} pages={pages} newNotice={newNotice}
        testOnly={deployment.testOnly} busy={busy} version={versionLabel} onOpen={open} onSignOut={logout}/>
    </>;
  }
  async function changeResource(action:()=>Promise<unknown>){
    if(busy||session.snapshot()!==state||state.step!=='verified'||!state.approved)return false;
    let confirmed=false;
    await perform(async()=>{
      if(!state.library)await session.openLibrary();
      await action();confirmed=true;
    });
    return confirmed;
  }
  function returnToAccount(){
    if(busy||room||session.snapshot()!==state||state.step!=='verified'||!state.approved)return;
    navigate('home');setPanel('account');
  }
  function settings(key?:import('./src/api/proApi').NoticeChoice){
    if(busy||room||session.snapshot()!==state||state.step!=='verified'||!state.approved)return;
    setPanel(panel==='account'||panel==='accountPreferences'?'accountPreferences':'preferences');
    void perform(()=>session.noticePreferences(key),key?'Réglage enregistré.':'');
  }
  function notifications(page=1,read?:number){
    if(busy||room)return;
    if(state.step!=='verified'||!state.approved||session.snapshot()!==state)return;
    const version=noticeVersion.current;
    setPanel('notices');setTab('space');
    void perform(async()=>{
      await session.openNotices(page,read);
      if(page===1&&version===noticeVersion.current)signal(false);
    });
  }
  function visitNotice(id:number){
    if(state.step!=='verified'||!state.approved||session.snapshot()!==state||busy||room)return;
    const target=state.notices?.items.find(row=>row.id===id)?.target;
    if(target==='groups'&&state.identity.role==='PROFESSIONAL'){
      setPanel(undefined);listGroups();
    }else if(target==='agenda'||target==='messages')select(target);
  }
  function select(next:WorkspaceTab,detail?:number|'slots'){
    if(busy||room)return;
    setRestored(undefined);setPanel(undefined);edit(undefined);setDone(undefined);focusPerson(undefined);decided(undefined);enter(undefined);setFinance(undefined);setDesk(undefined);goGroups(undefined);opened.current=true;setTab(next);setNotice('');setReasonCode('');
    if(next==='day')void perform(session.openDay);
    if(next==='people')void perform(()=>session.openLinks());
    if(next==='messages')void perform(()=>session.openInbox());
    if(next==='agenda'&&typeof detail==='number'){
      setKind('consultations');
      void perform(async()=>{
        await session.openEntry(detail);
        const current=session.snapshot();
        if(current.step!=='verified'||!current.approved)return;
        const entry=current.agenda?.entries.find(item=>item.id===detail);
        if(!entry)throw Error('agenda-conflict');
        edit({kind:'consultations',entry});
      });
    }else if(next==='agenda')openList(detail==='slots'?'slots':'consultations');
  }
  const [absencePhase,setAbsencePhase]=useState<'dates'|'review'|'apply'>('dates');
  function reviewAbsence(range:AbsenceRange,ids?:readonly number[]){
    if(panel!=='absence'||busy||room||session.snapshot()!==state||state.step!=='verified'||!state.approved)return;
    if(ids&&absencePhase!=='review')return;
    setAbsencePhase(ids?'apply':'review');
    void perform(()=>session.absence(range,ids));
  }
  function history(filter:HistoryFilter,page:number,id?:number){
    if(busy||room||state.step!=='verified'||!state.approved||session.snapshot()!==state)return;
    setPanel('history');setPast({filter,page,id});setDone(undefined);
    void perform(()=>session.openHistory(filter,page,id));
  }
  function openList(next:AgendaKind,page=1){
    if(busy)return;
    edit(undefined);setKind(next);setDone(undefined);
    void perform(()=>session.openAgenda(next,page));
  }
  function openEditor(next:AgendaKind,id?:number){
    if(busy||state.step!=='verified'||session.snapshot()!==state||state.agenda?.kind!==next)return;
    const entry=state.agenda.entries.find(item=>item.id===id);
    setDone(undefined);setReasonCode('');setNotice('');
    if(entry)edit({kind:next,entry});
    else if(next==='slots'&&id===undefined)edit({kind:next});
  }
  function saveEntry(action:AgendaDone,save:()=>Promise<void>){
    if(busy||session.snapshot()!==state)return;
    void perform(async()=>{
      await save();
      const current=session.snapshot();
      if(current.step==='verified'&&current.approved){edit(undefined);setDone(action);}
    });
  }
  function inbox(page:number){
    if(busy)return;
    enter(undefined);
    void perform(()=>session.openInbox(page));
  }
  function conversation(){
    if(!thread||state.step!=='verified'||!state.approved)return null;
    const {id,page}=thread;
    const file=attachment?.owner===owner&&attachment.thread===id?attachment.file:undefined;
    const chat=state.chat?.thread.id===id?state.chat:undefined;
    async function send(body:string|Upload){
      const current=session.snapshot();
      if(busy||current.step!=='verified'||current.chat?.thread.id!==id)return false;
      let confirmed=false;
      await perform(async()=>{await session.openChat(id,body);confirmed=true;});
      return confirmed;
    }
    return <Conversation reporting={!!report} onReport={message=>reviewMessage(id,message)} key={id} id={id} chat={chat} live={state.live} busy={busy} reason={reasonCode}
      draft={lastDrafts[id]??''} change={text=>setDrafts(old=>({...old,[id]:text}))} send={send}
      file={file} pick={()=>{setReasonCode('');void attach(id);}}
      remove={()=>{setAttachment(undefined);setReasonCode('');}}
      reload={()=>{if(!busy)void perform(()=>session.openChat(id));}} back={()=>{if(thread.fromPerson!==undefined)reopenPerson(thread.fromPerson,page);else inbox(page);}}/>;
  }
  function openPeople(page:number){
    if(busy)return;
    focusPerson(undefined);decided(undefined);enter(undefined);setFinance(undefined);setDesk(undefined);goGroups(undefined);
    void perform(()=>session.openLinks(page));
  }
  function reopenPerson(id:number,page:number){
    if(busy||room||session.snapshot()!==state)return;
    enter(undefined);setTab('people');
    void perform(async()=>{
      await session.openLinks(page);
      const fresh=session.snapshot();
      if(fresh.step!=='verified'||!fresh.approved)return;
      const row=fresh.links?.rows.find(item=>item.id===id&&!item.pending);
      if(!row)return;
      focusPerson({link:{id,label:row.label,pending:false},page});
      await session.openShared(id);
    });
  }
  function visit(id:number){
    if(busy||state.step!=='verified'||session.snapshot()!==state||!state.links)return;
    const link=state.links.rows.find(item=>item.id===id);
    if(!link)return;
    decided(undefined);setReasonCode('');setNotice('');
    focusPerson({link:{id,label:link.label,pending:link.pending},page:state.links.page});
    if(!link.pending)void perform(()=>session.openShared(id));
  }
  const sharedId=visible&&!room&&!busy&&!reasonCode&&person&&!person.link.pending&&
    state.step==='verified'&&state.approved&&state.shared?.id===person.link.id?person.link.id:undefined;
  useEffect(()=>{
    if(sharedId!==undefined)return session.watchShared(sharedId,setReasonCode);
  },[sharedId]);
  function peopleDetail(){
    if(!person||state.step!=='verified'||!state.approved)return null;
    const {link,page}=person;
    const back=()=>openPeople(page);
    const error=reasonCode?toPeopleError(reasonCode):undefined;
    if(link.pending)return <RequestScreen role={state.identity.role} link={link} busy={busy}
      error={!busy&&!state.links?'link-check':error} onReload={back} onBack={back}
      onDecide={choice=>{
        if(busy||session.snapshot()!==state)return;
        void perform(async()=>{
          await session.decideLink(link.id,choice);
          focusPerson(undefined);decided(choice);
        });
      }}/>;
    return <PersonScreen role={state.identity.role} person={link} error={error} refreshing={busy}
      shared={busy||error||state.shared?.id!==link.id?undefined:state.shared.file}
      closing={busy}
      onWrite={!busy&&!error&&state.shared?.id===link.id?()=>{
        if(room||session.snapshot()!==state)return;
        void perform(async()=>{
          await session.openPersonChat(link.id);
          const current=session.snapshot();
          if(current.step!=='verified'||!current.approved||!current.chat)return;
          focusPerson(undefined);setTab('messages');
          enter({id:current.chat.thread.id,page,fromPerson:link.id});
        });
      }:undefined}
      onClose={!error&&state.shared?.id===link.id?()=>{
        if(busy||room||session.snapshot()!==state)return;
        void perform(async()=>{
          await session.closeLink(link.id);
          focusPerson(undefined);decided('close');
        });
      }:undefined}
      onBack={back} onRefresh={()=>void perform(async()=>{
        if(!state.links)await session.openLinks(page);
        await session.openShared(link.id);
      })}/>;
  }
  function agendaDetail(){
    if(!editor||state.step!=='verified'||!state.approved)return null;
    const reload=()=>openList(editor.kind,state.agenda?.page);
    const props={busy,onReload:reload,onBack:reload,
      error:!busy&&!state.agenda&&!['agenda-unknown','reload-agenda'].includes(reasonCode)
        ?toAgendaError('agenda-conflict'):reasonCode?toAgendaError(reasonCode):undefined};
    if(editor.kind==='slots')return <SlotScreen {...props} key={editor.entry?.id??'create'} slot={editor.entry}
      onChange={change=>saveEntry(change.action,()=>session.changeSlot(change))}/>;
    const meeting=editor.entry;
    return <MeetingScreen {...props} key={meeting.id} role={state.identity.role} meeting={meeting}
      options={state.agenda?.moving===meeting.id?state.agenda.options:undefined}
      onLoadSlots={page=>void perform(()=>session.chooseSlot(meeting.id,page))}
      onChange={change=>saveEntry(change.action,()=>session.changeMeeting(change))}
      onJoin={()=>void perform(()=>session.prepareRoom(meeting.id,(visit,transport)=>{
        edit(undefined);setRoom({...visit,label:meeting.label,api:createCalls(transport.get,transport.post,undefined,transport.withdraw)});
      }))}/>;
  }
  const activeGroup=visible&&!busy&&!report&&state.step==='verified'&&state.approved&&
    typeof groupsRoute==='object'&&groupsRoute.chat&&state.groups?.thread?.id===groupsRoute.row.id
    ?groupsRoute.row.id:undefined;
  useEffect(()=>{
    if(activeGroup!==undefined)return session.watchGroup(activeGroup);
  },[activeGroup]);
  function listGroups(){
    if(busy)return;
    goGroups('list');
    void perform(()=>session.openGroups());
  }
  function groupPage(){
    if(!groupsRoute||state.step!=='verified'||!state.approved||state.identity.role!=='PROFESSIONAL')return null;
    const data=state.groups;
    const error=reasonCode?toGroupError(reasonCode):undefined;
    function back(){
      if(busy)return;
      setReasonCode('');setNotice('');goGroups(undefined);
    }
    if(groupsRoute==='create')return <NewGroupScreen busy={busy} error={error} onBack={listGroups}
      onReload={listGroups} onCreate={input=>{
        if(!busy)void perform(async()=>{await session.openGroups(input);goGroups('list');});
      }}/>;
    const list=<GroupsScreen groups={data} refreshing={busy} error={error} onRefresh={listGroups}
      onBack={back} onCreate={()=>{if(!busy){setReasonCode('');goGroups('create');}}}
      onOpen={id=>{
        const row=data?.rows.find(item=>item.id===id);
        if(!busy&&row)goGroups({row,chat:false});
      }}/>;
    if(groupsRoute==='list')return list;
    const {row}=groupsRoute;
    const fresh=data?.rows.find(item=>item.id===row.id);
    if(data&&(!fresh||fresh.channel!==row.channel))return list;
    const group=fresh??row;
    const id=group.id;
    function read(text?:string){
      if(busy||session.snapshot()!==state)return;
      const key=group.channel;
      if(!key)return;
      goGroups({row:group,chat:true});
      void perform(async()=>{
        if(!data){
          if(text!==undefined)throw Error('group-check');
          await session.openGroups();
          const next=session.snapshot();
          if(next.step!=='verified'||!next.groups?.rows.some(item=>item.id===id&&item.channel===key))
            throw Error('chat-access');
        }
        await session.openGroupThread(id,text);
        if(text!==undefined)draftGroup(old=>({...old,[key]:''}));
      });
    }
    if(groupsRoute.chat&&group.channel&&!group.archived){
      const key=group.channel;
      return <GroupConversationScreen covered={!!report} onReport={busy?undefined:message=>reviewMessage(key,message)} key={key} group={group} busy={busy} error={error}
        live={state.live} messages={data?.thread?.id===id?data.thread.messages:undefined}
        draft={groupDrafts[key]??''} onChangeDraft={value=>draftGroup(old=>({...old,[key]:value}))}
        onSend={read} onReload={()=>read()} onBack={()=>{
          if(!busy){goGroups({row:group,chat:false});void perform(()=>session.openGroups());}
        }}/>;
    }
    return <GroupScreen key={id} group={group} contacts={data?.contacts??[]} busy={busy}
      error={!busy&&!data?'group-check':error} onBack={listGroups}
      onReload={()=>{if(!busy)void perform(()=>session.openGroups());}}
      onOpenThread={group.channel&&!group.archived?()=>read():undefined}
      onAction={input=>{
        if(!busy&&input.id===id&&session.snapshot()===state)void perform(()=>session.openGroups(input));
      }}/>;
  }
  function showAlerts(){
    if(!alertsEnabled||busy||room)return;
    setDesk('list');
    void perform(session.openAlerts);
  }
  function alertDetail(){
    if(!alertsEnabled||!desk||state.step!=='verified'||!state.approved)return null;
    const error=reasonCode?toAlertError(reasonCode):undefined;
    const data=state.alerts;
    if(desk==='list')return <AlertsScreen desk={data} checkedAt={data?.checkedAt} refreshing={busy}
      error={error} onRefresh={showAlerts} onBack={()=>{if(!busy){setDesk(undefined);setReasonCode('');setNotice('');}}}
      onOpen={id=>{
        const row=data?.items.find(item=>item.id===id);
        if(!busy&&row&&session.snapshot()===state)setDesk(row);
      }}/>;
    const contact=data?.receipt?.id===desk.id&&data.receipt.result==='mine'&&data.receipt.patient;
    return <AlertScreen key={desk.id} alert={desk} desk={data} error={error}
      busy={busy?(accepting?'accept':'check'):undefined} onBack={showAlerts}
      onCheck={()=>{if(!busy)void perform(session.openAlerts);}}
      onAccept={()=>{
        if(busy||session.snapshot()!==state)return;
        setAccepting(true);
        void perform(()=>session.acknowledgeAlert(desk.id)).finally(()=>setAccepting(false));
      }}
      onWrite={contact?()=>{
        if(busy||session.snapshot()!==state)return;
        void perform(async()=>{
          await session.openAlertChat(desk.id);
          const current=session.snapshot();
          if(current.step!=='verified'||!current.approved||!current.chat)return;
          setDesk(undefined);setTab('messages');enter({id:current.chat.thread.id,page:1});
        });
      }:undefined}/>;
  }
  function showActivity(month:string){
    if(busy||room||state.step!=='verified'||!state.approved||session.snapshot()!==state)return;
    chooseMonth(month);setFinance('activity');
    void perform(()=>session.openActivity(month));
  }
  function showFinance(screen:'earnings'|'claims'|'history',page=1){
    if(busy)return;
    setFinance(screen);
    void perform(()=>screen==='history'?session.openWithdrawals(page):screen==='claims'?session.openDisputes(page):session.openEarnings(page));
  }
  function financeDetail(){
    if(!finance||state.step!=='verified'||!state.approved)return null;
    const back=()=>{if(!busy){setFinance(undefined);setNotice('');setReasonCode('');}};
    const props={onBack:back,refreshing:busy,error:reasonCode?toFinanceError(reasonCode):undefined};
    if(finance==='activity'){
      const result=state.activity?.activity.month===activityMonth?state.activity:undefined;
      return <ActivityScreen {...props} month={activityMonth} activity={result?.activity}
        year={result?.series} onOpenMonth={showActivity}/>;
    }
    const income=()=>showFinance('earnings');
    const history=()=>showFinance('history');
    if(finance==='history')return <WithdrawalsScreen {...props} withdrawals={state.withdrawals}
      unconfirmed={state.payout==='unknown'} onOpenPage={page=>showFinance('history',page)} onBack={income}/>;
    const wallet=state.earnings?.wallet;
    if(finance==='claims')return <ClaimsScreen {...props} claims={state.disputes}
      onOpenPage={page=>showFinance('claims',page)}/>;
    if(finance==='earnings')return <EarningsScreen {...props} earnings={state.earnings}
      onWithdraw={payoutTestEnabled&&wallet?.currency==='XOF'?()=>{if(!busy)setFinance({available:wallet.available});}:undefined}
      onOpenWithdrawals={payoutTestEnabled?history:undefined}
      onOpenClaims={()=>showFinance('claims')} onOpenPage={page=>showFinance('earnings',page)}
      onClaim={row=>{if(!busy&&session.snapshot()===state){setReasonCode('');setFinance(row);}}}/>;
    if('available' in finance)return <WithdrawScreen available={finance.available} currency="XOF"
      result={state.payout} sending={busy} onBack={income} onOpenHistory={history}
      error={!reasonCode?undefined:reasonCode==='limited'||reasonCode==='denied'||reasonCode==='payout-refused'?reasonCode:'offline'}
      onSubmit={request=>{
        if(!busy&&payoutTestEnabled&&!state.payout&&session.snapshot()===state)
          void perform(()=>session.submitWithdrawal(request));
      }}/>;
    const receipt=state.claimOperation===finance.id?state.claimReceipt:undefined;
    return <NewClaimScreen key={finance.id} operation={finance} sending={busy} receipt={receipt}
      error={reasonCode?toClaimError(reasonCode):undefined}
      onBack={()=>{
        if(busy)return;
        if(!state.earnings){income();return;}
        setReasonCode('');setFinance('earnings');
      }}
      onOpenClaims={()=>showFinance('claims')} onReload={income}
      onSubmit={input=>{
        if(busy||receipt||session.snapshot()!==state||input.operation!==finance.id||
          ['claim-check','claim-changed','claim-existing'].includes(reasonCode))return;
        void perform(()=>session.fileClaim(input));
      }}/>;
  }
  function auth(){
    if(state.step==='loading')return <OpeningScreen failed={!busy&&!!authError} onRetry={()=>void perform(session.restore)}/>;
    if(state.step==='clear-failed')return <SignOutFailedScreen retrying={busy} onRetry={logout}/>;
    if(state.step==='locked')return <LockedScreen error={authError} unlocking={busy}
      onUnlock={()=>void perform(session.unlock)} onChangeAccount={logout}/>;
    if(state.step==='recovery')return <ResetPasswordScreen error={authError} submitting={busy}
      onSubmit={(code,password,confirmation)=>void perform(async()=>{
        await session.reset(code,password,confirmation);
        setChanged(true);
      })} onBack={logout}/>;
    if(state.step==='code')return <CodeScreen purpose={state.purpose} uncertain={state.uncertain}
      submitting={busy&&!resending} resending={busy&&resending} resent={resent} error={authError}
      onSubmit={code=>void perform(()=>session.verify(code))}
      onResend={state.purpose==='ACCOUNT_VERIFICATION'?()=>{
        setResending(true);
        void perform(async()=>{await session.resend();setResent(true);}).finally(()=>setResending(false));
      }:undefined} onRestart={logout}/>;
    if(state.step!=='login')return null;
    if(forgot)return <ForgotPasswordScreen initialEmail={email} error={authError} submitting={busy}
      onSubmit={address=>void perform(async()=>{
        await session.forgot(address);
        setForgot(false);setEmail('');
      })}
      onBack={()=>{setForgot(false);setAuthError(undefined);}}/>;
    return <LoginScreen testOnly={deployment.testOnly} initialEmail={email} error={authError} submitting={busy} passwordChanged={changed}
      onSubmit={(address,password)=>void perform(async()=>{
        await session.login(address,password);
        setEmail('');
      })}
      onForgotPassword={address=>{setEmail(address);setForgot(true);setAuthError(undefined);setChanged(false);}}
      onCreateAccount={()=>{setReasonCode('');setRegistering(true);setEmail('');setAuthError(undefined);setNotice('');setChanged(false);}}/>;
  }

  // La session se restaure derrière l'ouverture, sans l'attendre.
  function entry(){
    if(openingStep!=='done'&&openingAllowed(state.step,forgot||registering))
      return openingStep==='show'?<Opening2027 onFinish={opening.finish}/>:null;
    return auth();
  }

  const ringing=watchOwner&&!room&&!busy?offer:undefined;
  return <SafeAreaProvider><ThemeProvider><CallCover.Provider value={!!ringing||!!report}>
    {ringing&&<Modal visible animationType="none" onRequestClose={()=>{}}>
      <SafeAreaProvider><IncomingCallScreen media={ringing.media} name={ringing.label}
        answering={answering} failed={failedCall===ringing.callId}
        onAnswer={()=>respond('accept')} onDecline={()=>respond('reject')}/></SafeAreaProvider>
    </Modal>}
    {visible&&(fontsLoaded||fontError)&&!(registering&&state.step==='login')&&state.step!=='verified'&&entry()}
    {state.step==='login'&&registering&&<RegistrationForm visible={visible} busy={busy} reason={reasonCode}
      back={()=>{setRegistering(false);setNotice('');setAuthError(undefined);}}
      submit={prepare=>void perform(async()=>{await session.register(prepare());setRegistering(false);})}/>}
    {visible&&state.step==='verified'&&!workspace&&(
      section==='documents'?<DocumentsScreen testOnly={deployment.testOnly} documents={state.application.documents}
        picked={draft?.owner===owner?{name:draft.file.name,size:draft.file.size,type:draft.file.type}:undefined}
        error={reasonCode?toApplicationError(reasonCode):undefined}
        submitting={busy&&sending} refreshing={busy&&!sending} received={received}
        onRefresh={()=>{confirmReceipt(false);void perform(session.refresh);}}
        onBack={()=>{picker.current++;setDraft(undefined);navigate('application');}}
        onRemove={()=>{picker.current++;setDraft(undefined);setReasonCode('');}}
        onPick={()=>void pickDocument()}
        onSubmit={title=>{
          if(!draft||draft.owner!==owner||busy)return;
          setSending(true);confirmReceipt(false);
          void perform(async()=>{
            await session.addDocument(title,evidencePart(draft.file));
            setDraft(undefined);confirmReceipt(true);
          }).finally(()=>setSending(false));
        }}/>:
      <ApplicationScreen role={state.identity.role} status={state.application.status}
        documents={state.application.documents} refreshing={busy}
        error={reasonCode?toApplicationError(reasonCode):undefined}
        onRefresh={()=>void perform(session.refresh)} onSignOut={logout}
        onOpenWorkspace={state.approved?()=>{navigate('home');select('day');}:undefined}
        onOpenProfile={state.presentation?()=>navigate('profile'):undefined}
        onOpenDocuments={()=>navigate('documents')}/>
    )}
    {workspace&&visible&&state.step==='verified'&&room&&<SafeAreaView style={styles.page}>
    <StatusBar barStyle="dark-content"/>
    {visible&&state.step==='verified'&&room&&<AppointmentRoom room={room} leave={()=>{
      setRoom(undefined);
      void perform(()=>session.openAgenda('consultations'));
    }}/>}
    </SafeAreaView>}
    {workspace&&visible&&!room&&editor&&agendaDetail()}
    {workspace&&visible&&!room&&person&&peopleDetail()}
    {workspace&&visible&&!room&&thread&&<View importantForAccessibility={report?'no-hide-descendants':'auto'} style={{flex:1,display:report?'none':'flex'}}>{conversation()}</View>}
    {workspace&&visible&&!room&&finance&&financeDetail()}
    {workspace&&visible&&!room&&desk&&alertDetail()}
    {workspace&&visible&&!room&&groupsRoute&&<View importantForAccessibility={report?'no-hide-descendants':'auto'} style={{flex:1,display:report?'none':'flex'}}>{groupPage()}</View>}
    {workspace&&visible&&!room&&report&&(thread||groupsRoute)&&
      <ReportScreen key={report.target.message.id} message={report.target.message}
        sending={busy} done={report.done} error={report.target.current()?report.error:'chat-access'}
        onSubmit={submitReport} onBack={()=>{if(!busy&&!sendingReport.current)dismissReport();}}/>}
    {visible&&profilePage&&state.step==='verified'&&state.presentation&&!room&&
      <ProfileScreen role={state.identity.role} busy={busy} error={reasonCode?toProfileError(reasonCode):undefined}
        heading={section==='profile'?'Mon dossier':'Espace'}
        profile={savingProfile?.owner===owner?savingProfile.profile:state.presentation}
        onBack={()=>{if(!busy){if(section==='profile')navigate('application');else if(panel==='accountProfile')returnToAccount();else select('space');}}}
        onReload={()=>{if(!busy)void perform(session.refresh);}}
        onSave={(base,next)=>{
          if(busy||session.snapshot()!==state||!state.presentation)return;
          // Keep the intermediate session refresh from being mistaken for the result of the edit.
          holdProfile({owner,profile:state.presentation});
          void perform(()=>session.savePresentation({...base,languages:[...base.languages]},
            {...next,languages:[...next.languages]})).finally(()=>holdProfile(undefined));
        }}/>}
    {visible&&pricingPage&&state.step==='verified'&&state.pricing&&!room&&
      <PricingScreen role={state.identity.role} busy={busy} error={reasonCode?toPricingError(reasonCode):undefined}
        pricing={savingPrice?.owner===owner?savingPrice.pricing:state.pricing}
        onBack={()=>select('space')} onReload={()=>{if(!busy)void perform(session.refresh);}}
        onSave={(base,change)=>{
          if(busy||session.snapshot()!==state||!state.pricing)return;
          holdPrice({owner,pricing:state.pricing});
          void perform(()=>session.savePrice(base,change)).finally(()=>holdPrice(undefined));
        }}/>}
    {workspace&&visible&&panel==='absence'&&state.step==='verified'&&state.approved&&!room&&
      <AbsenceScreen checking={busy&&absencePhase==='review'} applying={busy&&absencePhase==='apply'}
        error={reasonCode?toAgendaError(reasonCode):undefined}
        check={absencePhase==='dates'||reasonCode||(busy&&absencePhase==='review')?undefined:state.absence?.check}
        result={absencePhase==='apply'&&!busy&&!reasonCode?state.absence?.result:undefined}
        onOpenMeeting={id=>{
          if(busy||session.snapshot()!==state||!state.absence?.check.meetings.some(row=>row.id===id))return;
          void perform(async()=>{
            await session.absenceMeeting(id);
            const current=session.snapshot();
            if(current.step!=='verified'||!current.approved)return;
            const entry=current.agenda?.entries.find(row=>row.id===id);
            if(!entry)throw Error('agenda-conflict');
            setPanel(undefined);setKind('consultations');edit({kind:'consultations',entry});
          });
        }}
        onCheck={range=>reviewAbsence(range)} onApply={reviewAbsence}
        onBack={()=>{if(!busy){setPanel(undefined);openList('slots');}}}/>}
    {workspace&&visible&&panel==='history'&&state.step==='verified'&&state.approved&&!room&&(
      past.id===undefined?<HistoryScreen filter={past.filter} refreshing={busy}
        history={state.history?.filter===past.filter?state.history:undefined}
        error={reasonCode?toHistoryError(reasonCode):undefined} onOpen={history}
        onOpenEntry={id=>{if(state.history?.filter===past.filter)history(past.filter,state.history.page,id);}}
        onBack={()=>{if(!busy){setPanel(undefined);setReasonCode('');setNotice('');}}}/>:
      <HistoryEntryScreen refreshing={busy} error={reasonCode?toHistoryError(reasonCode):undefined}
        entry={!busy&&!reasonCode&&state.historyEntry?.id===past.id?state.historyEntry:undefined}
        onReload={()=>history(past.filter,past.page,past.id)}
        onBack={()=>{if(!busy){setPast({filter:past.filter,page:past.page});setReasonCode('');setNotice('');}}}/>
    )}
    {workspace&&visible&&panel==='account'&&section==='home'&&state.step==='verified'&&state.approved&&!room&&
      <AccountScreen role={state.identity.role}
        onOpenProfile={state.presentation?()=>{if(!busy&&session.snapshot()===state)setPanel('accountProfile');}:undefined}
        onOpenApplication={()=>{if(!busy&&session.snapshot()===state)navigate('application');}}
        onOpenNoticeSettings={()=>settings()} onBack={()=>select('space')}/>}
    {workspace&&visible&&(panel==='preferences'||panel==='accountPreferences')&&state.step==='verified'&&state.approved&&!room&&
      <NoticeSettingsScreen preferences={state.preferences} busy={busy} error={reasonCode?toNoticeError(reasonCode):undefined}
        onBack={panel==='accountPreferences'?returnToAccount:()=>notifications()} onReload={()=>settings()} onToggle={settings}/>}
    {workspace&&visible&&panel==='notices'&&state.step==='verified'&&state.approved&&!room&&
      <NoticesScreen notices={state.notices} role={state.identity.role} fresh={newNotice} refreshing={busy}
        error={reasonCode?toNoticeError(reasonCode):undefined} onOpenPage={page=>notifications(page)}
        onMarkRead={id=>{if(state.notices?.items.some(row=>row.id===id&&!row.read))notifications(state.notices.page,id);}}
        onBack={()=>select('space')} onOpenSettings={()=>settings()} onOpen={visitNotice}/>}
    {workspace&&visible&&panel==='resources'&&section==='home'&&state.step==='verified'&&state.approved&&!room&&<ResourcePanel back={()=>select('space')} reason={reasonCode} busy={busy} data={state.library}
          archive={id=>changeResource(()=>session.archiveResource(id))}
          unpublish={id=>changeResource(()=>session.unpublish(id))}
          problem={resourceFile?.owner===owner?resourceFile.problem:undefined}
          file={resourceFile?.owner===owner?resourceFile.file:undefined}
          initial={restored?.owner===owner?restored.form:undefined}
          load={()=>void perform(session.openLibrary)} pick={form=>void pickResource(form)}
          remove={()=>{setRestored(undefined);chooseResource(undefined);}}
          save={input=>changeResource(()=>session.saveDraft(input))}/>}
    {workspace&&visible&&panel!=='absence'&&panel!=='account'&&panel!=='accountPreferences'&&panel!=='history'&&panel!=='resources'&&panel!=='notices'&&panel!=='preferences'&&!profilePage&&!pricingPage&&state.step==='verified'&&!room&&!editor&&!person&&!thread&&!finance&&!desk&&!groupsRoute&&<Workspace approved={state.approved}
      current={section==='profile'?'space':tab} role={state.identity.role}
      waiting={{people:state.day?.pending??0}}
      onSelect={next=>{if(!busy&&state.approved){navigate('home');select(next);}}}>
      {newNotice&&tab!=='space'&&section==='home'&&button('Nouvelle notification · consulter',()=>notifications())}
      {section==='home'&&tab==='space'&&!panel?space():section==='home'&&tab==='day'?<DayScreen role={state.identity.role} day={state.day}
        refreshing={busy} error={reasonCode?toDayError(reasonCode):undefined}
        onOpenAlerts={()=>notifications()} onRefresh={()=>select('day')} onOpenEntry={id=>select('agenda',id)}
        onOpenRequests={()=>select('people')} onOpenSlots={()=>select('agenda','slots')}/>:
      section==='home'&&tab==='messages'?<InboxScreen role={state.identity.role}
        inbox={state.inbox&&{...state.inbox,threads:state.inbox.threads.map(item=>({...item,
          waiting:attachment?.owner===owner&&attachment.thread===item.id?'file':lastDrafts[item.id]?.trim()?'draft':undefined}))}}
        refreshing={busy} error={reasonCode?toChatError(reasonCode):undefined}
        onOpenPage={inbox} onOpenPeople={()=>select('people')} onOpenThread={id=>{
          if(busy||!state.inbox?.threads.some(item=>item.id===id))return;
          enter({id,page:state.inbox.page});
          void perform(()=>session.openChat(id));
        }}/>:
      section==='home'&&tab==='people'?<PeopleScreen role={state.identity.role} links={state.links}
        refreshing={busy} error={reasonCode?toPeopleError(reasonCode):undefined} done={decision}
        onOpenPage={openPeople} onOpenPerson={visit} onOpenRequest={visit}/>:
      section==='home'&&tab==='agenda'?<AgendaScreen onAbsence={()=>{
          if(!busy&&kind==='slots'&&session.snapshot()===state){setReasonCode('');setAbsencePhase('dates');setPanel('absence');}
        }} onHistory={()=>history('COMPLETED',1)} role={state.identity.role} kind={kind}
        agenda={state.agenda?.kind===kind?state.agenda:undefined} refreshing={busy} done={done}
        error={reasonCode?toAgendaError(reasonCode):undefined} onOpen={openList}
        onOpenMeeting={id=>openEditor('consultations',id)} onOpenSlot={id=>openEditor('slots',id)}
        onNewSlot={()=>openEditor('slots')}/>:
      <SafeAreaView edges={['top','left','right']} style={styles.page}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.brand}>Amani Pro</Text>
      <Text style={styles.text}>Préversion · Utilisez uniquement un compte de test.</Text>
      <View style={styles.section}>
        <Text style={styles.title}>{state.identity.role==='VOLUNTEER'?'Référent spirituel':'Professionnel'}</Text>
        {section==='profile'?button('Retour au dossier',()=>navigate('application')):button('Retour à mon espace',()=>select('space'))}

        {panel==='pricing'&&button('Recharger les tarifs',()=>void perform(session.refresh))}

      </View>
      {!!(notice||busy)&&<Text accessibilityLiveRegion="polite" style={styles.text}>{busy?'Vérification en cours…':notice}</Text>}
    </ScrollView></SafeAreaView>}
    </Workspace>}</CallCover.Provider></ThemeProvider></SafeAreaProvider>;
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

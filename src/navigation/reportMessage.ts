import {Alert,AppState} from 'react-native';
import type {ReportReason} from '../api/proApi';
import {session} from './proRuntime';

export function requestReport(channel:string,message:string){
  const initial=session.snapshot();
  if(initial.step!=='verified'||!initial.approved)return;
  const owner=initial.identity;
  function active(){
    const current=session.snapshot();
    return AppState.currentState==='active'&&current.step==='verified'&&current.approved&&current.identity===owner;
  }
  async function send(reason:ReportReason){
    if(!active())return;
    try{
      await session.reportMessage(channel,message,reason);
      if(active())Alert.alert('Signalement reçu','L’équipe de modération pourra examiner ce message.');
    }catch(error){
      if(!active())return;
      const code=error instanceof Error?error.message:'';
      if(code==='report-sent')Alert.alert('Message déjà signalé');
      else if(code==='report-unknown')Alert.alert('Envoi non confirmé','Pour éviter un doublon, aucun nouvel envoi ne sera tenté pendant cette session.');
      else Alert.alert('Signalement indisponible','Actualisez la conversation et vérifiez votre accès.');
    }
  }
  function confirm(reason:ReportReason){
    if(!active())return;
    Alert.alert('Envoyer ce signalement ?',reason+'. L’équipe de modération pourra consulter le message concerné.',[
      {text:'Annuler',style:'cancel'},{text:'Envoyer',onPress:()=>void send(reason)}
    ]);
  }
  if(active())Alert.alert('Signaler ce message','Choisissez le motif.',[
    {text:'Annuler',style:'cancel'},
    {text:'Harcèlement ou menace',onPress:()=>confirm('Harcèlement ou menace')},
    {text:'Contenu inapproprié',onPress:()=>confirm('Contenu inapproprié')}
  ]);
}

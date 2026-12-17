import {useEffect,useRef,useState} from 'react';
import {Alert,AppState,BackHandler,Button,ScrollView,Text} from 'react-native';
import {RTCView} from 'react-native-webrtc';
import {createPeer,type Kind,type Ring,type Calls} from '../services/nativePeer';

export type Room={id:number;user:number;peer:number;media:'audio'|'video';api:Calls};
export function AppointmentRoom({room,leave}:{room:Room;leave:()=>void}){
  const {api,user,peer,media,id}=room;
  const active=useRef(true);
  const busy=useRef(false);
  const connection=useRef<ReturnType<typeof createPeer>|null>(null);
  const [ring,setRing]=useState<Ring>();
  const [phase,show]=useState('ready');
  const [remote,display]=useState('');
  const [local,set]=useState<{audio:boolean;video?:string}>({audio:false});
  const [notice,warn]=useState('');
  const foreground=()=>active.current&&AppState.currentState==='active';
  function stop(){
    active.current=false;
    connection.current?.stop();
    connection.current=null;
  }
  function exit(){stop();leave();}
  useEffect(()=>{
    active.current=true;
    const sub=AppState.addEventListener('change',value=>{if(value!=='active')stop();});
    const back=BackHandler.addEventListener('hardwareBackPress',()=>{exit();return true;});
    return ()=>{sub.remove();back.remove();stop();};
  },[]);
  async function join(){
    if(!foreground()||busy.current||connection.current)return;
    busy.current=true;show('connecting');
    try{
      const incoming=(await api.incoming()).find(call=>call.receiver===user&&call.caller===peer&&
        call.consultationId===id&&call.media===media&&call.status==='pending');
      if(!foreground())return;
      const call=incoming?await api.action(incoming.id,'accept'):await api.start(peer,media,id);
      if(!foreground())return;
      if(call.consultationId!==id||call.media!==media||call.caller!==(incoming?peer:user)||
        call.receiver!==(incoming?user:peer)||!['active','pending'].includes(call.status))throw Error();
      setRing(call);
      const engine=createPeer(api,media==='video',{
        state:value=>{
          if(!foreground())return;
          if(value==='ended'){stop();show('ended');return;}
          if(value==='paused')set({audio:false});
          show(value);
        },
        remote:url=>{if(foreground())display(url);},
        failed:()=>{stop();show('failed');}
      });
      connection.current=engine;
      await engine.start(call,!incoming,peer);
    }catch{stop();show('failed');}
    finally{busy.current=false;}
  }
  async function toggle(kind:Kind){
    const engine=connection.current;
    if(!foreground()||!engine||busy.current||phase!=='connected')return;
    busy.current=true;
    try{await engine.toggle(kind);if(foreground())set(engine.media());}
    catch{warn('Vérifiez les autorisations du micro et de la caméra.');}
    finally{busy.current=false;}
  }
  async function finish(){
    if(!ring||busy.current||!foreground())return;
    busy.current=true;
    connection.current?.stop();
    show('closing');
    try{
      const ended=await api.action(ring.id,'end');
      if(ended.status!=='completed')throw Error();
      if(foreground())show('ended');
    }catch{if(foreground())show('unknown');}
    finally{busy.current=false;stop();}
  }
  const labels:Record<string,string>={ready:'Micro et caméra coupés',connecting:'Connexion en cours…',
    connected:'En ligne',answered:'Appel accepté',ended:'Appel terminé',closing:'Clôture en cours…',
    paused:'Connexion interrompue',failed:'Connexion impossible. Vérifiez le rendez-vous avant de rappeler.',
    unknown:'Clôture non confirmée. Vérifiez le rendez-vous.'};
  return <ScrollView contentContainerStyle={{gap:16,padding:20}}>
    <Text accessibilityRole="header">Téléconsultation {media==='video'?'vidéo':'audio'}</Text>
    <Text accessibilityLiveRegion="polite">{labels[phase]??'Connexion en cours…'}</Text>
    {phase==='ready'&&<Button title="Rejoindre ou appeler" onPress={()=>void join()}/>}
    {phase==='connected'&&<>
      {!!remote&&<RTCView streamURL={remote} objectFit="contain" style={{height:260}}/>}
      {!!local.video&&<RTCView streamURL={local.video} mirror style={{height:120}}/>}
      <Button title={local.audio?'Couper le micro':'Activer le micro'} onPress={()=>void toggle('audio')}/>
      {media==='video'&&<Button title={local.video?'Couper la caméra':'Activer la caméra'} onPress={()=>void toggle('video')}/>}
    </>}
    {phase==='paused'&&ring&&<Button title="Reprendre avec le micro et la caméra coupés" onPress={async()=>{
      const result=await connection.current?.rejoin(ring,foreground);
      if(result==='closed'){stop();show('ended');}
      if(result==='offline')warn('Connexion indisponible.');
    }}/>}
    {!!notice&&<Text>{notice}</Text>}
    <Button title="Quitter sur ce téléphone" onPress={exit}/>
    {phase==='connected'&&<Button title="Clôturer la consultation" onPress={()=>Alert.alert('Clôturer la consultation ?',
      'Cette action termine aussi l’appel pour votre interlocuteur.',[
        {text:'Retour',style:'cancel'},{text:'Clôturer',style:'destructive',onPress:()=>void finish()}])}/>}
  </ScrollView>;
}

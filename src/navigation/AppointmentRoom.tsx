import {useEffect,useRef,useState} from 'react';
import {AppState,Linking} from 'react-native';
import {RTCView} from 'react-native-webrtc';
import {createPeer,type Kind,type Ring,type Calls} from '../services/nativePeer';
import {CallRoomScreen,nextPhase,type RoomPhase,type RoomProblem} from '../screens/calls';

export type Room={id:number;user:number;peer:number;media:'audio'|'video';api:Calls;accepted?:string;label?:string};
export function AppointmentRoom({room,leave}:{room:Room;leave:()=>void}){
  const {api,user,peer,media,id}=room;
  const active=useRef(true);
  const busy=useRef(false);
  const connection=useRef<ReturnType<typeof createPeer>|null>(null);
  const ring=useRef<Ring|undefined>(undefined);
  const [phase,show]=useState<RoomPhase>('ready');
  const [remote,display]=useState('');
  const [local,set]=useState<{audio:boolean;video?:string}>({audio:false});
  const [problem,warn]=useState<RoomProblem>();
  const [switching,switchDevice]=useState<Kind>();
  const [rejoining,resuming]=useState(false);
  const foreground=()=>active.current&&AppState.currentState==='active';
  function release(){
    const current=connection.current;
    connection.current=null;
    current?.stop();
  }
  function stop(){
    active.current=false;
    release();
  }
  function settle(value:'failed'|'ended'){
    release();set({audio:false});display('');
    show(previous=>nextPhase(previous,value));
  }
  function withdraw(call?:Ring){
    if(call?.caller===user&&call.status==='pending')void api.withdraw(call.id).catch(()=>warn('offline'));
  }
  function exit(){
    if(!foreground()||phase==='closing')return;
    stop();
    if(phase==='calling'||phase==='failed')withdraw(ring.current);
    leave();
  }
  useEffect(()=>{
    active.current=true;
    const sub=AppState.addEventListener('change',value=>{if(value!=='active')stop();});
    return ()=>{sub.remove();stop();};
  },[]);
  // The incoming screen already sent the only acceptance. Never dial on this path.
  useEffect(()=>{
    if(!room.accepted)return;
    const timer=setTimeout(()=>void join(),0);
    return ()=>clearTimeout(timer);
  },[]);
  async function join(){
    if(!foreground()||busy.current||connection.current||phase!=='ready')return;
    busy.current=true;show('calling');
    try{
      const incoming=room.accepted?await api.detail(room.accepted):(await api.incoming()).find(call=>call.receiver===user&&call.caller===peer&&
        call.consultationId===id&&call.media===media&&call.status==='pending');
      if(!foreground())return;
      if(room.accepted&&(!incoming||incoming.id!==room.accepted||incoming.status!=='active'))throw Error();
      const call=incoming?(room.accepted?incoming:await api.action(incoming.id,'accept')):await api.start(peer,media,id);
      if(call.consultationId!==id||call.media!==media||call.caller!==(incoming?peer:user)||
        call.receiver!==(incoming?user:peer)||!['active','pending'].includes(call.status))throw Error();
      if(!foreground()){withdraw(call);return;}
      ring.current=call;
      const engine:ReturnType<typeof createPeer>=createPeer(api,media==='video',{
        state:value=>{
          if(!foreground()||connection.current!==engine)return;
          if(value==='ended'||value==='failed'){settle(value);return;}
          if(value==='paused')set({audio:false});
          show(previous=>nextPhase(previous,value));
        },
        remote:url=>{if(foreground()&&connection.current===engine)display(url);},
        failed:()=>{if(foreground()&&connection.current===engine)settle('failed');}
      });
      connection.current=engine;
      await engine.start(call,!incoming,peer);
    }catch{if(foreground())settle('failed');}
    finally{busy.current=false;}
  }
  async function toggle(kind:Kind){
    const engine=connection.current;
    if(!foreground()||!engine||busy.current||!['connected','unstable'].includes(phase))return;
    busy.current=true;switchDevice(kind);warn(undefined);
    try{await engine.toggle(kind);}
    catch{warn('permission');}
    finally{
      if(foreground()&&connection.current===engine)set(engine.media());
      busy.current=false;switchDevice(undefined);
    }
  }
  async function rejoin(){
    const engine=connection.current;
    if(!foreground()||!engine||busy.current||!ring.current||phase!=='paused')return;
    busy.current=true;resuming(true);warn(undefined);
    try{
      const result=await engine.rejoin(ring.current,foreground);
      if(!foreground()||connection.current!==engine)return;
      if(result==='closed')settle('ended');
      if(result==='offline')warn('offline');
    }catch{warn('offline');}
    finally{busy.current=false;resuming(false);}
  }
  async function finish(){
    const call=ring.current;
    if(!call||busy.current||!foreground()||!connection.current||!['connected','unstable'].includes(phase))return;
    busy.current=true;
    release();set({audio:false});display('');show('closing');
    try{
      const ended=await api.action(call.id,'end');
      if(ended.status!=='completed'||ended.consultationId!==id)throw Error();
      if(foreground())show('finished');
    }catch{if(foreground())show('unknown');}
    finally{busy.current=false;}
  }
  return <CallRoomScreen phase={phase} media={media} name={room.label} problem={problem}
    local={{audio:local.audio,video:!!local.video}} switching={switching} rejoining={rejoining}
    remoteView={remote?<RTCView streamURL={remote} objectFit="contain" style={{flex:1}}/>:undefined}
    localView={local.video?<RTCView streamURL={local.video} mirror objectFit="cover" style={{flex:1}}/>:undefined}
    onJoin={()=>void join()} onToggle={kind=>void toggle(kind)} onRejoin={()=>void rejoin()}
    onLeave={exit} onFinish={()=>void finish()}
    onOpenSettings={()=>void Linking.openSettings().catch(()=>warn('permission'))}/>;
}

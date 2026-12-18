import {turnLease} from './turnLease';
import {callResume,lostAccess,sameCall} from './callResume';
import {callRecovery} from './callRecovery';
import {captureGuard} from './captureGuard';
import {MediaStream,RTCPeerConnection,mediaDevices,type RTCRtpSender} from 'react-native-webrtc';
import {signalQueue} from './signalQueue';
import type {createCalls} from './calls';

export type Calls=ReturnType<typeof createCalls>;
export type Ring=Awaited<ReturnType<Calls['detail']>>;
export type Kind='audio'|'video';
export function createPeer(api:Calls,video:boolean,events:{
  state:(state:string)=>void;remote:(url:string)=>void;failed:()=>void;
},ringing?:()=>number){
  const stun=()=>({urls:['stun:stun.l.google.com:19302']});
  const pc=new RTCPeerConnection({iceServers:[stun()]});
  const relay=process.env.EXPO_PUBLIC_AMANI_TURN==='1'
    ?turnLease(api.relay,server=>pc.setConfiguration({iceServers:[stun(),server]}))
    :undefined;
  const stream=new MediaStream();
  const sources:Partial<Record<Kind,MediaStream>>={};
  const senders:Partial<Record<Kind,RTCRtpSender>>={};
  const kinds:Kind[]=video?['audio','video']:['audio'];
  const guard=captureGuard();
  let closed=false;
  let established=false;
  let generation=0;
  const resume=callResume(api.detail,()=>pc.connectionState==='connected',enabled=>{
    for(const receiver of pc.getReceivers()){
      if(receiver.track)receiver.track.enabled=enabled;
    }
  });
  function pause(){
    if(closed)return;
    silence();
    if(!established)return;
    generation++;
    relay?.cancel();
    resume.pause();
    events.state('paused');
  }
  function outage(){
    if(closed||resume.paused())return;
    if(established)pause();
    else events.failed();
  }
  let recovery=callRecovery(outage,ringing);
  async function rejoin(call:Ring,foreground:()=>boolean){
    const result=await resume.resume(call,foreground);
    if(result==='resumed'&&!closed&&!resume.paused()&&foreground()){
      recovery.stop();
      recovery=callRecovery(outage,ringing);
      recovery.state('connected');
      events.state('connected');
    }
    return result;
  }
  const controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>|undefined;
  function off(kind:Kind){
    const source=sources[kind];
    delete sources[kind];
    source?.getTracks().forEach(track=>{track.enabled=false;track.stop();});
    source?.release();
    void senders[kind]?.replaceTrack(null);
  }
  function silence(){
    guard.invalidate();
    kinds.forEach(off);
  }
  function stop(){
    if(closed)return;
    closed=true;
    relay?.cancel();
    resume.stop();
    recovery.stop();
    controller.abort();
    clearTimeout(timer);
    silence();
    pc.close();
    stream.release();
  }
  async function toggle(kind:Kind){
    if(closed||resume.paused()||!kinds.includes(kind))return;
    if(sources[kind]){off(kind);return;}
    try{
      await guard.acquire(kind,()=>mediaDevices.getUserMedia({
        audio:kind==='audio',video:kind==='video'?{facingMode:'user'}:false
      }),async source=>{
        sources[kind]=source;
        const track=source.getTracks()[0];
        if(!track)throw Error('no-track');
        const sender=senders[kind];
        if(sender){
          await sender.replaceTrack(track);
          if(sender.track!==track)throw Error('missing-sender');
        }
      });
    }catch(e){off(kind);throw e;}
  }
  async function start(call:Ring,caller:boolean,remote:number){
    if(closed)return;
    if(relay){
      try{await relay.update(call.id);}
      catch{stop();events.state('ended');return;}
      if(closed)return;
    }
    recovery.waitFor(call.status);
    const send=async(kind:'offer'|'answer'|'ice_candidate',value:Record<string,unknown>)=>{
      if(!closed)await api.sendSignal(call.id,kind,value);
    };
    pc.addEventListener('track',e=>{
      if(!closed&&resume.paused()&&e.track)e.track.enabled=false;
      if(!closed&&video&&e.track?.kind==='video'&&e.streams[0])events.remote(e.streams[0].toURL());
    });
    pc.addEventListener('connectionstatechange',()=>{
      if(closed)return;
      if(pc.connectionState==='connected')established=true;
      if(resume.paused()&&pc.connectionState!=='failed')return;
      recovery.state(pc.connectionState);
      events.state(pc.connectionState);
    });
    pc.addEventListener('icecandidate',e=>{
      if(e.candidate)void send('ice_candidate',{...e.candidate.toJSON()}).catch(outage);
    });
    async function local(type:'offer'|'answer'){
      const desc=type==='offer'?await pc.createOffer():await pc.createAnswer();
      if(closed)return;
      await pc.setLocalDescription(desc);
      await send(type,{type,sdp:desc.sdp});
    }
    if(caller){
      for(const kind of kinds){
        const track=sources[kind]?.getTracks()[0];
        senders[kind]=pc.addTransceiver(track??kind,{direction:'sendrecv',streams:[stream]}).sender;
      }
      await local('offer');
    }
    const apply=signalQueue(remote,caller,{
      candidate:data=>pc.addIceCandidate(data),
      async describe(type,sdp){
        await pc.setRemoteDescription({type,sdp});
        if(type==='offer'){
          for(const kind of kinds){
            const channel=pc.getTransceivers().find(t=>t.receiver.track?.kind===kind);
            if(!channel)continue;
            channel.direction='sendrecv';
            senders[kind]=channel.sender;
            await channel.sender.replaceTrack(sources[kind]?.getTracks()[0]??null);
          }
          await local('answer');
        }
      }
    });
    let failures=0;
    let answered=call.status==='active';
    function endSession(){
      stop();
      events.state('ended');
    }
    async function poll(){
      if(closed)return;
      const version=generation;
      try{
        if(resume.paused()){
          failures=0;
          timer=setTimeout(poll,3500);
          return;
        }
        const current=await api.detail(call.id,controller.signal);
        if(closed)return;
        if(version!==generation){
          failures=0;
          timer=setTimeout(poll,3500);
          return;
        }
        if(!sameCall(call,current)||!['pending','active'].includes(current.status)||(answered&&current.status!=='active')){
          endSession();return;
        }
        if(relay){
          await relay.update(call.id);
          if(closed)return;
          if(version!==generation){timer=setTimeout(poll,3500);return;}
        }
        if(current.status==='active')answered=true;
        recovery.waitFor(current.status);
        if(current.status==='active')events.state('answered');
        if(current.status==='active'&&pc.connectionState!=='connected'){
          const rows=await api.signals(call.id,controller.signal);
          if(!closed&&version===generation)await apply(rows);
        }
        failures=0;
      }catch(error){
        if(!closed&&version===generation&&lostAccess(error)){endSession();return;}
        if(!closed&&version===generation&&++failures>=4){failures=0;outage();}
      }
      if(!closed)timer=setTimeout(poll,pc.connectionState==='connected'?3500:1300);
    }
    void poll();
  }
  return {start,stop,toggle,silence,pause,rejoin,media:()=>({audio:!!sources.audio,video:sources.video?.toURL()})};
}

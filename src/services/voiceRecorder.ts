import type {SelectedFile} from './messaging';

export type VoiceFile = SelectedFile & {durationMs:number};
export type VoiceState =
  | {phase:'idle'|'permission'|'recording'|'finishing'}
  | {phase:'ready'|'sending';clip:VoiceFile}
  | {phase:'error';reason:'permission'|'capture'};

export interface VoiceDevice {
  monitor(id:string,command:string,seekMs:number):Promise<{elapsed:number;level:number;playing:boolean}>;
  begin(id:string):Promise<void>;
  finish(id:string):Promise<{uri:string;size:number;durationMs:number}>;
  discard(id:string):Promise<void>;
}

export const voiceLimitMs=300_000;
let sequence=0;

export function createVoiceRecorder(
  device:VoiceDevice,
  permission:()=>Promise<boolean>,
  contentUri:(path:string)=>Promise<string>,
  notify:(state:VoiceState)=>void,
){
  let abandoned=false;
  let current:string|undefined;
  let state:VoiceState={phase:'idle'};
  let timer:ReturnType<typeof setTimeout>|undefined;
  function update(next:VoiceState){
    state=next;
    notify(next);
  }
  async function release(id:string){
    try{await device.discard(id);}catch{/* Native cleanup also runs on destruction and next recording. */}
  }
  async function end(id:string,next:VoiceState){
    if(current!==id)return;
    clearTimeout(timer);
    current=undefined;
    update(next);
    await release(id);
  }
  async function start(){
    if(current)return;
    const id=String(++sequence);
    abandoned=false;
    current=id;
    update({phase:'permission'});
    try{
      const allowed=await permission();
      if(current!==id)return;
      if(!allowed)return end(id,{phase:'error',reason:'permission'});
      await device.begin(id);
      if(current!==id)return release(id);
      update({phase:'recording'});
      timer=setTimeout(()=>{if(current===id)void finish();},voiceLimitMs);
    }catch{await end(id,{phase:'error',reason:'capture'});}
  }
  async function finish(){
    const id=current;
    if(!id||state.phase!=='recording')return;
    clearTimeout(timer);
    update({phase:'finishing'});
    try{
      const file=await device.finish(id);
      if(current!==id)return;
      if(!Number.isSafeInteger(file.size)||file.size<1||file.size>10*1024*1024||
        !Number.isFinite(file.durationMs)||file.durationMs<=0)throw Error();
      const uri=await contentUri(file.uri);
      if(!uri.startsWith('content://'))throw Error();
      if(current===id)update({phase:'ready',clip:{uri,size:file.size,durationMs:file.durationMs,type:'audio/mp4'}});
    }catch{await end(id,{phase:'error',reason:'capture'});}
  }
  async function monitor(command:'sample'|'toggle'|'seek'|'stop',seekMs=0){
    const id=current;
    if(!id || (state.phase!=='recording' && state.phase!=='ready'))return;
    const phase=state.phase;
    try{
      const reading=await device.monitor(id,command,seekMs);
      if(id===current && phase===state.phase)return reading;
    }catch{
      if(id!==current||phase!==state.phase)return;
      if(phase==='recording')await end(id,{phase:'error',reason:'capture'});
      else throw Error('preview-unavailable');
    }
  }
  async function sendConfirmed(send:(clip:SelectedFile)=>Promise<boolean>){
    const id=current;
    if(!id||state.phase!=='ready')return false;
    const clip=state.clip;
    const {uri,type,size}=clip;
    update({phase:'sending',clip});
    let sent=false;
    try{
      await device.monitor(id,'stop',0);
      if(current===id&&!abandoned)sent=await send({uri,type,size});
    }catch{/* No automatic replay. */}
    if(!sent&&!abandoned&&current===id)update({phase:'ready',clip});
    else await end(id,{phase:'idle'});
    return sent;
  }
  // The app or the conversation is covered: free the microphone, keep what was said.
  async function hold(){
    if(state.phase==='recording')await finish();
    else if(state.phase==='ready')await monitor('stop').catch(()=>undefined);
  }
  async function cancel(){
    if(state.phase==='sending'){abandoned=true;return;}
    if(current)await end(current,{phase:'idle'});
    else if(state.phase==='error')update({phase:'idle'});
  }
  return {start,finish,hold,cancel,sendConfirmed,monitor};
}

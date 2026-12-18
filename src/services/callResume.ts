import type {createCalls} from './calls';

type Calls=ReturnType<typeof createCalls>;
type Call=Awaited<ReturnType<Calls['detail']>>;
type Result='resumed'|'closed'|'offline'|'cancelled';

export function sameCall(call:Call,current:Call){
  return current.id===call.id&&current.media===call.media&&!!call.caller&&!!call.receiver&&
    current.caller===call.caller&&current.receiver===call.receiver&&current.consultationId===call.consultationId;
}

export function lostAccess(error:unknown){
  return error instanceof Error&&['call-closed','invalid-call','invalid-call-id','denied'].includes(error.message);
}

export function callResume(detail:Calls['detail'],connected:()=>boolean,listen:(enabled:boolean)=>void){
  let paused=false;
  let stopped=false;
  let request:AbortController|undefined;
  function cancel(){
    request?.abort();
    request=undefined;
  }
  function pause(){
    if(stopped)return;
    cancel();
    paused=true;
    listen(false);
  }
  function stop(){
    stopped=true;
    cancel();
  }
  async function resume(call:Call,foreground:()=>boolean):Promise<Result>{
    if(stopped||!paused||request||!foreground())return 'cancelled';
    const c=new AbortController();
    request=c;
    try{
      const current=await detail(call.id,c.signal);
      if(c.signal.aborted||!foreground())return 'cancelled';
      if(current.status!=='active'||!sameCall(call,current)){
        stop();
        return 'closed';
      }
      if(!connected())return 'offline';
      listen(true);
      paused=false;
      return 'resumed';
    }catch(error){
      if(c.signal.aborted||!foreground())return 'cancelled';
      if(lostAccess(error)){stop();return 'closed';}
      return 'offline';
    }finally{if(request===c)request=undefined;}
  }
  return {pause,resume,stop,paused:()=>paused};
}

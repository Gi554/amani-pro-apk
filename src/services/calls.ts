type Reply = {status:number; data:unknown};
type Get = (path:string, signal?:AbortSignal) => Promise<Reply>;
type Post = (path:string,body:unknown)=>Promise<Reply>;
function rows({status,data}:Reply):unknown[] {
  const list=Array.isArray(data)?data:(data as {results?:unknown}|null)?.results;
  if(status!==200 || !Array.isArray(list)) throw new Error('list-unavailable');
  return list;
}
const root='/api/calls/';
type Media = 'audio'|'video';
type Signal = 'offer'|'answer'|'ice_candidate';
function uuid(value:unknown){
  if(typeof value!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)){
    throw new Error('invalid-call-id');
  }
  return value;
}
function call(value:unknown,expected?:string){
  const row=value as Record<string,unknown>|null;
  const id=uuid(row?.id);
  if(!row || (expected && id!==expected) || typeof row.status!=='string' ||
      (row.call_type!=='audio'&&row.call_type!=='video')) throw new Error('invalid-call');
  return {id,status:row.status,media:row.call_type as Media,
    caller:typeof row.caller==='number'?row.caller:null,receiver:typeof row.receiver==='number'?row.receiver:null,
    name:typeof row.caller_display_name==='string'&&!row.caller_display_name.includes('@')?row.caller_display_name:'Votre interlocuteur',
    consultationId:typeof row.consultation==='number'?row.consultation:null};
}
function signal(value:unknown,id:string){
  const row=value as Record<string,unknown>|null;
  if(!row||row.call!==id||!row.data||typeof row.data!=='object'||
    (row.signal_type!=='offer'&&row.signal_type!=='answer'&&row.signal_type!=='ice_candidate')){
    throw new Error('invalid-signal');
  }
  return {id:uuid(row.id),sender:row.sender,kind:row.signal_type,data:row.data};
}
/** Control plane only. Audio/video capture must be explicitly enabled by the UI. */
export function createCalls(get:Get,post:Post,cancel?:(id:string)=>Promise<void>,withdrawPending=cancel){
  let dialing=false;
  /** Declined or ended here. The server may still list them until it has recorded it. */
  const closed=new Set<string>();
  async function start(receiver:number,media:Media,consultation?:number){
    if(!Number.isSafeInteger(receiver)||receiver<1||!['audio','video'].includes(media)||
        (consultation!==undefined&&(!Number.isSafeInteger(consultation)||consultation<1))){
      throw new Error('invalid-destination');
    }
    if(dialing) throw new Error('call-in-progress');
    dialing=true;
    try {
      const dial=()=>post(root+'initiate_call/',{receiver_id:receiver,call_type:media,
        call_context:consultation?'appointment':'spontaneous',is_anonymous:true,
        ...(consultation?{consultation_id:consultation}:{})});
      let reply=await dial();
      // Refused, so nothing was created: our own earlier call may still be ringing.
      if(reply.status===400&&consultation&&cancel){
        const old=rows(await get(root+'outgoing/')).map(item=>call(item)).find(item=>item.status==='pending'&&
          item.receiver===receiver&&item.consultationId===consultation);
        if(old){
          await cancel(old.id).catch(()=>{/* The server decides on the next attempt. */});
          reply=await dial();
        }
      }
      if(reply.status!==201) throw new Error('call-not-started');
      return call(reply.data);
    }finally{dialing=false;}
  }
  async function incoming(abort?:AbortSignal){
    return rows(await get(root+'incoming/',abort)).map(item=>call(item)).filter(item=>!closed.has(item.id));
  }
  async function action(id:string,kind:'accept'|'reject'|'end'){
    if(!['accept','reject','end'].includes(kind)) throw new Error('invalid-action');
    const path=root+kind+'_call/'+uuid(id)+'/';
    if(kind!=='accept')closed.add(id);
    try{
      const reply=await post(path,{});
      if(reply.status!==200) throw new Error('call-action-failed');
      return call(reply.data,id);
    }catch(e){
      // Not confirmed: a call that still rings must be offered again.
      closed.delete(id);
      throw e;
    }
  }
  async function signals(id:string,abort?:AbortSignal){
    return rows(await get(root+uuid(id)+'/signals/',abort)).map(item=>signal(item,id));
  }
  async function sendSignal(id:string,kind:Signal,data:Record<string,unknown>){
    if(!['offer','answer','ice_candidate'].includes(kind)||!data||!Object.keys(data).length){
      throw new Error('invalid-signal');
    }
    const reply=await post(root+uuid(id)+'/add_signal/',{signal_type:kind,data});
    if(reply.status!==201) throw new Error('signal-not-sent');
    return signal(reply.data,id);
  }
  async function detail(id:string,abort?:AbortSignal){
    const reply=await get(root+'call_detail/'+uuid(id)+'/',abort);
    if([401,403,404,410].includes(reply.status))throw Error('call-closed');
    if(reply.status!==200)throw Error('call-unavailable');
    return call(reply.data,id);
  }
  /** Stops our own unanswered call. One that was just accepted is left alone. */
  async function withdraw(id:string){
    if(withdrawPending&&(await detail(id)).status==='pending')await withdrawPending(id);
  }
  function relay(id:string,signal:AbortSignal){
    return get(root+'turn-credentials/'+uuid(id)+'/',signal);
  }
  return {detail,withdraw,start,incoming,action,signals,sendSignal,relay};
}

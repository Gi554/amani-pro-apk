type Reply={status:number;data:unknown};
type FetchRelay=(id:string,signal:AbortSignal)=>Promise<Reply>;
type Relay={urls:string[];username:string;credential:string};

function validUrl(value:unknown):value is string{
  if(typeof value!=='string'||value.length>300)return false;
  const match=/^(turns?):([a-z0-9.-]+):([1-9]\d{0,4})(?:\?transport=(udp|tcp))?$/.exec(value);
  if(!match?.[2]||match[0]!==value||Number(match[3])>65535||match[1]==='turns'&&match[4]==='udp')return false;
  return match[2].length<=253&&match[2].split('.').every(label=>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
}
function token(value:unknown):value is string{
  return typeof value==='string'&&value.length>0&&value.length<=512&&!/[^\x21-\x7e]/.test(value);
}
function decode(reply:Reply,id:string){
  const row=reply.data as Record<string,unknown>|null;
  if(reply.status!==200||!row||row.call_id!==id)return;
  const {urls,username,credential,ttl_seconds:ttl}=row;
  if(typeof ttl!=='number'||!Number.isInteger(ttl)||ttl<120||ttl>86400||
    !Array.isArray(urls)||!urls.length||urls.length>8||!urls.every(validUrl)||
    !token(username)||!token(credential))return;
  return {server:{urls:[...urls],username,credential},ttl};
}

// One instance per peer. Use the existing foreground call poll for renewals.
export function turnLease(fetchRelay:FetchRelay,install:(server:Relay)=>void,now=Date.now){
  let due=0;
  let pending:AbortController|undefined;
  function cancel(){pending?.abort();pending=undefined;}
  async function update(id:string){
    const start=now();
    if(pending||start<due)return;
    const request=new AbortController();
    pending=request;
    let timer:ReturnType<typeof setTimeout>|undefined;
    try{
      const timeout=new Promise<undefined>(resolve=>{
        request.signal.addEventListener('abort',()=>resolve(undefined),{once:true});
        timer=setTimeout(()=>request.abort(),3500);
      });
      const reply=await Promise.race([fetchRelay(id,request.signal),timeout]);
      if(request.signal.aborted||!reply)return;
      if([401,403,404,410].includes(reply.status))throw Error('call-closed');
      const lease=decode(reply,id);
      if(!lease)return;
      install(lease.server);
      due=start+lease.ttl*1000*0.8;
    }catch(error){
      if(!request.signal.aborted&&error instanceof Error&&
        ['denied','call-closed'].includes(error.message))throw Error('call-closed');
      // No transport error or credential is exposed to the UI.
    }finally{
      clearTimeout(timer);
      if(pending===request){
        pending=undefined;
        if(due<=start)due=now()+30000;
      }
    }
  }
  return {update,cancel};
}

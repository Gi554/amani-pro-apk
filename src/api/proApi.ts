const origin = 'https://api-test.amanibj.com';
type Payload = Record<string, unknown>;
export type Reply = {status: number; data: Payload};

export type AgendaKind='slots'|'consultations';
type Entry={id:number;start:number|null;end:number|null;status:string;mode:string};
export type Agenda={kind:AgendaKind;page:number;next:boolean;entries:Entry[];partial:boolean};
const slotLabels=new Map([['AVAILABLE','Libre'],['BOOKED','Réservé'],['CANCELLED','Annulé']]);
const appointmentLabels=new Map([['REQUESTED','Demandé'],['SCHEDULED','Planifié'],['CONFIRMED','Confirmé'],
  ['IN_PROGRESS','En cours'],['COMPLETED','Terminé'],['CANCELLED','Annulé'],['NO_SHOW','Absence']]);
const modes=new Map([['CHAT','Messages'],['AUDIO','Audio'],['VIDEO','Vidéo']]);
function instant(value:unknown){
  if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value))return null;
  const time=Date.parse(value);
  return Number.isFinite(time)?time:null;
}
function parseAgenda(data:Payload,kind:AgendaKind,page:number,owner:number):Agenda{
  if(!Array.isArray(data.results))throw Error('unavailable');
  const slots=kind==='slots';
  const entries:Entry[]=[];
  const seen=new Set<number>();
  let partial=false;
  for(const row of data.results){
    const professional=slots?row?.professional:row?.connection_detail?.professional_id;
    if(!Number.isSafeInteger(row?.id)||row.id<=0||professional!==owner||seen.has(row.id)){
      partial=true;
      continue;
    }
    const start=instant(slots?row.starts_at:row.scheduled_for);
    const end=slots?instant(row.ends_at):null;
    const status=(slots?slotLabels:appointmentLabels).get(row.status);
    const mode=slots?'':modes.get(row.mode);
    if(!status||mode===undefined||start===null||(slots&&(end===null||end<=start)))partial=true;
    if(slots&&(start===null||end===null||end<=start))continue;
    seen.add(row.id);
    entries.push({id:row.id,start,end,status:status??'Statut inconnu',mode:mode??'Mode inconnu'});
  }
  entries.sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));
  return {kind,page,entries,partial,next:typeof data.next==='string'&&data.next.length>0};
}

export function createProApi(send: typeof fetch = fetch, timeout = 15000) {
  async function request(path: string, signal: AbortSignal, body?: Payload|FormData, access?: string, method?: 'PATCH'): Promise<Reply> {
    if (!path.startsWith('/api/') || path.includes('\\') || new URL(path, origin).origin !== origin ||
        !new URL(path, origin).pathname.startsWith('/api/')) throw Error('invalid-path');
    if (signal.aborted) throw Error('cancelled');
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel);
    const multipart=body instanceof FormData;
    const timer = setTimeout(cancel, multipart?Math.max(timeout,90000):timeout);
    try {
      const headers: Record<string,string> = {Accept:'application/json'};
      if (body&&!multipart) headers['Content-Type']='application/json';
      if (access) headers.Authorization='Bearer '+access;
      const response = await send(origin+path, {
        method: method??(body ? 'POST' : 'GET'), headers, signal:controller.signal,
        body: multipart ? body : body ? JSON.stringify(body) : undefined, credentials:'omit', redirect:'error'
      });
      const text = await response.text();
      if (controller.signal.aborted) throw Error();
      let data: Payload = {};
      try {
        const value: unknown = JSON.parse(text);
        if (Array.isArray(value)&&/^\/api\/(availability-slots|consultations)\//.test(path))data={results:value,next:null};
        if (value && typeof value==='object' && !Array.isArray(value)) data=value as Payload;
      } catch { /* Keep the HTTP status. The caller validates mandatory fields. */ }
      return {status: response.status, data};
    } catch {
      throw Error(signal.aborted ? 'cancelled' : controller.signal.aborted ? 'timeout' : 'offline');
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  }
  return {
    async agenda(access:string,kind:AgendaKind,page:number,owner:number,s:AbortSignal){
      if(!Number.isSafeInteger(page)||page<1||!['slots','consultations'].includes(kind))throw Error('unavailable');
      const path=kind==='slots'?'/api/availability-slots/':'/api/consultations/';
      // Only request numbered pages from the known endpoint. Never follow a response URL.
      const {status,data}=await request(path+'?page='+page,s,undefined,access);
      return {status,agenda:status===200?parseAgenda(data,kind,page,owner):undefined};
    },
    editProfile: (access:string,body:Payload,s:AbortSignal) =>
      request('/api/pro/profile/',s,body,access,'PATCH'),
    addDocument: (access:string,body:FormData,s:AbortSignal) =>
      request('/api/pro/certifications/',s,body,access),
    register: (role:'PROFESSIONAL'|'VOLUNTEER',body:FormData,s:AbortSignal) =>
      request(role==='VOLUNTEER'?'/api/volunteer/register/':'/api/pro/register/',s,body),
    forgot: (email:string,s:AbortSignal) => request('/api/forgot-password/',s,{email}),
    reset: (email:string,code:string,newPassword:string,s:AbortSignal) =>
      request('/api/reset-password/',s,{email,code,new_password:newPassword}),
    login: (email:string,password:string,s:AbortSignal) =>
      request('/api/pro/login/',s,{email,password}),
    verify: (email:string,purpose:string,code:string,s:AbortSignal) =>
      request('/api/verify-otp/',s,{email,purpose,code}),
    resendActivation: (email:string,s:AbortSignal) =>
      request('/api/resend-otp/',s,{email,purpose:'ACCOUNT_VERIFICATION'}),
    profile: (access:string,s:AbortSignal) => request('/api/pro/profile/',s,undefined,access),
    renew: (refresh:string,s:AbortSignal) => request('/api/pro/token/refresh/',s,{refresh})
  };
}

import type {WithdrawalRequest,Withdrawals,Withdrawal} from '../screens/finance/withdrawalRules';
import deployment from '../../deployment.cjs';
const origin = deployment.apiOrigin;
// Enable only after the storage access checks in the release checklist pass.
export const resourceUploadsEnabled=deployment.uploads;
export const payoutTestEnabled=deployment.testOnly&&deployment.testPayouts;
import type {HistoryPage,HistoryEntry,HistoryFilter} from '../screens/history/historyRules';
import type {MonthActivity,YearActivity} from '../screens/activity/activityRules';
type Payload = Record<string, unknown>;
export type Reply = {status: number; data: Payload};

export type Upload={kind:'AUDIO'|'IMAGE'|'VIDEO'|'FILE';part:{uri:string;type:string;name:string}};
export type Thread={label?:string;id:string;peer:number;unread:number|null};
export type Inbox={threads:Thread[];page:number;more:boolean};
export type ReportReason='Harcèlement ou menace'|'Contenu inapproprié';
export type Chat={label:string;thread:Thread;messages:{id:string;mine:boolean;audio:boolean;attachment?:'IMAGE'|'FILE'|'VIDEO';body:string;time:number}[]};
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function privateThread(row:Payload,user:number):Thread|null{
  const people=row?.participants;
  if(row?.type!=='PRIVATE'||!uuid(row.id)||row.deleted_at||!Array.isArray(people)||people.length!==2||
    !people.some(person=>person?.id===user))return null;
  const peer=people.find(person=>person?.id!==user)?.id;
  if(!Number.isSafeInteger(peer)||peer<=0)return null;
  const unread=row.unread_count;
  return {id:row.id,peer,unread:typeof unread==='number'&&Number.isSafeInteger(unread)&&unread>=0?unread:null};
}
function checkChat(status:number,expected=200){
  if(status===401)throw Error('denied');
  if(status===403||status===404)throw Error('chat-access');
  if(status===429)throw Error('limited');
  if(status!==expected)throw Error(expected===201?'chat-check':'unavailable');
}
export type PendingAlert={id:number;time:number;escalated:boolean};
type AlertReceipt={id:number;result:'mine'|'other'|'unknown';patient?:number};
export type AlertDesk={items:PendingAlert[];receipt?:AlertReceipt;checkedAt:number};
export type MoneySummary={month:string;gross:string;commission:string;net:string;currency:string};
export type Wallet={available:string;pending:string;requested:string;withdrawn:string;total:string;currency:string};
const disputeStates=new Map([['OPEN','Ouverte'],['IN_PROGRESS','En cours'],['RESOLVED','Résolue'],['REJECTED','Rejetée']]);
const disputeReasons=new Map([['TRANSFER_NOT_RECEIVED','Virement non reçu'],['WRONG_AMOUNT','Montant incorrect'],
  ['DOUBLE_CHARGE','Double prélèvement'],['SESSION_NOT_HELD','Séance non réalisée'],
  ['CONNECTION_ISSUE','Problème de connexion'],['COMMISSION','Commission contestée'],['OTHER','Autre']]);
export type Disputes={page:number;more:boolean;partial:boolean;rows:{
  id:number;reference:string;time:number;reason:string;status:string;claimed:string|null;recovered:string|null;
}[]};
export type Claim={operation:number;reason:'WRONG_AMOUNT'|'DOUBLE_CHARGE'|'SESSION_NOT_HELD'|'CONNECTION_ISSUE'|'COMMISSION'|'OTHER';amount:string;description:string};
type Operation={id:number;time:number;status:string;gross:string;net:string|null;currency:string;purpose:string};
export type Earnings={summary:MoneySummary|null;wallet:Wallet|null;page:number;more:boolean;rows:Operation[]|null;partial:boolean};
function money(raw:unknown){
  if(typeof raw!=='string'&&typeof raw!=='number')return null;
  const value=String(raw);
  if(!/^\d{1,14}(\.\d{1,2})?$/.test(value)||Number(value)>Number.MAX_SAFE_INTEGER/100)return null;
  return value.replace(/\.00$/,'');
}
function currency(code:unknown):code is string{return typeof code==='string'&&/^[A-Z]{3}$/.test(code);}
function monthly(data:Payload):MoneySummary|null{
  const {month,currency:unit}=data;
  const gross=money(data.gross),net=money(data.net),commission=money(data.commission);
  if(typeof month!=='string'||!/^\d{4}-(0[1-9]|1[012])$/.test(month)||!currency(unit)||!gross||!commission||!net)return null;
  return {month,gross,net,commission,currency:unit};
}
function balance(data:Payload|undefined):Wallet|null{
  if(!data||!currency(data.currency))return null;
  const available=money(data.available),pending=money(data.pending),requested=money(data.payout_requested),
    withdrawn=money(data.withdrawn),total=money(data.total_earned);
  return available&&pending&&requested&&withdrawn&&total?
    {available,pending,requested,withdrawn,total,currency:data.currency}:null;
}
const preferenceFields={
  appointments:'appointment_notifications_enabled',updates:'appointment_updates_enabled',
  reminders:'appointment_reminders_enabled',messages:'message_notifications_enabled'
} as const;
export type NoticeChoice=keyof typeof preferenceFields;
export type NoticePreferences=Record<NoticeChoice,boolean>&{inApp:boolean};
function preferencesOf(reply:Reply,user:number):NoticePreferences{
  const {data,status}=reply;
  if(status===401||status===403||status===200&&data.user!==user)throw Error('denied');
  if(status!==200||typeof data.in_app_enabled!=='boolean')throw Error('notice-settings');
  const choices={inApp:data.in_app_enabled} as NoticePreferences;
  for(const key of Object.keys(preferenceFields) as NoticeChoice[]){
    const value=data[preferenceFields[key]];
    if(typeof value!=='boolean')throw Error('notice-settings');
    choices[key]=value;
  }
  return choices;
}
export type Notices={items:{target?:'messages'|'agenda'|'groups';id:number;label:string;read:boolean;time:number}[];page:number;more:boolean};
export function videoHost(value:unknown){
  if(typeof value==='string')try{
    const url=new URL(value);
    if(url.protocol==='https:'&&!url.username&&!url.password)return url.host;
  }catch{}
  return undefined;
}
export type Resource={linkHost?:string;id:number;title:string;description:string;kind:string;published:boolean;active:boolean;stamp:string};
export type Library={rows:Resource[]};
export type ResourceDraft={id?:number;stamp?:string;title:string;description:string;kind:string;video?:string;file?:Upload};
const formatsForResource=new Map([['DOCUMENT','FILE'],['PODCAST','AUDIO'],['VIDEO','VIDEO'],['AUDIO','AUDIO'],['IMAGE','IMAGE']]);
function resource(data:Payload,user:number):Resource|null{
  const {id,title,description,content_type:kind,is_published:published,is_active:active,updated_at:stamp}=data;
  if(data.created_by!==user||typeof id!=='number'||!Number.isSafeInteger(id)||id<1||
    typeof title!=='string'||typeof description!=='string'||typeof kind!=='string'||!formatsForResource.has(kind)||
    typeof published!=='boolean'||typeof active!=='boolean'||typeof stamp!=='string'||instant(stamp)===null)return null;
  const linkHost=kind==='VIDEO'&&!data.file_url&&!data.file?videoHost(data.url):undefined;
  return {id,title,description,kind,published,active,stamp,...(linkHost?{linkHost}:{})};
}
type Group={channel?:string;id:number;title:string;schedule:string;languages:string;capacity:number;live:boolean;archived:boolean;members:number[];stamp:string};
export type GroupThread={id:number;messages:{id:string;time:number;mine:boolean;author:string;text:string}[]};
export type Groups={thread?:GroupThread;rows:Group[];contacts:{user:number;patient:number;label:string}[]};
export type GroupChange={action:'create';title:string;schedule:string;languages:string;capacity:number}|
  {action:'start'|'end';id:number}|{action:'add'|'remove';id:number;user:number};
function groupRow(data:Payload,owner:number):Group{
  const {id,title,schedule_label:schedule,languages,capacity,is_live:live,is_archived:archived,updated_at:stamp}=data;
  const channel=data.conversation as Payload|undefined;
  if(typeof id!=='number'||!Number.isSafeInteger(id)||id<=0||typeof title!=='string'||
    typeof schedule!=='string'||typeof languages!=='string'||typeof capacity!=='number'||!Number.isSafeInteger(capacity)||
    typeof live!=='boolean'||typeof archived!=='boolean'||typeof stamp!=='string'||instant(stamp)===null||
    channel?.type!=='GROUP'||channel.created_by!==owner||!Array.isArray(channel.participants))throw Error('group-check');
  const members=channel.participants.map(item=>item?.id).filter(id=>id!==owner);
  if(members.some(id=>!Number.isSafeInteger(id)||id<1))throw Error('group-check');
  const conversation=uuid(channel.id)&&channel.participants.some(item=>item.id===owner)?channel.id:undefined;
  return {id,title,schedule,languages,capacity,live,archived,members,stamp,channel:conversation};
}
export type SharedData={
  entries:{id:number;date:string;mood:number;energy:number;anxiety:number;sleep:number;emotions:string[];context:string[]}[]|null;
  results:{id:number;title:string;label:string;completedAt:number}[]|null;
};

const score=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=5;
const label=(value:unknown)=>typeof value==='string'?value.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,160):'';
const tags=(values:unknown)=>Array.isArray(values)?values.map(label).filter(Boolean).slice(0,15):[];
const valid=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0;

export function sharedData(entries:unknown,results:unknown):SharedData{
  const data:SharedData={entries:null,results:null};
  if(Array.isArray(entries)){
    data.entries=[];
    for(const row of entries){
      if(row?.visibility!=='SHARED_WITH_PRO')continue;
      const {id,local_date:date,mood_score:mood,energy_level:energy,anxiety_level:anxiety,sleep_quality:sleep}=row;
      if(!valid(id)||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
        new Date(date).toISOString().slice(0,10)!==date||![mood,energy,anxiety,sleep].every(score)){
        data.entries=null;break;
      }
      data.entries.push({id,date,mood,energy,anxiety,sleep,emotions:tags(row.emotions),context:tags(row.context_tags)});
    }
  }
  if(Array.isArray(results)){
    data.results=[];
    for(const row of results){
      if(row?.visibility!=='SHARED_WITH_PRO')continue;
      const title=label(row.test_title),completedAt=typeof row.completed_at==='string'?Date.parse(row.completed_at):NaN;
      if(!valid(row.id)||!title||!Number.isFinite(completedAt)){data.results=null;break;}
      data.results.push({id:row.id,title,label:label(row.interpretation_label),completedAt});
    }
  }
  return data;
}
export type Link={patient?:number;id:number;user:number;pending:boolean;label:string};
export type Links={rows:Link[];page:number;more:boolean};
export type AgendaKind='slots'|'consultations';
export type SlotChange={action:'create';start:number;end:number}|
  {action:'edit';id:number;start:number;end:number}|{action:'remove';id:number};
function validateWrite(status:number,expected:number){
  if(status===401||status===403)throw Error('denied');
  if(status===429)throw Error('limited');
  if([400,404,409].includes(status))throw Error('agenda-conflict');
  if(status!==expected)throw Error('agenda-unknown');
}
function future(time:number){
  return Number.isFinite(new Date(time).getTime())&&time>Date.now();
}
type Entry={label?:string;code:string;id:number;start:number|null;end:number|null;status:string;mode:string};
export type MeetingChange={action:'confirm'|'cancel'|'start'|'complete';id:number}|{action:'reschedule';id:number;slotId:number};
export type Agenda={options?:Agenda;moving?:number;kind:AgendaKind;page:number;next:boolean;entries:Entry[];partial:boolean};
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
    const patient=slots?undefined:row.connection_detail?.patient_detail;
    const alias=patient?.use_pseudonym===true&&typeof patient.pseudonym==='string'?patient.pseudonym.trim():'';
    const label=/^[\p{L}\p{M}\p{N}_ -]{1,48}$/u.test(alias)?alias:undefined;
    entries.push({...(label?{label}:{}),code:status?row.status:'UNKNOWN',id:row.id,start,end,status:status??'Statut inconnu',mode:mode??'Mode inconnu'});
  }
  entries.sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));
  return {kind,page,entries,partial,next:typeof data.next==='string'&&data.next.length>0};
}

function pastSession(row:Payload,filter:HistoryFilter,profile:number,user:number):HistoryEntry|undefined{
  const [entry]=parseAgenda({results:[row]},'consultations',1,profile).entries;
  if(!entry||entry.code!==filter)return;
  const {id,start,label,mode}=entry;
  const minutes=row.duration_minutes;
  const actor=row.cancelled_by;
  return {id,start,label,mode,code:filter,
    durationMinutes:typeof minutes==='number'&&Number.isSafeInteger(minutes)&&minutes>0?minutes:undefined,
    startedAt:instant(row.started_at)??undefined,endedAt:instant(row.ended_at)??undefined,
    cancelledBy:filter==='CANCELLED'&&typeof actor==='number'&&Number.isSafeInteger(actor)&&actor>0
      ?actor===user?'you':'other':undefined};
}

export function createProApi(send: typeof fetch = fetch, timeout = 15000) {
  // Retain the original sender and type for verification without exposing them to the UI.
  const origins=new WeakMap<object,{sender:number;kind:string}>();
  async function request(path: string, signal: AbortSignal, body?: Payload|FormData, access?: string, method?: 'PATCH'|'DELETE'): Promise<Reply> {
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
        if (Array.isArray(value)&&/^\/api\/(availability-slots|consultations|connections|messaging|calls|support-groups|contents|notifications|pro\/payouts|pro\/patients|pro\/transactions)\//.test(path))data={results:value,next:null};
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
    listen(access:string,id:string,refresh:()=>void,offline:()=>void,connected?:()=>void){
      const notifications=id==='notifications';
      if(!notifications&&!uuid(id))throw Error('chat-access');
      const NativeSocket=WebSocket as unknown as new(url:string,protocols:string[],
        options:{headers:Record<string,string>})=>WebSocket;
      const socket=new NativeSocket(origin.replace('https:','wss:')+(notifications?'/ws/notifications/':'/ws/chat/'+id+'/'),[],
        {headers:{Authorization:'Bearer '+access}});
      let closed=false;
      const close=()=>{
        if(closed)return;
        closed=true;
        socket.close();
      };
      socket.onopen=()=>{if(closed)return;if(notifications)connected?.();else refresh();};
      socket.onmessage=event=>{
        if(closed||typeof event.data!=='string')return;
        try{
          const message=JSON.parse(event.data);
          if(message?.type===(notifications?'notification.created':'message.created'))refresh();
        }catch{ /* Ignore malformed notifications. */ }
      };
      socket.onerror=socket.onclose=()=>{if(!closed){close();offline();}};
      return {close};
    },
    async inbox(access:string,user:number,page:number,s:AbortSignal):Promise<Inbox>{
      if(!Number.isSafeInteger(page)||page<=0)throw Error('unavailable');
      const reply=await request('/api/messaging/conversations/?page='+page,s,undefined,access);
      checkChat(reply.status);
      if(!Array.isArray(reply.data.results))throw Error('unavailable');
      const threads:Thread[]=[];
      for(const row of reply.data.results){
        const thread=privateThread(row,user);
        if(thread)threads.push(thread);
      }
      return {threads,page,more:!!reply.data.next};
    },
    async reportMessage(access:string,user:number,channel:string,target:Chat['messages'][number]|GroupThread['messages'][number],
      senders:number[],reason:ReportReason,s:AbortSignal,beforeSend:()=>void){
      if(!uuid(channel)||!uuid(target.id)||target.mine||!['Harcèlement ou menace','Contenu inapproprié'].includes(reason))
        throw Error('chat-access');
      const path='/api/messaging/messages/'+target.id+'/';
      const {status,data}=await request(path,s,undefined,access);
      const text='body' in target?target.body:target.text;
      const origin=origins.get(target);
      if(!origin||origin.sender!==data.sender_id||origin.kind!==data.type)throw Error('chat-access');
      if(status!==200||data.id!==target.id||data.conversation!==channel||data.sender_id===user||
        typeof data.sender_id!=='number'||!senders.includes(data.sender_id)||instant(data.created_at)!==target.time||
        (data.type==='TEXT'?data.content!==text:text!=='Contenu multimédia')||s.aborted)throw Error('chat-access');
      beforeSend();
      const reply=await request(path+'report/',s,{reason},access).catch(()=>{throw Error('report-unknown');});
      if(reply.status!==201||!valid(reply.data.report_id))throw Error('report-unknown');
    },
    async chat(access:string,user:number,thread:Thread,label:string,s:AbortSignal,body?:string|Upload):Promise<Chat>{
      const path='/api/messaging/conversations/'+thread.id+'/';
      const current=await request(path,s,undefined,access);
      checkChat(current.status);
      const fresh=privateThread(current.data,user);
      if(fresh?.id!==thread.id||fresh.peer!==thread.peer)throw Error('chat-access');
      if(body!==undefined){
        const text=typeof body==='string'?body.trim():undefined;
        let payload:Payload|FormData;
        if(typeof body==='string'){
          payload={conversation:thread.id,type:'TEXT',content:text};
        }else{
          if(!body.part.uri.startsWith('content://'))throw Error('document');
          const form=new FormData();
          form.append('conversation',thread.id);
          form.append('type',body.kind);
          form.append('file',body.part as unknown as Blob);
          payload=form;
        }
        if(text==='')throw Error('chat-empty');
        const sent=await request('/api/messaging/messages/',s,payload,access)
          .catch(()=>{throw Error('chat-check');});
        checkChat(sent.status,201);
        if(!uuid(sent.data.id)||sent.data.conversation!==thread.id||sent.data.sender_id!==user||
           (typeof body==='string'?sent.data.type!=='TEXT'||sent.data.content!==text:sent.data.type!==body.kind||!sent.data.file))throw Error('chat-check');
      }
      const reply=await request(path+'messages/',s,undefined,access)
        .catch(()=>{throw Error(body===undefined?'offline':'chat-check');});
      if(body!==undefined&&reply.status!==200)throw Error('chat-check');
      checkChat(reply.status);
      if(!Array.isArray(reply.data.results))throw Error(body===undefined?'unavailable':'chat-check');
      const messages:Chat['messages']=[];
      for(const row of reply.data.results){
        const time=instant(row?.created_at);
        if(!uuid(row?.id)||time===null||row.conversation!==thread.id||![user,thread.peer].includes(row.sender_id))continue;
        const content=row.type==='TEXT'&&typeof row.content==='string'?row.content:'Contenu multimédia';
        const attachment=row.type==='IMAGE'||row.type==='VIDEO'||row.type==='FILE'?row.type:undefined;
        messages.push({id:row.id,audio:row.type==='AUDIO',...(attachment?{attachment}:{}),mine:row.sender_id===user,body:content,time});
        origins.set(messages[messages.length-1]!,{sender:row.sender_id,kind:row.type});
      }
      return {label,thread:fresh,messages:messages.sort((a,b)=>a.time-b.time)};
    },
    async alerts(access:string,s:AbortSignal):Promise<PendingAlert[]>{
      const reply=await request('/api/pro/distress/pending/',s,undefined,access);
      if(reply.status===401||reply.status===403)throw Error('denied');
      if(reply.status!==200||!Array.isArray(reply.data.alerts))throw Error('unavailable');
      const seen=new Set<number>();
      return reply.data.alerts.map(row=>{
        const time=instant(row?.created_at);
        if(time===null||!Number.isSafeInteger(row?.id)||row.id<=0||seen.has(row.id)||typeof row.escalated!=='boolean')
          throw Error('unavailable');
        seen.add(row.id);
        return {id:row.id,time,escalated:row.escalated};
      }).sort((a,b)=>a.time-b.time);
    },
    async acknowledge(access:string,id:number,s:AbortSignal):Promise<AlertReceipt>{
      if(!Number.isSafeInteger(id)||id<=0)throw Error('denied');
      const reply=await request('/api/pro/distress/'+id+'/acknowledge/',s,{},access);
      if(reply.status===401||reply.status===403)throw Error('denied');
      const {status,by_me,already_acknowledged}=reply.data;
      if(reply.status!==200||status!=='ACKNOWLEDGED'||typeof already_acknowledged!=='boolean')return {id,result:'unknown'};
      if(by_me===true){
        const patient=(reply.data.patient as Payload|undefined)?.id;
        return {id,result:'mine',...(valid(patient)?{patient}:{})};
      }
      return {id,result:by_me===false&&already_acknowledged?'other':'unknown'};
    },
    async incomingVisit(access:string,owner:number,user:number,s:AbortSignal,expected?:string){
      const {status,data}=await request('/api/calls/incoming/',s,undefined,access);
      if(status!==200||!Array.isArray(data.results))throw Error('unavailable');
      for(const row of data.results){
        if(!uuid(row?.id)||(expected&&row.id!==expected)||row.receiver!==user||row.status!=='pending'||
          !valid(row.consultation)||!valid(row.caller)||!['audio','video'].includes(row.call_type))continue;
        try{
          const visit=await this.appointment(access,owner,user,row.consultation,s,true);
          if(visit.peer===row.caller&&visit.media===row.call_type)return {...visit,callId:row.id as string};
        }catch(error){if(!(error instanceof Error&&error.message==='room-denied'))throw error;}
      }
    },
    async appointment(access:string,owner:number,user:number,id:number,s:AbortSignal,incoming=false){
      if(!Number.isSafeInteger(id)||id<=0)throw Error('denied');
      const {status,data}=await request('/api/consultations/'+id+'/',s,undefined,access);
      const link=data.connection_detail as Payload|undefined;
      const peer=link?.patient_user_id;
      if(status!==200||data.id!==id||(data.status!=='IN_PROGRESS'&&!(incoming&&data.status==='CONFIRMED'))||data.payment_required!==false||
        link?.professional_id!==owner||link.is_active!==true||!['ACCEPTED','EMERGENCY','SYSTEM_LINKED'].includes(String(link.status))||
        typeof peer!=='number'||!Number.isSafeInteger(peer)||peer<=0||peer===user||
        (data.mode!=='AUDIO'&&data.mode!=='VIDEO'))throw Error('room-denied');
      const media:'audio'|'video'=data.mode==='VIDEO'?'video':'audio';
      const patient=link.patient_detail as Payload|undefined;
      const alias=patient?.use_pseudonym===true&&typeof patient.pseudonym==='string'?patient.pseudonym.trim():'';
      return {id,peer,user,media,...(/^[\p{L}\p{M}\p{N}_ -]{1,48}$/u.test(alias)?{label:alias}:{})};
    },
    callTransport(access:string,active:()=>boolean){
      function check(path:string){
        if(!active()||!path.startsWith('/api/calls/')||path.includes('..'))throw Error('denied');
      }
      return {
        // Cancel a ringing call only. The REST end action also completes the appointment.
        withdraw:async(id:string)=>{
          if(!active()||!uuid(id))throw Error('denied');
          const NativeSocket=WebSocket as unknown as new(url:string,protocols:string[],
            options:{headers:Record<string,string>})=>WebSocket;
          await new Promise<void>((resolve,reject)=>{
            const socket=new NativeSocket(origin.replace('https:','wss:')+'/ws/call/'+id+'/',[],
              {headers:{Authorization:'Bearer '+access}});
            let done=false;
            const timeout=setTimeout(()=>finish(false),10000);
            function finish(ok:boolean){
              if(done)return;
              done=true;clearTimeout(timeout);
              socket.close();
              if(ok)resolve();else reject(Error('cancel-unconfirmed'));
            }
            socket.onerror=socket.onclose=()=>finish(false);
            socket.onopen=()=>{
              if(!active()||done){finish(false);return;}
              try{socket.send(JSON.stringify({type:'call.ended',duration:0}));}
              catch{finish(false);}
            };
            socket.onmessage=event=>{
              try{if(JSON.parse(String(event.data))?.type==='call.ended')finish(true);}
              catch{/* Ignore unrelated frames. */}
            };
          });
        },
        get:(path:string,s?:AbortSignal)=>{
          check(path);
          return request(path,s??new AbortController().signal,undefined,access);
        },
        post:(path:string,body:unknown)=>{
          check(path);
          return request(path,new AbortController().signal,body as Payload,access);
        }
      };
    },
    messageFile(access:string,thread:string,message:string,signal:AbortSignal,
      create:typeof import('../services/attachment').createAttachment){
      return create((path,s)=>request(path,s??signal,undefined,access),origin)(thread,message,signal);
    },
    async disputes(access:string,page:number,s:AbortSignal):Promise<Disputes>{
      if(!Number.isSafeInteger(page)||page<1)throw Error('unavailable');
      const {status,data}=await request('/api/pro/disputes/?page='+page,s,undefined,access);
      if(status===401||status===403)throw Error('denied');
      if(status!==200||!Array.isArray(data.results))throw Error('unavailable');
      const rows:Disputes['rows']=[];
      const seen=new Set<number>();
      let partial=false;
      for(const row of data.results){
        const time=instant(row?.created_at);
        if(!Number.isSafeInteger(row?.id)||row.id<1||seen.has(row.id)||time===null){partial=true;continue;}
        seen.add(row.id);
        const reference=typeof row.reference==='string'&&/^[A-Z0-9_-]{1,32}$/i.test(row.reference)?row.reference:'';
        const reason=disputeReasons.get(row.type),label=disputeStates.get(row.status);
        if(!reference||!reason||!label)partial=true;
        function amount(raw:unknown){
          if(raw==null)return null;
          const value=money(raw);
          if(value===null||!currency(row.currency)){partial=true;return null;}
          return value+' '+row.currency;
        }
        rows.push({id:row.id,time,reference,reason:reason??'Motif indisponible',status:label??'Statut inconnu',
          claimed:amount(row.amount_claimed),recovered:amount(row.amount_recovered)});
      }
      return {rows,page,partial,more:typeof data.next==='string'&&data.next.length>0};
    },
    async withdrawals(access:string,page:number,s:AbortSignal):Promise<Withdrawals>{
      if(!payoutTestEnabled||!valid(page))throw Error('denied');
      const reply=await request('/api/pro/payouts/?page='+page,s,undefined,access);
      validateWrite(reply.status,200);
      if(!Array.isArray(reply.data.results))throw Error('unavailable');
      const rows:Withdrawal[]=[];
      const seen=new Set<number>();
      let partial=false;
      for(const row of reply.data.results){
        const time=instant(row?.created_at),amount=money(row?.amount);
        if(!valid(row?.id)||seen.has(row.id)||time===null||amount===null||!currency(row.currency)){
          partial=true;continue;
        }
        seen.add(row.id);
        const digits=typeof row.momo_number==='string'?row.momo_number.replace(/\D/g,'').slice(-2):'';
        rows.push({id:row.id,time,amount,currency:row.currency,number:digits.length===2?digits:'',
          network:['MTN','MOOV','CELTIIS'].includes(row.momo_network)?row.momo_network:undefined,
          status:['REQUESTED','PAID','REJECTED'].includes(row.status)?row.status:'UNKNOWN',
          reference:row.status==='PAID'&&typeof row.reference==='string'&&/^[a-z0-9_-]{1,64}$/i.test(row.reference)?
            row.reference:undefined});
      }
      return {rows,page,partial,more:typeof reply.data.next==='string'&&!!reply.data.next};
    },
    async submitWithdrawal(access:string,input:WithdrawalRequest,base:Wallet,s:AbortSignal){
      if(!payoutTestEnabled||base.currency!=='XOF'||!/^01\d{8}$/.test(input.number)||
        !['MTN','MOOV','CELTIIS'].includes(input.network)||!/^([1-9]\d{0,9})$/.test(input.amount)||
        Number(input.amount)>Number(base.available))throw Error('payout-refused');
      const check=await request('/api/pro/wallet/',s,undefined,access);
      validateWrite(check.status,200);
      const available=money(check.data.available);
      if(check.data.currency!==base.currency||available===null||Number(available)<Number(input.amount))
        throw Error('payout-refused');
      const reply=await request('/api/pro/payouts/',s,{amount:input.amount,momo_number:input.number,
        momo_network:input.network},access).catch(()=>undefined);
      if(!reply)return 'unknown' as const;
      if(reply.status===400)throw Error('payout-refused');
      if(reply.status===429)throw Error('limited');
      if([401,403].includes(reply.status))throw Error('denied');
      const row=reply.data;
      return reply.status===201&&valid(row.id)&&row.status==='REQUESTED'&&row.currency===base.currency&&
        Number(money(row.amount))===Number(input.amount)&&row.momo_number===input.number&&row.momo_network===input.network
        ?'recorded' as const:'unknown' as const;
    },
    async fileClaim(access:string,previous:Earnings,input:Claim,s:AbortSignal){
      const amount=money(input.amount);
      const description=input.description.trim();
      const selected=previous.rows?.find(row=>row.id===input.operation);
      if(!selected||!amount||Number(amount)<=0||!/^\d{1,10}(\.\d{1,2})?$/.test(amount)||
         !disputeReasons.has(input.reason)||String(input.reason)==='TRANSFER_NOT_RECEIVED'||
         description.length>1000||(!description&&input.reason==='OTHER'))throw Error('claim-invalid');
      const fresh=await this.earnings(access,previous.page,s);
      const rows=fresh.rows?.filter(row=>row.id===input.operation);
      if(rows?.length!==1||JSON.stringify(rows[0])!==JSON.stringify(selected))throw Error('claim-changed');
      // A lost response must never trigger a second POST. Check existing cases before any new submission.
      for(let page=1;page<=100;page++){
        const prior=await request('/api/pro/disputes/?page='+page,s,undefined,access);
        if(prior.status===401||prior.status===403)throw Error('denied');
        if(prior.status!==200||!Array.isArray(prior.data.results))throw Error('unavailable');
        for(const row of prior.data.results){
          if(!row||!('payment_transaction' in row))throw Error('unavailable');
          if(row.payment_transaction===selected.id&&!['RESOLVED','REJECTED'].includes(row.status))
            throw Error('claim-existing');
        }
        if(!prior.data.next)break;
        if(page===100)throw Error('unavailable');
      }
      const reply=await request('/api/pro/disputes/',s,{payment_transaction:selected.id,type:input.reason,
        amount_claimed:amount,description},access).catch(()=>{throw Error('claim-check');});
      if(reply.status===401||reply.status===403)throw Error('denied');
      if(reply.status===400)throw Error('claim-invalid');
      const row=reply.data;
      if(reply.status!==201||!valid(row.id)||row.payment_transaction!==selected.id||row.type!==input.reason||
        row.currency!==selected.currency||Number(money(row.amount_claimed))!==Number(amount)||
        typeof row.reference!=='string'||!/^[A-Z0-9_-]{1,32}$/i.test(row.reference))throw Error('claim-check');
      return row.reference;
    },
    async activity(access:string,month:string,s:AbortSignal){
      const now=new Date();
      const current=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
      if(!/^[1-9]\d{3}-(0[1-9]|1[012])$/.test(month)||month>current)throw Error('unavailable');
      const year=Number(month.slice(0,4));
      const root='/api/pro/earnings/';
      const read=(path:string)=>request(root+path,s,undefined,access).catch(error=>({
        status:0,data:{} as Payload,error
      }));
      const [summary,annual]=await Promise.all([read('summary/?month='+month),read('monthly/?year='+year)]);
      if(s.aborted)throw Error('cancelled');
      if([summary.status,annual.status].some(code=>code===401||code===403))throw Error('denied');
      if('error' in summary)throw summary.error;
      if(summary.status===429)throw Error('limited');
      const data=summary.data;
      if(summary.status!==200||data.month!==month||!currency(data.currency))throw Error('unavailable');
      const count=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?n:null;
      const activity:MonthActivity={month,currency:data.currency,gross:money(data.gross),
        commission:money(data.commission),net:money(data.net),
        paidSessions:count(data.billed_sessions),refunds:count(data.refunded_count)};
      // The chart requires twelve distinct valid months. Never fill missing values with zero.
      const series:YearActivity={year,months:[]};
      const rows=annual.data.months;
      if(annual.status===200&&annual.data.year===year&&Array.isArray(rows)&&rows.length===12&&
        (annual.data.currency===undefined||annual.data.currency===data.currency)){
        const values=new Map<number,string>();
        for(const row of rows){
          const net=money(row?.net);
          if(net!==null&&Number.isInteger(row?.month)&&row.month>=1&&row.month<=12)values.set(row.month,net);
        }
        if(values.size===12)series.months=Array.from(values,([month,net])=>({month,net}));
      }
      return {activity,series};
    },
    async earnings(access:string,page:number,s:AbortSignal):Promise<Earnings>{
      if(!Number.isSafeInteger(page)||page<=0)throw Error('unavailable');
      const get=(path:string)=>request(path,s,undefined,access).catch(()=>({status:0,data:{} as Payload}));
      const [stats,ops]=await Promise.all([get('/api/pro/earnings/summary/'),get('/api/pro/transactions/?page='+page)]);
      if([stats.status,ops.status].some(status=>status===401||status===403))throw Error('denied');
      const summary=stats.status===200?monthly(stats.data):null;
      const wallet=stats.status===200?balance(stats.data.wallet as Payload):null;
      const results=ops.data.results;
      const rows:Operation[]=[];
      let partial=false;
      const available=ops.status===200&&Array.isArray(results);
      const statuses=new Map([['PENDING','En attente'],['SUCCESS','Payé'],['FAILED','Échec'],['REFUNDED','Remboursé'],['CREDITED','Avoir']]);
      if(available)for(const op of results){
        const time=instant(op?.created_at),gross=money(op?.amount);
        if(!Number.isSafeInteger(op?.id)||op.id<1||time===null||!gross||!currency(op.currency)){partial=true;continue;}
        const net=op.status==='SUCCESS'?money(op.net_amount):null;
        rows.push({time,id:op.id,gross,net,currency:op.currency,status:statuses.get(op.status)??'Statut inconnu',
          purpose:op.purpose==='CONSULTATION'?'Consultation':op.purpose==='CHAT_UNLOCK'?'Messagerie':'Autre'});
      }
      return {summary,wallet,page,rows:available?rows:null,more:available&&!!ops.data.next,partial};
    },
    async noticePreferences(access:string,user:number,s:AbortSignal,change?:{base:NoticePreferences;key:NoticeChoice}){
      const path='/api/notifications/preferences/';
      const load=async()=>preferencesOf(await request(path,s,undefined,access),user);
      const current=await load();
      if(!change)return current;
      const {base,key}=change;
      if(!Object.prototype.hasOwnProperty.call(preferenceFields,key)||!current.inApp||
        ((key==='updates'||key==='reminders')&&!current.appointments)||
        JSON.stringify(current)!==JSON.stringify(base))throw Error('notice-settings');
      const next=!current[key];
      try{
        const reply=await request(path,s,{[preferenceFields[key]]:next},access,'PATCH');
        if(preferencesOf(reply,user)[key]!==next)throw Error('notice-settings');
        const saved=await load();
        if(saved[key]!==next)throw Error('notice-settings');
        return saved;
      }catch(error){
        if(error instanceof Error&&error.message==='denied')throw error;
        throw Error('notice-settings');
      }
    },
    async unreadIds(access:string,user:number,s:AbortSignal):Promise<number[]>{
      const {data,status}=await request('/api/notifications/?is_read=false',s,undefined,access);
      if(status===401||status===403)throw Error('denied');
      if(status!==200||!Array.isArray(data.results))throw Error('unavailable');
      const ids:number[]=[];
      for(const row of data.results){
        if(row?.recipient===user&&row.is_read===false&&Number.isSafeInteger(row.id)&&row.id>0&&instant(row.created_at)!==null)
          ids.push(row.id);
      }
      return ids;
    },
    async notices(access:string,user:number,page:number,s:AbortSignal,read?:number):Promise<Notices>{
      if(!Number.isSafeInteger(page)||page<1)throw Error('unavailable');
      const root='/api/notifications/';
      if(read!==undefined){
        if(!Number.isSafeInteger(read)||read<1)throw Error('denied');
        const receipt=await request(root+read+'/mark_read/',s,{},access);
        if(receipt.status===401||receipt.status===403)throw Error('denied');
        if(receipt.status!==200||receipt.data.recipient!==user||receipt.data.id!==read||receipt.data.is_read!==true)
          throw Error('notice-check');
      }
      const {data,status}=await request(root+'?page='+page,s,undefined,access);
      if(status===401||status===403)throw Error('denied');
      if(status!==200||!Array.isArray(data.results))throw Error('unavailable');
      const items:Notices['items']=[];
      const labels=new Map([['MESSAGE','Nouveau message'],['SUPPORT_GROUP_SESSION_STARTED','Groupe de parole ouvert'],
        ['APPOINTMENT_SCHEDULED','Rendez-vous planifié'],['APPOINTMENT_CONFIRMED','Rendez-vous confirmé'],
        ['APPOINTMENT_CANCELLED','Rendez-vous annulé'],['APPOINTMENT_RESCHEDULED','Rendez-vous déplacé'],
        ['APPOINTMENT_REMINDER','Rappel de rendez-vous'],['MODERATION_WARNING','Avis de modération']]);
      for(const row of data.results){
        const time=instant(row?.created_at);
        if(!Number.isSafeInteger(row?.id)||row.id<1||time===null||row.recipient!==user||typeof row.is_read!=='boolean')continue;
        if(items.some(item=>item.id===row.id))continue;
        const kind=row.notification_type;
        const target=kind==='MESSAGE'?'messages':kind==='SUPPORT_GROUP_SESSION_STARTED'?'groups':
          typeof kind==='string'&&labels.has(kind)&&kind.startsWith('APPOINTMENT_')?'agenda':undefined;
        items.push({id:row.id,time,read:row.is_read,label:labels.get(kind)??'Notification Amani',target});
      }
      return {items,page,more:!!data.next};
    },
    async resourceFile(access:string,user:number,base:Resource,s:AbortSignal,load:typeof import('../services/attachment').downloadResource){
      const {status,data}=await request('/api/contents/'+base.id+'/',s,undefined,access);
      const row=status===200&&resource(data,user);
      const path=data?.file_url||data?.file;
      if(!row||!row.active||row.id!==base.id||row.kind!==base.kind||row.stamp!==base.stamp||
        row.published!==base.published||row.title!==base.title||row.description!==base.description||
        typeof path!=='string'||s.aborted)throw Error('denied');
      return load(path,origin,s);
    },
    async library(access:string,user:number,s:AbortSignal):Promise<Library>{
      const own=new Map<number,Resource>();
      for(let page=1;page<=100;page++){
        const {status,data}=await request('/api/contents/?page='+page,s,undefined,access);
        if(status===401||status===403)throw Error('denied');
        if(status!==200||!Array.isArray(data.results))throw Error('unavailable');
        for(const item of data.results){
          if(item?.created_by!==user)continue;
          const parsed=resource(item,user);
          if(!parsed)throw Error('unavailable');
          own.set(parsed.id,parsed);
        }
        if(!data.next)return {rows:[...own.values()]};
      }
      throw Error('unavailable');
    },
    async archiveResource(access:string,user:number,base:Resource,s:AbortSignal){
      if(!base.active||base.published||!valid(base.id))throw Error('draft-conflict');
      const path='/api/contents/'+base.id+'/';
      const detail=await request(path,s,undefined,access);
      const current=resource(detail.data,user);
      if(detail.status!==200||!current||current.id!==base.id||current.published||!current.active||
        current.stamp!==base.stamp||current.title!==base.title)throw Error('draft-conflict');
      const result=await request(path,s,undefined,access,'DELETE').catch(()=>{throw Error('resource-check');});
      if(result.status===401||result.status===403)throw Error('denied');
      if(result.status!==200)throw Error('resource-check');
      const verify=await request(path,s,undefined,access).catch(()=>{throw Error('resource-check');});
      const archived=resource(verify.data,user);
      if(verify.status!==200||!archived||archived.id!==base.id||archived.active)throw Error('resource-check');
      return archived;
    },
    async unpublish(access:string,user:number,base:Resource,s:AbortSignal){
      if(!base.active||!base.published||!valid(base.id))throw Error('draft-conflict');
      const path='/api/contents/'+base.id+'/';
      const detail=await request(path,s,undefined,access);
      const current=resource(detail.data,user);
      if(detail.status!==200||!current||current.id!==base.id||!current.published||!current.active||
        current.stamp!==base.stamp||current.title!==base.title)throw Error('draft-conflict');
      const result=await request(path,s,{is_published:false},access,'PATCH').catch(()=>{throw Error('resource-check');});
      if(result.status===401||result.status===403)throw Error('denied');
      const saved=resource(result.data,user);
      if(result.status!==200||!saved||saved.id!==base.id||saved.published||!saved.active)throw Error('resource-check');
      return saved;
    },
    async draft(access:string,user:number,input:ResourceDraft,s:AbortSignal,base?:Resource){
      if(input.file&&!resourceUploadsEnabled)throw Error('local-preview');
      const title=input.title.trim(),description=input.description.trim(),kind=input.kind;
      if(!title||title.length>255||!formatsForResource.has(kind))throw Error('draft-invalid');
      const path='/api/contents/';
      let reply:Reply;
      if(input.id!==undefined){
        if(!base||input.stamp!==base.stamp)throw Error('draft-conflict');
        if(base.id!==input.id||!base.active||base.published||base.kind!==kind)throw Error('draft-invalid');
        const detail=await request(path+base.id+'/',s,undefined,access);
        const current=resource(detail.data,user);
        if(detail.status!==200||!current||current.id!==base.id||!current.active||current.published||current.stamp!==base.stamp||
          current.title!==base.title||current.description!==base.description||current.kind!==base.kind)
          throw Error('draft-conflict');
        reply=await request(path+base.id+'/',s,{title,description,is_published:false},access,'PATCH')
          .catch(()=>{throw Error('draft-check');});
      }else{
        const fields={title,description,content_type:kind,is_published:false};
        let body:FormData|Payload;
        if(input.file){
          if(input.video||input.file.kind!==formatsForResource.get(kind)||!input.file.part.uri.startsWith('content://'))
            throw Error('draft-invalid');
          const form=new FormData();
          for(const [key,value] of Object.entries(fields))form.append(key,String(value));
          form.append('file',input.file.part as unknown as Blob);
          body=form;
        }else{
          let url:URL;
          try{url=new URL(input.video??'');}catch{throw Error('draft-invalid');}
          if(kind!=='VIDEO'||url.protocol!=='https:'||url.username||url.password)throw Error('draft-invalid');
          body={...fields,url:url.href};
        }
        reply=await request(path,s,body,access).catch(()=>{throw Error('draft-check');});
      }
      if(reply.status===400)throw Error('draft-invalid');
      const saved=resource(reply.data,user);
      if(reply.status!==(base?200:201)||!saved||!saved.active||saved.published||saved.title!==title||saved.description!==description||saved.kind!==kind||
        (base&&base.id!==saved.id))throw Error('draft-check');
      return saved;
    },
    async groupThread(access:string,user:number,profile:number,base:Groups,id:number,s:AbortSignal,text?:string):Promise<Groups>{
      const selected=base.rows.find(row=>row.id===id);
      if(!selected?.channel||selected.archived)throw Error('group-check');
      if(text!==undefined&&(base.thread?.id!==id||!text.trim()))throw Error('group-check');
      const groups=await this.groups(access,user,profile,s);
      const row=groups.rows.find(item=>item.id===id);
      if(!row||row.archived||row.channel!==selected.channel||row.title!==selected.title)throw Error('group-check');
      const members=new Set(row.members);
      const url='/api/messaging/conversations/'+row.channel+'/messages/';
      if(text!==undefined){
        if(!row.live||!selected.live||!members.size||members.size!==selected.members.length||
          selected.members.some(member=>!members.has(member)))throw Error('group-check');
        const sent=await request('/api/messaging/messages/',s,{conversation:row.channel,type:'TEXT',content:text.trim()},access)
          .catch(()=>{throw Error('group-message-check');});
        if(sent.status===401||sent.status===403)checkChat(sent.status);
        const result=sent.data;
        if(sent.status!==201||!uuid(result.id)||result.conversation!==row.channel||result.sender_id!==user||
          result.type!=='TEXT'||result.content!==text.trim())throw Error('group-message-check');
      }
      const reply=await request(url,s,undefined,access).catch(()=>{throw Error(text===undefined?'offline':'group-message-check');});
      if(reply.status===401||reply.status===403)checkChat(reply.status);
      if(reply.status!==200||!Array.isArray(reply.data.results))throw Error(text===undefined?'unavailable':'group-message-check');
      const messages:GroupThread['messages']=[];
      const seen=new Set<string>();
      for(const message of reply.data.results){
        const time=instant(message?.created_at);
        if(!uuid(message?.id)||seen.has(message.id)||time===null||message.conversation!==row.channel||
          (message.sender_id!==user&&!members.has(message.sender_id)))continue;
        seen.add(message.id);
        const author=message.sender_id===user?'Vous':groups.contacts.find(c=>c.user===message.sender_id)?.label??'Participant';
        messages.push({id:message.id,time,mine:message.sender_id===user,author:message.sender_id!==user&&author==='Vous'?'Participant':author,text:message.type==='TEXT'&&typeof message.content==='string'?
          message.content:'Contenu multimédia'});
        origins.set(messages[messages.length-1]!,{sender:message.sender_id,kind:message.type});
      }
      return {...groups,thread:{id,messages:messages.sort((a,b)=>a.time-b.time)}};
    },
    async groups(access:string,owner:number,profile:number,s:AbortSignal):Promise<Groups>{
      const reply=await request('/api/support-groups/',s,undefined,access);
      if(reply.status===429||reply.status>=500)throw Error('unavailable');
      if(reply.status===401||reply.status===403)throw Error('denied');
      if(reply.status!==200||!Array.isArray(reply.data.results))throw Error('group-check');
      const rows=reply.data.results.map(row=>groupRow(row,owner));
      const contacts:Groups['contacts']=[];
      for(let page=1;page<=100;page++){
        const links=await this.links(access,profile,page,s);
        for(const link of links.rows){
          if(link.pending||!link.patient||contacts.some(item=>item.user===link.user))continue;
          contacts.push({user:link.user,patient:link.patient,label:link.label});
        }
        if(!links.more)return {rows,contacts};
      }
      throw Error('group-check');
    },
    async changeGroup(access:string,owner:number,profile:number,old:Groups,input:GroupChange,s:AbortSignal){
      const path='/api/support-groups/';
      const {action}=input;
      let target=path;
      let body:Payload;
      if(action==='create'){
        if(!input.title.trim()||input.title.length>255||!Number.isSafeInteger(input.capacity)||input.capacity<=0)
          throw Error('group-input');
        body={title:input.title.trim(),capacity:input.capacity,languages:input.languages.trim(),schedule_label:input.schedule.trim(),patient_ids:[]};
      }else{
        const selected=old.rows.find(row=>row.id===input.id);
        if(!selected||selected.archived)throw Error('group-check');
        const fresh=await this.groups(access,owner,profile,s);
        const row=fresh.rows.find(item=>item.id===input.id);
        if(!row||row.archived||row.stamp!==selected.stamp||row.live!==selected.live)throw Error('group-check');
        target+=row.id+'/';
        body={};
        if(action==='add'||action==='remove'){
          const person=fresh.contacts.find(item=>item.user===input.user);
          if(!person||!old.contacts.some(item=>item.user===person.user&&item.patient===person.patient)||
            row.members.includes(person.user)!==(action==='remove')||
            (action==='add'&&row.members.length>=row.capacity))throw Error('group-check');
          body={patient_id:person.patient};
          target+=action==='add'?'members/':'members/remove/';
        }else{
          if((action!=='start'&&action!=='end')||row.live!==(action==='end'))throw Error('group-check');
          target+=action+'/';
        }
      }
      const reply=await request(target,s,body,access).catch(()=>{throw Error('group-check');});
      if(reply.status!==(action==='create'?201:200))throw Error('group-check');
      const saved=groupRow(reply.data,owner);
      if((action!=='create'&&saved.id!==input.id)||(action==='create'&&saved.title!==input.title.trim())||
        (action==='start'&&!saved.live)||(action==='end'&&saved.live)||
        ((action==='add'||action==='remove')&&saved.members.includes(input.user)!==(action==='add')))throw Error('group-check');
      return this.groups(access,owner,profile,s);
    },
    async links(access:string,owner:number,page:number,s:AbortSignal){
      if(!Number.isSafeInteger(page)||page<1)throw Error('unavailable');
      const reply=await request('/api/connections/?is_active=true&page='+page,s,undefined,access);
      validateWrite(reply.status,200);
      if(!Array.isArray(reply.data.results))throw Error('unavailable');
      const rows:Link[]=[];
      const seen=new Set<number>();
      for(const row of reply.data.results){
        if(row?.professional_id!==owner||row.is_active!==true||!Number.isSafeInteger(row.id)||row.id<1||
          !Number.isSafeInteger(row.patient_user_id)||row.patient_user_id<1||seen.has(row.id)||
          !['PENDING','ACCEPTED','SYSTEM_LINKED','EMERGENCY'].includes(row.status))continue;
        seen.add(row.id);
        const patient=row.patient_detail;
        const alias=patient?.use_pseudonym===true&&typeof patient.pseudonym==='string'?patient.pseudonym.trim():'';
        rows.push({id:row.id,user:row.patient_user_id,
          ...(Number.isSafeInteger(row.patient)&&row.patient>0?{patient:row.patient}:{}),pending:row.status==='PENDING',
          label:/^[\p{L}\p{M}\p{N}_ -]{1,48}$/u.test(alias)?alias:'Contact '+row.id});
      }
      return {rows,page,more:typeof reply.data.next==='string'&&!!reply.data.next};
    },
    async shared(access:string,owner:number,link:Link,s:AbortSignal){
      if(link.pending||!valid(link.patient)||!valid(link.id))throw Error('access');
      const check=await request('/api/connections/'+link.id+'/',s,undefined,access);
      if(check.status===401)throw Error('denied');
      if(check.status>=500)throw Error('unavailable');
      const row=check.data;
      if(check.status!==200||row.id!==link.id||row.patient!==link.patient||row.patient_user_id!==link.user||
        row.professional_id!==owner||row.is_active!==true||!['ACCEPTED','SYSTEM_LINKED','EMERGENCY'].includes(String(row.status)))throw Error('access');
      const read=async(path:string)=>{
        try{return await request('/api/pro/patients/'+link.patient+'/'+path+'/',s,undefined,access);}
        catch{if(s.aborted)throw Error('cancelled');return {status:0,data:{} as Payload};}
      };
      const replies=await Promise.all([read('emotional-entries'),read('psychological-results')]);
      if(replies.some(r=>r.status===401))throw Error('denied');
      if(replies.some(r=>r.status===403||r.status===404))throw Error('access');
      const [entries,results]=replies.map(r=>r.status===200?r.data.results:null);
      const file=sharedData(entries,results);
      if(!file.entries&&!file.results)throw Error('unavailable');
      return file;
    },
    async closeLink(access:string,owner:number,link:Link,s:AbortSignal){
      if(link.pending||!valid(link.id)||!valid(link.patient))throw Error('access');
      const path='/api/connections/'+link.id+'/';
      const matches=(row:Payload)=>row.id===link.id&&row.patient===link.patient&&
        row.patient_user_id===link.user&&row.professional_id===owner;
      const current=await request(path,s,undefined,access);
      if(current.status===401)throw Error('denied');
      if(current.status===429)throw Error('limited');
      if(current.status>=500)throw Error('unavailable');
      if(current.status!==200||!matches(current.data)||current.data.is_active!==true||
        !['ACCEPTED','SYSTEM_LINKED','EMERGENCY'].includes(String(current.data.status)))throw Error('access');
      const saved=await request(path+'close/',s,{},access).catch(()=>{throw Error('link-check');});
      if(saved.status===401)throw Error('denied');
      if(saved.status===403||saved.status===404)throw Error('access');
      if(saved.status===400||saved.status===409)throw Error('close-refused');
      if(saved.status!==200||!matches(saved.data)||saved.data.is_active!==false||saved.data.status!=='CLOSED')
        throw Error('link-check');
    },
    async decide(access:string,owner:number,link:Link,decision:'accept'|'reject',s:AbortSignal){
      if(!link.pending||!['accept','reject'].includes(decision))throw Error('link-changed');
      const url='/api/connections/'+link.id+'/';
      const {data,status}=await request(url,s,undefined,access);
      if(status===401||status===403)throw Error('denied');
      const matches=(value:Payload)=>value.id===link.id&&value.professional_id===owner&&value.patient_user_id===link.user;
      if(status!==200||!matches(data)||data.status!=='PENDING'||data.is_active!==true)throw Error('link-changed');
      const result=await request(url+decision+'/',s,{},access).catch(()=>{throw Error('link-check');});
      if(result.status===401||result.status===403)throw Error('denied');
      const accepted=decision==='accept';
      if(result.status!==200||!matches(result.data)||result.data.is_active!==accepted||
        result.data.status!==(accepted?'ACCEPTED':'REJECTED'))throw Error('link-check');
    },
    async day(access:string,owner:number,s:AbortSignal){
      const start=new Date();
      start.setHours(0,0,0,0);
      const tomorrow=new Date(start);
      tomorrow.setDate(start.getDate()+1);
      const query='?start='+start.toISOString()+'&end='+new Date(+tomorrow-1).toISOString();
      const [calendar,pending]=await Promise.all([
        request('/api/consultations/calendar/'+query,s,undefined,access),
        request('/api/connections/?status=PENDING&is_active=true',s,undefined,access)
      ].map(task=>task.catch(()=>({status:0,data:{} as Payload}))));
      if(!calendar||!pending)throw Error('unavailable');
      if([calendar.status,pending.status].some(status=>status===401||status===403))throw Error('denied');
      const agenda=calendar.status===200&&Array.isArray(calendar.data.results)?
        parseAgenda(calendar.data,'consultations',1,owner):null;
      const entries=agenda?.entries.filter(row=>row.start!==null&&row.start>=+start&&row.start<+tomorrow&&
        ['CONFIRMED','REQUESTED','IN_PROGRESS','SCHEDULED'].includes(row.code))??null;
      const rows=pending.data.results;
      const count=pending.status===200&&Array.isArray(rows)&&rows.every(row=>row?.professional_id===owner&&
        row.is_active===true&&row.status==='PENDING')?rows.length:null;
      return {until:+tomorrow,entries,partial:!!agenda&&(agenda.partial||agenda.next),
        pending:count,more:!!pending.data.next};
    },
    async changeMeeting(access:string,owner:number,original:Agenda,change:MeetingChange,s:AbortSignal){
      const row=original.entries.find(item=>item.id===change.id);
      if(original.kind!=='consultations'||!row||(change.action==='complete'?row.code!=='IN_PROGRESS':
        !['REQUESTED','SCHEDULED','CONFIRMED'].includes(row.code)))
        throw Error('denied');
      const path='/api/consultations/'+row.id+'/';
      const current=await request(path,s,undefined,access);
      validateWrite(current.status,200);
      const fresh=parseAgenda({results:[current.data]},'consultations',1,owner).entries[0];
      if(!fresh||fresh.id!==row.id||fresh.code!==row.code||fresh.start!==row.start||fresh.mode!==row.mode)
        throw Error('agenda-conflict');
      const body:Payload={};
      let expectedStart=row.start;
      if(change.action==='reschedule'){
        const slot=original.options?.entries.find(item=>item.id===change.slotId);
        if(original.moving!==row.id||!slot||slot.code!=='AVAILABLE'||slot.start===null||!future(slot.start))throw Error('agenda-conflict');
        const check=await request('/api/availability-slots/'+slot.id+'/',s,undefined,access);
        validateWrite(check.status,200);
        const latest=parseAgenda({results:[check.data]},'slots',1,owner).entries[0];
        if(!latest||latest.id!==slot.id||latest.code!=='AVAILABLE'||latest.start!==slot.start||latest.end!==slot.end)
          throw Error('agenda-conflict');
        body.availability_slot=slot.id;
        expectedStart=slot.start;
      }else if(change.action==='confirm'){
        if(row.code==='CONFIRMED'||row.start===null)throw Error('denied');
      }else if(!['cancel','start','complete'].includes(change.action))throw Error('denied');
      const reply=await request(path+change.action+'/',s,body,access);
      validateWrite(reply.status,200);
      const updated=parseAgenda({results:[reply.data]},'consultations',1,owner).entries[0];
      const expected={cancel:'CANCELLED',start:'IN_PROGRESS',complete:'COMPLETED',confirm:'CONFIRMED',reschedule:'CONFIRMED'};
      if(!updated||updated.id!==row.id||updated.code!==expected[change.action]||
        (change.action!=='cancel'&&updated.start!==expectedStart)||
        (change.action==='reschedule'&&reply.data.availability_slot!==change.slotId))throw Error('agenda-unknown');
    },
    async changeSlot(access:string,owner:number,original:Agenda,change:SlotChange,s:AbortSignal){
      const path='/api/availability-slots/';
      const selected=change.action==='create'?undefined:original.entries.find(row=>row.id===change.id);
      if(original.kind!=='slots'||(change.action!=='create'&&selected?.code!=='AVAILABLE'))throw Error('denied');
      if(change.action!=='remove'&&(!future(change.start)||!future(change.end)||change.start>=change.end))throw Error('interval');
      let found=false;
      for(let page=1;;page++){
        if(page>100)throw Error('unavailable');
        const {status,agenda}=await this.agenda(access,'slots',page,owner,s);
        validateWrite(status,200);
        if(!agenda||agenda.partial)throw Error('agenda-conflict');
        for(const row of agenda.entries){
          if(row.id===selected?.id){
            if(row.code!=='AVAILABLE'||row.start!==selected.start||row.end!==selected.end)throw Error('agenda-conflict');
            found=true;
          }else if(change.action!=='remove'&&row.code!=='CANCELLED'&&row.start!==null&&row.end!==null&&row.start<change.end&&row.end>change.start){
            throw Error('overlap');
          }
        }
        if(!agenda.next)break;
      }
      if(selected&&!found)throw Error('agenda-conflict');
      if(change.action==='remove'){
        const reply=await request(path+change.id+'/',s,undefined,access,'DELETE');
        validateWrite(reply.status,200);
        if(typeof reply.data.message!=='string')throw Error('agenda-unknown');
        return;
      }
      if(!future(change.start))throw Error('interval');
      const body={starts_at:new Date(change.start).toISOString(),ends_at:new Date(change.end).toISOString()};
      const reply=change.action==='create'?await request(path,s,body,access):
        await request(path+change.id+'/',s,body,access,'PATCH');
      validateWrite(reply.status,selected?200:201);
      const row=parseAgenda({results:[reply.data]},'slots',1,owner).entries[0];
      if(!row||row.code!=='AVAILABLE'||(selected&&row.id!==selected.id)||row.start!==change.start||row.end!==change.end)
        throw Error('agenda-unknown');
    },
    async entry(access:string,owner:number,id:number,s:AbortSignal){
      if(!Number.isSafeInteger(id)||id<=0)throw Error('agenda-conflict');
      const reply=await request('/api/consultations/'+id+'/',s,undefined,access);
      validateWrite(reply.status,200);
      const item=parseAgenda({results:[reply.data]},'consultations',1,owner);
      if(item.entries[0]?.id!==id)throw Error('agenda-conflict');
      return item;
    },
    async history(access:string,profile:number,user:number,filter:HistoryFilter,page:number,s:AbortSignal):Promise<HistoryPage>{
      if(!['COMPLETED','CANCELLED','NO_SHOW'].includes(filter)||!Number.isSafeInteger(page)||page<1)throw Error('unavailable');
      const {status,data}=await request('/api/consultations/?status='+filter+'&page='+page,s,undefined,access);
      if(status===401||status===403)throw Error('denied');
      if(status===429)throw Error('limited');
      if(status!==200||!Array.isArray(data.results))throw Error('unavailable');
      const entries:HistoryEntry[]=[];
      const seen=new Set<number>();
      for(const row of data.results){
        const item=pastSession(row,filter,profile,user);
        if(!item||seen.has(item.id))continue;
        seen.add(item.id);
        entries.push(item);
      }
      return {filter,page,entries,partial:entries.length!==data.results.length,more:typeof data.next==='string'&&!!data.next};
    },
    async historyEntry(access:string,profile:number,user:number,filter:HistoryFilter,id:number,s:AbortSignal){
      if(!Number.isSafeInteger(id)||id<=0)throw Error('unavailable');
      const {status,data}=await request('/api/consultations/'+id+'/',s,undefined,access);
      if(status===401||status===403)throw Error('denied');
      if(status===429)throw Error('limited');
      const item=status===200?pastSession(data,filter,profile,user):undefined;
      if(!item||item.id!==id)throw Error('unavailable');
      return item;
    },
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

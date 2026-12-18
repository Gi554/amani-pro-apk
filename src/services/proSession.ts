import type {prepareRegistration,evidencePart} from './registration';
import type {createProApi, Reply, Claim, Groups, GroupChange, Library, Notices, Earnings, Upload, AlertDesk, Chat, Inbox, Links, MeetingChange, SlotChange, Agenda, AgendaKind} from '../api/proApi';

import {checkRange,inRange,type AbsenceRange,type AbsenceResult} from '../screens/absence/absenceRules.ts';
type Review={range:AbsenceRange;slots:Agenda['entries'];meetings:Agenda['entries'];complete:boolean};
type Absence={check:Review;result?:AbsenceResult};

export type Invitation=NonNullable<Awaited<ReturnType<ReturnType<typeof createProApi>['incomingVisit']>>>;
type Role = 'PROFESSIONAL' | 'VOLUNTEER';
type Identity = {userId:number; profileId:number; role:Role};
type Pair = {access:string; refresh:string};
type Purpose = 'LOGIN_2FA' | 'ACCOUNT_VERIFICATION';
type State = {step:'loading'|'login'|'locked'|'clear-failed'|'recovery'} | {step:'code'; purpose:Purpose; uncertain?:boolean}
  | {step:'verified'; identity:Identity; approved:boolean; application:Application; pricing?:Pricing; presentation?:Presentation; live?:boolean; chat?:Chat; retryChat?:Chat['thread']; inbox?:Inbox; alerts?:AlertDesk; disputes?:Awaited<ReturnType<ReturnType<typeof createProApi>['disputes']>>; withdrawals?:import('../screens/finance/withdrawalRules').Withdrawals; payout?:'recorded'|'unknown'; claimReceipt?:string; claimOperation?:number; earnings?:Earnings; activity?:Awaited<ReturnType<ReturnType<typeof createProApi>['activity']>>; notices?:Notices;preferences?:import('../api/proApi').NoticePreferences; library?:Library; groups?:Groups; shared?:{id:number;file:Awaited<ReturnType<ReturnType<typeof createProApi>['shared']>>}; links?:Links; absence?:Absence;history?:import('../screens/history/historyRules').HistoryPage;historyEntry?:import('../screens/history/historyRules').HistoryEntry;agenda?:Agenda; day?:Awaited<ReturnType<ReturnType<typeof createProApi>['day']>>};
type Vault = {read:()=>Promise<string|null>; write:(value:string)=>Promise<void>; clear:()=>Promise<void>};
const token = (v:unknown):v is string => typeof v==='string' && !!v && !/\s/.test(v);
const id = (v:unknown):v is number => typeof v==='number' && Number.isSafeInteger(v) && v>0;
export type Pricing={currency:string;normal:string|null;current:string|null;promo:string|null;
  until:string|null;enabled:boolean;active:boolean;chat:'FREE'|'FREEMIUM'};
export type PriceChange={chat:'FREE'|'FREEMIUM'}|{normal:string;promotion?:{price:string;until:string}};
function decimal(value:unknown){
  if(typeof value!=='string'&&typeof value!=='number')return null;
  const amount=String(value).trim().replace(',','.');
  if(!/^\d{1,10}(\.\d{1,2})?$/.test(amount))return null;
  return Number(amount).toFixed(2);
}
function pricingOf(data:Record<string,unknown>):Pricing|undefined{
  const {price_currency:currency,is_promo_active:enabled,has_active_promo:active,chat_mode:chat}=data;
  if(typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency)||typeof active!=='boolean'||typeof enabled!=='boolean'||
    (chat!=='FREE'&&chat!=='FREEMIUM'))return;
  const normal=decimal(data.consultation_price),current=decimal(data.current_price),promo=decimal(data.promo_price);
  const until=typeof data.promo_ends_at==='string'&&Number.isFinite(Date.parse(data.promo_ends_at))?data.promo_ends_at:null;
  if((data.consultation_price!==null&&!normal)||(data.current_price!==null&&!current)||
    (data.promo_price!==null&&!promo)||(enabled&&(!until||!normal||!promo))||current!==(active?promo:normal))return;
  return {currency,normal,current,promo,until,enabled,active,chat};
}
function pricePatch(role:Role,base:Pricing,input:PriceChange){
  if('chat' in input){
    if(role!=='VOLUNTEER'||!['FREE','FREEMIUM'].includes(input.chat))throw Error('denied');
    if(input.chat===base.chat)throw Error('unchanged');
    return {chat_mode:input.chat};
  }
  if(role!=='PROFESSIONAL')throw Error('denied');
  const normal=decimal(input.normal);
  if(!normal)throw Error('price');
  const patch:Record<string,unknown>={consultation_price:normal};
  if(input.promotion){
    const promo=decimal(input.promotion.price);
    const end=Date.parse(input.promotion.until);
    if(!promo||Number(promo)>=Number(normal)||!Number.isFinite(end)||end<=Date.now())throw Error('promotion');
    return {...patch,promo_price:promo,promo_ends_at:new Date(end).toISOString(),is_promo_active:true};
  }
  if(!base.enabled&&normal===base.normal)throw Error('unchanged');
  if(base.enabled||base.promo!==null)return {...patch,is_promo_active:false,promo_price:null,promo_ends_at:null};
  return patch;
}
export type Presentation={bio:string;specialty:string;languages:string[];country:string;years_of_experience:number};
function presentationOf(data:Record<string,unknown>):Presentation|undefined{
  const {bio,specialty,languages,country,years_of_experience}=data;
  if(typeof bio!=='string'||typeof specialty!=='string'||typeof country!=='string'||
    !Array.isArray(languages)||!languages.every(item=>typeof item==='string')||
    typeof years_of_experience!=='number'||!Number.isSafeInteger(years_of_experience)||years_of_experience<0)return;
  return {bio,specialty,languages,country,years_of_experience};
}
export function samePresentation(a:Presentation,b?:Presentation){
  return !!b&&a.bio===b.bio&&a.specialty===b.specialty&&a.country===b.country&&
    a.years_of_experience===b.years_of_experience&&a.languages.length===b.languages.length&&
    a.languages.every((language,i)=>language===b.languages[i]);
}
function changes(base:Presentation,next:Presentation,role:Role){
  const patch:Partial<Presentation>={};
  if(next.bio.trim()!==base.bio.trim()){
    if(Array.from(next.bio.trim()).length<30)throw Error('bio');
    patch.bio=next.bio.trim();
  }
  if(next.country.trim()!==base.country.trim()){
    if(!next.country.trim()||next.country.trim().length>100)throw Error('country');
    patch.country=next.country.trim();
  }
  const languages=[...new Set(next.languages.map(l=>l.trim()).filter(Boolean))];
  if(JSON.stringify(languages)!==JSON.stringify(base.languages)){
    if(!languages.length)throw Error('languages');
    patch.languages=languages;
  }
  if(role==='PROFESSIONAL'){
    if(next.specialty.trim()!==base.specialty.trim()){
      if(!next.specialty.trim()||next.specialty.trim().length>255)throw Error('experience');
      patch.specialty=next.specialty.trim();
    }
    if(next.years_of_experience!==base.years_of_experience){
      if(!id(next.years_of_experience))throw Error('experience');
      patch.years_of_experience=next.years_of_experience;
    }
  }
  if(!Object.keys(patch).length)throw Error('unchanged');
  return patch;
}
type Application={
  status:'approved'|'pending'|'interview'|'rejected'|'unknown';
  documents:{id:number;title:string}[]|null;
};
function documents(items:unknown):Application['documents']{
  if(!Array.isArray(items))return null;
  const seen=new Set<number>();
  const result=[];
  for(const item of items){
    if(!id(item?.id)||seen.has(item.id))return null;
    seen.add(item.id);
    const name=typeof item.name==='string'?item.name.trim():'';
    const title=name.length<=120&&/^[\p{L}\p{M}\p{N} ’'(),_-]+$/u.test(name)?name:'Justificatif';
    result.push({id:item.id,title});
  }
  return result;
}
function applicationOf(data:Record<string,unknown>,role:Role):Application{
  const certification=data.certification_status;
  const stage=role==='VOLUNTEER'?data.volunteer_application_stage:null;
  let status:Application['status']='unknown';
  if(certification==='REJECTED'||stage==='REJECTED')status='rejected';
  else if(certification==='APPROVED'&&(stage==null||stage==='VALIDATED'))status='approved';
  else if(certification==='PENDING'){
    if(stage==='INTERVIEW')status='interview';
    else if(stage==null||stage==='DOSSIER')status='pending';
  }
  return {status,documents:documents(data.certifications)};
}
function identity(userId:unknown,profileId:unknown,role:unknown):Identity {
  if (!id(userId)||!id(profileId)||(role!=='PROFESSIONAL'&&role!=='VOLUNTEER')) throw Error('denied');
  return {userId,profileId,role};
}
function checkStatus(reply:Reply, invalid:string){
  if (reply.status===429) throw Error('limited');
  if (reply.status===403) throw Error('denied');
  if ([400,401,404].includes(reply.status)) throw Error(invalid);
  if (reply.status!==200) throw Error('unavailable');
}

export function createProSession(api:ReturnType<typeof createProApi>,vault:Vault,
  authenticate:()=>Promise<boolean>,foreground:()=>boolean){
  let state:State={step:'loading'};
  let email='';
  let registering:Role|undefined;
  let submitting=false;
  let request:AbortController|undefined;
  let clearing:Promise<void>|undefined;
  let saving=false;
  const listeners=new Set<()=>void>();
  let stopChat:(()=>void)|undefined;
  function update(next:State){
    if(next.step!=='verified'||!next.approved||(!next.chat&&!next.groups?.thread))stopChat?.();
    state=next;
    for(const notify of listeners)notify();
  }
  // A late secure write must finish before logout erases it or another account is opened.
  let storage=Promise.resolve();
  function serial<T>(job:()=>Promise<T>){
    const task=storage.then(job);
    storage=task.then(()=>{},()=>{});
    return task;
  }
  function current(s:AbortSignal){
    if(s.aborted||!foreground())throw Error('cancelled');
  }
  function invalidate(){
    request?.abort();
    request=undefined;
  }
  async function run(job:(signal:AbortSignal)=>Promise<void>){
    if(request||clearing)throw Error('busy');
    const c=new AbortController();
    request=c;
    try{current(c.signal);await job(c.signal);}
    finally{if(request===c)request=undefined;}
  }
  function lock(){
    invalidate();
    if(submitting)update({step:'code',purpose:'ACCOUNT_VERIFICATION',uncertain:true});
    submitting=false;
    if(state.step==='verified'||(saving&&!clearing))update({step:'locked'});
  }
  async function logout(){
    if(clearing)return clearing;
    invalidate();
    email='';
    registering=undefined;
    submitting=false;
    reports.clear();
    clearing=serial(vault.clear);
    update({step:'locked'});
    try{await clearing;update({step:'login'});}
    catch{update({step:'clear-failed'});throw Error('storage');}
    finally{clearing=undefined;}
  }
  function restore(){
    return run(async s=>{
      if(state.step!=='loading')return;
      const saved=await serial(vault.read);
      current(s);
      update({step:saved===null?'login':'locked'});
    });
  }
  function register(input:ReturnType<typeof prepareRegistration>){
    return run(async s=>{
      if(state.step!=='login')throw Error('denied');
      email=input.email;
      registering=input.role;
      submitting=true;
      let response:Reply;
      try{
        response=await api.register(input.role,input.form,s);
      }catch{
        current(s);
        update({step:'code',purpose:'ACCOUNT_VERIFICATION',uncertain:true});
        return;
      }finally{if(!s.aborted)submitting=false;}
      current(s);
      const {status,data}=response;
      if([400,403,409,413,415,429].includes(status)){
        registering=undefined;
        email='';
        if(status===429)throw Error('limited');
        if(status===403)throw Error('denied');
        if(status===413||status===415||data.certification_document)throw Error('document');
        if(data.phone_number)throw Error('phone');
        if(data.email)throw Error('existing');
        throw Error('registration');
      }
      if(status!==201||typeof data.email!=='string'||data.email.trim().toLowerCase()!==email){
        update({step:'code',purpose:'ACCOUNT_VERIFICATION',uncertain:true});
        return;
      }
      update({step:'code',purpose:'ACCOUNT_VERIFICATION'});
    });
  }
  function forgot(address:string){
    return run(async s=>{
      if(state.step!=='login')throw Error('denied');
      const normalized=address.trim().toLowerCase();
      if(!normalized)throw Error('email');
      const reply=await api.forgot(normalized,s);
      current(s);
      checkStatus(reply,'email');
      if(typeof reply.data.message!=='string'||!reply.data.message.trim()||reply.data.error)throw Error('unavailable');
      email=normalized;
      update({step:'recovery'});
    });
  }
  function reset(input:string,password:string,confirmation:string){
    return run(async s=>{
      if(state.step!=='recovery'||!email)throw Error('denied');
      const code=input.trim();
      if(!/^\d{6}$/.test(code))throw Error('reset-code');
      if(password.trim()!==password||Array.from(password).length<8)throw Error('password');
      if(password!==confirmation)throw Error('mismatch');
      const reply=await api.reset(email,code,password,s);
      current(s);
      checkStatus(reply,'reset-code');
      if(typeof reply.data.message!=='string'||!reply.data.message.trim()||reply.data.error)throw Error('unavailable');
      email='';
      update({step:'login'});
    });
  }
  function login(address:string,password:string){
    return run(async s=>{
      if(state.step!=='login')throw Error('denied');
      const normalized=address.trim().toLowerCase();
      if(!normalized||!password)throw Error('credentials');
      registering=undefined;
      const reply=await api.login(normalized,password,s);
      current(s);
      const activation=reply.status===403&&reply.data.verification_required===true;
      if(!activation){
        checkStatus(reply,'credentials');
        if(reply.data['2fa_required']!==true)throw Error('unavailable');
      }
      const account=reply.data.email;
      if(typeof account!=='string'||account.trim().toLowerCase()!==normalized)throw Error('denied');
      email=normalized;
      update({step:'code',purpose:activation?'ACCOUNT_VERIFICATION':'LOGIN_2FA'});
    });
  }
  function resend(){
    return run(async s=>{
      if(state.step!=='code'||state.purpose!=='ACCOUNT_VERIFICATION')throw Error('denied');
      const reply=await api.resendActivation(email,s);
      current(s);
      checkStatus(reply,'unavailable');
      if(typeof reply.data.message!=='string'||!reply.data.message.trim()||reply.data.error)throw Error('unavailable');
    });
  }
  async function validate(pair:Pair,s:AbortSignal,expected?:Identity){
    let profile=await api.profile(pair.access,s);
    current(s);
    if(expected&&profile.status===401){
      const renewed=await api.renew(pair.refresh,s);
      current(s);
      checkStatus(renewed,'denied');
      const {access,refresh}=renewed.data;
      if(!token(access)||(refresh!==undefined&&!token(refresh)))throw Error('unavailable');
      pair={access,refresh:refresh??pair.refresh};
      profile=await api.profile(access,s);
      current(s);
    }
    checkStatus(profile,'denied');
    const data=profile.data;
    const account=identity(data.user_id,data.id,data.role);
    if(!expected&&registering&&account.role!==registering)throw Error('denied');
    if(expected ? (account.userId!==expected.userId||account.profileId!==expected.profileId||account.role!==expected.role)
      : (typeof data.email!=='string'||data.email.trim().toLowerCase()!==email))throw Error('denied');
    await serial(async()=>{
      current(s);
      saving=true;
      try{await vault.write(JSON.stringify({...pair,...account}));}
      finally{saving=false;}
    });
    current(s);
    email='';
    registering=undefined;
    const application=applicationOf(data,account.role);
    const presentation=presentationOf(data);
    update({step:'verified',identity:account,approved:application.status==='approved',application,
      ...(pricingOf(data)?{pricing:pricingOf(data)}:{}),...(presentation?{presentation}:{})});
    return pair.access;
  }
  function verify(input:string){
    return run(async s=>{
      if(state.step!=='code'||!email)throw Error('denied');
      const code=input.trim();
      if(!/^\d{6}$/.test(code))throw Error('code');
      const reply=await api.verify(email,state.purpose,code,s);
      current(s);
      checkStatus(reply,'code');
      // OTP is single-use. A profile failure requires a fresh sign-in.
      const {access,refresh}=reply.data;
      try{
        if(!token(access)||!token(refresh))throw Error('unavailable');
        await validate({access,refresh},s);
      }catch(error){
        if(!s.aborted){email='';update({step:'login'});}
        throw error;
      }
    });
  }
  function unlock(){
    return run(async s=>{
      if(state.step!=='locked')throw Error('denied');
      if(!await authenticate())throw Error('locked');
      current(s);
      await loadSaved(s);
    });
  }
  function refresh(){
    return run(async s=>{
      if(state.step!=='verified')throw Error('denied');
      const account=state.identity;
      try{await loadSaved(s,account);}
      catch(error){
        if(!s.aborted)update({step:'locked'});
        throw error;
      }
    });
  }
  async function loadSaved(s:AbortSignal,account?:Identity){
    const raw=await serial(vault.read);
    current(s);
    try{
      const value=JSON.parse(raw??'null');
      if(!token(value?.access)||!token(value?.refresh))throw Error('denied');
      const expected=identity(value.userId,value.profileId,value.role);
      if(account&&(account.userId!==expected.userId||account.profileId!==expected.profileId||account.role!==expected.role))
        throw Error('denied');
      return await validate({access:value.access,refresh:value.refresh},s,expected);
    }catch(error){
      if(!s.aborted&&(error instanceof SyntaxError||error instanceof Error&&error.message==='denied')){
        await logout();
        throw Error('denied');
      }
      throw error;
    }
  }
  function addDocument(label:string,file:ReturnType<typeof evidencePart>){
    return run(async s=>{
      if(state.step!=='verified')throw Error('denied');
      const name=label.normalize('NFC').trim().replace(/ +/g,' ');
      if(name.length<2||name.length>100||!/^[\p{L}\p{M}\p{N} ’'(),_-]+$/u.test(name))throw Error('title');
      // Check the current account and remote list before every attempt. Never replay a POST.
      const access=await loadSaved(s,state.identity);
      current(s);
      const list=state.application.documents;
      if(!list)throw Error('list');
      if(list.some(d=>d.title.normalize('NFC').trim().replace(/ +/g,' ').toLowerCase()===name.toLowerCase()))
        throw Error('duplicate');
      const body=new FormData();
      body.append('name',name);
      body.append('document',file as unknown as Blob);
      let reply:Reply;
      try{reply=await api.addDocument(access,body,s);}
      catch{
        current(s);
        update({step:'locked'});
        throw Error('unconfirmed');
      }
      current(s);
      if(reply.status===403){await logout();throw Error('denied');}
      if(reply.status===401){update({step:'locked'});throw Error('expired');}
      if(reply.status===429)throw Error('limited');
      if([400,413,415].includes(reply.status))throw Error('document');
      const item=documents([reply.data])?.[0];
      if(reply.status!==201||!item||reply.data.name!==name||list.some(d=>d.id===item.id)){
        update({step:'locked'});
        throw Error('unconfirmed');
      }
      update({...state,application:{...state.application,documents:[item,...list]}});
    });
  }
  function savePrice(base:Pricing,input:PriceChange){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved||!state.pricing)throw Error('denied');
      const account=state.identity;
      const patch=pricePatch(account.role,base,input);
      const access=await loadSaved(s,account);
      current(s);
      if(!state.approved||JSON.stringify(base)!==JSON.stringify(state.pricing))throw Error('conflict');
      try{
        const reply=await api.editProfile(access,patch,s);
        current(s);
        if(reply.status===400)throw Error('price');
        checkStatus(reply,'denied');
        const data=reply.data;
        if(data.user_id!==account.userId||data.id!==account.profileId||data.role!==account.role)throw Error('denied');
        const pricing=pricingOf(data);
        if(!pricing)throw Error('save-unknown');
        const application=applicationOf(data,account.role);
        update({step:'verified',identity:account,pricing,application,approved:application.status==='approved',
          presentation:presentationOf(data)});
        const expected=Object.entries(patch).every(([key,value])=>{
          if(key==='promo_ends_at'&&typeof value==='string')return Date.parse(String(data[key]))===Date.parse(value);
          if(key.endsWith('_price')&&value!==null)return decimal(data[key])===value;
          return data[key]===value;
        });
        if(!expected)throw Error('conflict');
      }catch(error){
        current(s);
        if(error instanceof Error&&['price','conflict','limited'].includes(error.message))throw error;
        if(error instanceof Error&&error.message==='denied'){await logout();throw error;}
        update({step:'locked'});throw Error('save-unknown');
      }
    });
  }
  function savePresentation(base:Presentation,next:Presentation){
    return run(async s=>{
      if(state.step!=='verified'||!state.presentation)throw Error('denied');
      const account=state.identity;
      const patch=changes(base,next,account.role);
      const access=await loadSaved(s,account);
      current(s);
      if(!samePresentation(base,state.presentation))throw Error('conflict');
      let reply:Reply;
      try{reply=await api.editProfile(access,patch,s);}
      catch{
        current(s);
        update({step:'locked'});
        throw Error('save-unknown');
      }
      current(s);
      if(reply.status===403){await logout();throw Error('denied');}
      if(reply.status===401){update({step:'locked'});throw Error('expired');}
      if(reply.status===429)throw Error('limited');
      if(reply.status===400)throw Error('bad-profile');
      const data=reply.data;
      const presentation=presentationOf(data);
      if(reply.status!==200||!presentation){
        update({step:'locked'});
        throw Error('save-unknown');
      }
      if(data.id!==account.profileId||data.user_id!==account.userId||data.role!==account.role){
        await logout();
        throw Error('denied');
      }
      const application=applicationOf(data,account.role);
      update({step:'verified',identity:account,application,approved:application.status==='approved',pricing:pricingOf(data),presentation});
      for(const key of Object.keys(patch) as (keyof Presentation)[]){
        if(JSON.stringify(presentation[key])!==JSON.stringify(patch[key]))throw Error('conflict');
      }
    });
  }
  type Workspace=Extract<State,{step:'verified'}>;
  function work(job:(access:string,previous:Workspace,s:AbortSignal)=>Promise<Partial<Pick<Workspace,'withdrawals'|'payout'|'claimReceipt'|'claimOperation'|'disputes'|'earnings'|'activity'|'preferences'|'notices'|'library'|'groups'|'absence'|'history'|'historyEntry'|'agenda'|'alerts'|'day'|'shared'|'links'|'chat'|'inbox'>>>,retryId?:string){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved)throw Error('denied');
      const previous=state;
      const access=await loadSaved(s,previous.identity);
      current(s);
      if(!state.approved)throw Error('denied');
      try{
        const result=await job(access,previous,s).catch(error=>{
          current(s);
          if(retryId&&state.step==='verified'&&state.approved&&error instanceof Error&&
            !['denied','chat-access','cancelled'].includes(error.message)){
            const thread=previous.chat?.thread??previous.retryChat??previous.inbox?.threads.find(t=>t.id===retryId);
            if(thread?.id===retryId)update({...state,retryChat:thread});
          }
          throw error;
        });
        current(s);
        update({...state,...result});
      }catch(error){
        current(s);
        if(error instanceof Error&&error.message==='denied')update({step:'locked'});
        throw error;
      }
    });
  }
  function watchGroup(groupId:number){
    if(state.step!=='verified'||!state.approved||state.identity.role!=='PROFESSIONAL'||
      state.groups?.thread?.id!==groupId)return ()=>{};
    const {identity,groups}=state;
    const channel=groups.rows.find(row=>row.id===groupId)?.channel;
    if(!channel)return ()=>{};
    return watchChannel(channel,()=>state.step==='verified'&&state.groups?.thread?.id===groupId,
      async(access,s)=>({groups:await api.groupThread(access,identity.userId,identity.profileId,groups,groupId,s)}));
  }
  function watchChat(id:string){
    if(state.step!=='verified'||!state.approved||state.chat?.thread.id!==id)return ()=>{};
    const {identity,chat}=state;
    return watchChannel(id,()=>state.step==='verified'&&state.chat?.thread.id===id,async(access,s)=>{
      for(let page=1;page<=100;page++){
        const links=await api.links(access,identity.profileId,page,s);
        current(s);
        const link=links.rows.find(item=>item.user===chat.thread.peer&&!item.pending);
        if(link)return {chat:await api.chat(access,identity.userId,chat.thread,link.label,s)};
        if(!links.more)break;
      }
      throw Error('chat-access');
    });
  }
  function watchChannel(id:string,selected:()=>boolean,read:(access:string,s:AbortSignal)=>Promise<{chat:Chat}|{groups:Groups}>){
    if(state.step!=='verified')return ()=>{};
    const {identity}=state;
    const ctrl=new AbortController();
    const s=ctrl.signal;
    let connection:ReturnType<typeof api.listen>|undefined;
    let retry:ReturnType<typeof setTimeout>|undefined;
    let delay=1500;
    let reading=false;
    let queued=false;
    function stop(){
      ctrl.abort();
      clearTimeout(retry);
      connection?.close();
      if(stopChat===stop)stopChat=undefined;
    }
    stopChat?.();
    stopChat=stop;
    if(state.live!==undefined)update({...state,live:undefined});
    function active(){
      return !s.aborted&&foreground()&&state.step==='verified'&&state.approved&&state.identity.userId===identity.userId&&state.identity.profileId===identity.profileId&&selected();
    }
    function offline(){
      if(!active()||retry)return;
      if(state.step==='verified')update({...state,live:false});
      connection?.close();
      retry=setTimeout(()=>{retry=undefined;void connect();},delay);
      delay=Math.min(30000,delay*2);
    }
    async function refresh(access:string){
      if(!active())return;
      if(reading){queued=true;return;}
      reading=true;
      try{
        const next=await read(access,s);
        if(active()&&state.step==='verified'&&!retry){
          delay=1500;
          update({...state,...next,live:true});
        }
      }catch(error){
        if(!active())return;
        if(error instanceof Error&&['denied','chat-access','group-check'].includes(error.message))lock();
        else offline();
      }finally{
        reading=false;
        if(queued&&!retry&&active()){queued=false;void refresh(access);}
      }
    }
    async function connect(){
      try{
        const saved=JSON.parse((await serial(vault.read))??'null');
        if(!active())return;
        if(!token(saved?.access)||saved.userId!==identity.userId||saved.profileId!==identity.profileId||
          saved.role!==identity.role){lock();return;}
        connection=api.listen(saved.access,id,()=>void refresh(saved.access),offline);
      }catch{offline();}
    }
    void connect();
    return stop;
  }
  async function audio(message:string,create:typeof import('./attachment').createAttachment,s:AbortSignal){
    return (await messageFile(message,'AUDIO',create,s)).bytes;
  }
  const reports=new Map<string,'unknown'|'sent'>();
  function reportMessage(channel:string,id:string,reason:import('../api/proApi').ReportReason){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved)throw Error('denied');
      const {identity,chat,groups}=state;
      const group=groups?.rows.find(row=>row.id===groups.thread?.id&&row.channel===channel&&!row.archived);
      const personal=chat?.thread.id===channel?chat:undefined;
      const target=(personal?.messages??(group?groups?.thread?.messages:undefined))?.find(item=>item.id===id&&!item.mine);
      if(!target||(!personal&&(!group||identity.role!=='PROFESSIONAL')))throw Error('chat-access');
      const key=identity.userId+'/'+channel+'/'+id;
      const prior=reports.get(key);
      if(prior)throw Error('report-'+prior);
      const allowed=()=>state.step==='verified'&&state.approved&&state.identity===identity&&foreground()&&!s.aborted&&
        (personal?state.chat===personal:state.groups===groups);
      const access=await approvedAccess(identity,s,allowed);
      let senders:number[]=[];
      if(personal){
        for(let page=1;page<=100;page++){
          const links=await api.links(access,identity.profileId,page,s);
          current(s);
          if(links.rows.some(row=>!row.pending&&row.user===personal.thread.peer)){
            senders=[personal.thread.peer];break;
          }
          if(!links.more)break;
        }
      }else if(group){
        const fresh=await api.groups(access,identity.userId,identity.profileId,s);
        senders=fresh.rows.find(row=>row.id===group.id&&row.channel===channel&&!row.archived)?.members??[];
      }
      if(!allowed()||!senders.length)throw Error('chat-access');
      await api.reportMessage(access,identity.userId,channel,target,senders,reason,s,()=>{
        if(!allowed())throw Error('chat-access');
        reports.set(key,'unknown');
      });
      current(s);
      reports.set(key,'sent');
    });
  }
  async function approvedAccess(identity:Identity,s:AbortSignal,allowed:()=>boolean){
    const saved=JSON.parse((await serial(vault.read))??'null');
    if(!allowed()||!token(saved?.access)||saved.userId!==identity.userId||saved.profileId!==identity.profileId)
      throw Error('denied');
    // Keep the current screen mounted during this check. A full refresh replaces it.
    const profile=await api.profile(saved.access,s);
    if(!allowed())throw Error('denied');
    if(profile.status===401||profile.status===403){lock();throw Error('denied');}
    if(profile.status!==200)throw Error('unavailable');
    const account=profile.data;
    if(account.id!==identity.profileId||account.user_id!==identity.userId||account.role!==identity.role||
      applicationOf(account,identity.role).status!=='approved'){
      lock();throw Error('denied');
    }
    return saved.access;
  }
  async function resourceFile(id:number,load:typeof import('./attachment').downloadResource,s:AbortSignal){
    if(state.step!=='verified'||!state.approved||!state.library)throw Error('denied');
    const {identity,library}=state;
    const row=library.rows.find(item=>item.id===id);
    const allowed=()=>state.step==='verified'&&state.approved&&state.library===library&&
      state.identity.userId===identity.userId&&foreground()&&!s.aborted;
    if(!row?.active||row.linkHost||!allowed())throw Error('denied');
    const access=await approvedAccess(identity,s,allowed);
    const file=await api.resourceFile(access,identity.userId,row,s,(path,origin,signal)=>{
      if(!allowed())throw Error('denied');
      return load(path,origin,signal);
    });
    const kind=row.kind==='PODCAST'?'AUDIO':row.kind;
    const matches=kind==='DOCUMENT'?['text/plain','application/pdf'].includes(file.mime):file.mime.startsWith(kind.toLowerCase()+'/');
    if(!allowed()||!matches){file.bytes.fill(0);throw Error('denied');}
    return file;
  }
  async function messageFile(message:string,kind:'IMAGE'|'FILE'|'VIDEO'|'AUDIO',
    create:typeof import('./attachment').createAttachment,s:AbortSignal){
    if(state.step!=='verified'||!state.approved||!state.chat)throw Error('denied');
    const {identity,chat}=state;
    const allowed=()=>state.step==='verified'&&state.approved&&state.identity.userId===identity.userId&&
      state.chat?.thread.id===chat.thread.id&&state.chat.messages.some(item=>item.id===message&&(kind==='AUDIO'?item.audio:item.attachment===kind));
    current(s);
    if(!allowed())throw Error('denied');
    const saved=JSON.parse((await serial(vault.read))??'null');
    current(s);
    if(!allowed()||!token(saved?.access)||saved.userId!==identity.userId||saved.profileId!==identity.profileId)
      throw Error('denied');
    let linked=false;
    for(let page=1;page<=100;page++){
      const links=await api.links(saved.access,identity.profileId,page,s);
      current(s);
      if(links.rows.some(row=>!row.pending&&row.user===chat.thread.peer)){linked=true;break;}
      if(!links.more)break;
    }
    if(!linked||!allowed())throw Error('chat-access');
    const file=await api.messageFile(saved.access,chat.thread.id,message,s,create);
    const matches=kind==='FILE'?['text/plain','application/pdf'].includes(file.mime):file.mime.startsWith(kind.toLowerCase()+'/');
      if(!allowed()||!foreground()||s.aborted||!matches){
      file.bytes.fill(0);throw Error('denied');
    }
    return file;
  }
  function openInbox(page=1){
    return work(async(access,previous,s)=>{
      const inbox=await api.inbox(access,previous.identity.userId,page,s);
      if(!inbox.threads.length)return {inbox};
      const labels=new Map<number,string>();
      for(let n=1;n<=100;n++){
        const links=await api.links(access,previous.identity.profileId,n,s);
        current(s);
        for(const link of links.rows)if(!link.pending)labels.set(link.user,link.label);
        if(!links.more||inbox.threads.every(t=>labels.has(t.peer)))break;
      }
      return {inbox:{...inbox,threads:inbox.threads.map(t=>({...t,label:labels.get(t.peer)}))}};
    });
  }
  function openPersonChat(id:number){
    return work(async(access,previous,s)=>{
      const selected=previous.links?.rows.find(item=>item.id===id&&!item.pending);
      if(!selected?.patient||previous.shared?.id!==id)throw Error('access');
      const {profileId,userId}=previous.identity;
      for(let page=1;page<=100;page++){
        const inbox=await api.inbox(access,userId,page,s);
        current(s);
        const thread=inbox.threads.find(item=>item.peer===selected.user);
        if(thread){
          // Revalidate the assignment after searching the inbox. Use the latest pseudonym.
          for(let n=1;n<=100;n++){
            const links=await api.links(access,profileId,n,s);
            current(s);
            const target=links.rows.find(item=>item.id===id);
            if(target){
              if(target.pending||target.patient!==selected.patient||target.user!==thread.peer)throw Error('access');
              return {chat:await api.chat(access,userId,thread,target.label,s)};
            }
            if(!links.more)break;
          }
          throw Error('access');
        }
        if(!inbox.more)throw Error('no-conversation');
      }
      throw Error('unavailable');
    });
  }
  function openChat(id:string,body?:string|Upload){
    return work(async(access,previous,s)=>{
      const thread=previous.inbox?.threads.find(item=>item.id===id)??previous.chat?.thread??previous.retryChat;
      if(!thread||thread.id!==id||(body!==undefined&&previous.chat?.thread.id!==id))throw Error('chat-access');
      let label='';
      for(let page=1;page<=100;page++){
        const links=await api.links(access,previous.identity.profileId,page,s);
        current(s);
        const link=links.rows.find(item=>item.user===thread.peer&&!item.pending);
        if(link){label=link.label;break;}
        if(!links.more)break;
      }
      if(!label)throw Error('chat-access');
      const chat=await api.chat(access,previous.identity.userId,thread,label,s,body);
      return {chat};
    },id);
  }
  function openAlerts(){
    return work(async(access,previous,s)=>({alerts:{items:await api.alerts(access,s),checkedAt:Date.now()}}));
  }
  function openAlertChat(alertId:number){
    return work(async(access,previous,s)=>{
      const receipt=previous.alerts?.receipt;
      if(!receipt||receipt.id!==alertId||receipt.result!=='mine'||!receipt.patient)throw Error('chat-access');
      const {profileId,userId}=previous.identity;
      let target:Links['rows'][number]|undefined;
      for(let page=1;page<=100;page++){
        const links=await api.links(access,profileId,page,s);
        current(s);
        target=links.rows.find(link=>!link.pending&&link.patient===receipt.patient);
        if(target||!links.more)break;
      }
      if(!target)throw Error('chat-access');
      for(let page=1;page<=100;page++){
        const inbox=await api.inbox(access,userId,page,s);
        current(s);
        const thread=inbox.threads.find(item=>item.peer===target.user);
        if(thread)return {chat:await api.chat(access,userId,thread,target.label,s)};
        if(!inbox.more)break;
      }
      throw Error('chat-access');
    });
  }
  function acknowledgeAlert(id:number){
    return work(async(access,previous,s)=>{
      const selected=previous.alerts?.items.find(item=>item.id===id);
      if(!selected||previous.alerts?.receipt?.result==='unknown')throw Error('alert-refresh');
      const items=await api.alerts(access,s);
      current(s);
      if(!items.some(item=>item.id===id&&item.time===selected.time))throw Error('alert-refresh');
      const checkedAt=Date.now();
      let receipt:AlertDesk['receipt'];
      try{receipt=await api.acknowledge(access,id,s);}
      catch(error){
        current(s);
        if(error instanceof Error&&error.message==='denied')throw error;
        receipt={id,result:'unknown'};
      }
      return {alerts:{items:items.filter(item=>item.id!==id),receipt,checkedAt}};
    });
  }
  function prepareRoom(id:number,ready:(room:Awaited<ReturnType<typeof api.appointment>>,
    transport:ReturnType<typeof api.callTransport>)=>void){
    return work(async(access,previous,s)=>{
      const {profileId,userId}=previous.identity;
      const meeting=previous.agenda?.kind==='consultations'&&previous.agenda.entries.find(row=>row.id===id);
      if(!meeting||meeting.code!=='IN_PROGRESS')throw Error('room-denied');
      const room=await api.appointment(access,profileId,userId,id,s);
      current(s);
      const active=()=>foreground()&&state.step==='verified'&&state.approved&&
        state.identity.userId===userId&&state.identity.profileId===profileId;
      ready(room,api.callTransport(access,active));
      return {};
    });
  }
  function openWithdrawals(page=1){
    return work(async(access,previous,s)=>({
      withdrawals:await api.withdrawals(access,page,s),payout:previous.payout
    }));
  }
  function submitWithdrawal(input:import('../screens/finance/withdrawalRules').WithdrawalRequest){
    return work(async(access,previous,s)=>{
      const wallet=previous.earnings?.wallet;
      if(!wallet||previous.payout)throw Error('payout-refused');
      try{return {payout:await api.submitWithdrawal(access,input,wallet,s)};}
      catch(error){
        current(s);
        if(error instanceof Error&&error.message!=='denied'&&state.step==='verified'&&state.approved)
          update({...state,earnings:previous.earnings});
        throw error;
      }
    });
  }
  function fileClaim(input:Claim){
    return work(async(access,previous,s)=>{
      if(!previous.earnings)throw Error('claim-changed');
      try{
        const claimReceipt=await api.fileClaim(access,previous.earnings,input,s);
        return {claimReceipt,claimOperation:input.operation};
      }catch(error){
        current(s);
        if(error instanceof Error&&!['denied','claim-changed','claim-check','claim-existing'].includes(error.message)&&
          state.step==='verified'&&state.approved)update({...state,earnings:previous.earnings});
        throw error;
      }
    });
  }
  function openDisputes(page=1){
    return work(async(access,_previous,s)=>({disputes:await api.disputes(access,page,s)}));
  }
  function openActivity(month:string){
    return work(async(access,_,s)=>({activity:await api.activity(access,month,s)}));
  }
  function openEarnings(page=1){
    return work(async(access,previous,s)=>({earnings:await api.earnings(access,page,s)}));
  }
  function noticePreferences(key?:import('../api/proApi').NoticeChoice){
    return work(async(access,previous,s)=>{
      const base=previous.preferences;
      if(key!==undefined&&!base)throw Error('notice-settings');
      return {preferences:await api.noticePreferences(access,previous.identity.userId,s,
        key!==undefined&&base?{key,base}:undefined)};
    });
  }
  function openNotices(page=1,read?:number){
    return work(async(access,previous,s)=>{
      if(read!==undefined&&(previous.notices?.page!==page||!previous.notices.items.some(item=>item.id===read&&!item.read)))throw Error('notice-check');
      return {notices:await api.notices(access,previous.identity.userId,page,s,read)};
    });
  }
  function watchIncoming(receive:(value?:Invitation)=>void){
    if(state.step!=='verified'||!state.approved)return ()=>{};
    const owner=state.identity;
    const ctrl=new AbortController();
    let timer:ReturnType<typeof setTimeout>|undefined;
    function active(){
      return !ctrl.signal.aborted&&foreground()&&state.step==='verified'&&state.approved&&
        state.identity.userId===owner.userId&&state.identity.profileId===owner.profileId;
    }
    function stop(){ctrl.abort();clearTimeout(timer);listeners.delete(check);}
    function check(){if(!active())stop();}
    async function poll(){
      let delay=6000;
      try{
        const saved=JSON.parse((await serial(vault.read))??'null');
        if(!active()||!token(saved?.access)||saved.userId!==owner.userId||saved.profileId!==owner.profileId)return;
        const invitation=await api.incomingVisit(saved.access,owner.profileId,owner.userId,ctrl.signal);
        if(active()&&!request)receive(invitation);
        if(invitation)delay=3000;
      }catch{
        if(active())receive(undefined);
        delay=15000;
      }
      if(active())timer=setTimeout(()=>void poll(),delay);
    }
    listeners.add(check);
    void poll();
    return stop;
  }
  function answerIncoming(invitation:Invitation,choice:'accept'|'reject',
    ready:(visit:Invitation,transport:ReturnType<typeof api.callTransport>)=>void){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved||!['accept','reject'].includes(choice))throw Error('denied');
      const {userId,profileId,role}=state.identity;
      const active=()=>foreground()&&!s.aborted&&state.step==='verified'&&state.approved&&
        state.identity.userId===userId&&state.identity.profileId===profileId;
      const saved=JSON.parse((await serial(vault.read))??'null');
      if(!active()||!token(saved?.access)||saved.userId!==userId||saved.profileId!==profileId)throw Error('denied');
      const profile=await api.profile(saved.access,s);
      current(s);
      if(profile.status===401||profile.status===403){lock();throw Error('denied');}
      if(profile.status!==200)throw Error('unavailable');
      if(profile.data.id!==profileId||profile.data.user_id!==userId||profile.data.role!==role||
        applicationOf(profile.data,role).status!=='approved'){lock();throw Error('denied');}
      const visit=await api.incomingVisit(saved.access,profileId,userId,s,invitation.callId);
      current(s);
      if(!visit||visit.callId!==invitation.callId||visit.user!==invitation.user||visit.peer!==invitation.peer||
        visit.id!==invitation.id||visit.media!==invitation.media)throw Error('room-denied');
      const transport=api.callTransport(saved.access,active);
      const result=await transport.post('/api/calls/'+choice+'_call/'+visit.callId+'/',{});
      current(s);
      const row=result.data;
      if(result.status!==200||row.id!==visit.callId||row.caller!==visit.peer||row.receiver!==userId||
        row.call_type!==visit.media||row.consultation!==visit.id||
        row.status!==(choice==='accept'?'active':'cancelled'))throw Error('unavailable');
      if(choice==='accept')ready(visit,transport);
    });
  }
  function watchNotices(received:()=>void){
    if(state.step!=='verified'||!state.approved)return ()=>{};
    const owner=state.identity;
    let socket:ReturnType<typeof api.listen>|undefined;
    let retry:ReturnType<typeof setTimeout>|undefined;
    let pending:AbortController|undefined;
    let stopped=false;
    let delay=1500;
    function active(){
      return !stopped&&foreground()&&state.step==='verified'&&state.approved&&
        state.identity.userId===owner.userId&&state.identity.profileId===owner.profileId&&state.identity.role===owner.role;
    }
    function stop(){
      stopped=true;clearTimeout(retry);pending?.abort();socket?.close();
      listeners.delete(check);
    }
    function check(){if(!active())stop();}
    function reconnect(){
      if(!active()||retry)return;
      pending?.abort();
      retry=setTimeout(()=>{retry=undefined;void connect();},delay);
      delay=Math.min(30000,delay*2);
    }
    async function sync(access:string){
      pending?.abort();
      const ctrl=pending=new AbortController();
      try{
        const ids=await api.unreadIds(access,owner.userId,ctrl.signal);
        if(ctrl.signal.aborted||!active()||state.step!=='verified')return;
        const shown=state.notices?.items;
        if(ids.some(id=>!shown?.some(item=>item.id===id)))received();
      }catch(error){
        if(ctrl.signal.aborted||!active())return;
        if(error instanceof Error&&error.message==='denied'){stop();return;}
        retry=setTimeout(()=>{retry=undefined;if(active())void sync(access);},15000);
      }
    }
    async function connect(){
      try{
        const saved=JSON.parse((await serial(vault.read))??'null');
        if(!active()||!token(saved?.access)||saved.userId!==owner.userId||saved.profileId!==owner.profileId||saved.role!==owner.role)return;
        socket=api.listen(saved.access,'notifications',()=>{if(active())received();},()=>{
          clearTimeout(retry);retry=undefined;reconnect();
        },()=>{if(active()){delay=1500;void sync(saved.access);}});
      }catch{reconnect();}
    }
    listeners.add(check);
    void connect();
    return stop;
  }
  function openLibrary(){
    return work(async(access,previous,s)=>({library:await api.library(access,previous.identity.userId,s)}));
  }
  function archiveResource(id:number){
    return work(async(access,previous,s)=>{
      const list=previous.library;
      const base=list?.rows.find(row=>row.id===id);
      if(!list||!base)throw Error('draft-conflict');
      const saved=await api.archiveResource(access,previous.identity.userId,base,s);
      return {library:{rows:list.rows.map(row=>row.id===id?saved:row)}};
    });
  }
  function unpublish(id:number){
    return work(async(access,previous,s)=>{
      const list=previous.library;
      const base=list?.rows.find(row=>row.id===id);
      if(!list||!base)throw Error('draft-conflict');
      const saved=await api.unpublish(access,previous.identity.userId,base,s);
      return {library:{rows:list.rows.map(row=>row.id===id?saved:row)}};
    });
  }
  function saveDraft(input:import('../api/proApi').ResourceDraft){
    return work(async(access,previous,s)=>{
      const list=previous.library;
      if(!list)throw Error('draft-conflict');
      const base=list.rows.find(row=>row.id===input.id);
      const saved=await api.draft(access,previous.identity.userId,input,s,base);
      return {library:{rows:[saved,...list.rows.filter(item=>item.id!==saved.id)]}};
    });
  }
  function openGroupThread(id:number,text?:string){
    return work(async(access,previous,s)=>{
      const {userId,profileId,role}=previous.identity;
      if(role!=='PROFESSIONAL'||!previous.groups)throw Error('group-check');
      return {groups:await api.groupThread(access,userId,profileId,previous.groups,id,s,text)};
    });
  }
  function openGroups(input?:GroupChange){
    return work(async(access,previous,s)=>{
      const {userId,profileId,role}=previous.identity;
      if(role!=='PROFESSIONAL'||(input&&!previous.groups))throw Error('group-check');
      const groups=input?await api.changeGroup(access,userId,profileId,previous.groups!,input,s):
        await api.groups(access,userId,profileId,s);
      return {groups};
    });
  }
  function watchShared(id:number,unavailable:(reason:string)=>void){
    if(state.step!=='verified'||!state.approved||state.shared?.id!==id)return ()=>{};
    const {identity}=state;
    const link=state.links?.rows.find(row=>row.id===id&&!row.pending);
    if(!link)return ()=>{};
    let expected=state.shared;
    const ctrl=new AbortController();
    let timer:ReturnType<typeof setTimeout>;
    function active(){
      return !ctrl.signal.aborted&&foreground()&&state.step==='verified'&&state.approved&&
        state.identity===identity&&state.shared===expected;
    }
    function stop(){
      clearTimeout(timer);
      listeners.delete(check);
      ctrl.abort();
    }
    function check(){if(!active())stop();}
    async function refresh(){
      if(!active()){stop();return;}
      try{
        const access=await approvedAccess(identity,ctrl.signal,active);
        if(!active())return;
        const file=await api.shared(access,identity.profileId,link!,ctrl.signal);
        if(!active()||state.step!=='verified')return;
        expected={id,file};
        update({...state,shared:expected});
        if(active())timer=setTimeout(refresh,60000);
      }catch(error){
        if(!active()||state.step!=='verified')return;
        stop();
        const code=error instanceof Error?error.message:'unavailable';
        if(code==='denied'){lock();return;}
        update({...state,shared:undefined});
        unavailable(code==='access'?'access':'unavailable');
      }
    }
    listeners.add(check);
    timer=setTimeout(refresh,60000);
    return stop;
  }
  function openShared(id:number){
    return work(async(access,previous,s)=>{
      const link=previous.links?.rows.find(item=>item.id===id);
      if(!link||link.pending)throw Error('access');
      const file=await api.shared(access,previous.identity.profileId,link,s);
      return {links:previous.links,shared:{id,file}};
    });
  }
  function openLinks(page=1){
    return work(async(access,previous,s)=>({links:await api.links(access,previous.identity.profileId,page,s)}));
  }
  function closeLink(id:number){
    return work(async(access,previous,s)=>{
      const link=previous.links?.rows.find(row=>row.id===id&&!row.pending);
      if(!link||previous.shared?.id!==id)throw Error('access');
      const owner=previous.identity.profileId;
      await api.closeLink(access,owner,link,s);
      current(s);
      const links=await api.links(access,owner,1,s).catch(error=>{
        if(error instanceof Error&&error.message==='denied')throw error;
        throw Error('link-check');
      });
      if(links.rows.some(row=>row.id===id))throw Error('link-check');
      return {links,shared:undefined,chat:undefined,retryChat:undefined,inbox:undefined};
    });
  }
  function decideLink(id:number,decision:'accept'|'reject'){
    return work(async(access,previous,s)=>{
      const link=previous.links?.rows.find(item=>item.id===id);
      if(!link?.pending)throw Error('link-changed');
      const owner=previous.identity.profileId;
      await api.decide(access,owner,link,decision,s);
      current(s);
      try{return {links:await api.links(access,owner,1,s)};}
      catch(error){
        if(error instanceof Error&&error.message==='denied')throw error;
        throw Error('link-check');
      }
    });
  }
  function openDay(){
    return work(async(access,previous,s)=>({day:await api.day(access,previous.identity.profileId,s)}));
  }
  function openEntry(id:number){
    return work(async(access,previous,s)=>{
      if(!previous.day?.entries?.some(item=>item.id===id))throw Error('agenda-conflict');
      return {agenda:await api.entry(access,previous.identity.profileId,id,s)};
    });
  }
  function absenceMeeting(id:number){
    return work(async(access,previous,s)=>{
      const review=previous.absence;
      if(!review||review.result||!review.check.meetings.some(item=>item.id===id))throw Error('agenda-conflict');
      return {agenda:await api.entry(access,previous.identity.profileId,id,s),absence:undefined};
    });
  }
  function absence(range:AbsenceRange,ids?:readonly number[]){
    const {from,to}=range;
    return work(async(access,previous,s)=>{
      const owner=previous.identity.profileId;
      const midnight=(value:number)=>new Date(value).setHours(0,0,0,0);
      if(from!==midnight(from)||to!==midnight(to)||checkRange({from,to},midnight(Date.now())))throw Error('interval');
      if(ids===undefined){
        const check:Review={range:{from,to},slots:[],meetings:[],complete:true};
        for(const kind of ['slots','consultations'] as const){
          const seen=new Set<number>();
          for(let page=1;page<=100;page++){
            current(s);
            const {status,agenda}=await api.agenda(access,kind,page,owner,s);
            if(status===401||status===403)throw Error('denied');
            if(status===429)throw Error('limited');
            if(!agenda)throw Error('unavailable');
            if(agenda.partial)check.complete=false;
            const before=seen.size;
            for(const row of agenda.entries){
              if(seen.has(row.id)){check.complete=false;continue;}
              seen.add(row.id);
              if(!inRange(row,check.range))continue;
              if(kind==='slots'&&row.code==='AVAILABLE'&&row.start!==null&&row.start>Date.now()&&row.end!==from)
                check.slots.push(row);
              if(kind==='consultations'&&['REQUESTED','SCHEDULED','CONFIRMED','IN_PROGRESS'].includes(row.code))
                check.meetings.push(row);
            }
            if(!agenda.next)break;
            if(page===100||seen.size===before){check.complete=false;break;}
          }
        }
        return {absence:{check}};
      }
      const prior=previous.absence;
      const check=prior?.check;
      if(!check?.complete||prior?.result||check.range.from!==from||check.range.to!==to||
        !ids.length||ids.length!==check.slots.length||check.slots.some((row,i)=>row.id!==ids[i]))throw Error('agenda-conflict');
      const original:Agenda={kind:'slots',entries:check.slots,page:1,next:false,partial:false};
      let closed=0;
      for(const slot of check.slots){
        current(s);
        if(!slot.start||slot.start<=Date.now())break;
        try{
          await api.changeSlot(access,owner,original,{action:'remove',id:slot.id},s);
          closed++;
        }catch(error){
          current(s);
          if(error instanceof Error&&error.message==='denied')throw error;
          // A timeout can follow a successful removal. Stop and require a new review.
          break;
        }
      }
      return {absence:{check,result:{closed,left:check.slots.length-closed}},agenda:undefined,day:undefined};
    });
  }
  function openHistory(filter:import('../screens/history/historyRules').HistoryFilter,page=1,id?:number){
    return work(async(access,previous,s)=>{
      const {profileId,userId}=previous.identity;
      if(id===undefined)return {history:await api.history(access,profileId,userId,filter,page,s),historyEntry:undefined};
      const list=previous.history;
      if(list?.filter!==filter||list.page!==page||!list.entries.some(item=>item.id===id))throw Error('unavailable');
      return {historyEntry:await api.historyEntry(access,profileId,userId,filter,id,s)};
    });
  }
  function openAgenda(kind:AgendaKind,page=1){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved)throw Error('denied');
      const account=state.identity;
      const access=await loadSaved(s,account);
      current(s);
      if(!state.approved)throw Error('denied');
      const {status,agenda}=await api.agenda(access,kind,page,account.profileId,s);
      current(s);
      if(status===403||status===401){update({step:'locked'});throw Error('denied');}
      if(status===429)throw Error('limited');
      if(!agenda)throw Error('unavailable');
      update({...state,agenda});
    });
  }
  function chooseSlot(id:number,page=1){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved||state.agenda?.kind!=='consultations')throw Error('denied');
      const {identity,agenda}=state;
      const access=await loadSaved(s,identity);
      current(s);
      if(!state.approved)throw Error('denied');
      const result=await api.agenda(access,'slots',page,identity.profileId,s);
      current(s);
      if(!result.agenda)throw Error('unavailable');
      update({...state,agenda:{...agenda,options:result.agenda,moving:id}});
    });
  }
  function changeSlot(change:SlotChange){return changeAgenda('slots',change);}
  function changeMeeting(change:MeetingChange){return changeAgenda('consultations',change);}
  function changeAgenda(kind:AgendaKind,change:SlotChange|MeetingChange){
    return run(async s=>{
      if(state.step!=='verified'||!state.approved||state.agenda?.kind!==kind)throw Error('denied');
      const {identity,agenda}=state;
      const access=await loadSaved(s,identity);
      current(s);
      if(!state.approved)throw Error('denied');
      try{
        if(kind==='slots')await api.changeSlot(access,identity.profileId,agenda,change as SlotChange,s);
        else await api.changeMeeting(access,identity.profileId,agenda,change as MeetingChange,s);
      }catch(error){
        current(s);
        if(error instanceof Error&&error.message==='denied')update({step:'locked'});
        if(error instanceof Error&&['offline','timeout'].includes(error.message))throw Error('agenda-unknown');
        throw error;
      }
      current(s);
      try{
        const result=await api.agenda(access,agenda.kind,1,identity.profileId,s);
        current(s);
        if(!result.agenda)throw Error('unavailable');
        update({...state,agenda:result.agenda});
      }catch{
        current(s);
        throw Error('reload-agenda');
      }
    });
  }
  return {reportMessage,savePrice,openGroupThread,openGroups,openLibrary,archiveResource,unpublish,saveDraft,noticePreferences,openNotices,watchNotices,watchIncoming,answerIncoming,openWithdrawals,submitWithdrawal,fileClaim,openDisputes,openActivity,openEarnings,openEntry,audio,messageFile,resourceFile,prepareRoom,watchGroup,watchChat,openAlerts,openAlertChat,acknowledgeAlert,openInbox,openPersonChat,openChat,watchShared,openShared,openLinks,closeLink,decideLink,openDay,chooseSlot,changeMeeting,changeSlot,absenceMeeting,absence,openHistory,openAgenda,savePresentation,addDocument,refresh,register,forgot,reset,login,verify,resend,unlock,logout,restore,lock,snapshot:()=>state,
    subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener);};}};
}

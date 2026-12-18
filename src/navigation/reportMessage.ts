import {AppState} from 'react-native';
import type {ReportReason} from '../api/proApi';
import {session} from './proRuntime';

type Snapshot=ReturnType<typeof session.snapshot>;
export function selectReport(state:Snapshot,channel:string,id:string){
  if(state.step!=='verified'||!state.approved||state!==session.snapshot()||AppState.currentState!=='active')return;
  const {identity,chat,groups}=state;
  const group=groups?.rows.find(row=>row.channel===channel&&row.id===groups.thread?.id&&!row.archived);
  const personal=chat?.thread.id===channel?chat:undefined;
  const rows=personal?.messages??(group&&identity.role==='PROFESSIONAL'?groups?.thread?.messages:undefined);
  const item=rows?.find(row=>row.id===id&&!row.mine);
  if(!item)return;
  const text='body' in item?item.body:item.text;
  const author='author' in item?item.author:personal?.label;
  const current=()=>{
    const next=session.snapshot();
    return AppState.currentState==='active'&&next.step==='verified'&&next.approved&&next.identity===identity&&
      (personal?next.chat===personal:next.groups===groups);
  };
  return {channel,message:{id,text,time:item.time,author},current,
    async submit(reason:ReportReason){
      if(!current())throw Error('chat-access');
      await session.reportMessage(channel,id,reason);
    }};
}
export type Selection=NonNullable<ReturnType<typeof selectReport>>;

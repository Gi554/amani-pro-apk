/** Give WebRTC time to recover without extending the deadline on duplicate events. */
export function callRecovery(interrupt:()=>void,ringing:()=>number=()=>90000){
  let timer:ReturnType<typeof setTimeout>|undefined;
  let stopped=false;
  let phase:'idle'|'pending'|'active'|'connected'='idle';
  function waitFor(status:string){
    if(stopped||phase==='connected'||phase==='active'||phase===status)return;
    if(status!=='pending'&&status!=='active')return;
    phase=status;
    // Ringing and establishing media have separate, non-renewable deadlines.
    clear();
    timer=setTimeout(expire,status==='pending'?ringing():30000);
  }
  function expire(){
    stop();
    interrupt();
  }
  function clear(){
    clearTimeout(timer);
    timer=undefined;
  }
  function stop(){
    stopped=true;
    clear();
  }
  function state(value:string){
    if(stopped)return;
    if(value==='connected'){
      phase='connected';
      clear();
    }else if(value==='disconnected'&&timer===undefined){
      timer=setTimeout(expire,20000);
    }
  }
  return {state,waitFor,stop};
}

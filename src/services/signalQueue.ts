import type {createCalls} from './calls';
type Frame=Awaited<ReturnType<ReturnType<typeof createCalls>['signals']>>[number];
type Peer={
  describe:(type:'offer'|'answer',sdp:string)=>Promise<void>;
  candidate:(data:object)=>Promise<void>;
};

export function signalQueue(remote:number,caller:boolean,peer:Peer){
  const seen=new Set<string>();
  let ready=false;
  const expected=caller?'answer':'offer';
  return async function apply(rows:Frame[]){
    const other=rows.filter(r=>r.sender===remote);
    if(!ready){
      const description=other.find(r=>r.kind===expected);
      if(!description)return;
      const data=description.data as {type?:string;sdp?:string};
      if(data.type!==expected||!data.sdp||typeof data.sdp!=='string')throw Error('invalid-description');
      await peer.describe(expected,data.sdp);
      ready=true;
    }
    for(const row of other){
      if(row.kind!=='ice_candidate'||seen.has(row.id))continue;
      await peer.candidate(row.data);
      seen.add(row.id);
    }
  };
}

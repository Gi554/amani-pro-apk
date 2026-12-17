const formats:Record<string,string>={
  'application/pdf':'pdf','text/plain':'txt','image/jpeg':'jpg','image/png':'png','image/webp':'webp',
  'image/gif':'gif','audio/mpeg':'mp3','audio/aac':'aac','audio/wav':'wav','audio/x-wav':'wav',
  'audio/mp4':'m4a','audio/x-m4a':'m4a','audio/ogg':'ogg','audio/webm':'webm',
  'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'
};
type Download=(url:string,options:RequestInit)=>Promise<Response>;
type Get=(path:string,signal?:AbortSignal)=>Promise<{status:number;data:unknown}>;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export function createAttachment(get:Get,origin:string,download:Download=fetch){
  return async function load(thread:string,id:string,signal:AbortSignal){
    if(!uuid.test(thread)||!uuid.test(id))throw Error('invalid-message');
    const {status,data}=await get('/api/messaging/messages/'+id+'/',signal);
    const item=data as Record<string,unknown>|null;
    if(status!==200||item?.conversation!==thread||item.id!==id||typeof item.file!=='string'||
       !['FILE','AUDIO','VIDEO','IMAGE'].includes(String(item.type)))throw Error('invalid-attachment');
    return downloadMedia(item.file,origin,signal,download);
  };
}

export type PreviewLoader=(signal:AbortSignal)=>Promise<{bytes:Uint8Array;mime:string}>;
export async function downloadMedia(path:string,origin:string,signal:AbortSignal,download:Download=fetch){
    if(signal.aborted)throw Error('cancelled');
    const url=new URL(path,origin);
    if(url.protocol!=='https:'||url.origin!==origin||url.username||url.password||url.search||url.hash||
      !/^\/api\/media\/[A-Za-z0-9_.:-]+\/[^/]+$/.test(url.pathname))throw Error('invalid-media-url');
    const reply=await download(url.href,{signal,credentials:'omit',redirect:'error'});
    if(!reply.ok||reply.redirected||signal.aborted)throw Error('attachment-unavailable');
    const mime=reply.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()??'';
    const extension=formats[mime];
    if(typeof extension!=='string')throw Error('unsupported');
    const limit=32*1024*1024;
    if(Number(reply.headers.get('content-length'))>limit)throw Error('too-large');
    const bytes=new Uint8Array(await reply.arrayBuffer());
    if(signal.aborted||!bytes.length||bytes.length>limit){bytes.fill(0);throw Error('invalid-size');}
    return {bytes,mime,extension};
}

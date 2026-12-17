const formats = new Map<string, ['IMAGE'|'VIDEO'|'AUDIO'|'FILE',string,number]>([
  ['image/jpeg',['IMAGE','jpg',5]], ['image/png',['IMAGE','png',5]],
  ['image/gif',['IMAGE','gif',5]], ['image/webp',['IMAGE','webp',5]],
  ['application/pdf',['FILE','pdf',10]], ['text/plain',['FILE','txt',10]],
  ['audio/mpeg',['AUDIO','mp3',10]], ['audio/mp4',['AUDIO','m4a',10]],
  ['audio/ogg',['AUDIO','ogg',10]], ['audio/webm',['AUDIO','webm',10]],
  ['audio/wav',['AUDIO','wav',10]], ['audio/x-wav',['AUDIO','wav',10]],
  ['video/mp4',['VIDEO','mp4',25]], ['video/webm',['VIDEO','webm',25]],
  ['video/quicktime',['VIDEO','mov',25]],
]);
export const attachmentTypes = [...formats.keys()];
export type SelectedFile = {uri:string;type:string;size:number};

export function describeAttachment({uri,type,size}:SelectedFile){
  const format=formats.get(type);
  if(!format || !/^content:\/\/[^/]+\/.+/.test(uri))throw Error('unsupported');
  const [kind,extension,limit]=format;
  if(!Number.isSafeInteger(size)||size<=0)throw Error('invalid-size');
  if(size>limit*1024*1024)throw Error('too-large-'+limit);
  return {kind,extension,part:{uri,type,name:'piece.'+extension}};
}

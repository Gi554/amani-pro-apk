import deployment from '../../deployment.cjs';
import {useEffect,useRef,useState} from 'react';
import {File} from 'expo-file-system';
import {SignUpScreen,toSignUpError} from '../screens/signup';
import {evidencePart,evidenceTypes,prepareRegistration} from '../services/registration';

type Props={visible:boolean;busy:boolean;reason:string;back:()=>void;
  submit:(prepare:()=>ReturnType<typeof prepareRegistration>)=>void};

export function RegistrationForm({visible,busy,reason,back,submit}:Props){
  const [file,attach]=useState<File>();
  const [problem,warn]=useState(false);
  const picking=useRef(false);
  const generation=useRef(0);
  useEffect(()=>()=>{generation.current++;},[]);
  async function pick(){
    if(picking.current||busy)return;
    const attempt=++generation.current;
    picking.current=true;
    warn(false);
    try{
      const result=await File.pickFileAsync({mimeTypes:evidenceTypes});
      if(result.canceled||generation.current!==attempt)return;
      evidencePart(result.result);
      attach(result.result);
    }catch{if(generation.current===attempt)warn(true);}
    finally{picking.current=false;}
  }
  return <SignUpScreen hidden={!visible} testOnly={deployment.testOnly} submitting={busy}
    initialTimezone={Intl.DateTimeFormat().resolvedOptions().timeZone||''}
    error={problem?'document':reason?toSignUpError(reason):undefined}
    document={file?{name:file.name,type:file.type,size:file.size}:undefined}
    onPickDocument={()=>void pick()} onRemoveDocument={()=>{generation.current++;attach(undefined);warn(false);}}
    onSubmit={(role,values)=>submit(()=>prepareRegistration({...values,role,document:file}))}
    onBack={back}/>;
}

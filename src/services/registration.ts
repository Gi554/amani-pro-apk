export type Evidence={uri:string;type:string;size:number};
export type Registration={
  role:'PROFESSIONAL'|'VOLUNTEER'; email:string; password:string; confirmation:string;
  firstName:string; lastName:string; phone:string; gender:'MALE'|'FEMALE'|'';
  bio:string; languages:string; country:string; timezone:string;
  specialty:string; years:string; motivation:string; availability:string;
  document?:Evidence; title:string;
};

const formats=new Map([
  ['application/pdf','pdf'],['image/jpeg','jpg'],['image/png','png'],['image/webp','webp'],
  ['text/plain','txt'],['application/msword','doc'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document','docx']
]);
export const evidenceTypes=[...formats.keys()];
export function evidencePart(file:Evidence){
  const {uri,type,size}=file;
  const ext=formats.get(type);
  if(!ext||!/^content:\/\/[^/]+\/.+/.test(uri)||!Number.isSafeInteger(size)||size<=0||size>10*1024*1024){
    throw Error('document');
  }
  return {uri,type,name:'justificatif.'+ext};
}

export function prepareRegistration(input:Registration){
  const {role,gender,password}=input;
  const email=input.email.trim().toLowerCase();
  const phone=input.phone.replace(/[ ().-]/g,'');
  const languages=[...new Set(input.languages.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean))];
  if(role!=='PROFESSIONAL'&&role!=='VOLUNTEER')throw Error('role');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw Error('email');
  if(!/^\+?\d{9,15}$/.test(phone))throw Error('phone');
  if(![input.firstName,input.lastName].every(s=>Array.from(s.trim()).length>=2&&Array.from(s.trim()).length<=150))throw Error('name');
  if(!gender||!['MALE','FEMALE'].includes(gender))throw Error('gender');
  if(!input.country.trim()||!input.timezone.trim()||!languages.length)throw Error('location');
  if(Array.from(input.bio.trim()).length<30)throw Error('bio');
  if(password!==password.trim()||Array.from(password).length<8)throw Error('password');
  if(password!==input.confirmation)throw Error('mismatch');
  const form=new FormData();
  const fields:Record<string,string>={
    first_name:input.firstName.trim(),last_name:input.lastName.trim(),email,phone_number:phone,
    password,gender,bio:input.bio.trim(),languages:JSON.stringify(languages),
    country:input.country.trim(),timezone:input.timezone.trim()
  };
  if(role==='PROFESSIONAL'){
    if(!input.specialty.trim()||!/^\d+$/.test(input.years)||!Number.isSafeInteger(Number(input.years))||Number(input.years)<1)throw Error('experience');
    if(!input.document)throw Error('required-document');
    fields.role=role;
    fields.specialty=input.specialty.trim();
    fields.years_of_experience=input.years;
  }else{
    if(Array.from(input.motivation.trim()).length<30||!input.availability.trim())throw Error('commitment');
    fields.motivation=input.motivation.trim();
    fields.availability=input.availability.trim();
  }
  for(const [key,value] of Object.entries(fields))form.append(key,value);
  if(input.document){
    form.append('certification_name',input.title.trim()||'Justificatif');
    form.append('certification_document',evidencePart(input.document) as unknown as Blob);
  }
  return {form,email,role};
}

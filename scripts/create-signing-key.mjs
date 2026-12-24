// À lancer une seule fois, par le propriétaire, sur son ordinateur : node scripts/create-signing-key.mjs
// Crée la clé permanente d'Amani Pro hors du dépôt, puis l'envoie aux secrets GitHub.
// Le mot de passe et la clé ne sont jamais affichés.
import {execFileSync} from 'node:child_process';
import {randomBytes, X509Certificate} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';

const repo='Gi554/amani-pro-apk';
export const files={key:'amani-pro.p12',password:'mot-de-passe.txt',certificate:'certificat.pem'};

function findOpenssl(){
  const git=process.env.ProgramFiles?[join(process.env.ProgramFiles,'Git/usr/bin/openssl.exe'),
    join(process.env.ProgramFiles,'Git/mingw64/bin/openssl.exe')]:[];
  return git.find(existsSync)??'openssl';
}

/** Ne remplace jamais une clé existante : la perdre empêcherait toute mise à jour. */
export function createKey(folder,openssl=findOpenssl()){
  mkdirSync(folder); // Échoue si le dossier existe déjà.
  const password=randomBytes(24).toString('base64url');
  const env={...process.env,AMANI_KEY_PASSWORD:password};
  const run=(...args)=>execFileSync(openssl,args,{env,stdio:['ignore','ignore','pipe']});
  const temporary=join(folder,'temporaire.pem');
  try{
    writeFileSync(join(folder,files.password),password,{mode:0o600,flag:'wx'});
    run('req','-x509','-newkey','rsa:4096','-sha256','-days','10950','-subj','/CN=Amani Pro',
      '-keyout',temporary,'-passout','env:AMANI_KEY_PASSWORD','-out',join(folder,files.certificate));
    run('pkcs12','-export','-name','amani-pro','-inkey',temporary,'-passin','env:AMANI_KEY_PASSWORD',
      '-in',join(folder,files.certificate),'-out',join(folder,files.key),'-passout','env:AMANI_KEY_PASSWORD');
  }finally{rmSync(temporary,{force:true});}
}

/** Empreinte publique du certificat, au format affiché par apksigner. */
export const fingerprint=folder=>new X509Certificate(readFileSync(join(folder,files.certificate)))
  .fingerprint256.replaceAll(':','').toLowerCase();

export function sendKey(folder,gh=(args,input)=>execFileSync('gh',args,{input,encoding:'utf8',stdio:['pipe','pipe','inherit']})){
  if(/AMANI_PRO_KEYSTORE_BASE64/.test(gh(['secret','list','--repo',repo])))
    throw Error('Une clé est déjà enregistrée sur GitHub. Rien n’a été changé.');
  const secret=(name,value)=>gh(['secret','set',name,'--repo',repo],value);
  gh(['variable','set','AMANI_PRO_CERT_SHA256','--repo',repo,'--body',fingerprint(folder)]);
  secret('AMANI_PRO_KEYSTORE_PASSWORD',readFileSync(join(folder,files.password),'utf8'));
  // En dernier : sa présence signifie que l'envoi est complet.
  secret('AMANI_PRO_KEYSTORE_BASE64',readFileSync(join(folder,files.key)).toString('base64'));
}

if(import.meta.main){
  const folder=join(homedir(),'Documents','Amani-Pro-cle-signature');
  try{
    if(existsSync(join(folder,files.key)))console.log('Clé déjà présente : elle est réutilisée.');
    else createKey(folder);
    console.log('Clé enregistrée dans '+folder);
    sendKey(folder);
    console.log('Clé envoyée aux secrets GitHub.\nCopiez maintenant ce dossier en lieu sûr, à deux endroits. Ne l’envoyez à personne.');
  }catch(error){
    console.error('Arrêt : '+error.message);
    process.exitCode=1;
  }
}

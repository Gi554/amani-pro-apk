// Every build uses the same append-only namespace, independent of Actions and branches.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const {expo}=require('../app.json');
const {version}=require('../package.json');
const prefix='refs/tags/android-build/';
const repo='repos/Gi554/amani-pro-apk';
const ticket='android/.amani-version';
const max=2100000000;

function validate(code){
  if(!Number.isInteger(code)||code<2||code>max)throw Error('Invalid Android versionCode');
  return code;
}
function releaseName(code){
  if(version!==expo.version||!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid Pro version');
  return 'Amani-Pro-'+version+'-'+validate(code);
}
function reserve(list,create){
  for(let attempt=0;attempt<10;attempt++){
    const last=list().reduce((high,ref)=>{
      if(!ref.startsWith(prefix))return high;
      const suffix=ref.slice(prefix.length);
      if(!/^[1-9]\d*$/.test(suffix))throw Error('Invalid build reference');
      return Math.max(high,Number(suffix));
    },Math.max(1,expo.android.versionCode-1));
    const code=validate(last+1);
    const ref=prefix+code;
    try{create(ref);return code;}
    catch(error){
      // Also burn an uncertain reservation after a lost response, even on the same SHA.
      if(!list().includes(ref))throw error;
    }
  }
  throw Error('Too many concurrent builds');
}
function consume(file,sha){
  const record=JSON.parse(fs.readFileSync(file,'utf8'));
  fs.unlinkSync(file); // Only one Gradle invocation can claim this reservation.
  if(record.sha!==sha||record.version!==version)throw Error('Stale build reservation');
  return validate(record.code);
}
function run(command){
  const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const api=(...args)=>execFileSync('gh',['api',...args],{encoding:'utf8'});
  const create=ref=>api(repo+'/git/refs','-f','ref='+ref,'-f','sha='+sha);
  const allocate=()=>reserve(()=>JSON.parse(api(repo+'/git/matching-refs/tags/android-build/')).map(r=>r.ref),create);
  if(command==='gradle'){
    const code=process.env.CI||process.env.GITHUB_ACTIONS?consume(ticket,sha):allocate();
    process.stdout.write(String(code));
    return;
  }
  if(process.env.GITHUB_SHA!==sha||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Expected main checkout');
  if(command==='reserve'){
    const code=allocate();
    fs.writeFileSync(ticket,JSON.stringify({sha,version,code}),{flag:'wx'});
    fs.appendFileSync(process.env.GITHUB_ENV,'APK_NAME='+releaseName(code)+'\nVERSION_CODE='+code+'\n');
  }else if(command==='tag'){
    const code=validate(Number(process.env.VERSION_CODE));
    if(releaseName(code)!==process.env.APK_NAME||
      JSON.parse(api(repo+'/git/ref/tags/android-build/'+code)).object.sha!==sha)throw Error('Build mismatch');
    create('refs/tags/v'+version); // Never update an existing release tag.
  }else throw Error('Expected reserve, gradle or tag');
}
if(require.main===module)run(process.argv[2]);
module.exports={reserve,consume,releaseName};

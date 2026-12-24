export type OpeningStep='reading'|'show'|'done';
export interface SeenStore{
  read:()=>Promise<string|null>;
  write:(value:string)=>Promise<unknown>;
}

/** Au-delà, la lecture est abandonnée : l'ouverture ne doit jamais bloquer la connexion. */
const READ_LIMIT_MS=800;

/**
 * Ouverture de saison, montrée une seule fois par téléphone. `inSeason` est relu au démarrage.
 * Dans le doute, elle n'est pas montrée. Elle est notée comme vue seulement quand elle se termine.
 */
export function createOpeningGate(store:SeenStore,inSeason:()=>boolean,limit=READ_LIMIT_MS){
  let step:OpeningStep=inSeason()?'reading':'done';
  let started=false;
  const listeners=new Set<()=>void>();
  const update=(next:OpeningStep)=>{step=next;listeners.forEach(listener=>listener());};
  async function load(){
    if(started||step!=='reading')return;
    started=true;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const late=new Promise<string>(resolve=>{timer=setTimeout(()=>resolve('late'),limit);});
    const seen=await Promise.race([store.read().catch(()=>'unreadable'),late]);
    clearTimeout(timer);
    update(seen===null?'show':'done');
  }
  function finish(){
    if(step!=='show')return;
    update('done');
    // Un échec d'écriture la montrera de nouveau au prochain lancement, sans rien bloquer.
    void store.write('seen').catch(()=>{});
  }
  return {load,finish,snapshot:()=>step,
    subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener);};}};
}

/**
 * Les appels et les alertes n'arrivent que dans un espace déverrouillé : l'ouverture ne
 * s'affiche qu'avant. Elle s'efface aussi dès que la personne entre dans un autre parcours.
 */
export const openingAllowed=(step:string,busyElsewhere:boolean):boolean=>
  !busyElsewhere&&(step==='loading'||step==='login'||step==='locked');

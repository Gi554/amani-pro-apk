/** Discard device access that completed after a pause or hang-up. */
export function captureGuard(){
  let version=0;
  const pending=new Set<string>();
  return {
    invalidate(){version++;},
    async acquire<T extends {release:()=>void}>(device:string,request:()=>Promise<T>,attach:(source:T)=>Promise<void>){
      if(pending.has(device))return;
      pending.add(device);
      const epoch=version;
      try{
        const source=await request();
        if(version!==epoch){source.release();return;}
        await attach(source);
      }finally{pending.delete(device);}
    }
  };
}

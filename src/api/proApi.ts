const origin = 'https://api-test.amanibj.com';
type Payload = Record<string, unknown>;
export type Reply = {status: number; data: Payload};

export function createProApi(send: typeof fetch = fetch, timeout = 15000) {
  async function request(path: string, signal: AbortSignal, body?: Payload|FormData, access?: string, method?: 'PATCH'): Promise<Reply> {
    if (!path.startsWith('/api/') || path.includes('\\') || new URL(path, origin).origin !== origin ||
        !new URL(path, origin).pathname.startsWith('/api/')) throw Error('invalid-path');
    if (signal.aborted) throw Error('cancelled');
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel);
    const multipart=body instanceof FormData;
    const timer = setTimeout(cancel, multipart?Math.max(timeout,90000):timeout);
    try {
      const headers: Record<string,string> = {Accept:'application/json'};
      if (body&&!multipart) headers['Content-Type']='application/json';
      if (access) headers.Authorization='Bearer '+access;
      const response = await send(origin+path, {
        method: method??(body ? 'POST' : 'GET'), headers, signal:controller.signal,
        body: multipart ? body : body ? JSON.stringify(body) : undefined, credentials:'omit', redirect:'error'
      });
      const text = await response.text();
      if (controller.signal.aborted) throw Error();
      let data: Payload = {};
      try {
        const value: unknown = JSON.parse(text);
        if (value && typeof value==='object' && !Array.isArray(value)) data=value as Payload;
      } catch { /* Keep the HTTP status. The caller validates mandatory fields. */ }
      return {status: response.status, data};
    } catch {
      throw Error(signal.aborted ? 'cancelled' : controller.signal.aborted ? 'timeout' : 'offline');
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  }
  return {
    editProfile: (access:string,body:Payload,s:AbortSignal) =>
      request('/api/pro/profile/',s,body,access,'PATCH'),
    addDocument: (access:string,body:FormData,s:AbortSignal) =>
      request('/api/pro/certifications/',s,body,access),
    register: (role:'PROFESSIONAL'|'VOLUNTEER',body:FormData,s:AbortSignal) =>
      request(role==='VOLUNTEER'?'/api/volunteer/register/':'/api/pro/register/',s,body),
    forgot: (email:string,s:AbortSignal) => request('/api/forgot-password/',s,{email}),
    reset: (email:string,code:string,newPassword:string,s:AbortSignal) =>
      request('/api/reset-password/',s,{email,code,new_password:newPassword}),
    login: (email:string,password:string,s:AbortSignal) =>
      request('/api/pro/login/',s,{email,password}),
    verify: (email:string,purpose:string,code:string,s:AbortSignal) =>
      request('/api/verify-otp/',s,{email,purpose,code}),
    resendActivation: (email:string,s:AbortSignal) =>
      request('/api/resend-otp/',s,{email,purpose:'ACCOUNT_VERIFICATION'}),
    profile: (access:string,s:AbortSignal) => request('/api/pro/profile/',s,undefined,access),
    renew: (refresh:string,s:AbortSignal) => request('/api/pro/token/refresh/',s,{refresh})
  };
}

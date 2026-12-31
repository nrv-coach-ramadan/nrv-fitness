/* NRV v30 — small Supabase client for the new interface.
   Auth: username becomes username@nrv-demo.test (same convention as the current app),
   so existing accounts work unchanged. */

const SB = {
  url: 'https://tdckamtjtvwxvxbfjcqh.supabase.co',
  key: 'sb_publishable_8VbbQV5raUvEW0ExWyLlyQ_XF-y3pWM',
  sess: null
};

const LS = 'nrv30.sess';
/* Egyptian numbers get typed every way: 01000000000, 1000000000, 201000000000,
   +201000000000, with spaces or dashes. They all have to reach the same account. */
function normUser(u){
  const raw = String(u == null ? '' : u).trim();
  if(!/[0-9]/.test(raw)) return raw.toLowerCase();          /* coach_ramadan etc. */
  let d = raw.replace(/[^0-9]/g, '');
  if(d.startsWith('00')) d = d.slice(2);
  if(d.length === 11 && d.startsWith('01')) return '20' + d.slice(1);
  if(d.length === 12 && d.startsWith('20')) return d;
  if(d.length === 10 && d.startsWith('1')) return '20' + d;
  if(d.length === 13 && d.startsWith('200')) return '20' + d.slice(3);
  return d;
}
const emailOf = u => normUser(u) + '@nrv-demo.test';

function sessLoad(){
  try{ const s = JSON.parse(localStorage.getItem(LS) || 'null'); SB.sess = s && s.access_token ? s : null; }
  catch(e){ SB.sess = null; }
  return SB.sess;
}
function sessSave(s){ SB.sess = s; try{ s ? localStorage.setItem(LS, JSON.stringify(s)) : localStorage.removeItem(LS); }catch(e){} }

async function raw(path, opt){
  opt = opt || {};
  const tok = opt.token || (SB.sess && SB.sess.access_token) || SB.key;
  const h = Object.assign({
    'apikey': SB.key,
    'Authorization': 'Bearer ' + tok,
    'Content-Type': 'application/json'
  }, opt.h || {});
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 15000);
  let r;
  try{
    r = await fetch(SB.url + path, {
      method: opt.m || 'GET',
      headers: h,
      body: opt.b !== undefined ? JSON.stringify(opt.b) : undefined,
      signal: ctl.signal
    });
  }catch(e){
    clearTimeout(to);
    return {ok:false, s:0, j:null, net:true};
  }
  clearTimeout(to);
  let j = null; try{ j = await r.json(); }catch(e){}
  return {ok: r.ok, s: r.status, j: j};
}

async function refresh(){
  if(!SB.sess || !SB.sess.refresh_token) return false;
  const r = await raw('/auth/v1/token?grant_type=refresh_token', {m:'POST', b:{refresh_token: SB.sess.refresh_token}, token: SB.key});
  if(r.ok && r.j && r.j.access_token){ sessSave(r.j); return true; }
  sessSave(null); return false;
}

async function api(path, opt){
  if(!SB.sess) throw new Error('nosess');
  if(Date.now() > (SB.sess.expires_at || 0) - 30000 && !(await refresh())) throw new Error('expired');
  let r = await raw(path, opt || {});
  if(r.s === 401 && await refresh()) r = await raw(path, opt || {});
  return r;
}

async function signIn(user, pass){
  const r = await raw('/auth/v1/token?grant_type=password', {m:'POST', b:{email: emailOf(user), password: pass}, token: SB.key});
  if(!r.ok || !r.j || !r.j.access_token) return {ok:false, err: r.s === 400 ? 'بيانات الدخول غلط' : (r.s === 0 ? 'النت بطيء أو واقف — جرّب تاني' : 'حاول تاني')};
  sessSave(r.j); return {ok:true};
}

async function signUp(user, pass, name){
  const r = await raw('/auth/v1/signup', {m:'POST', b:{email: emailOf(user), password: pass, data:{display_name:(name||user).slice(0,40)}}, token: SB.key});
  if(!r.ok){
    const m = (r.j && (r.j.msg || r.j.message || r.j.error_description)) || '';
    if(r.s === 422 || /already/i.test(m)) return {ok:false, err:'الرقم ده متسجل قبل كده — جرّب تدخل بيه'};
    if(r.s === 429) return {ok:false, err:'محاولات كتير في وقت قصير — استنى دقيقة وجرّب'};
    return {ok:false, err:'مش قادر أعمل الحساب (' + (r.s || '') + ')'};
  }
  if(r.j && r.j.access_token){ sessSave(r.j); return {ok:true}; }
  return signIn(user, pass);
}

async function signOut(){
  const tok = SB.sess && SB.sess.access_token;
  sessSave(null);
  if(tok) raw('/auth/v1/logout', {m:'POST', token: tok}).catch(()=>{});
}

async function me(){
  if(!SB.sess) return null;
  const id = SB.sess.user && SB.sess.user.id;
  if(!id) return null;
  const r = await api('/rest/v1/profiles?select=id,display_name,role,username&id=eq.' + id);
  return (r.ok && r.j && r.j[0]) || null;
}


/* ---------- Google OAuth (manual Supabase REST flow) ---------- */
const GOOGLE_VERIFIER_KEY = 'sb-tdckamtjtvwxvxbfjcqh-auth-token-code-verifier';
function b64url(bytes){
  let s=''; for(let i=0;i<bytes.length;i++) s+=String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function googleAuthorize(){
  let extra='';
  try{
    const bytes=new Uint8Array(64); crypto.getRandomValues(bytes);
    const verifier=b64url(bytes);
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
    localStorage.setItem(GOOGLE_VERIFIER_KEY,verifier);
    extra='&code_challenge='+encodeURIComponent(b64url(new Uint8Array(digest)))+'&code_challenge_method=s256';
  }catch(e){
    try{localStorage.removeItem(GOOGLE_VERIFIER_KEY);}catch(_){}
  }
  const redirect=location.origin+location.pathname;
  location.href=SB.url+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(redirect)+extra;
}
function authCleanUrl(){
  try{history.replaceState(null,document.title,location.origin+location.pathname);}catch(e){}
}
async function authUser(token){
  const r=await raw('/auth/v1/user',{token:token});
  return r.ok && r.j && r.j.id ? r.j : null;
}
async function ensureGoogleProfile(user, token){
  const id=user && user.id;
  if(!id) return {ok:false,err:'تعذر قراءة حساب جوجل. جرّب تسجيل الدخول مرة تانية.'};
  const headers={'Prefer':'return=representation'};
  const read=await raw('/rest/v1/profiles?select=id,display_name,role,username&id=eq.'+encodeURIComponent(id),{token:token});
  if(!read.ok) return {ok:false,err:'تم تسجيل الدخول، لكن تعذر التحقق من ملفك الشخصي. تواصل مع الكابتن.'};
  if(Array.isArray(read.j)&&read.j.length) return {ok:true,profile:read.j[0]};
  const meta=user.user_metadata||{};
  const name=String(meta.full_name||meta.name||meta.display_name||'').trim().slice(0,80) || String(user.email||'').split('@')[0] || 'مستخدم جوجل';
  const made=await raw('/rest/v1/profiles',{m:'POST',token:token,h:headers,b:{id:id,display_name:name}});
  if(made.ok && Array.isArray(made.j) && made.j[0]) return {ok:true,profile:made.j[0]};
  /* A concurrent first login may have inserted the row already. */
  const again=await raw('/rest/v1/profiles?select=id,display_name,role,username&id=eq.'+encodeURIComponent(id),{token:token});
  if(again.ok && Array.isArray(again.j) && again.j.length) return {ok:true,profile:again.j[0]};
  return {ok:false,err:'تم تسجيل الدخول بجوجل، لكن إنشاء ملفك الشخصي لم يكتمل. راجع صلاحيات profiles ثم جرّب مرة أخرى.'};
}
async function authCallback(){
  const hash=new URLSearchParams((location.hash||'').replace(/^#/,''));
  const query=new URLSearchParams(location.search||'');
  const error=hash.get('error_description')||query.get('error_description')||hash.get('error')||query.get('error');
  const code=query.get('code');
  const access=hash.get('access_token'), refreshToken=hash.get('refresh_token');
  if(!error && !code && !access) return {ok:true,callback:false};
  authCleanUrl();
  if(error){try{localStorage.removeItem(GOOGLE_VERIFIER_KEY);}catch(e){} return {ok:false,err:'تعذر تسجيل الدخول بجوجل: '+decodeURIComponent(String(error).replace(/\+/g,' ')).slice(0,180)};}
  let session=null;
  if(code){
    let verifier=''; try{verifier=localStorage.getItem(GOOGLE_VERIFIER_KEY)||'';}catch(e){}
    if(!verifier) return {ok:false,err:'انتهت خطوة التحقق من جوجل. ارجع وسجّل الدخول مرة تانية.'};
    const exchanged=await raw('/auth/v1/token?grant_type=pkce',{m:'POST',token:SB.key,b:{auth_code:code,code_verifier:verifier}});
    try{localStorage.removeItem(GOOGLE_VERIFIER_KEY);}catch(e){}
    if(!exchanged.ok || !exchanged.j || !exchanged.j.access_token) return {ok:false,err:'فشل استلام جلسة جوجل. جرّب تسجيل الدخول مرة تانية.'};
    session=exchanged.j;
  }else if(access && refreshToken){
    const expiresIn=Number(hash.get('expires_in'))||3600;
    session={access_token:access,refresh_token:refreshToken,token_type:hash.get('token_type')||'bearer',
      expires_in:expiresIn,expires_at:Number(hash.get('expires_at'))||(Math.floor(Date.now()/1000)+expiresIn)};
    try{localStorage.removeItem(GOOGLE_VERIFIER_KEY);}catch(e){}
  }else{
    return {ok:false,err:'جوجل رجّع بيانات دخول غير مكتملة. حاول مرة تانية.'};
  }
  session.expires_at=Date.now()+((Number(session.expires_in)||3600)*1000);
  const user=session.user||await authUser(session.access_token);
  if(!user){sessSave(null);return {ok:false,err:'تم الرجوع من جوجل لكن تعذر التحقق من الحساب. حاول مرة تانية.'};}
  session.user=user;
  sessSave(session);
  const profile=await ensureGoogleProfile(user,session.access_token);
  if(!profile.ok){sessSave(null);return profile;}
  return {ok:true,callback:true};
}

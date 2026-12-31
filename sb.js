/* NRV v30 — small Supabase client for the new interface.
   New accounts use their real email; legacy mobile logins retain the demo-email mapping. */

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
  const login = String(user || '').trim();
  const email = login.indexOf('@') > 0 ? login.toLowerCase() : emailOf(login);
  const r = await raw('/auth/v1/token?grant_type=password', {m:'POST', b:{email: email, password: pass}, token: SB.key});
  if(!r.ok || !r.j || !r.j.access_token) return {ok:false, err: r.s === 400 ? 'بيانات الدخول غلط' : (r.s === 0 ? 'النت بطيء أو واقف — جرّب تاني' : 'حاول تاني')};
  sessSave(r.j); return {ok:true};
}

async function signUp(user, pass, name, email){
  const cleanEmail = String(email || '').trim().toLowerCase();
  const r = await raw('/auth/v1/signup', {m:'POST', b:{
    email: cleanEmail,
    password: pass,
    data:{display_name:(name||user).slice(0,40), phone:String(user||'').trim(), username:normUser(user)}
  }, token: SB.key});
  if(!r.ok){
    const m = (r.j && (r.j.msg || r.j.message || r.j.error_description)) || '';
    if(r.s === 422 || /already/i.test(m)) return {ok:false, err:'البريد الإلكتروني أو رقم الموبايل مسجل قبل كده'};
    if(r.s === 429) return {ok:false, err:'محاولات كتير في وقت قصير — استنى دقيقة وجرّب'};
    return {ok:false, err:'مش قادر أعمل الحساب (' + (r.s || '') + ')'};
  }
  if(r.j && r.j.access_token){ sessSave(r.j); return {ok:true}; }
  return {ok:true, needsConfirmation:true};
}

async function sendRecovery(email, redirectTo){
  const url = '/auth/v1/recover?redirect_to=' + encodeURIComponent(redirectTo);
  const r = await raw(url, {m:'POST', b:{email:String(email||'').trim().toLowerCase()}, token:SB.key});
  if(!r.ok) return {ok:false, err:r.s === 429 ? 'طلبات كتير — استنى شوية وحاول تاني' : 'مش قادر أبعت رابط الاستعادة دلوقتي'};
  return {ok:true};
}

async function updatePassword(password, accessToken){
  const r = await raw('/auth/v1/user', {m:'PUT', b:{password:password}, token:accessToken});
  if(!r.ok) return {ok:false, err:r.s === 401 ? 'رابط الاستعادة انتهت صلاحيته — اطلب رابط جديد' : 'تعذر تغيير كلمة السر — اطلب رابط استعادة جديد'};
  return {ok:true};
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

/* المفتاح بييجي من متغير بيئة سري (GEMINI_API_KEY) بس — ممنوع أي مفتاح مكتوب في الكود */
const RANGES = {weight:[30,300],body_fat_mass:[2,200],body_fat_pct:[3,70],skeletal_muscle_mass:[10,90],visceral_fat:[1,30],bmr:[800,4000],score:[0,100],age:[10,90],height:[120,220]};
const PROMPT = `You read one InBody 770 body-composition sheet.
Return ONLY a JSON object with these keys, numbers copied exactly from the sheet:
weight (kg), body_fat_mass (kg), body_fat_pct (%), skeletal_muscle_mass (kg),
visceral_fat (level), bmr (kcal), score (0-100), age (years), height (cm),
date (YYYY-MM-DD if printed, else null).
Rules:
- Numbers only, no units, no text.
- If a field is not printed or not clearly legible, return null for it. Never estimate.
- Do not confuse weight with body fat mass or skeletal muscle mass.
- Do not read the segmental (arm/trunk/leg) numbers as the whole-body ones.`;
const CORS = {
  'Access-Control-Allow-Origin': 'https://nrv-coach.pages.dev',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};
const out = (o, s) => new Response(JSON.stringify(o), {status:s, headers: Object.assign({'Content-Type':'application/json'}, CORS)});
const num = v => { if(v===null||v===undefined) return null; const n = typeof v==='number'? v : parseFloat(String(v).replace(',','.')); return isFinite(n)? n : null; };


/* ---------- NRV Intelligence — /api/ai (phase 1: read only) ----------
   The caller's own JWT is the only credential used. The role is checked HERE, on the
   server, against Supabase — never trusted from the browser. No service role key, no
   model call, no writes: it reads the same rows the coach's RLS already allows. */
const SB_URL = 'https://tdckamtjtvwxvxbfjcqh.supabase.co';
const SB_ANON = 'sb_publishable_8VbbQV5raUvEW0ExWyLlyQ_XF-y3pWM';

async function sbGet(path, jwt){
  const r = await fetch(SB_URL + path, {headers:{apikey: SB_ANON, Authorization: 'Bearer ' + jwt}});
  let j = null; try { j = await r.json(); } catch(e){}
  return {ok: r.ok, s: r.status, j: j};
}
async function aiRoute(request, env){
  if (request.method === 'OPTIONS') return new Response(null, {status:204, headers: CORS});
  if (request.method !== 'POST') return out({ok:false, error:'method'}, 405);
  const auth = request.headers.get('Authorization') || '';
  const jwt = auth.replace(/^Bearer\s+/i, '');
  if (!jwt || jwt.length < 20) return out({ok:false, error:'no_session'}, 401);

  /* who is asking: ask Supabase, do not believe the browser */
  const me = await sbGet('/auth/v1/user', jwt);
  if (!me.ok || !me.j || !me.j.id) return out({ok:false, error:'bad_session'}, 401);
  const uid = me.j.id;
  const prof = await sbGet('/rest/v1/profiles?select=id,role,display_name,coach_id&id=eq.' + encodeURIComponent(uid), jwt);
  const role = (prof.ok && prof.j && prof.j[0] && prof.j[0].role) || '';
  if (['coach','admin','owner'].indexOf(role) < 0) return out({ok:false, error:'not_staff'}, 403);

  let body = {};
  try { body = await request.json(); } catch(e){}
  const q = String((body && body.q) || '').slice(0, 200);

  /* read-only: the snapshot view is filtered by the same RLS the coach already has */
  const snap = await sbGet('/rest/v1/v_client_snapshot?select=*&limit=500', jwt);
  if (!snap.ok) return out({ok:false, error:'read_failed', status: snap.s}, 502);
  const rows = (snap.j || []).map(r => ({
    id: r.id, nm: r.display_name || '', sub: r.sub_status || null,
    daysLeft: r.sub_end ? Math.ceil((new Date(r.sub_end + 'T00:00:00').getTime() - Date.now()) / 864e5) : null,
    last: r.last_checkin || null, lastW: r.last_weight_day || null,
    chk7: r.checkins_7d || 0, chk30: r.checkins_30d || 0, hasPlan: (r.plan_rows || 0) > 0
  }));
  return out({ok:true, mode:'read_only', role:role, question:q, rows:rows, server:'verified'}, 200);
}

/* ---------- محتوى الكوتش بس (أخطاء شائعة/تنفس) ----------
   البيانات دي بتتخزن هنا جوه الـworker (مش ملف عام، ومش في الحزمة اللي العميل بينزّلها)،
   ومش بتترجع غير لصاحب جلسة دوره coach/admin/owner — نفس تحقق /api/ai. */
/* بيتحقق من التوكن على Supabase ويرجّع المستخدم أو null */
async function requireUser(request, env){
  const h = request.headers.get('Authorization') || '';
  const tok = h.replace(/^Bearer\s+/i, '').trim();
  if (!tok || tok.length < 20) return null;
  const me = await sbGet('/auth/v1/user', tok);
  return (me.ok && me.j && me.j.id) ? me.j : null;
}

const COACH_EX = {
  /* "Barbell bench press": {breath:"...", mistakes:"..."},  ← المحتوى بيتحط هنا لما يوصل */
};

async function coachExRoute(request, env){
  if (request.method === 'OPTIONS') return new Response(null, {status:204, headers: CORS});
  if (request.method !== 'POST') return out({ok:false, error:'method'}, 405);
  const auth = request.headers.get('Authorization') || '';
  const jwt = auth.replace(/^Bearer\s+/i, '');
  if (!jwt || jwt.length < 20) return out({ok:false, error:'no_session'}, 401);
  const me = await sbGet('/auth/v1/user', jwt);
  if (!me.ok || !me.j || !me.j.id) return out({ok:false, error:'bad_session'}, 401);
  const prof = await sbGet('/rest/v1/profiles?select=id,role&id=eq.' + encodeURIComponent(me.j.id), jwt);
  const role = (prof.ok && prof.j && prof.j[0] && prof.j[0].role) || '';
  if (['coach','admin','owner'].indexOf(role) < 0) return out({ok:false, error:'not_staff'}, 403);
  return out({ok:true, data: COACH_EX}, 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ai') return aiRoute(request, env);
    if (url.pathname === '/api/coach-ex') return coachExRoute(request, env);
    if (url.pathname !== '/api/inbody') return env.ASSETS.fetch(request);   /* everything else is the app itself */
    if (request.method === 'OPTIONS') return new Response(null, {status:204, headers: CORS});
    if (request.method !== 'POST') return out({ok:false,error:'method'}, 405);
    /* لازم مستخدم مسجل — من غير كده أي حد على الإنترنت يستهلك حصة Gemini */
    const who = await requireUser(request, env);
    if (!who) return out({ok:false, error:'auth'}, 401);
    const key = env.GEMINI_API_KEY;
    if (!key) return out({ok:false,error:'no_key'}, 503);
    let body;
    try { body = await request.json(); } catch(e) { return out({ok:false,error:'bad_body'}, 400); }
    const b64 = body && body.image;
    if (!b64 || typeof b64 !== 'string' || b64.length < 100) return out({ok:false,error:'no_image'}, 400);
    const mime = (body.mime || 'image/jpeg').replace(/[^a-z\/]/gi,'') || 'image/jpeg';
    const payload = { contents:[{parts:[{text:PROMPT},{inline_data:{mime_type:mime,data:b64}}]}],
      generationConfig:{temperature:0, responseMimeType:'application/json'} };
    /* the model names move; ask the key which ones it actually has, then try them in turn */
    let list = [];
    if (env.GEMINI_MODEL) list = [env.GEMINI_MODEL];
    if (!list.length) {
      try {
        const lr = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + key);
        if (lr.ok) {
          const lj = await lr.json();
          const ok = (lj.models || []).filter(m => (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0);
          const flash = ok.filter(m => /flash/i.test(m.name) && !/thinking|exp|image|tts|live|audio/i.test(m.name));
          const stable = flash.filter(m => !/preview|latest|001|002|003/i.test(m.name));
          list = stable.concat(flash, ok).map(m => String(m.name).replace(/^models\//, ''));
          list = list.filter((v, i) => list.indexOf(v) === i).slice(0, 4);
        }
      } catch (e) {}
    }
    if (!list.length) list = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let text = '', lastErr = '', used = '';
    for (const m of list) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent?key=' + key,
        {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
      if (!r.ok) { lastErr = 'upstream_' + r.status + '_' + m; continue; }
      const jj = await r.json().catch(()=>null);
      text = (jj && jj.candidates && jj.candidates[0] && jj.candidates[0].content && jj.candidates[0].content.parts && jj.candidates[0].content.parts[0] && jj.candidates[0].content.parts[0].text) || '';
      if (text) { used = m; break; }
      lastErr = 'empty_' + m;
    }
    if (!text) return out({ok:false,error:lastErr || 'no_text'}, 502);
    let data = null;
    try { data = JSON.parse(text); } catch(e) { const m = text.match(/\{[\s\S]*\}/); if (m) { try { data = JSON.parse(m[0]); } catch(e2) {} } }
    if (!data || typeof data !== 'object') return out({ok:false,error:'no_json'}, 502);
    const res = {date: data.date || null};
    for (const k of Object.keys(RANGES)) { const v = num(data[k]); const r = RANGES[k]; res[k] = (v!==null && v>=r[0] && v<=r[1]) ? v : null; }
    if (res.weight && res.body_fat_mass && res.body_fat_mass >= res.weight) res.body_fat_mass = null;
    if (res.weight && res.skeletal_muscle_mass && res.skeletal_muscle_mass >= res.weight) res.skeletal_muscle_mass = null;
    if (res.weight && res.body_fat_mass && res.body_fat_pct && Math.abs(res.body_fat_mass/res.weight*100 - res.body_fat_pct) > 3) res.body_fat_pct = null;
    if (!res.weight) return out({ok:false,error:'no_weight',data:res}, 200);
    return out({ok:true,data:res}, 200);
  }
};

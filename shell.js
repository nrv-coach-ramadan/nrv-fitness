/* NRV shell.js — part 1 of 2. Split only to fit the editor; concatenate part 1 + part 2 to get the original shell.js. */
/* NRV v30 — new interface (Option B). Shell + real data for the client screens. */

const IC = (function(){
  const n = (name, size) => (window.nrvIcon ? window.nrvIcon(name, size) : '');
  return {
    home: n('home', 22), food: n('utensils', 22), train: n('dumbbell', 22),
    prog: n('chart', 22), acc: n('user', 22), bell: n('bell', 19),
    cam: n('camera', 20), chev: n('chev', 16)
  };
})();


/* ---- small icon helper for the rebuilt screens (same 24 grid, 1.8 stroke) ---- */
const ICO_P = {
  mic:'<rect x="9" y="2.8" width="6" height="10.4" rx="3"/><path d="M5.4 11a6.6 6.6 0 0 0 13.2 0M12 17.6V21M9 21h6"/>',
  dumbbell:'<path d="M4 9v6M7 6.8v10.4M17 6.8v10.4M20 9v6M7 12h10"/>',
  utensils:'<path d="M7 3v8a2 2 0 0 0 4 0V3"/><path d="M9 11v10"/><path d="M16.5 3c-1.4 2-2 4-2 6 0 1.5.7 2.4 1.9 2.4s1.9-.9 1.9-2.4c0-2-.6-4-1.8-6z"/><path d="M16.4 11.4V21"/>',
  droplet:'<path d="M12 3.2s6 6.3 6 10.1A6 6 0 0 1 6 13.3C6 9.5 12 3.2 12 3.2z"/>',
  sprout:'<path d="M12 21v-7.4"/><path d="M12 13.6c0-3-2-5-5-5H5c0 3 2 5 5 5z"/><path d="M12 11.6c0-3 2-5 5-5h2c0 3-2 5-5 5z"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  chart:'<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
  trophy:'<path d="M8 4h8v4.2a4 4 0 0 1-8 0z"/><path d="M8 5H5v1.8A3.2 3.2 0 0 0 8.2 10M16 5h3v1.8A3.2 3.2 0 0 1 15.8 10"/><path d="M12 12.2V16M9 20.5h6"/>',
  crown:'<path d="M3 8.5l3.6 2.9L12 5l5.4 6.4L21 8.5v8.6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  award:'<circle cx="12" cy="14.5" r="4.8"/><path d="M9.2 10L7 3h10l-2.2 7"/>',
  book_open:'<path d="M3.5 5.6A2 2 0 0 1 5.5 4H11v16H5.5a2 2 0 0 0-2 1.6z"/><path d="M20.5 5.6A2 2 0 0 0 18.5 4H13v16h5.5a2 2 0 0 1 2 1.6z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
  receipt:'<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8.5h6M9 12h6"/>',
  check:'<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>',
  ruler:'<path d="M3.5 14.5l11-11 6 6-11 11z"/><path d="M7 11l2 2M10 8l2 2M13 5l2 2"/>',
  spark:'<path d="M13 3l1.8 5.2L20 10l-5.2 1.8L13 17l-1.8-5.2L6 10l5.2-1.8z"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.4 12.6a3.6 3.6 0 0 1 7.2 0"/><path d="M12 12.6l2-2"/>'
};
function ICO(n, size){
  if (window.nrvIcon) return window.nrvIcon(n, size || 18);
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICO_P[n] || '') + '</svg>';
}

const TABS = [
  {k:'home',  t:'الرئيسية', ic:IC.home},
  {k:'food',  t:'التغذية',  ic:IC.food},
  {k:'train', t:'التمارين', ic:IC.train},
  {k:'prog',  t:'تقدمي',    ic:IC.prog},
  {k:'acc',   t:'حسابي',    ic:IC.acc}
];

const D = {me:null, progs:[], meals:[], chk:[], meas:[], foodlogs:[], sub:null, ready:false, err:''};
const state = {tab:((location.hash||'#/home').slice(2)||'home').split('/')[0], arg:((location.hash||'#/home').slice(2)||'home').split('/')[1]||''};

/* ---------- helpers ---------- */
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd = d => { if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d; const x = (d instanceof Date) ? d : new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
function daysBack(n){ const out=[]; for(let i=n-1;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); out.push(ymd(d)); } return out; }
const FU_FOOD = {yes:1, part:.5, no:0};
function dayVal(r){ if(!r||!r.exercise||!r.nutrition) return null; const f=FU_FOOD[r.nutrition]; if(f==null) return null;
  return r.exercise==='rest' ? f*100 : ((r.exercise==='done'?1:0)+f)/2*100; }


/* ---------- workout logging ---------- */
const TODAY = () => ymd(new Date());
const IMGS = {'بنش بريس':'bench-press','عقلة':'pull-ups','ليج بريس':'leg-press'};
const exImg = e => e.img || (IMGS[String((e.name&&(e.name.ar||e.name))||'')] ? 'ex/'+IMGS[String((e.name&&(e.name.ar||e.name))||'')]+'.webp' : '');
const exKey = e => String((e.name && (e.name.ar || e.name)) || '');
/* صورة تمرين من المانيفست (Supabase) لأي مكان في البرنامج/اللوج، مع رجوع للصورة القديمة لو مش موجودة */
function progImg(e, o){
  o = o || {};
  var en = (e && (e.lib || (e.name && e.name.en) || e.en)) || '';
  var ar = (e && ((e.name && (e.name.ar || e.name)) || e.ar)) || '';
  if(!en && ar){ var f = libAll().find(function(x){ return x.ar === ar; }); if(f) en = f.en; }
  var A = en ? assetEntry('ex', en) : null;
  var legacy = (e && e.img) ? (String(e.img).indexOf('ex/') === 0 ? String(e.img) : 'ex/' + e.img) : '';
  var alt = String(o.alt || ar || '').replace(/"/g, '&quot;');
  if(A){ var fr = A.start || A.hold || A.end || null; if(fr) return assetImg(fr, {legacy: legacy, alt: alt, sizes: o.sizes || ''}); }
  return legacy ? '<img src="' + legacy + '" alt="' + alt + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + ASSET_PH + '\'">' : '';
}

async function loadLogs(){
  D.last = {}; D.today = {};
  const r = await api('/rest/v1/workout_logs?select=day,ex_key,set_no,kg,reps&client_id=eq.'+D.me.id+'&order=day.desc&limit=600');
  if(!r.ok || !Array.isArray(r.j)) return;
  const t = TODAY();
  r.j.forEach(x => {
    if(x.day === t){ (D.today[x.ex_key] = D.today[x.ex_key] || {})[x.set_no] = x; }
    else { const m = (D.last[x.ex_key] = D.last[x.ex_key] || {}); if(!m[x.set_no]) m[x.set_no] = x; }
  });
}
function startSession(){
  const di = Math.min(state.day||0, D.progs.length-1), d = D.progs[di];
  if(!d || d.rest || !(d.ex||[]).length) return;
  state.sess = {di, ei:0, t0:Date.now(), rest:0, sel:0, rows:{}};
  d.ex.forEach(e => {
    const k = exKey(e), n = +e.sets || 3, last = D.last[k] || {}, td = D.today[k] || {};
    const base = (last[1] && last[1].kg != null) ? last[1].kg : '', br = String(e.reps||'').split('-').pop();
    state.sess.rows[k] = Array.from({length:n}, (_,i) => {
      const t = td[i+1], l = last[i+1] || last[n] || null;
      return t ? {kg:t.kg, reps:t.reps, done:true} : {kg: (l && l.kg != null) ? l.kg : base, reps: l ? l.reps : (+br||10), done:false};
    });
  });
  render(); tick();
}
function cur(){ const S = state.sess, d = D.progs[S.di], e = d.ex[S.ei]; return {S, d, e, k:exKey(e), rows:S.rows[exKey(e)]}; }
const mmss = n => String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
let tmr = null;
function tick(){
  clearInterval(tmr);
  tmr = setInterval(() => {
    const S = state.sess; if(!S){ clearInterval(tmr); return; }
    const a = document.getElementById('lg-el'), b = document.getElementById('lg-rest');
    if(a) a.textContent = mmss(Math.floor((Date.now()-S.t0)/1000));
    if(S.rest > 0){ S.rest--; }
    if(b) b.textContent = mmss(S.rest); const rg=document.getElementById('lg-ring'); if(rg) rg.style.setProperty('--p', S.restMax?Math.round(S.rest/S.restMax*100):0);
  }, 1000);
}
function screenLog(){
  const {S, d, e, rows} = cur();
  const last = D.last[exKey(e)] || {};
  return `<div class="body logb">
    <div class="card tight lgtop"><div class="ph">${progImg(e)||'صورة'}</div>
      <div class="lgtr"><div class="lgname">${esc(exKey(e))}</div>
        <div class="lgel"><span class="ico">${IC.train}</span><div><b id="lg-el">${mmss(Math.floor((Date.now()-S.t0)/1000))}</b><div class="muted">وقت التمرين</div></div></div></div></div>
    <div class="card tight"><div class="between"><span style="font-weight:600">تمارين اليوم</span><span class="lgcnt">( ${d.ex.length} / ${S.ei+1} )</span></div>
      <div class="lgsteps">${d.ex.map((x,i)=>`<button data-ei="${i}" class="${i===S.ei?'on':''}"><i>${i+1}</i><span>${esc(exKey(x))}</span></button>`).join('')}</div></div>
    <div class="card tight lgtab"><div class="lgr lgh"><span>المجموعة</span><span>آخر مرة</span><span>الوزن (كجم)</span><span>العدات</span><span>تأكيد</span></div>
      ${rows.map((r,i)=>{ const l = last[i+1]; return `<div class="lgr${r.done?' ok':''}${S.sel===i?' sel':''}${S.warn===i?' warn':''}" data-row="${i}"><b>${i+1}</b><span class="muted">${l?esc(l.kg)+' كجم × '+esc(l.reps):'—'}</span>
        <input type="number" inputmode="decimal" step="0.5" data-f="kg" value="${esc(r.kg)}"><input type="number" inputmode="numeric" data-f="reps" value="${esc(r.reps)}">
        <button class="chk" data-chk="${i}">${r.done?'✓':''}</button></div>`; }).join('')}</div>
    ${S.warn!=null?'<div class="lgwarn">اكتب الوزن قبل التأكيد. لو التمرين بوزن الجسم اكتب 0.</div>':''}
    <div class="lgpad"><button data-adj="2.5">+ 2.5 كجم</button><div><b id="lg-kg">${esc(rows[S.sel] && rows[S.sel].kg !== '' ? rows[S.sel].kg : '—')}</b><span class="muted">كجم</span></div><button data-adj="-2.5">− 2.5 كجم</button></div>
    <div class="card tight lgrest"><span class="ico rico">${IC.train}</span><div class="rmid"><div class="muted">راحة بين المجموعات</div><b id="lg-rest">${mmss(S.rest)}</b></div><div class="ring" id="lg-ring" style="--p:${S.restMax?Math.round(S.rest/S.restMax*100):0}"></div><button class="skip" id="lg-skip">‹‹ تخطي</button></div>
    <div class="lgbtns"><button class="cta" id="lg-next"><span>›</span> ${S.ei < d.ex.length-1 ? 'التمرين التالي' : 'خلّصت التمرين'}</button><button class="ghost" id="lg-end">إنهاء التمرين 🏁</button></div>
  </div>`;
}
async function saveSet(k, e, i, r){
  const row = {client_id:D.me.id, day:TODAY(), ex_key:k, ex_name:k, set_no:i+1, kg:+r.kg||0, reps:+r.reps||0, updated_at:new Date().toISOString()};
  const x = await api('/rest/v1/workout_logs?on_conflict=client_id,day,ex_key,set_no', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:row});
  return x.ok;
}
async function delSet(k, i){
  await api('/rest/v1/workout_logs?client_id=eq.'+D.me.id+'&day=eq.'+TODAY()+'&ex_key=eq.'+encodeURIComponent(k)+'&set_no=eq.'+(i+1), {m:'DELETE'});
}
function bindLog(){
  const {S, e, k, rows} = cur();
  document.querySelectorAll('[data-ei]').forEach(b => b.onclick = () => { S.ei = +b.dataset.ei; S.sel = 0; render(); });
  document.querySelectorAll('.lgr[data-row]').forEach(r => {
    const i = +r.dataset.row;
    r.querySelectorAll('input').forEach(inp => {
      inp.onfocus = () => { S.sel = i; const el = document.getElementById('lg-kg'); if(el) el.textContent = rows[i].kg; };
      inp.oninput = () => { rows[i][inp.dataset.f] = inp.value; if(S.warn===i){ S.warn=null; const w=document.querySelector('.lgwarn'); if(w) w.remove(); r.classList && 0; } if(inp.dataset.f==='kg' && S.sel===i){ document.getElementById('lg-kg').textContent = inp.value; } if(rows[i].done) rows[i].dirty = true; };
    });
  });
  document.querySelectorAll('[data-chk]').forEach(b => b.onclick = async () => {
    const i = +b.dataset.chk, r = rows[i];
    if(!r.done && (r.kg === '' || r.kg == null || String(r.kg).trim() === '')){ S.warn = i; render(); return; }
    S.warn = null;
    if(r.done){ r.done = false; render(); await delSet(k, i); return; }
    r.done = true; S.sel = i; S.rest = +e.rest || 90; S.restMax = S.rest; render();
    const ok = await saveSet(k, e, i, r); if(!ok) alert('مفيش اتصال، السجل ما اتحفظش. جرّب تاني.');
  });
  document.querySelectorAll('[data-adj]').forEach(b => b.onclick = () => {
    const r = rows[S.sel]; if(!r) return; r.kg = Math.max(0, (+r.kg||0) + +b.dataset.adj);
    if(r.done) saveSet(k, e, S.sel, r);
    render();
  });
  const sk = document.getElementById('lg-skip'); if(sk) sk.onclick = () => { S.rest = 0; document.getElementById('lg-rest').textContent = '00:00'; };
  const nx = document.getElementById('lg-next'); if(nx) nx.onclick = async () => {
    await flush();
    if(S.ei < D.progs[S.di].ex.length-1){ S.ei++; S.sel = 0; render(); } else endSession();
  };
  const en = document.getElementById('lg-end'); if(en) en.onclick = async () => { await flush(); endSession(); };
}
async function flush(){ const {S} = cur(); for(const d of [D.progs[S.di]]) for(const x of d.ex){ const k = exKey(x); const rr = S.rows[k]; for(let i=0;i<rr.length;i++){ if(rr[i].done && rr[i].dirty){ await saveSet(k, x, i, rr[i]); rr[i].dirty = false; } } } }
async function endSession(){ clearInterval(tmr); state.sess = null; await loadLogs(); render(); }


/* ---------- "يومك": sleep / energy / pain, one tap each ---------- */
const DY = {sleep:'', energy:'', pain:'', note:'', msg:'', busy:false, loaded:false};
const DY_SLEEP = [['4','4 ساعات أو أقل'],['5','5'],['6','6'],['7','7'],['8','8'],['9','9 أو أكتر']];
const DY_ENERGY = [['high','عالي'],['mid','متوسط'],['low','تعبان']];
const DY_PAIN = [['none','مفيش'],['neck','رقبة'],['shoulder','كتف'],['back','ظهر'],['elbow','كوع'],['wrist','رسغ'],['knee','ركبة'],['ankle','كاحل'],['hip','وسط الجسم'],['other','حاجة تانية']];
const DY_PAIN_AR = {none:'مفيش', neck:'رقبة', shoulder:'كتف', back:'ظهر', elbow:'كوع', wrist:'رسغ', knee:'ركبة', ankle:'كاحل', hip:'وسط الجسم', other:'حاجة تانية'};
function dyLoad(){
  if(DY.loaded) return;
  const t = D.chk.find(r => r.day === TODAY());
  if(t){
    DY.sleep = t.sleep_hours != null ? String(t.sleep_hours) : '';
    DY.energy = t.energy || '';
    DY.pain = t.pain_area || '';
    DY.note = t.pain_note || '';
  }
  DY.loaded = true;
}
async function dySave(){
  dyLoad();
  if(!DY.sleep && !DY.energy && !DY.pain){ DY.msg = 'اختار حاجة واحدة على الأقل.'; render(); return; }
  DY.busy = true; render();
  const row = {client_id:D.me.id, day:TODAY(), sleep_hours: DY.sleep === '' ? null : parseFloat(DY.sleep),
    energy: DY.energy || null, pain_area: DY.pain || null, pain_note: (DY.note||'').trim() || null, updated_at:new Date().toISOString()};
  const r = await api('/rest/v1/daily_checkins?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:row});
  DY.busy = false;
  if(!r.ok){ DY.msg = 'الحفظ مش متاح دلوقتي — بنجهزه.'; render(); return; }
  const i = D.chk.findIndex(x => x.day === TODAY());
  if(i >= 0) D.chk[i] = Object.assign({}, D.chk[i], {sleep_hours:row.sleep_hours, energy:row.energy, pain_area:row.pain_area, pain_note:row.pain_note});
  else D.chk.unshift({day:TODAY(), sleep_hours:row.sleep_hours, energy:row.energy, pain_area:row.pain_area, pain_note:row.pain_note});
  DY.msg = 'تمام، ظبطناها على يومك ✓';
  render();
}
const DAY_CARD_ON = false;   // hidden until the save path is migrated, RLS-tested and verified
function dayCard(){
  if(!DAY_CARD_ON) return '';
  dyLoad();
  const chip = (k, v, l) => `<button class="chip2${DY[k]===v?' on':''}" data-dy="${k}:${v}">${l}</button>`;
  const t = D.chk.find(r => r.day === TODAY()) || {};
  const done = t.sleep_hours != null || t.energy || t.pain_area;
  return `<div class="card">
    <div class="between"><div class="h2"><span class="ico">☀️</span>يومك</div>${done?'<span class="muted" style="font-size:11px">اتسجل ✓</span>':''}</div>
    <div class="muted" style="font-size:12px;margin:4px 0 8px">٣ ضغطات وخلصت — عشان الكابتن يظبط يومك على حالتك.</div>
    <div class="muted" style="font-size:12px">نايم كام ساعة؟</div>
    <div class="mfs">${DY_SLEEP.map(([v,l])=>chip('sleep',v,l)).join('')}</div>
    <div class="muted" style="font-size:12px;margin-top:10px">طاقتك النهاردة؟</div>
    <div class="mfs">${DY_ENERGY.map(([v,l])=>chip('energy',v,l)).join('')}</div>
    <div class="muted" style="font-size:12px;margin-top:10px">فيه وجع في حتة؟</div>
    <div class="mfs">${DY_PAIN.map(([v,l])=>chip('pain',v,l)).join('')}</div>
    ${DY.pain && DY.pain !== 'none' ? `<label class="mf" style="margin-top:8px"><span class="muted">اكتب الوجع إيه (اختياري)</span><input data-dynote="1" value="${esc(DY.note||'')}" placeholder="مثال: ركبتي بتوجعني لما أنزل سلاحف"></label>` : ''}
    <button class="cta" id="dy-save" style="margin-top:10px"${DY.busy?' disabled':''}>${DY.busy?'بيتحفظ..':'حفظ يومي'}</button>
    ${DY.msg?`<div class="fmsg">${esc(DY.msg)}</div>`:''}
  </div>`;
}
function dayCoachCard(id){
  if(!DAY_CARD_ON) return '';
  CO.day = CO.day || {};
  const L = CO.day[id];
  if(L === 'loading') return `<div class="card"><div class="muted">بجيب متابعة العميل اليومية..</div></div>`;
  if(!L) return `<button class="pill" data-loadday="${esc(id)}" style="align-self:flex-start">اعرض متابعة العميل اليومية</button>`;
  if(!L.length) return `<div class="card"><div class="h2"><span class="ico">☀️</span>يوم العميل</div><div class="muted" style="margin-top:6px">العميل لسه ما سجلش نوم ولا طاقة.</div></div>`;
  const sl = L.map(x=>x.sleep_hours).filter(v=>v!=null).map(Number);
  const avg = sl.length ? (sl.reduce((a,b)=>a+b,0)/sl.length) : null;
  const pains = {};
  L.forEach(x => { if(x.pain_area && x.pain_area !== 'none') pains[x.pain_area] = (pains[x.pain_area]||0)+1; });
  const topPain = Object.keys(pains).sort((a,b)=>pains[b]-pains[a])[0];
  const painRows = L.filter(x => x.pain_area && x.pain_area !== 'none').slice(0,6);
  return `<div class="card">
    <div class="h2"><span class="ico">☀️</span>متابعة يوم العميل · آخر ${L.length} يوم</div>
    <div class="mrow" style="margin-top:8px"><span>متوسط النوم</span><b>${avg==null?'—':(Math.round(avg*10)/10)}</b><span class="muted">ساعة</span><em>${topPain?'أكتر شكوى: '+(DY_PAIN_AR[topPain]||topPain)+' ('+pains[topPain]+' مرة)':'مفيش شكاوى وجع'}</em></div>
    ${painRows.length?`<div style="margin-top:10px;padding:10px;border-radius:12px;border:1px solid rgba(255,138,31,.55);background:rgba(255,138,31,.08)">
      <div style="font-weight:600;color:var(--orange)">⚠️ شكاوى وجع</div>
      ${painRows.map(x=>`<div class="exrow"><div style="flex:1">${esc(x.day)} — ${esc(DY_PAIN_AR[x.pain_area]||x.pain_area)}</div><div class="muted" style="font-size:11px;max-width:55%;text-align:left">${esc(x.pain_note||'')}</div></div>`).join('')}
    </div>`:''}
    ${L.slice(0,7).map(x=>`<div class="exrow"><div style="flex:1">${esc(x.day)}</div><div class="muted" style="font-size:11px">${x.sleep_hours!=null?esc(String(x.sleep_hours))+' س نوم':''} ${x.energy?('· '+(x.energy==='high'?'طاقة عالية':x.energy==='mid'?'طاقة متوسطة':'تعبان')):''} ${x.pain_area&&x.pain_area!=='none'?('· وجع '+(DY_PAIN_AR[x.pain_area]||x.pain_area)):''}</div></div>`).join('')}
    <button class="pill" data-loadday="${esc(id)}" style="margin-top:8px">حدّث</button>
  </div>`;
}
async function loadClientDay(id){
  CO.day = CO.day || {};
  CO.day[id] = 'loading'; render();
  const r = await api('/rest/v1/daily_checkins?select=day,sleep_hours,energy,pain_area,pain_note&client_id=eq.' + id + '&order=day.desc&limit=14');
  CO.day[id] = (r.ok && r.j) || [];
  render();
}

/* ---------- daily follow-up + measurements ---------- */
const FU = {ex:null, nu:null, wa:null, note:null, msg:'', mm:{w:'',waist:'',chest:'',arm:''}, mmsg:''};
function fuToday(){ return D.chk.find(r=>r.day===TODAY()) || null; }
function fuGet(k){ const t=fuToday(); const m={ex:'exercise',nu:'nutrition',wa:'water_l',note:'note'}[k]; return FU[k]!==null ? FU[k] : (t && t[m]!=null ? t[m] : ''); }
function chips(k, opts){ const v=String(fuGet(k)); return `<div class="fchips">${opts.map(o=>`<button data-fu="${k}" data-v="${o[0]}" class="${String(o[0])===v?'on':''}">${o[1]}</button>`).join('')}</div>`; }
function followCard(){
  return `<div class="card"><div class="h2"><span class="ico">${IC.prog}</span>متابعة النهارده</div>
    <div class="muted" style="margin-top:8px">التمرين</div>${chips('ex',[['done','اتمرنت'],['skipped','ما اتمرنتش'],['rest','يوم راحة']])}
    <div class="muted" style="margin-top:8px">الأكل</div>${chips('nu',[['yes','ماشي'],['part','جزئيا'],['no','ما مشيتش']])}
    <div class="muted" style="margin-top:8px">المياه (لتر)</div>${chips('wa',[['0.5','0.5'],['1','1'],['1.5','1.5'],['2','2'],['2.5','2.5'],['3','3+']])}
    <input id="fu-note" class="fnote" maxlength="300" placeholder="ملاحظة للكابتن (اختياري)" value="${esc(fuGet('note'))}">
    <button class="cta" id="fu-save" style="margin-top:10px">حفظ متابعة النهارده</button>
    ${FU.msg?`<div class="fmsg">${esc(FU.msg)}</div>`:''}</div>`;
}
async function fuSave(){
  const n = document.getElementById('fu-note'); if(n) FU.note = n.value;
  const ex = fuGet('ex')||null, nu = fuGet('nu')||null, wa = fuGet('wa'), note = String(fuGet('note')||'').trim().slice(0,300)||null;
  if(!ex && !nu && wa==='' && !note){ FU.msg='اختار حاجة واحدة على الأقل.'; render(); return; }
  const row = {client_id:D.me.id, day:TODAY(), exercise:ex, nutrition:nu, water_l: wa===''?null:parseFloat(wa), note, updated_at:new Date().toISOString()};
  const r = await api('/rest/v1/daily_checkins?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:row});
  if(!r.ok){ FU.msg='مفيش اتصال، ما اتحفظش. جرّب تاني.'; render(); return; }
  const i = D.chk.findIndex(x=>x.day===TODAY()); const loc = {day:TODAY(), exercise:ex, nutrition:nu, water_l:row.water_l, note};
  if(i>=0) D.chk[i]=loc; else D.chk.unshift(loc);
  FU.ex=FU.nu=FU.wa=FU.note=null; FU.msg = (ex&&nu) ? 'اتحفظ. شكرا يا بطل 💪' : 'اتحفظ. كمّل باقي الأسئلة لما تخلص يومك.'; render();
}
function measCard(){
  const f=(k,l,ph)=>`<label class="mf"><span class="muted">${l}</span><input type="number" inputmode="decimal" step="0.1" data-m="${k}" placeholder="${ph}" value="${esc(FU.mm[k])}"></label>`;
  return `<div class="card"><div class="h2"><span class="ico">${IC.cam}</span>سجّل قياسك النهارده</div>
    <div class="mfs">${f('w','الوزن (كجم)','مثال 78.4')}${f('waist','الوسط (سم)','')}${f('chest','الصدر (سم)','')}${f('arm','الذراع (سم)','')}</div>
    <button class="cta" id="m-save" style="margin-top:10px">حفظ القياسات</button>
    ${FU.mmsg?`<div class="fmsg">${esc(FU.mmsg)}</div>`:''}</div>`;
}
async function measSave(){
  const v=k=>{ const x=parseFloat(String(FU.mm[k]).replace(',','.')); return isFinite(x)?x:null; };
  const w=v('w'), wa=v('waist'), ch=v('chest'), ar=v('arm');
  if(w===null && wa===null && ch===null && ar===null){ FU.mmsg='اكتب قياس واحد على الأقل.'; render(); return; }
  if(w!==null && !(w>=30&&w<=300)){ FU.mmsg='الوزن لازم يكون بين 30 و 300 كجم.'; render(); return; }
  for(const x of [wa,ch,ar]) if(x!==null && !(x>=10&&x<=250)){ FU.mmsg='القياس بالسنتيمتر لازم يكون بين 10 و 250.'; render(); return; }
  const ex = D.meas.find(m=>m.day===TODAY())||{};
  const row = {client_id:D.me.id, day:TODAY(), weight_kg: w!==null?Math.round(w*10)/10:(ex.weight_kg||null), waist_cm: wa!==null?wa:(ex.waist_cm||null), chest_cm: ch!==null?ch:(ex.chest_cm||null), arm_cm: ar!==null?ar:(ex.arm_cm||null), inbody_path: ex.inbody_path||null, updated_at:new Date().toISOString()};
  const r = await api('/rest/v1/measurements?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:row});
  if(!r.ok){ FU.mmsg='مفيش اتصال أو خطأ، ما اتحفظش.'; render(); return; }
  const i = D.meas.findIndex(m=>m.day===TODAY()); const loc = {day:TODAY(), weight_kg:row.weight_kg, waist_cm:row.waist_cm, chest_cm:row.chest_cm, arm_cm:row.arm_cm, inbody_path:row.inbody_path};
  if(i>=0) D.meas[i]=loc; else D.meas.unshift(loc);
  FU.mm={w:'',waist:'',chest:'',arm:''}; FU.mmsg='اتحفظت القياسات ✓'; render();
}

function ocrLoad(){
  if(window.Tesseract) return Promise.resolve(true);
  return new Promise((res) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    sc.onload = () => res(!!window.Tesseract);
    sc.onerror = () => res(false);
    document.head.appendChild(sc);
  });
}
function inbodyParse(txt){
  const t = String(txt || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const num = (v) => parseFloat(String(v).replace(',', '.'));
  const lines = t.split(/\n+/);
  const grabLine = (test, re) => {
    for (const ln of lines) {
      if (!test.test(ln)) continue;
      const m = ln.match(re);
      if (m) return num(m[1]);
    }
    return null;
  };
  // weight: prefer a reading that kept its decimal point (OCR often drops it on the summary row)
  let w = grabLine(/weight/i, /weight[^\d]{0,24}(\d{2,3}[.,]\d)/i);
  if (w == null) w = grabLine(/weight/i, /weight[^\d]{0,24}(\d{2,3})/i);
  // body-fat percentage: only a number followed by %, so the fat MASS row can't win
  let fat = grabLine(/fat/i, /(\d{1,2}[.,]\d|\d{1,2})\s*%/);
  if (fat == null) fat = grabLine(/(?:pbf|percent body fat|body fat percentage)/i, /(\d{1,2}[.,]\d|\d{1,2})/);
  // skeletal muscle mass
  let smm = grabLine(/skeletal muscle/i, /(\d{2}[.,]\d)/);
  if (smm == null) smm = grabLine(/(?:smm|muscle mass)/i, /(\d{2}[.,]\d)/);
  // extra figures the coach reads at a glance
  const visc = grabLine(/visceral/i, /(\d{1,2})/);
  let bmr = grabLine(/(?:bmr|basal)/i, /(\d{3,4})/);
  if (bmr == null) bmr = grabLine(/kcal/i, /(\d{3,4})\s*kcal/i);
  const score = grabLine(/\/\s*100/, /(\d{2,3})\s*\/\s*100/);
  /* who the report belongs to: the header carries age and height, so a report that is
     not this client's can be caught before its numbers land on their record */
  const age = grabLine(/age/i, /age[^\d]{0,12}(\d{2})/i);
  const ht = grabLine(/height/i, /height[^\d]{0,12}(\d{3})/i);
  return { w, fat, smm, visc, bmr, score, age, ht };
}
const IB = {stage:'', w:'', fat:'', smm:'', visc:'', bmr:'', score:'', note:'', path:'', warn:'', hard:false};
/* does the report belong to this client? age and height are printed on every InBody sheet */
function inbodyMismatch(p){
  const ik = D.intake || {};
  const a0 = +ik.age || 0, h0 = +ik.height_cm || 0;
  const bad = [];
  /* height is printed big and reads reliably, so a height that is not this client's blocks
     the save; a mismatched age alone is only a warning in case OCR read the age wrong */
  if(p.ht && h0 && Math.abs(p.ht - h0) >= 5){ bad.push('الطول في التقرير ' + p.ht + ' سم وانت مسجل ' + h0); IB.hard = true; }
  if(p.age && a0 && Math.abs(p.age - a0) >= 3) bad.push('السن في التقرير ' + p.age + ' سنة وانت مسجل ' + a0);
  return bad.join(' · ');
}
/* ---- reading the sheet itself -------------------------------------------------
   Whole-page text plus a line regex is not enough: an InBody sheet is small print in
   red-ruled tables, and the number sits far from its label. So: upscale + grayscale +
   contrast stretch, then use Tesseract's word boxes to take the number that belongs to
   each label. Layout-independent, so a photo at an angle still works. */
async function inbodyOcrImage(file){
  const img = await new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = URL.createObjectURL(file);
  });
  const scale = Math.max(1, Math.min(2.5, 2200 / Math.max(img.width || 1, img.height || 1)));
  const w = Math.round((img.width || 1) * scale), h = Math.round((img.height || 1) * scale);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  let mn = 255, mx = 0;
  for(let i = 0; i < d.length; i += 4){
    const v = d[i] * 0.299 + d[i+1] * 0.587 + d[i+2] * 0.114;
    d[i] = d[i+1] = d[i+2] = v;
    if(v < mn) mn = v;
    if(v > mx) mx = v;
  }
  const rng = Math.max(1, mx - mn);
  for(let i = 0; i < d.length; i += 4){
    const v = ((d[i] - mn) * 255) / rng;
    d[i] = d[i+1] = d[i+2] = v;
  }
  g.putImageData(id, 0, 0);
  const out = await window.Tesseract.recognize(cv, 'eng');
  return { words:(out && out.data && out.data.words) || [], text:(out && out.data && out.data.text) || '' };
}
function inbodyFromWords(words){
  const W = (words || []).filter(x => x && x.text && x.bbox);
  const norm = t => String(t).toLowerCase().replace(/[^a-z]/g, '');
  const numOf = t => { const m = String(t).replace(/,/g, '.').match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; };
  /* OCR mangles small print ("Weight" came back as "Wemht"), so labels match by
     edit distance as well as exactly */
  const dist = (a, b) => {
    if(Math.abs(a.length - b.length) > 2) return 99;
    const m = a.length, n = b.length, dp = [];
    for(let i = 0; i <= m; i++){ dp[i] = [i]; }
    for(let j = 0; j <= n; j++){ dp[0][j] = j; }
    for(let i = 1; i <= m; i++) for(let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1, dp[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    return dp[m][n];
  };
  const isLabel = (word, pats) => pats.some(pt => {
    const t = norm(word);
    if(!t) return false;
    if(pt.test(t)) return true;
    const plain = pt.source.replace(/[\\^$]/g, '');
    return plain.length >= 4 && dist(t, plain) <= 2;
  });
  const LBL = [
    {k:'w',     pats:[/^weight$/],                                         min:30,  max:300},
    {k:'fat',   pats:[/^bodyfatpercentage$/, /^percentbodyfat$/, /^pbf$/], min:3,   max:70},
    {k:'smm',   pats:[/^skeletalmusclemass$/, /^skeletalmuscle$/, /^musclemass$/], min:10, max:90},
    {k:'visc',  pats:[/^visceral/],                                        min:1,   max:30},
    {k:'bmr',   pats:[/^bmr$/, /^basal/],                                  min:800, max:4000},
    {k:'score', pats:[/^inbodyscore$/, /^score$/],                         min:0,   max:100},
    {k:'ht',    pats:[/^height$/],                                         min:120, max:220},
    {k:'age',   pats:[/^age$/],                                            min:10,  max:90}
  ];
  const out = {};
  for(const L of LBL){
    /* exact label match only: a fuzzy match on this sheet picked the height as the weight,
       and a wrong number that looks plausible is worse than an empty field */
    const li = W.findIndex(x => L.pats.some(pt => pt.test(norm(x.text))));
    if(li < 0) continue;
    const lb = W[li].bbox, rowH = Math.max(8, lb.y1 - lb.y0), tol = rowH * 0.7;
    const cands = [];
    W.forEach((x, i) => {
      if(i === li) return;
      const n = numOf(x.text);
      if(n == null) return;
      const b = x.bbox;
      const sameRow = b.y0 < lb.y1 + tol && b.y1 > lb.y0 - tol;
      if(sameRow && b.x0 >= lb.x1 - rowH * 0.5) cands.push({n:n, x:b.x0, y:b.y0});
      else if(b.y0 > lb.y1 - 2 && b.y0 < lb.y1 + rowH * 2.4 && Math.abs(b.x0 - lb.x0) < Math.max(60, (lb.x1 - lb.x0) * 2)) cands.push({n:n, x:b.x0, y:b.y0 + 10000});
    });
    cands.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    const hit = cands.find(c => c.n >= L.min && c.n <= L.max && (L.k !== 'age' || Number.isInteger(c.n)));
    if(hit) out[L.k] = hit.n;
  }
  return out;
}
/* the sheet goes to our own Pages Function, which calls Gemini with a server-side key.
   If the key is missing or the call fails, this returns null and the client falls back to
   the on-device reader and then to the manual form. */
async function inbodyServerRead(file){
  const b64 = await new Promise(res => {
    try{
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result || '').split(',')[1] || '');
      fr.onerror = () => res('');
      fr.readAsDataURL(file);
    }catch(e){ res(''); }
  });
  if(!b64) return null;
  try{
    const r = await fetch('/api/inbody', {method:'POST', headers:{'Content-Type':'application/json',
        'Authorization':'Bearer ' + ((typeof SB !== 'undefined' && SB.sess && SB.sess.access_token) || '')},
      body: JSON.stringify({image:b64, mime:file.type || 'image/jpeg'})});
    if(!r.ok) return null;
    const j = await r.json();
    if(!j || !j.ok || !j.data || j.data.weight == null) return null;
    const d = j.data;
    return {w:d.weight, fat:d.body_fat_pct, smm:d.skeletal_muscle_mass, visc:d.visceral_fat,
            bmr:d.bmr, score:d.score, age:d.age, ht:d.height, fatMass:d.body_fat_mass, date:d.date};
  }catch(e){ return null; }
}
async function inbodyRead(file){
  IB.stage = 'ocr'; IB.note = 'بقرا التقرير..'; IB.warn = ''; IB.hard = false; render();
  const ok = await ocrLoad();
  if(!ok){ IB.stage = 'manual'; IB.note = 'القراءة التلقائية مش متاحة دلوقتي — اكتب الوزن تحت.'; render(); return; }
  let p = await inbodyServerRead(file).catch(() => null);
  if(!p || p.w == null){
    /* no key or the model call failed: read on the device, and if that is not sure either
       the manual form below takes over */
    let text = '', words = [];
    try {
      const ocr = await inbodyOcrImage(file);
      words = ocr.words; text = ocr.text;
    } catch (e) { text = ''; words = []; }
    p = inbodyFromWords(words);
    const pt = inbodyParse(text);
    ['w','fat','smm','visc','bmr','score','age','ht'].forEach(k => { if(p[k] == null && pt[k] != null) p[k] = pt[k]; });
  }
  IB.w = p.w != null ? String(p.w) : '';
  IB.fat = p.fat != null ? String(p.fat) : '';
  IB.smm = p.smm != null ? String(p.smm) : '';
  IB.visc = p.visc != null ? String(p.visc) : '';
  IB.bmr = p.bmr != null ? String(p.bmr) : '';
  IB.score = p.score != null ? String(p.score) : '';
  IB.stage = 'confirm';
  IB.warn = inbodyMismatch(p);
  IB.note = (p.w == null) ? 'مقدرتش أقرا الوزن — اكتبه بنفسك.' : 'راجع الأرقام وصحّح أي حاجة قبل الحفظ.';
  render();
}
function inbodyBad(){
  const w = parseFloat(String(IB.w).replace(',', '.'));
  const f = IB.fat === '' ? null : parseFloat(String(IB.fat).replace(',', '.'));
  const m = IB.smm === '' ? null : parseFloat(String(IB.smm).replace(',', '.'));
  const bad = [];
  if(!isFinite(w) || w < 30 || w > 300) bad.push('الوزن لازم بين 30 و 300 كجم');
  if(f !== null && (f < 3 || f > 60)) bad.push('نسبة الدهون لازم بين 3% و 60%');
  if(m !== null && (m < 5 || m > 60)) bad.push('كتلة العضل لازم بين 5 و 60 كجم');
  return bad;
}
function inbodyCardUI(){
  if(IB.stage !== 'confirm' && IB.stage !== 'manual') return '';
  const fld = (k, l, v) => `<label class="mf"><span class="muted">${l}</span><input type="number" inputmode="decimal" step="0.1" data-ib="${k}" value="${esc(v)}"></label>`;
  const bad = inbodyBad();
  return `<div class="card" style="border-color:${bad.length ? '#5b3a3a' : 'rgba(61,220,132,.4)'}">
    <div class="h2"><span class="ico">${IC.cam}</span>أرقام التقرير — أكّدها</div>
    <div class="mfs" style="margin-top:8px">${fld('w','الوزن (كجم)', IB.w)}${fld('fat','دهون % (اختياري)', IB.fat)}${fld('smm','عضل كجم (اختياري)', IB.smm)}${fld('visc','دهون حشوية', IB.visc)}${fld('bmr','BMR', IB.bmr)}${fld('score','التقييم /100', IB.score)}</div>
    ${IB.warn ? `<div class="fmsg" style="color:#ff9c9c">⚠️ التقرير ده مش تقريرك: ${esc(IB.warn)}.${IB.hard ? ' الأرقام مش هتتحفظ على حسابك — ارفع تقريرك انت.' : ' اتأكد قبل ما تحفظ.'}</div>` : ''}
    ${bad.length ? `<div class="fmsg" style="color:#ff9c9c">${bad.map(esc).join(' · ')}</div>` : `<div class="muted" style="font-size:11px;margin-top:8px">${esc(IB.note)}</div>`}
    <button class="cta" id="ib-save" style="margin-top:10px"${(bad.length || IB.hard) ? ' disabled' : ''}>أكّد واحفظ القياسات</button>
    ${IB.hard ? `<button class="nob" id="ib-reject" style="margin-top:8px">ده مش تقريري — امسحه</button>` : ''}
    <button class="pill" id="ib-cancel" style="margin-top:8px">إلغاء</button>
  </div>`;
}
function ibNum(v){ const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : null; }

/* the sheet is not this client's: drop it from their record instead of saving its numbers */
async function inbodyReject(){
  const p = IB.path;
  if(p){ try{ await api('/storage/v1/object/inbody/' + p, {m:'DELETE'}); }catch(e){} }
  IB.stage = ''; IB.note = ''; IB.path = ''; IB.warn = ''; IB.hard = false;
  IB.w = IB.fat = IB.smm = IB.visc = IB.bmr = IB.score = '';
  FU.immsg = 'اتشال — ارفع تقريرك انت.';
  render();
}
async function inbodyConfirm(){
  const bad = inbodyBad();
  if(bad.length){ IB.note = bad.join(' · '); render(); return; }
  const w = parseFloat(String(IB.w).replace(',', '.'));
  const ex = D.meas.find(m => m.day === TODAY()) || {};
  const row = {client_id:D.me.id, day:TODAY(), weight_kg: Math.round(w*10)/10, waist_cm: ex.waist_cm || null, chest_cm: ex.chest_cm || null, arm_cm: ex.arm_cm || null, fat_pct: ibNum(IB.fat), muscle_kg: ibNum(IB.smm), inbody_path: IB.path || ex.inbody_path || null, updated_at:new Date().toISOString()};
  const extra = {visceral_fat: ibNum(IB.visc), bmr: ibNum(IB.bmr), inbody_score: ibNum(IB.score)};
  const ins = (b) => api('/rest/v1/measurements?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:b});
  let r = await ins(Object.assign({}, row, extra));
  let kept = extra;
  if(!r.ok){ r = await ins(row); kept = {}; }   // columns not migrated yet: save the core numbers rather than lose them
  if(!r.ok){ IB.note = 'مش قادر أحفظ، جرّب تاني.'; render(); return; }
  const i = D.meas.findIndex(m => m.day === TODAY());
  const put = Object.assign({weight_kg:row.weight_kg, fat_pct:row.fat_pct, muscle_kg:row.muscle_kg}, kept);
  if(i >= 0) D.meas[i] = Object.assign(D.meas[i], put); else D.meas.unshift(Object.assign({day:TODAY(), inbody_path:row.inbody_path}, put));
  IB.stage = ''; IB.note = '';
  FU.immsg = 'اتسجلت أرقام التقرير ✓';
  /* automatic adjustment: the new report changes the target now, no coach step, before/after kept */
  try {
    const prev = (D.meas || []).find(m => m.day !== TODAY() && m.weight_kg);
    const A = (typeof NRVInbodyAdjust !== 'undefined') ? NRVInbodyAdjust : null;
    /* the same report re-confirmed on the same day must not stack a second adjustment on the first */
    const lh = (D.inbodyHistory || [])[0] || null;
    const dup = lh && String(lh.at || '').slice(0, 10) === TODAY() && Math.abs((+lh.w || 0) - (+row.weight_kg || 0)) < 0.05;
    if(A && prev && D.nutrition && D.nutrition.kcal && !dup){
      const res = A.adjust(
        {day: prev.day, weightKg: +prev.weight_kg, fatPct: +prev.fat_pct || 0, smmKg: +prev.muscle_kg || 0},
        {day: TODAY(), weightKg: row.weight_kg, fatPct: row.fat_pct || 0, smmKg: row.muscle_kg || 0},
        D.nutrition, {goal: (D.nutrition.goal || 'cut'), bmrFloor: +D.nutrition.bmr || 0});
      if(res && res.ok){
        const n = Object.assign({}, D.nutrition, res.after, {adjusted_at:new Date().toISOString(), adjust_note:res.summary, manual:true});
        /* the meals must follow the new target, otherwise the client sees "هدف 2620" and meals adding up to 2446 */
        let meals = Array.isArray(D.meals) ? D.meals.slice() : [];
        try{
          const base = Object.assign({}, n, {meals: mealSplitFor(n, meals)});
          const rebuilt = (typeof genMeals === 'function') ? genMeals(base, D.intake || {}) : [];
          if(rebuilt.length){
            meals = rebuilt.map((m, k) => Object.assign({}, m, {
              id: (meals[k] && meals[k].id) || m.id,
              time: (meals[k] && meals[k].time) || m.time || ''
            }));
            n.meal_plan = meals.map(m => ({id:m.id, n:{ar:m.n.ar, en:m.n.en}, time:m.time || '', items:m.items}));
          }
        }catch(e){}
        const hist = (D.inbodyHistory || []).slice(0, 9);
        hist.unshift({at:n.adjusted_at, w:row.weight_kg, before:res.before, after:res.after,
          meta:{ratePct:res.ratePct, weeks:res.weeks, smmDeltaKg:res.smmDeltaKg, actions:res.actions, cardio:res.cardioSessionsAdded, volume:res.volumeDelta}});
        const w2 = await api('/rest/v1/client_program?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'},
          b:{client_id:D.me.id, data:{progs:D.progs||[], nutrition:n, meals:meals, adjusted_at:n.adjusted_at, inbody_history:hist, source:'inbody'}}});
        if(w2.ok){ D.nutrition = n; D.meals = meals; D.inbodyHistory = hist; FU.immsg = 'اتعدل هدفك تلقائيًا — ' + res.summary; }
      }
    }
  } catch(e) { /* the report is saved; the adjustment can be retried next time */ }
  render();
}

async function inbodyUpload(file){
  if(!file) return;
  FU.immsg = 'برفع التقرير..'; render();
  const tok = (JSON.parse(localStorage.getItem('nrv30.sess') || '{}').access_token) || '';
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = D.me.id + '/' + Date.now() + '.' + ext;
  const hdr = {apikey:SB.key, Authorization:'Bearer ' + tok, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert':'true'};
  const up = await fetch(SB.url + '/storage/v1/object/inbody/' + path, {method:'POST', headers:hdr, body:file});
  if(!up.ok){ FU.immsg = 'الرفع فشل (' + up.status + ')'; render(); return; }
  const ex = D.meas.find(m => m.day === TODAY()) || {};
  const row = {client_id:D.me.id, day:TODAY(), weight_kg: ex.weight_kg || null, waist_cm: ex.waist_cm || null, chest_cm: ex.chest_cm || null, arm_cm: ex.arm_cm || null, inbody_path: path, updated_at:new Date().toISOString()};
  const r = await api('/rest/v1/measurements?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:row});
  if(!r.ok){ FU.immsg = 'اترفع بس مش اتسجل، جرّب تاني.'; render(); return; }
  const i = D.meas.findIndex(m => m.day === TODAY());
  if(i >= 0) D.meas[i].inbody_path = path; else D.meas.unshift({day:TODAY(), inbody_path:path});
  FU.immsg = 'تقرير InBody اترفع ✓';
  IB.path = path;
  await inbodyRead(file);
}

/* ---------- client food logging: free text -> items -> confirm -> save ---------- */
if(typeof document !== 'undefined' && !window.__nrvVoiceVis){
  window.__nrvVoiceVis = true;
  document.addEventListener('visibilitychange', () => {
    if(!document.hidden && FL.hold && !FL.listening){ try{ voiceRun(); }catch(e){} }
  });
}
const FL = {text:'', items:null, unknown:[], busy:false, msg:'', listening:false, voiceNote:'', hold:false, voiceFinal:'', voiceInterim:'', rec:null, del:null};
/* voice logging: the browser's own speech recognition, free, Arabic (Egypt) */
function voiceSupported(){
  return !!(typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition));
}
/* WhatsApp/Instagram/Facebook open links inside their own browser, which either has no
   speech recognition or never grants the mic. Detect it so the client is told what to do. */
function inAppBrowser(){
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Line\/|MicroMessenger|Twitter/i.test(ua);
}
function voiceNoteFor(err){
  switch(err){
    case 'not-allowed': case 'service-not-allowed': return 'الميكروفون مقفول للتطبيق. افتح اللينك من كروم، واسمح للميكروفون، أو اكتب بدلها.';
    case 'no-speech': return 'مسمعتش حاجة — قرّب المايك واتكلم تاني.';
    case 'network': return 'تحويل الصوت محتاج إنترنت شغال — اكتب بدلها لحد ما النت يرجع.';
    case 'audio-capture': return 'مفيش مايك متاح على الجهاز ده — اكتب بدلها.';
    default: return 'الصوت مش راضي يشتغل — اكتب بدلها.';
  }
}
function voiceStart(){
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!R){
    FL.voiceNote = inAppBrowser()
      ? 'المتصفح اللي فاتح منه التطبيق مش بيدعم الصوت. افتح اللينك من كروم، أو اكتب بدل الصوت.'
      : 'المتصفح مش بيدعم الصوت — اكتب بدل الصوت.';
    render(); return;
  }
  FL.hold = true;
  FL.voiceFinal = String(FL.text || '').trim();
  FL.voiceInterim = '';
  FL.voiceNote = '';
  voiceRun();
}
/* one recognition session. Chrome ends it after a pause, so onend starts another one while
   the client is still holding, and the text already collected is kept. */
function voiceRun(){
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  try{
    if(FL.rec){ try{ FL.rec.onend = null; FL.rec.abort(); }catch(e){} }
    const rec = new R();
    FL.rec = rec;
    rec.lang = 'ar-EG';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      let interim = '';
      for(let i = ev.resultIndex; i < ev.results.length; i++){
        const res = ev.results[i];
        const txt = (res[0] && res[0].transcript) || '';
        if(res.isFinal) FL.voiceFinal = (FL.voiceFinal + ' ' + txt).trim();
        else interim += txt;
      }
      FL.voiceInterim = interim;
      FL.text = (FL.voiceFinal + ' ' + interim).trim();
      const box = document.getElementById('fl-t');
      if(box) box.value = FL.text;      /* live, so the client sees it is working */
    };
    rec.onerror = (ev) => {
      const e = ev && ev.error;
      if(e === 'no-speech' || e === 'aborted') return;   /* onend starts it again */
      FL.hold = false; FL.listening = false;
      FL.voiceNote = voiceNoteFor(e);
      render();
    };
    rec.onend = () => {
      if(FL.hold){ setTimeout(() => { if(FL.hold) voiceRun(); }, 250); return; }
      FL.listening = false;
      FL.text = (FL.voiceFinal + ' ' + FL.voiceInterim).trim();
      FL.voiceInterim = '';
      if(FL.text) flGo();
      else { FL.voiceNote = 'مسمعتش حاجة — جرّب تاني أو اكتب.'; render(); }
    };
    FL.listening = true;
    FL.voiceNote = 'بتسمعك… اتكلم عادي، واقفل الزرار لما تخلص.';
    render();
    rec.start();
  } catch(e){
    FL.hold = false; FL.listening = false;
    FL.voiceNote = 'الصوت مش متاح — اكتب بدلها.';
    render();
  }
}
function voiceStop(){
  FL.hold = false;
  try{ FL.rec && FL.rec.stop(); }catch(e){}
}
function arN(s){
  s = String(s == null ? '' : s).toLowerCase();
  s = s.replace(/[\u064B-\u0652\u0640]/g, '');
  s = s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  s = s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  s = s.replace(/[^\w\u0600-\u06FF\s.,+]/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}
const QW = {حداشر:11, اتناشر:12, تلاتاشر:13, اربعتاشر:14, خمستاشر:15, ستاشر:16, سبعتاشر:17, تمنتاشر:18, تسعتاشر:19, عشرين:20, تلتميه:300, واحد:1, واحده:1, اتنين:2, اثنين:2, تلاته:3, ثلاثه:3, اربعه:4, اربع:4, خمسه:5, خمس:5, سته:6, ست:6, سبعه:7, سبع:7, تمانيه:8, تسعه:9, عشره:10, نص:0.5, نصف:0.5, ربع:0.25};
const PL = {حتتين:['قطعه',2], حتتان:['قطعه',2], سندوتشين:['سندوتش',2], طبقين:['طبق',2], كوبيتين:['كوبايه',2], توستتين:['توست',2], بيضتين:['بيضه',2], بفتين:['رغيف',2], بفتان:['رغيف',2], رغيفين:['رغيف',2], عيشين:['رغيف',2], كوبيتين:['كوبايه',2], ملعقتين:['معلقه',2], معلقتين:['معلقه',2], رغيفين:['رغيف',2], بيضتين:['بيضه',2], كوبايتين:['كوبايه',2], معلقتين:['معلقه',2], حبتين:['حبه',2], قطعتين:['قطعه',2], علبتين:['علبه',2], حفنتين:['حفنه',2], شريحتين:['شريحه',2], سكوبين:['سكوب',2], سيخين:['سيخ',2]};
const G_UNIT = {جم:1, جرام:1, جرامات:1, غرام:1, غرامات:1, كجم:1000, كيلو:1000, كيلوجرام:1000};
/* a described portion size has one fixed weight, so "طبق كبير" always counts the same */
const SIZE_W = {كبير:400, كبيره:400, متوسط:250, متوسطه:250, وسط:250, عادي:250, عاديه:250, صغير:150, صغيره:150};
const UG = {كوبصغير:150, كوب_صغير:150, معلقهصغيره:5, معلقه_صغيره:5, سندوتش:190, ساندوتش:190, حته:100, حتة:100, حزمه:50, حزمة:50, رغيف:90, ارغفه:90, كوبايه:240, كوب:240, كوبايات:240, اكواب:240, معلقه:15, ملعقه:15, معالق:15, ملاعق:15, طبق:250, اطباق:250, صحن:250, صدر:120, فيليه:120, قرص:30, فخده:110, صفار:17, بياضه:33, بيضه:50, بيضات:50, حبه:100, حبات:100, شريحه:30, شرائح:30, علبه:170, سكوب:30, حفنه:30, قطعه:100, قطع:100, عدد:100, سيخ:60, فنجان:120, كيس:30, مكعب:30, فص:3};
let FL_IDX = null;
/* "الفطار" / "العيش" / "الجبنة": the definite article is glued on in spoken Arabic,
   and the library names come without it, so both sides get it stripped. */
function flDeAl(w){
  const t = String(w || '');
  return (t.length > 3 && t.slice(0, 2) === 'ال') ? t.slice(2) : t;
}
function flNormKey(k){
  return arN(k).split(' ').map(flDeAl).join(' ');
}
function flIndex(){
  if(FL_IDX) return FL_IDX;
  const idx = [];
  (typeof FOODS !== 'undefined' ? FOODS : []).forEach(f => {
    const keys = [f.ar, f.en].concat(String(f.al || '').split(',').map(x => x.trim()).filter(Boolean)).filter(Boolean);
    keys.forEach(k => { const n = flNormKey(k); if(n) idx.push({k:n, f:f}); });
  });
  idx.sort((a, b) => b.k.length - a.k.length);
  FL_IDX = idx;
  return idx;
}
let FL_MAP = null, FL_MAXW = 1, FL_FIRST = null;
function flMap(){
  if(FL_MAP) return FL_MAP;
  FL_MAP = {}; FL_FIRST = {};
  flIndex().forEach(e => {
    const cur = FL_MAP[e.k];
    if(!cur || (cur.st !== 'cooked' && e.f.st === 'cooked')) FL_MAP[e.k] = e.f;
    const first = e.k.split(' ')[0];
    if(first) FL_FIRST[first] = 1;
  });
  Object.keys(FL_MAP).forEach(k => { const n = k.split(' ').length; if(n > FL_MAXW) FL_MAXW = n; });
  return FL_MAP;
}
/* Plural -> singular candidates. Arabic plurals are irregular; these are the
   common spoken endings only, and a plural with no number in front is counted
   as 3 (the smallest real plural) and left editable. */
function flSing(t){
  const out = [];
  if(/ات$/.test(t) && t.length > 4) out.push({t:t.slice(0, -2), plural:true});
  if(/ين$/.test(t) && t.length > 4) out.push({t:t.slice(0, -2), plural:true});
  if(/ون$/.test(t) && t.length > 4) out.push({t:t.slice(0, -2), plural:true});
  if(/ه$/.test(t) && t.length > 3) out.push({t:t.slice(0, -1), plural:false});
  return out;
}
function flToks(s){
  flMap();
  const norm = arN(s);
  const out = [];
  norm.split(' ').filter(Boolean).forEach(t => {
    const w = FL_WORD[t];
    if(w){ out.push(w); return; }                    /* franco / english word -> the Arabic name */
    if(PL[t]){ out.push(String(PL[t][1])); out.push(PL[t][0]); return; }   /* بيضتين -> 2 بيضه */
    out.push(t);
  });
  return out.map(t => {
    if(FL_EN_STOP[t]) return t;                      /* kept for the stop filter, never a food */
    if(t.length >= 3 && t[0] === 'و' && !FL_FIRST[t] && QW[t] == null && !PL[t] && UG[t] == null && !FL_STOP[t]) t = t.slice(1);
    return flDeAl(t);
  }).map(t => FL_WORD[t] || t);
}
function flToksOld(s){
  const norm = arN(s);
  return norm.split(' ').filter(Boolean).map(t => {
    const w = FL_WORD[t];
    if(w) return w;                                  /* franco / english word -> the Arabic name */
    if(FL_EN_STOP[t]) return t;                      /* kept for the stop filter, never a food */
    if(t.length >= 3 && t[0] === 'و' && !FL_FIRST[t] && QW[t] == null && !PL[t] && UG[t] == null && !FL_STOP[t]) t = t.slice(1);
    return flDeAl(t);
  }).map(t => FL_WORD[t] || t);
}
const FL_METHOD = {مسلوق:'مسلوق', مسلوقه:'مسلوق', مسلوقين:'مسلوق', مسلوقتين:'مسلوق',
  مقلي:'مقلي', مقليه:'مقلي', مقليين:'مقلي', مقلية:'مقلي',
  مشوي:'مشوي', مشويه:'مشوي', مشويين:'مشوي', مشويات:'مشوي',
  مطبوخ:'مطبوخ', مطبوخه:'مطبوخ', مطبوخين:'مطبوخ', محمر:'محمر', محمره:'محمر', محمرين:'محمر',
  نيه:'نيء', ني:'نيء', مشوح:'مشوح', بالفرن:'بالفرن', بالزيت:'بالزيت', بالصلصه:'بالصلصه', مخلل:'مخلل', مخلله:'مخلل'};
/* Longest whole-token match only: a food name never matches inside another
   word (بيتزا must not match تين). */
function flMatchAt(toks, i){
  const M = flMap();
  const max = Math.min(FL_MAXW, toks.length - i);
  let hit = null;
  for(let n = max; n >= 1 && !hit; n--){
    const key = toks.slice(i, i + n).join(' ');
    if(M[key]) hit = {f:M[key], n:n, plural:false, key:key};
  }
  if(!hit){
    for(const c of flSing(toks[i])){ if(M[c.t]){ hit = {f:M[c.t], n:1, plural:c.plural, key:c.t}; break; } }
  }
  if(!hit){
    const t = toks[i];
    const rest = t.startsWith('بال') ? t.slice(3) : (t[0] === 'ب' ? t.slice(1) : '');
    if(rest && rest.length >= 3){
      if(M[rest]) hit = {f:M[rest], n:1, plural:false, key:rest};
      else for(const c of flSing(rest)){ if(M[c.t]){ hit = {f:M[c.t], n:1, plural:c.plural, key:c.t}; break; } }
    }
  }
  if(!hit){
    const syn = FL_SYN[toks[i]] || (toks[i].startsWith('ال') ? FL_SYN[toks[i].slice(2)] : null);
    if(syn && FOOD_BY[syn]){
      const meth = FL_METHOD[toks[i + 1] || ''];
      return {f:FOOD_BY[syn], n: meth ? 2 : 1, plural:false, key:toks[i]};
    }
  }
  if(!hit) return null;
  const meth = FL_METHOD[toks[i + hit.n] || ''];
  if(meth){
    const k2 = hit.key + ' ' + meth;
    if(M[k2]) return {f:M[k2], n:hit.n + 1, plural:hit.plural, key:k2};
    /* "بيضتين مسلوقين": the adjective belongs to the food in front of it. When the
       library has no item for that exact cooking method, keep the base food and
       swallow the adjective — never show it as a separate unknown item. */
    return {f:hit.f, n:hit.n + 1, plural:hit.plural, key:hit.key};
  }
  return hit;
}
const UNIT_ALIAS = {ملاعق:'معلقه', معالق:'معلقه', كوبايات:'كوبايه', اكواب:'كوبايه', ارغفه:'رغيف', اطباق:'طبق'};
function flQtyToks(before, tok, food){
  let q = null, unit = '';
  const all = before.concat([tok]);
  for(const t of all){
    if(PL[t]){ q = PL[t][1]; unit = PL[t][0]; break; }
    if(QW[t] != null){ q = QW[t]; break; }
    if(/^\d+([.,]\d+)?$/.test(t)){ q = parseFloat(t.replace(',', '.')); break; }
  }
  for(const t of all){ if(UG[t] != null){ unit = t; break; } }
  if(q == null) q = 1;
  /* an explicit weight before the food: "٥٠٠ جم أرز" / "نص كيلو فراخ" */
  let gramAmt = null, gramMul = null;
  for(let k = 0; k < all.length; k++){
    if(G_UNIT[all[k]] != null){
      gramMul = G_UNIT[all[k]];
      const pv = all[k - 1];
      if(pv && /^\d+([.,]\d+)?$/.test(pv)) gramAmt = parseFloat(pv.replace(',', '.'));
      else if(pv && QW[pv] != null) gramAmt = QW[pv];
      break;
    }
  }
  if(gramAmt != null && gramMul) return {q:q, unit:'جم', g:Math.round(gramAmt * gramMul), raw:Math.round(gramAmt * gramMul)};
  /* a described plate: "طبق كبير كشري" */
  let size = null;
  for(const t of all){ if(SIZE_W[t] != null){ size = SIZE_W[t]; break; } }
  const u2 = UNIT_ALIAS[unit] || unit;
  if(size && (!unit || /طبق|صحن/.test(u2))) return {q:q, unit:'جم', g:Math.round(q * size), raw:Math.round(q * size)};
  let g;
  if(u2 && food && food.u && arN(food.u).indexOf(u2) >= 0 && food.g) g = food.g;
  else if(GENERIC_COUNT[u2] && food && food.g) g = food.g;
  else if(UG[unit] != null) g = UG[unit];
  else g = (food && food.g) ? food.g : 100;
  return {q:q, unit:unit || (food && food.u ? food.u : 'جرام'), g:g, raw:null};
}
/* the same sentence can come in Arabic, English, or franco (3aish, byd, 2 eggs).
   Whole-word map from those spellings to the Arabic the library uses. */
const FL_WORD = {
  '3aish':'عيش','3ish':'عيش','3esh':'عيش','3aish':'عيش','aish':'عيش','khobz':'عيش','khubz':'عيش','bread':'عيش','toast':'توست',
  'byd':'بيض','beid':'بيض','bayed':'بيض','eggs':'بيض','egg':'بيض','2eggs':'بيض','byda':'بيضه',
  'faresk':'فراخ','farakh':'فراخ','far5':'فراخ','chicken':'فراخ','dajaj':'دجاج',
  'lahma':'لحمه','lahmeh':'لحمه','lahm':'لحمه','meat':'لحمه','beef':'لحمه',
  'samak':'سمك','samaka':'سمك','fish':'سمك','tuna':'تونة','touna':'تونة',
  'roz':'رز','ruz':'رز','rice':'رز','makarona':'مكرونه','pasta':'مكرونه',
  'batates':'بطاطس','batata':'بطاطس','potato':'بطاطس','potatoes':'بطاطس',
  'gebna':'جبنه','gebna':'جبنه','gibna':'جبنه','cheese':'جبنه','cottage':'قريش',
  'laban':'لبن','milk':'لبن','zabadi':'زبادي','yogurt':'زبادي','yoghurt':'زبادي',
  'fool':'فول','foul':'فول','fava':'فول','beans':'فول','ta3meya':'طعميه','taameya':'طعميه','falafel':'طعميه',
  'koshary':'كشري','koshari':'كشري','koshari':'كشري','shawarma':'شاورما','shwarma':'شاورما',
  'salata':'سلطه','salad':'سلطه','salat':'سلطه','cucumber':'خيار','khiar':'خيار','tomato':'طماطم','tamatim':'طماطم',
  'shay':'شاي','tea':'شاي','2ahwa':'قهوه','ahwa':'قهوه','coffee':'قهوه','nescafe':'نسكافيه',
  'mayonnaise':'مايونيز','mayo':'مايونيز','mayonese':'مايونيز','ketchup':'كاتشب','mustard':'مسترده',
  'sokkar':'سكر','sugar':'سكر','sukkar':'سكر','zayt':'زيت','oil':'زيت','3asal':'عسل','honey':'عسل',
  'lentil':'عدس','ads':'عدس','lentils':'عدس','hummus':'حمص','chickpeas':'حمص',
  'kobbaya':'كوبايه','kobaya':'كوبايه','kobbaia':'كوبايه','cup':'كوبايه','cups':'كوبايه','glass':'كوبايه',
  'sandawish':'سندوتش','sandwich':'سندوتش','sandwish':'سندوتش','toastie':'توست',
  'kda':'كده','keda':'كده','shwaya':'شويه','shwayya':'شويه','2alil':'قليل','ktir':'كتير','keteer':'كتير',
  'biscuit':'بسكوت','cookie':'بسكوت','cookies':'بسكوت','chips':'شيبسي','chipsy':'شيبسي','pepsi':'بيبسي',
  'coke':'كولا','cola':'كولا','7elw':'حلويات','helw':'حلويات','sweets':'حلويات','cake':'كيك'
};
const FL_EN_STOP = {i:1, had:1, ate:1, eat:1, and:1, with:1, some:1, a:1, the:1, of:1, my:1, today:1, morning:1,
  lunch:1, dinner:1, breakfast:1, for:1, was:1, were:1, it:1, that:1, this:1, then:1, also:1, about:1, piece:1, pieces:1};
const FL_NOTE_W = {صايم:'صايم', صايمه:'صايم', صيام:'صايم', fasting:'صايم', 'مش فاكر':'مش فاكر', 'مكنتش في البيت':'مكنتش في البيت', 'بره':'أكل بره', 'برة':'أكل بره', outside:'أكل بره', out:'أكل بره'};
const FL_SLOT = {فاطر:'فطار', فطر:'فطار', فطور:'فطار', فطاري:'فطار', فطرت:'فطار', فطرنا:'فطار', فطار:'فطار',
  غدا:'غدا', غداء:'غدا', غدايا:'غدا', اتغديت:'غدا', تغديت:'غدا', غديت:'غدا', اتغدينا:'غدا',
  عشا:'عشا', عشاء:'عشا', عشايا:'عشا', عشيه:'عشا', تعشيت:'عشا', عشيت:'عشا', تعشينا:'عشا',
  سناك:'سناك', سناكس:'سناك', وجبه:'وجبة'};
const FL_SYN = {عيش:'baladi', خبز:'baladi', عيشه:'baladi', جبنه:'cheese_white', جبن:'cheese_white',
  فول:'fava', مدمس:'fava', مايونيز:'mayo', ماينيز:'mayo', مايو:'mayo', صوص:'mayo', صوصه:'mayo', كاتشب:'ketchup', كتشب:'ketchup',
  مسترده:'mustard', خل:'vinegar', مربي:'jam', شطه:'hotsauce', شطة:'hotsauce', هريسه:'hotsauce', زيت:'oil', سمنه:'ghee',
  عسل:'honey', سكر:'sugar', سقعه:'cola', ساقعه:'cola', حاجه_ساقعه:'cola', حاجه_سقعه:'cola', مياه:'water', مايه:'water', رز:'rice_ck', مكرونه:'pasta_ck', بطاطس:'pot', بطاطا:'swp', فراخ:'chk_ck', دجاج:'chk_ck',
  لحمة:'beef_ck', لحمة:'beef_ck', سمك:'til_ck', تونه:'tuna', بيض:'egg_bl', بيضه:'egg_bl', زبادي:'gyog', لبن:'milk',
  عدس:'lent', حمص:'chick', شوفان:'oats_ck', خيار:'cuc', طماطم:'tom', سلطه:'salad_baladi', جزر:'carrot', خس:'lettuce'};
const FL_NUM = /^\d+([.,]\d+)?$/;
const FL_NEG = {بدون:1, بلا:1, غير:1};
const FL_STOP = {بفطر:1, بفطرش:1, بتفطر:1, بغدي:1, بتغدي:1, بعشا:1, بتعشي:1, فطره:1, غدوه:1, عشوه:1, حاجه:1, حاجة:1, حاجات:1, حاجتين:1, بره:1, برة:1, برا:1, الشارع:1, خارج:1, خدت:1, خد:1, اخدت:1, جبت:1, طلبت:1, اشتريت:1, نهارده:1, انهارده:1, النهارده:1, اليوم:1, دلوقتي:1, حالا:1, تاني:1, كلت:1, اكلت:1, اكل:1, بياكل:1, ياكل:1, اكلنا:1, شربت:1, بشرب:1, شرب:1, شربنا:1, صايم:1, صايمه:1, صيام:1,
  فطرت:1, فطرنا:1, اتغديت:1, تغديت:1, غديت:1, اتغدينا:1, تعشيت:1, عشيت:1, تعشينا:1, فاطر:1, فطر:1, فطور:1, فطاري:1, غداء:1, غدايا:1, عشاء:1, عشايا:1, عشيه:1, سناكس:1, عليهم:1, وعليهم:1, عليا:1, معاهم:1, ومعاهم:1, وجبتي:1, وجباتي:1, بدون:1, بلا:1, غير:1, جرام:1, جم:1, جرامات:1, غرام:1, كيلو:1, و:1, مع:1, في:1, على:1, من:1, كان:1, كانت:1, اكلت:1, اكل:1, شربت:1, النهارده:1, انهارده:1, الصبح:1, الظهر:1, بالليل:1, وبعدين:1, كمان:1, تقريبا:1, حوالي:1, انا:1, اني:1, بس:1, شويه:1, حبه:1, برضه:1, تاني:1, عامل:1, عملت:1, وجبه:1, وجبتين:1, فطار:1, غدا:1, عشا:1, سناك:1, بردو:1, وكمان:1};
const GENERIC_COUNT = {قطعه:1, قطع:1, حبه:1, حبات:1, عدد:1, رغيف:1, ارغفه:1, بيضه:1, بيضات:1, شرائح:1, شريحه:1, قرص:1, سكوب:1};
function flClean(t){
  const d = flDeAl(t);
  return !!t && !FL_STOP[t] && !FL_STOP[d] && !FL_EN_STOP[t] && QW[t] == null && !PL[t] && UG[t] == null && G_UNIT[t] == null && SIZE_W[t] == null && !FL_NUM.test(t) && t.length >= 3;
}
function flParse(text){
  const toks = flToks(text);
  const items = [], unknown = [];
  let i = 0, prevEnd = 0;
  while(i < toks.length){
    const m = flMatchAt(toks, i);
    if(!m){ i++; continue; }
    const gap = toks.slice(prevEnd, i);
    const looseGap = gap.filter(flClean);
    if(m.f === null){
      if(looseGap.length) unknown.push({name:looseGap.join(' '), kcal:null});
      unknown.push({name:m.phrase, kcal:null});
      prevEnd = i + m.n; i = prevEnd; continue;
    }
    if(gap.some(t => FL_NEG[t])){
      if(looseGap.length) unknown.push({name:looseGap.join(' '), kcal:null});
      prevEnd = i + m.n; i = prevEnd; continue;
    }
    /* only a contiguous run of quantity words belongs to this food; a stray
       "نص" before an unmatched word must not leak onto the next item */
    const qtyBefore = [];
    for(let k = i - 1; k >= prevEnd && qtyBefore.length < 3; k--){
      const t = toks[k];
      if(PL[t] || QW[t] != null || UG[t] != null || G_UNIT[t] != null || SIZE_W[t] != null || FL_NUM.test(t)) qtyBefore.unshift(t); else break;
    }
    const q = flQtyToks(qtyBefore, toks[i], m.f);
    const hasQty = qtyBefore.some(t => PL[t] || QW[t] != null || FL_NUM.test(t) || G_UNIT[t] != null || SIZE_W[t] != null || UG[t] != null);
    const after = toks.slice(i + m.n, i + m.n + 2);
    let qty, unit = q.unit, grams, explicit = !!(q.raw || hasQty);
    if(q.raw){
      grams = q.raw; qty = grams; unit = 'جم';
    } else if(FL_NUM.test(after[0] || '') && /^(جرام|جم|جرامات|غرام)$/.test(after[1] || '')){
      grams = Math.max(1, Math.round(parseFloat(after[0].replace(',', '.')))); qty = grams; unit = 'جم'; explicit = true;
    } else if(FL_NUM.test(after[0] || '') && !hasQty){
      qty = parseFloat(after[0].replace(',', '.')); grams = Math.max(1, Math.round(qty * q.g)); explicit = true;
    } else {
      qty = (m.plural && !hasQty) ? 3 : q.q;
      grams = Math.max(1, Math.round(qty * q.g));
      /* "رغيف بلدي" / "كوباية شاي": the unit is inside the matched phrase */
      const head = String(m.key || '').split(' ')[0];
      if(UG[head] != null || PL[head] || QW[head] != null) explicit = true;
    }
    const r = grams / 100;
    /* لو الصنف أصلاً فيه دهون تحضير (طبق جاهز أو دهنه عالي) مفيش زرار زيت — منع احتساب الدهون مرتين */
    const noAddFat = (m.f.cat === 'mixed') || (m.f.st === 'ready') || (+m.f.f || 0) >= 5
      || /مقلي|محمر|بالبشاميل|بالسمنة|بالزيت|مسبك/.test(String(m.f.ar || ''));
    items.push({id:m.f.id, name:m.f.ar, unit:unit, qty:qty, grams:grams, est:!explicit, addFat:!noAddFat,
      kcal:Math.round(m.f.k * r), p:+(m.f.p * r).toFixed(1), c:+(m.f.c * r).toFixed(1), f:+(m.f.f * r).toFixed(1),
      per:{k:m.f.k, p:m.f.p, c:m.f.c, f:m.f.f}});
    const loose = toks.slice(prevEnd, i).filter(flClean);
    if(loose.length) unknown.push({name:loose.join(' '), kcal:null});
    prevEnd = i + m.n;
    i = prevEnd;
  }
  const tail = toks.slice(prevEnd).filter(flClean);
  if(tail.length) unknown.push({name:tail.join(' '), kcal:null});
  return {items:items, unknown:unknown};
}
/* when a word is not in the library, offer the nearest three foods instead of asking for calories */
function flSuggest(name){
  const q = arN(name);
  const toks = q.split(' ').filter(t => t.length >= 3);
  const out = [];
  (typeof FOODS !== 'undefined' ? FOODS : []).forEach(f => {
    const hay = arN((f.ar || '') + ' ' + (f.al || '') + ' ' + String(f.en || '').toLowerCase());
    let sc = 0;
    toks.forEach(t => { if(hay.indexOf(t) >= 0) sc += 3; else if(t.length >= 4 && hay.indexOf(t.slice(0, 3)) >= 0) sc += 1; });
    if(sc > 0) out.push({f:f, sc:sc});
  });
  return out.sort((a, b) => b.sc - a.sc).slice(0, 3).map(x => x.f);
}
function flUnresolved(){
  return (FL.unknown || []).filter(u => u.kcal == null || u.kcal === '' || !(+u.kcal > 0)).length;
}
function flRefreshTotals(){
  const t = flTotals(), unres = flUnresolved();
  const tk = document.getElementById('fl-totk'); if(tk) tk.textContent = Math.round(t.k);
  const tm = document.getElementById('fl-totm'); if(tm) tm.textContent = 'بروتين ' + Math.round(t.p) + ' · كارب ' + Math.round(t.c) + ' · دهون ' + Math.round(t.f);
  const w = document.getElementById('fl-warn');
  if(w){ w.style.display = unres ? '' : 'none'; w.textContent = unres ? ('فيه ' + unres + ' صنف مش متأكد منه — الإجمالي اللي فوق ناقص، لحد ما تكتب سعراته أو تمسحه.') : ''; }
  const b = document.getElementById('fl-save'); if(b) b.disabled = !!unres || !!FL.busy;
}

/* تعديل حجم الطبق: صغير/متوسط/كبير — بيرجع للأصل مش بيتراكم */
function flScale(i, f){
  const x = (FL.items || [])[i]; if(!x) return;
  if(x.baseG == null) x.baseG = x.grams;
  flGrams(i, Math.round(x.baseG * f));
  render();
}
/* دهن التحضير: +٥ جم دهون لكل ١٠٠ جم (بالزيت)، +٣ (بالسمنة)، أو صفر — ١ جم دهن = ٩ سعرة */
function flOil(i, g){
  const x = (FL.items || [])[i]; if(!x) return;
  if(x.per0 == null) x.per0 = Object.assign({}, x.per || {k:0,p:0,c:0,f:0});
  const p0 = x.per0;
  x.oilG = (x.oilG === g) ? 0 : g;
  x.per = {k:+(p0.k + x.oilG * 9).toFixed(2), p:p0.p, c:p0.c, f:+(p0.f + x.oilG).toFixed(2)};
  flGrams(i, x.grams);
  render();
}
function flGrams(i, v){
  const x = (FL.items || [])[i]; if(!x) return;
  const g = Math.max(0, Math.min(5000, Math.round(+v || 0)));
  x.grams = g;
  const r = g / 100, per = x.per || {k:0, p:0, c:0, f:0};
  x.kcal = Math.round(per.k * r); x.p = +(per.p * r).toFixed(1); x.c = +(per.c * r).toFixed(1); x.f = +(per.f * r).toFixed(1);
  const k = document.getElementById('flk-' + i); if(k) k.textContent = x.kcal;
  flRefreshTotals();
}
function flTotals(){
  const it = (FL.items || []).concat((FL.unknown || []).filter(u => u.kcal != null && u.kcal !== '').map(u => ({kcal:+u.kcal || 0, p:0, c:0, f:0})));
  return it.reduce((a, x) => ({k:a.k + (+x.kcal || 0), p:a.p + (+x.p || 0), c:a.c + (+x.c || 0), f:a.f + (+x.f || 0)}), {k:0, p:0, c:0, f:0});
}
function flGo(){
  const t = (document.getElementById('fl-t') || {}).value || '';
  FL.text = t; FL.msg = '';
  if(!t.trim()){ FL.msg = 'اكتب أكلت إيه الأول.'; render(); return; }
  const words = arN(t).split(' ').map(flDeAl);
  const slotKey = words.find(w => FL_SLOT[w]);
  FL.slot = slotKey ? FL_SLOT[slotKey] : '';
  /* fasting, not at home, "ate out": a note on the day, never a food */
  const noteKey = words.find(w => FL_NOTE_W[w]);
  FL.note = noteKey ? FL_NOTE_W[noteKey] : '';
  const r = flParse(t);
  if(!r.items.length && !r.unknown.length){ FL.msg = 'مش فاهم الجملة، جرّب تكتب الأصناف بالاسم.'; render(); return; }
  FL.items = r.items; FL.unknown = r.unknown;
  render();
}
async function flSave(){
  const unres = flUnresolved();
  if(unres){ FL.msg = 'لسه فيه ' + unres + ' صنف مش متأكد منه — اكتب سعراته أو امسحه قبل الحفظ.'; render(); return; }
  const rows = [], d = TODAY();
  (FL.items || []).forEach(x => rows.push({client_id:D.me.id, day:d, name:x.name, food_id:x.id, grams:x.grams, qty:x.qty, unit:x.unit, kcal:x.kcal, protein:x.p, carbs:x.c, fat:x.f, source:'text', raw_text:FL.text}));
  (FL.unknown || []).forEach(u => { if(u.kcal != null && u.kcal !== '' && +u.kcal > 0) rows.push({client_id:D.me.id, day:d, name:u.name, grams:null, qty:null, unit:null, kcal:+u.kcal, protein:0, carbs:0, fat:0, source:'manual', raw_text:FL.text}); });
  if(!rows.length){ FL.msg = 'مفيش حاجة تتسجل.'; render(); return; }
  FL.busy = true; render();
  const r = await api('/rest/v1/food_logs', {m:'POST', h:{Prefer:'return=representation'}, b:rows});
  FL.busy = false;
  if(!r.ok){ FL.msg = 'مش قادر أسجل، جرّب تاني.'; render(); return; }
  D.foodlogs = (r.j || []).concat(D.foodlogs || []);
  FL.items = null; FL.unknown = []; FL.text = ''; FL.msg = 'اتسجل ✓';
  render();
}
function flAskDelete(id){ FL.del = id; render(); }
function flCancelDelete(){ FL.del = null; render(); }
async function flDelete(id){
  FL.del = null;
  const r = await api('/rest/v1/food_logs?id=eq.' + id, {m:'DELETE'});
  if(r.ok){ D.foodlogs = (D.foodlogs || []).filter(x => x.id !== id); FL.msg = 'اتمسح ✓'; }
  else { FL.msg = 'مش قادر أمسح، جرّب تاني.'; }
  render();   /* the day's counters and the ring recompute from D.foodlogs, no reload */
}
/* clear the box and start over, keeping the client on the same screen */
function flClear(){
  FL.text = ''; FL.voiceFinal = ''; FL.voiceInterim = '';
  FL.items = null; FL.unknown = []; FL.msg = ''; FL.voiceNote = ''; FL.del = null;
  render();
  const box = document.getElementById('fl-t');
  if(box){ try{ box.focus(); }catch(e){} }
}
/* cancel while it is still listening: throw the audio away, do not analyse it */
function voiceCancel(){
  FL.hold = false; FL.listening = false;
  try{ FL.rec && FL.rec.abort(); }catch(e){}
  FL.text = ''; FL.voiceFinal = ''; FL.voiceInterim = ''; FL.voiceNote = 'اتلغى التسجيل — تقدر تكتب أو تسجل من الأول.';
  render();
}
function flCard(){
  const it = FL.items || [], un = FL.unknown || [], t = flTotals(), editing = FL.items !== null;
  const today = (D.foodlogs || []).filter(r => r.day === TODAY());
  const vHint = (!voiceSupported() || inAppBrowser())
    ? `<div class="fl-hint">${inAppBrowser() ? 'انت فاتح التطبيق من متصفح جوه تطبيق تاني (واتساب/انستجرام/فيسبوك) — المايك مش هيشتغل هنا. افتح اللينك من كروم واسمح للميكروفون، أو اكتب بدل الصوت.' : 'المتصفح ده مش بيدعم تحويل الصوت — اكتب بدل الصوت.'}</div>`
    : '';
  const seg = (x, i) => `<div class="seg" role="group" aria-label="حجم الحصة">
      <button type="button" class="seg-b" onclick="flScale(${i},0.7)">صغير</button>
      <button type="button" class="seg-b" onclick="flScale(${i},1)">متوسط</button>
      <button type="button" class="seg-b" onclick="flScale(${i},1.4)">كبير</button>
    </div>`;
  const fatSeg = (x, i) => (x.addFat === false) ? '' : `<div class="seg seg-2" role="group" aria-label="طريقة الطهي">
      <button type="button" class="seg-b${x.oilG === 5 ? ' on' : ''}" onclick="flOil(${i},5)">بالزيت</button>
      <button type="button" class="seg-b${x.oilG === 3 ? ' on' : ''}" onclick="flOil(${i},3)">بالسمنة</button>
    </div>`;
  return `<div class="card fl-card">
    <div class="fl-head">
      <div class="h2"><span class="ico">${IC.food}</span>سجّل أكل</div>
      <div class="muted fl-sub">اكتب بالعامية اللي أكلته، والتطبيق يحسبه — مفيش خصم قبل ما تأكد.</div>
    </div>
    ${vHint}
    <div class="fl-input">
      <input id="fl-t" class="srch fl-field" value="${esc(FL.text || '')}" placeholder="رغيفين فول وبيضة وكوباية شاي بلبن">
      <button class="fl-mic${FL.listening ? ' on' : ''}" id="fl-mic" aria-label="تسجيل صوتي"${FL.busy ? ' disabled' : ''}>${FL.listening ? 'إيقاف' : '<span class="ic">' + ICO('mic') + '</span>'}</button>
    </div>
    <div class="fl-actions">
      <button class="cta fl-go" id="fl-go"${FL.busy ? ' disabled' : ''}>حلّل</button>
      ${FL.listening ? `<button class="nob" id="fl-voicecancel">إلغاء التسجيل</button>` : (FL.text ? `<button class="nob" id="fl-clear">مسح</button>` : '')}
    </div>
    ${FL.voiceNote ? `<div class="fmsg">${esc(FL.voiceNote)}</div>` : ''}
    ${FL.msg ? `<div class="fmsg">${esc(FL.msg)}</div>` : ''}
    ${editing && (it.length || un.length) && FL.slot ? `<div class="fl-note">الوجبة: <b>${esc(FL.slot)}</b> — الكلمات دي بتتفسر كوقت وجبة مش صنف</div>` : ''}
    ${FL.note ? `<div class="fl-note">ملاحظة على اليوم: <b>${esc(FL.note)}</b></div>` : ''}
    ${editing && (it.length || un.length) ? `<div class="fl-result">
      <div class="fl-result-h">اللي فهمته من كلامك</div>
      ${it.map((x, i) => `<div class="fl-item">
        <div class="fl-i-main">
          <div class="fl-i-name">${esc(x.name)}</div>
          <div class="fl-i-sub">${esc(String(x.qty))} ${esc(x.unit)}${x.est ? ' · حصة تقديرية، عدّلها' : ''}</div>
        </div>
        <div class="fl-i-right">
          <div class="fl-i-kcal"><b id="flk-${i}">${x.kcal}</b><span>سعرة</span></div>
          <input data-flg="${i}" class="srch fl-i-grams" inputmode="numeric" value="${x.grams}" aria-label="جرامات">
          <button class="xbtn fl-i-x" data-flrm="${i}" aria-label="مسح">✕</button>
        </div>
        <div class="fl-i-ctl">${seg(x, i)}${fatSeg(x, i)}</div>
      </div>`).join('')}
      ${un.map((u, i) => `<div class="fl-item fl-item-unk">
        <div class="fl-i-main">
          <div class="fl-i-name">${esc(u.name)}</div>
          <div class="fl-i-sub warn">مش متأكد من ده — اختار الأقرب أو اكتب سعراته</div>
        </div>
        <div class="fl-i-right">
          <input data-flunk="${i}" class="srch fl-i-grams" inputmode="numeric" placeholder="سعرة" value="${u.kcal == null ? '' : u.kcal}" aria-label="سعرات">
          <button class="xbtn fl-i-x" data-flurm="${i}" aria-label="مسح">✕</button>
        </div>
        <div class="fl-i-ctl"><div class="fl-sug">${flSuggest(u.name).map(f => `<button class="chip2" data-flsug="${i}:${esc(f.id)}">${esc(f.ar)}</button>`).join('')}</div></div>
      </div>`).join('')}
      <div class="fl-total">
        <div class="fl-total-n"><b id="fl-totk">${Math.round(t.k)}</b><span>سعرة</span></div>
        <div class="fl-total-m" id="fl-totm">بروتين ${Math.round(t.p)} · كارب ${Math.round(t.c)} · دهون ${Math.round(t.f)}</div>
      </div>
      <div class="fmsg" id="fl-warn" style="${flUnresolved() ? '' : 'display:none'}">${flUnresolved() ? 'فيه ' + flUnresolved() + ' صنف مش متأكد منه — الإجمالي اللي فوق ناقص، لحد ما تكتب سعراته أو تمسحه.' : ''}</div>
      <div class="rvbtns"><button class="okb" id="fl-save"${(FL.busy || flUnresolved()) ? ' disabled' : ''}>أكد وخصم</button><button class="nob" id="fl-cancel">إلغاء</button></div>
    </div>` : ''}
    ${today.length ? `<div class="fl-log">
      <div class="fl-result-h">سجلت النهارده</div>
      ${today.map(r => `<div class="fl-logrow"><div class="fl-i-main"><div class="fl-i-name">${esc(r.name)}</div><div class="fl-i-sub">${r.grams ? esc(String(r.grams)) + ' جم' : 'إدخال يدوي'}</div></div>
        <div class="fl-i-kcal"><b>${Math.round(r.kcal)}</b><span>سعرة</span></div>
        ${FL.del === r.id ? `<button class="xbtn" data-fldelyes="${esc(r.id)}" style="width:auto;padding:0 8px;color:#ff7b7b">امسح</button><button class="xbtn" data-fldelno="1" style="width:auto;padding:0 8px">لأ</button>` : `<button class="xbtn" data-fldel="${esc(r.id)}">✕</button>`}</div>`).join('')}
    </div>` : ''}
  </div>`;
}
function foodCoachCard(id){
  CO.food = CO.food || {};
  const L = CO.food[id];
  if(L === 'loading') return `<div class="card"><div class="muted">بجيب أكل العميل..</div></div>`;
  if(!L) return `<button class="pill" data-loadfood="${esc(id)}" style="align-self:flex-start">اعرض أكل العميل</button>`;
  if(!L.length) return `<div class="card"><div class="h2"><span class="ico">${IC.food}</span>بروفايل أكل العميل</div><div class="muted" style="margin-top:6px">العميل لسه مسجلش أكل.</div></div>`;
  const cnt = {};
  L.forEach(x => { const n = x.name || ''; cnt[n] = (cnt[n] || 0) + 1; });
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 10);
  const byDay = {};
  L.forEach(x => { const d = x.day; byDay[d] = (byDay[d] || 0) + (+x.kcal || 0); });
  const days = Object.keys(byDay);
  const avg = days.length ? Math.round(days.reduce((a, d) => a + byDay[d], 0) / days.length) : 0;
  const planFoods = new Set();
  let clMeals = [];
  try { const pd = (typeof planData === 'function') ? (planData(id) || {}) : {}; clMeals = pd.meals || []; } catch(e) { clMeals = []; }
  clMeals.forEach(m => (m.items || []).forEach(it => { const f = FOOD_BY[it.f]; if(f) planFoods.add(f.ar); }));
  const logged = new Set(L.map(x => x.name));
  const avoided = [...planFoods].filter(n => !logged.has(n)).slice(0, 8);
  return `<div class="card"><div class="h2"><span class="ico">${IC.food}</span>بروفايل أكل العميل</div>
    <div class="muted" style="font-size:11px;margin:4px 0 8px">${L.length} تسجيل · ${days.length} يوم</div>
    <div class="mrow"><span>متوسط السعرات اليومي المسجل</span><b>${avg}</b><span class="muted">سعرة</span></div>
    <div class="muted" style="font-size:11px;margin-top:8px">أكتر ١٠ أصناف بيكتبها</div>
    ${top.map((n, i) => `<div class="exrow"><div style="flex:1">${esc(n)}</div><div class="muted" style="font-size:11px">${cnt[n]} مرة</div></div>`).join('')}
    ${avoided.length ? `<div class="muted" style="font-size:11px;margin-top:10px">بيتجنبها (في الخطة وعمره ما سجلها)</div>
      <div class="muted" style="font-size:12px">${avoided.map(n => esc(n)).join(' · ')}</div>` : ''}
    <button class="pill" data-loadfood="${esc(id)}" style="margin-top:10px">حدّث</button></div>`;
}
async function loadClientFood(id){
  CO.food = CO.food || {};
  CO.food[id] = 'loading'; render();
  const r = await api('/rest/v1/food_logs?select=id,day,name,grams,qty,unit,kcal&client_id=eq.' + id + '&order=created_at.desc&limit=200');
  CO.food[id] = (r.ok && r.j) || [];
  render();
}

/* ---------- data ---------- */
async function loadData(){
  const from = daysBack(28)[0];
  const [pl, ik, ch, ms, sb2, cp, flg] = await Promise.all([
    api('/rest/v1/plans?select=data&client_id=eq.'+D.me.id),
    api('/rest/v1/client_intake?select=*&client_id=eq.'+D.me.id),
    api('/rest/v1/daily_checkins?select=day,exercise,nutrition,water_l,note&client_id=eq.'+D.me.id+'&day=gte.'+from+'&order=day.desc'),
    api('/rest/v1/measurements?select=*&client_id=eq.'+D.me.id+'&order=day.desc&limit=8'),
    api('/rest/v1/subscriptions?select=plan_name,status,price_egp,duration_days,reviewed_at,created_at&client_id=eq.'+D.me.id+'&order=created_at.desc&limit=1'),
    api('/rest/v1/client_program?select=data&client_id=eq.'+D.me.id),
    api('/rest/v1/food_logs?select=id,day,name,grams,qty,unit,kcal,protein,carbs,fat&client_id=eq.'+D.me.id+'&order=created_at.desc&limit=300')
  ]);
  const pd = (pl.ok && pl.j && pl.j[0] && pl.j[0].data) || {};
  D.progs = Array.isArray(pd.progs) ? pd.progs : [];
  if(!D.progs.length && cp && cp.ok && cp.j && cp.j[0] && cp.j[0].data && Array.isArray(cp.j[0].data.progs)){
    D.progs = cp.j[0].data.progs; D.autoProg = true;
  }
  const cpd = (cp && cp.ok && cp.j && cp.j[0] && cp.j[0].data) || {};
  D.meals = (Array.isArray(pd.meals) && pd.meals.length) ? pd.meals : (Array.isArray(cpd.meals) ? cpd.meals : ((cpd.nutrition && cpd.nutrition.meal_plan) || []));
  /* whichever target is newer wins: a coach edit or an automatic InBody adjustment */
  const tOf = x => (x && (x.adjusted_at || x.updated_at || x.generated_at)) ? new Date(x.adjusted_at || x.updated_at || x.generated_at).getTime() : 0;
  D.nutrition = (tOf(cpd.nutrition) > tOf(pd.nutrition)) ? cpd.nutrition : (pd.nutrition || cpd.nutrition || null);
  D.inbodyHistory = (cpd.inbody_history || []).slice(0, 10);
  D.intake = (ik && ik.ok && ik.j && ik.j[0]) || null;
  D.chk = (ch.ok && ch.j) || [];
  D.meas = (ms.ok && ms.j) || [];
  D.sub = (sb2.ok && sb2.j && sb2.j[0]) || null;
  D.foodlogs = (flg && flg.ok && flg.j) || [];
  await loadLogs();
  D.ready = true;
}

function stats(){
  const by = {}; D.chk.forEach(r => by[r.day] = r);
  const d14 = daysBack(14), d7 = daysBack(7);
  let sum = 0, cnt = 0, done = 0, meals = 0, water = 0;
  d14.forEach(d => { const r = by[d]; if(!r) return; const v = dayVal(r); if(v !== null){ sum += v; cnt++; } if(r.exercise === 'done') done++; });
  d7.forEach(d => { const r = by[d]; if(r && r.nutrition) meals++; if(r && r.water_l >= 2.5) water++; });
  return {
    adherence: cnt ? Math.round(sum / cnt) : null,
    complete: cnt,
    meals: meals, mealsMax: 7,
    done: done, planned: (D.progs.length || 0) * 2,
    water: water,
    weight: D.meas.filter(m => m.weight_kg != null).map(m => ({d:m.day, w:Number(m.weight_kg)}))
  };
}

/* ---------- header / nav ---------- */
function header(title, ico){
  const nb = (D.me && !isStaff(D.me.role) && D.sub && (D.sub.status === 'pending_review' || D.sub.status === 'rejected')) ? 1 : 0;
  return `<header class="top">
    <div class="brand"><b>NRV</b><span>FITNESS</span></div>
    <div class="htitle"><div><div>${title}</div><div class="u"></div></div><span class="ico">${ico||''}</span></div>
    <div class="bell">${IC.bell}${nb ? `<i>${nb}</i>` : ''}${accAvatar()}</div>
  </header>`;
}
function nav(){
  const hv = (state.tab === 'home');
  const MAP = {home:'navHome', food:'navFood', train:'navTrain', prog:'navProg', acc:'navAcc'};
  return `<nav class="nav${hv ? ' nav-hv' : ''}">${TABS.map(t=>`<a href="#/${t.k}" class="${t.k===state.tab?'on':''}"><span class="ico">${hv ? hvIc(MAP[t.k]) : t.ic}</span>${t.t}</a>`).join('')}</nav>`;
}

/* ---------- gate (sign in / sign up) ---------- */
let gate = {mode:'in', u:'', p:'', n:'', err:'', busy:false};
function screenGate(){
  const isReg = gate.mode === 'reg';
  return `<div class="body" style="justify-content:center;padding-top:40px">
    <div style="text-align:center;margin-bottom:8px">
      <div style="font-size:40px;font-weight:600;color:var(--gold);letter-spacing:1px">NRV</div>
      <div style="font-size:9px;letter-spacing:5px;color:var(--muted);margin-top:2px">FITNESS</div>
      <div style="font-size:19px;font-weight:600;margin-top:18px">${isReg?'إنشاء حساب جديد':'تسجيل الدخول'}</div>
      <div class="muted" style="margin-top:4px">${isReg?'ابدأ رحلتك نحو جسم أقوى':'أهلاً بيك تاني'}</div>
    </div>
    <div class="card">
      ${isReg?`<label style="display:block;margin-bottom:10px"><span class="muted">الاسم بالكامل</span>
        <input id="g-n" value="${esc(gate.n)}" autocomplete="name" style="width:100%;margin-top:6px;min-height:48px;border-radius:12px;border:1px solid var(--line);background:#0b1424;color:var(--ink);font:inherit;padding:0 14px"></label>`:''}
      <label style="display:block;margin-bottom:10px"><span class="muted">رقم الموبايل</span>
        <input id="g-u" value="${esc(gate.u)}" inputmode="tel" dir="ltr" autocomplete="username" style="width:100%;margin-top:6px;min-height:48px;border-radius:12px;border:1px solid var(--line);background:#0b1424;color:var(--ink);font:inherit;padding:0 14px"></label>
      <label style="display:block"><span class="muted">كلمة السر</span>
        <input id="g-p" type="password" dir="ltr" value="${esc(gate.p)}" autocomplete="${isReg?'new-password':'current-password'}" style="width:100%;margin-top:6px;min-height:48px;border-radius:12px;border:1px solid var(--line);background:#0b1424;color:var(--ink);font:inherit;padding:0 14px"></label>
      ${gate.err?`<div style="color:#ff7a72;font-size:12px;margin-top:10px">${esc(gate.err)}</div>`:''}
      <button class="cta" id="g-go" style="margin-top:16px" ${gate.busy?'disabled':''}>${gate.busy?'...':(isReg?'إنشاء الحساب':'دخول')}</button>
      <div style="text-align:center;margin-top:12px">
        <button class="pill" id="g-switch" style="border:0;background:transparent;color:var(--orange)">${isReg?'عندك حساب؟ سجّل دخول':'حساب جديد؟ سجّل من هنا'}</button>
      </div>
    </div>
  </div>`;
}

/* ---------- progress ---------- */
function chart(series){
  const w=340,h=190,padT=24,padB=34,padL=36,padR=14;
  const vals = series && series.length ? series : [{w:0}];
  const ws = vals.map(v => (v.w!=null ? +v.w : (+v.weight||0)));
  const min = Math.min(...ws) - 0.7, max = Math.max(...ws) + 0.7;
  const n = vals.length;
  const iw = w - padL - padR, ih = h - padT - padB;
  /* RTL reading: newest point on the left, time flowing right to left */
  const X = i => padL + (n===1 ? iw/2 : iw * i / (n-1));
  const Y = v => padT + ((max - v) / ((max-min)||1)) * ih;
  const ys = ws.map(Y), xs = ws.map((_,i)=>X(i));
  const line = xs.map((x,i)=>(i?'L':'M')+x.toFixed(1)+' '+ys[i].toFixed(1)).join(' ');
  const area = n>1 ? line+` L${xs[n-1].toFixed(1)} ${(h-padB).toFixed(1)} L${xs[0].toFixed(1)} ${(h-padB).toFixed(1)} Z` : '';
  const gy = [0,1,2,3].map(i=> padT + i*ih/3);
  const shortDay = v => { const d = String((v && (v.day || v.at || v.d)) || ''); const m = d.match(/(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3])+'/'+(+m[2]) : ''; };
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="تطور الوزن">
    <defs>
      <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" style="stop-color:var(--accent)" stop-opacity=".34"/>
        <stop offset="60%" style="stop-color:var(--accent)" stop-opacity=".10"/>
        <stop offset="100%" style="stop-color:var(--accent)" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <text x="${w-padR}" y="11" font-size="9.5" fill="#8C99AF" text-anchor="end">كجم</text>
    ${gy.map((y,i)=>`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w-padR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.06)" stroke-width="1"/>
      ${(i===0) ? '' : `<text x="${padL-8}" y="${(y+3.5).toFixed(1)}" font-size="9.5" fill="#8C99AF" text-anchor="end" direction="ltr">${(max - i*(max-min)/3).toFixed(1)}</text>`}`).join('')}
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h-padB}" stroke="rgba(233,192,122,.18)" stroke-width="1"/>
    ${area?`<path d="${area}" fill="url(#ga)"/>`:''}
    ${n>1?`<path d="${line}" fill="none" style="stroke:var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`:''}
    ${xs.map((x,i)=>`<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="${i===0?4.6:3.4}" fill="#0A1220" style="stroke:var(--accent)" stroke-width="2"/>
      ${i===0?`<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="9" style="fill:rgba(var(--accent-rgb),.16)"/>`:''}`).join('')}
    ${xs.map((x,i)=>{ const d = shortDay(vals[i]); return d?`<text x="${x.toFixed(1)}" y="${h-12}" font-size="9" fill="#7E8BA1" text-anchor="middle">${d}</text>`:''; }).join('')}
    ${n?`<rect x="${(xs[n-1]-25).toFixed(1)}" y="${(ys[n-1]-30).toFixed(1)}" rx="9" width="50" height="21" style="fill:var(--accent)"/>
      <text x="${xs[n-1].toFixed(1)}" y="${(ys[n-1]-15.5).toFixed(1)}" font-size="11.5" font-weight="600" text-anchor="middle" fill="#231303">${ws[n-1]}</text>`:''}
  </svg>`;
}

function ibSummary(){
  const m = (D.meas || []).find(x => x.fat_pct != null || x.muscle_kg != null || x.visceral_fat != null || x.bmr != null || x.inbody_score != null);
  if(!m) return '';
  const cell = (l, v, u) => `<div class="m"><span class="muted">${l}</span><b>${v != null ? '<span dir="ltr" style="unicode-bidi:isolate">' + v + (u || '') + '</span>' : '—'}</b></div>`;
  return `<div class="card">
    <div class="h2"><span class="ico">${IC.cam}</span>آخر تقرير InBody${m.day ? ' — ' + esc(m.day) : ''}</div>
    <div class="meas" style="margin-top:12px">
      ${cell('دهون', m.fat_pct, '%')}<div class="vr"></div>${cell('عضل', m.muscle_kg, ' كجم')}<div class="vr"></div>${cell('دهون حشوية', m.visceral_fat)}
    </div>
    <div class="meas" style="margin-top:10px">
      ${cell('BMR', m.bmr, ' kcal')}<div class="vr"></div>${cell('تقييم InBody', m.inbody_score, '/100')}
    </div>
  </div>`;
}
function measSummary(){
  const withM = D.meas.filter(m => m.waist_cm != null || m.chest_cm != null || m.arm_cm != null);
  const cur = withM[0], prev = withM[1];
  const cell = (label, key) => {
    const v = cur && cur[key] != null ? Number(cur[key]) : null;
    const p = prev && prev[key] != null ? Number(prev[key]) : null;
    let delta = '';
    if(v != null && p != null && v !== p){
      const diff = Math.round((v - p) * 10) / 10;
      delta = `<div class="d ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '↑' : '↓'} ${Math.abs(diff)} سم</div>`;
    }
    return `<div class="m"><span class="muted">${label}</span><b>${v != null ? v + ' سم' : '—'}</b>${delta}</div>`;
  };

/* العميلة الأنثى: مفيش أي طلب صور جسم — القياسات أرقام بس (قاعدة الكوتش 30/12) */
function isFemaleClient(){
  const src = [D.intake && D.intake.sex, D.me && D.me.sex, D.me && D.me.gender];
  return src.some(v => v === 'female' || v === 'f');
}
  return `<div class="card">
    <div class="h2"><span class="ico">${IC.cam}</span>قياسات الجسم (كل أسبوعين)</div>
    <div class="meas" style="margin-top:12px">
      ${cell('الذراع','arm_cm')}<div class="vr"></div>${cell('الصدر','chest_cm')}<div class="vr"></div>${cell('الخصر','waist_cm')}
    </div>
    <button class="cta" id="inbody">رفع تقرير InBody (اختياري) <span class="ico">${IC.cam}</span></button>
    <input type="file" id="inbody-file" accept="image/*,application/pdf" style="display:none">
    ${isFemaleClient() ? `<div class="muted" style="font-size:11px;margin-top:6px">القياسات بتتسجل بالأرقام — مفيش طلب صور جسم.</div>` : ''}
    ${FU.immsg ? `<div class="fmsg">${esc(FU.immsg)}</div>` : ''}
    ${(D.meas[0] && D.meas[0].inbody_path) ? `<div class="muted" style="font-size:11px;margin-top:8px">آخر تقرير مرفوع: ${esc(D.meas[0].day)}</div>` : ''}
    ${inbodyCardUI()}
  </div>`;
}

function screenProg(){
  const s = stats();
  const name = ((D.me || {}).display_name || '').split(' ')[0];
  const ring = s.adherence == null ? `<div class="ring" style="--p:0"><div class="in"><b>—</b><span>الالتزام</span></div></div>`
    : `<div class="ring" style="--p:${s.adherence}"><div class="in"><b>${s.adherence}%</b><span>الالتزام</span></div></div>`;
  const w = s.weight.slice(0, 6).reverse();
  const lastW = w.length ? w[w.length-1].w : null;
  const prevW = w.length > 1 ? w[w.length-2].w : null;
  const delta = (lastW != null && prevW != null) ? (lastW - prevW) : null;
  return `<div class="body">
    <div class="pr-top">
      <div class="pr-hello">
        <div class="pr-hi">أحسنت يا ${esc(name || 'بطل')}!</div>
        <div class="muted">${s.adherence == null ? 'لسه مفيش متابعة مسجلة' : (s.adherence >= 80 ? 'التزامك ممتاز، كمّل كده' : 'خليك مكمل، كل يوم بيفرق')}</div>
        <div class="pr-mini">
          <div><b>${s.meals}<small>/${s.mealsMax}</small></b><span>وجبات مسجلة</span></div>
          <div><b>${s.done}<small>/${s.planned || '—'}</small></b><span>تمرين مكتمل</span></div>
        </div>
      </div>
      ${ring}
    </div>
    <div class="card pr-chart">
      <div class="pr-chart-h">
        <div>
          <div class="pr-chart-k">تطور الوزن</div>
          <div class="pr-chart-v">${lastW != null ? lastW : '—'}<small>كجم</small>${delta != null ? `<em class="${delta <= 0 ? 'down' : 'up'}">${delta > 0 ? '+' : ''}${delta.toFixed(1)}</em>` : ''}</div>
        </div>
        <button class="pill"><span class="ic">${ICO('chart')}</span>آخر ${Math.max(w.length,1)} قياس</button>
      </div>
      ${w.length ? chart(w) : `<div class="empty" style="padding:24px 0">مفيش قياسات لسه</div>`}
    </div>
    ${ibSummary()}
    ${measSummary()}
    ${measCard()}
    <div class="card pr-badges"><div class="h2"><span class="ico">${ICO('trophy')}</span>شارات الإنجاز</div>
      <div class="badges" style="margin-top:14px">
        <div class="badge"><div class="b"><span class="ic">${ICO('crown')}</span></div><b>NRV Elite</b><span>(3000 نقطة)</span></div>
        <div class="badge"><div class="b"><span class="ic">${ICO('award')}</span></div><b>تحقيق الهدف</b><span>(14 يوم)</span></div>
        <div class="badge"><div class="b"><span class="ic">${ICO('droplet')}</span></div><b>Water Master</b><span>(${s.water}/7 أيام)</span></div>
        <div class="badge"><div class="b"><span class="ic">${ICO('dumbbell')}</span></div><b>First Workout</b><span>${s.done ? 'اتعمل' : '(أول تمرين)'}</span></div>
      </div></div>
  </div>`;
}

/* ---------- other screens ---------- */
/* ---------- home: the coach's reference screen (v188) ----------
   Icons are the reference file's own paths, so the screen looks identical
   instead of "inspired by" it. */
function hvIc(k){
  /* the reference file's own icon paths, kept inside the function so the
     icon set travels with the screen wherever it is rendered */
  const P = {
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.3 3.1-5 7-5s6.2 1.7 7 5"/>',
    flame:'<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-4 3-6 0 3 2 4 2 4s2-3 0-7Z"/>',
    muscle:'<path d="M4 8h3v8H4zM17 8h3v8h-3zM7 11h10M2 10v4M22 10v4"/>',
    steps:'<path d="M4 17 9 12l3 3 8-9M15 6h5v5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    star:'<path d="m12 3 2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8Z"/>',
    bulb:'<path d="M9 18h6M10 22h4M8 14c-1.3-1-2-2.4-2-4a6 6 0 1 1 12 0c0 1.6-.7 3-2 4-.8.7-1 1.2-1 2h-6c0-.8-.2-1.3-1-2Z"/>',
    navHome:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    navFood:'<path d="M12 21c-5-3-8-7-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4-3 8-8 11Z"/><path d="M12 8v8"/>',
    navTrain:'<path d="M4 9v6M8 6v12M16 6v12M20 9v6M8 12h8"/>',
    navProg:'<path d="M4 19V5M4 19h17M8 15l4-4 3 2 5-7"/>',
    navAcc:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.3 3.1-5 7-5s6.2 1.7 7 5"/>',
    workout:'<path d="M8 27v10M14 22v20M20 27v10M44 27v10M50 22v20M56 27v10M20 32h24"/><path d="M27 20c-3 3-4 7-4 12s1 9 4 12M37 20c3 3 4 7 4 12s-1 9-4 12"/>'
  };
  const big = (k === 'workout');
  return '<svg viewBox="0 0 ' + (big ? '64 64' : '24 24') + '" fill="none" stroke="currentColor"'
    + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || '') + '</svg>';
}
let HV_TT = null;
function hvToast(m){
  const el = document.getElementById('hv-toast'); if(!el) return;
  el.textContent = m; el.classList.add('show');
  clearTimeout(HV_TT); HV_TT = setTimeout(() => el.classList.remove('show'), 2200);
}
function hvNum(n){ const v = Math.round(+n || 0); return v.toLocaleString('en-US'); }
function hvMark(){ return '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 24V8l11 12V8h5v16L10 12v12H5Z" fill="#17100A"/><path d="M22 8h5l-5 16h-4l-2-6" stroke="#17100A" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

function homeTop(){
  const nb = (D.me && !isStaff(D.me.role) && D.sub && (D.sub.status === 'pending_review' || D.sub.status === 'rejected')) ? 1 : 0;
  return `<header class="hv-top">
    <div class="hv-brand">
      <div class="hv-mark" aria-hidden="true">${hvMark()}</div>
      <div><div class="hv-name">NRV FITNESS</div><div class="hv-sub">YOUR PERSONAL COACH</div></div>
    </div>
    <div class="hv-acts">
      <button type="button" class="hv-icon" id="hv-bell" aria-label="الإشعارات">${hvIc('bell')}${nb ? '<i class="hv-dot"></i>' : ''}</button>
      ${accAvatar()}
    </div>
  </header>`;
}

function screenHome(){
  const s = stats();
  const adh = s.adherence;
  const today = D.progs[0];
  const dayName = today ? (today.name && (today.name.ar || today.name)) : '';
  const meals = Array.isArray(D.meals) ? D.meals : [];
  const eaten = eatenGet();
  let gotK = 0, gotP = 0;
  meals.forEach(m => { if(eaten[m.id]){ const t = mealTot(m); gotK += t.k; gotP += t.p; } });
  (D.foodlogs || []).filter(r => r.day === TODAY()).forEach(r => { gotK += (+r.kcal || 0); gotP += (+r.protein || 0); });
  const chk = (D.chk || []).find(r => r.day === TODAY());
  const water = (chk && chk.water_l != null) ? +chk.water_l : (Number(fuGet('wa')) || 0);
  const dt = new Date(TODAY() + 'T12:00:00');
  const dateLine = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('ar-EG', {weekday:'long', day:'numeric', month:'long'});
  const nm = String((D.me && (D.me.display_name || D.me.username)) || '').trim().split(/\s+/)[0] || 'بطل';
  const pct = adh == null ? 0 : Math.max(0, Math.min(100, adh));
  const dash = (163.4 * (1 - pct / 100)).toFixed(1);
  const ex = (today && Array.isArray(today.ex)) ? today.ex : [];
  const sets = ex.reduce((a, e) => a + (Number(String(e.sets || '').replace(/[^\d]/g, '')) || 0), 0);
  const MEAL_IC = ['sun', 'plate', 'sprout'];

  const stat = (cls, ic, val, lbl, unit) => `<article class="hv-scard">
      <div class="hv-sic ${cls}">${hvIc(ic)}</div>
      <strong>${val}${unit ? `<span class="hv-unit">${unit}</span>` : ''}</strong>
      <small>${lbl}</small>
    </article>`;

  const mealRows = meals.slice(0, 3).map((m, i) => {
    const t = mealTot(m);
    const items = (m.items || []).map(it => { const f = FOOD_BY[it.f]; return f ? f.ar : (it.f || ''); }).filter(Boolean).slice(0, 3).join(' · ');
    return `<article class="hv-meal">
      <div class="hv-thumb m${i}">${nrvIcon(MEAL_IC[i] || 'plate', 21)}</div>
      <div class="hv-md"><b>${esc((m.n && (m.n.ar || m.n)) || 'وجبة')}</b><span>${esc(items || (m.time ? 'الساعة ' + m.time : 'مفيش أصناف لسه'))}</span></div>
      <div class="hv-kcal">${hvNum(t.k)} kcal</div>
    </article>`;
  }).join('');

  const workoutCard = today ? `<section class="hv-card">
      <div class="hv-wrow">
        <div class="hv-art">${hvIc('workout')}</div>
        <div class="hv-winfo">
          <b>${esc(dayName || 'تمرين النهارده')}</b>
          <span>${ex.length ? esc(ex.slice(0, 3).map(e => (e.name && (e.name.ar || e.name)) || '').filter(Boolean).join(' · ')) : 'التمرين لسه مش متحدد'}</span>
          <div class="hv-meta">
            <span>${hvIc('clock')} ${ex.length} تمرين</span>
            <span>${hvIc('star')} ${sets ? sets + ' مجموعة' : 'مش متحدد'}</span>
          </div>
        </div>
      </div>
      <a class="hv-primary" href="#/train">ابدأ التمرين <span aria-hidden="true">←</span></a>
    </section>` : `<section class="hv-card"><div class="hv-winfo"><b>مفيش برنامج لسه</b><span>الكابتن هيضيف برنامجك قريب.</span></div></section>`;

  return `<div class="body hv-wrap">
    <section class="hv-greet">
      <div class="hv-eyebrow">${esc(dateLine)}</div>
      <h1>أهلاً بيك يا ${esc(nm)} <span aria-hidden="true">👋</span></h1>
      <div class="hv-sub2">جاهز تحقق تقدم جديد النهارده؟</div>
    </section>

    <section class="hv-hero">
      <div class="hv-hero-top"><span class="hv-tag">ملخص رحلتك</span><span class="hv-week">الأسبوع الحالي</span></div>
      <h2>أنت أقرب لهدفك مما تتخيل.</h2>
      <p>استمر على خطتك، وكل خطوة بتفرق.</p>
      <div class="hv-hero-b">
        <div class="hv-hstat"><strong>${adh == null ? '—' : adh + '%'}</strong><span>نسبة الالتزام هذا الأسبوع</span></div>
        <div class="hv-ring">
          <svg viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="26"/><circle class="value" cx="32" cy="32" r="26" style="stroke-dashoffset:${dash}"/></svg>
          <b>${adh == null ? '—' : adh + '%'}</b>
        </div>
      </div>
    </section>

    <div class="hv-shead"><h3>أرقامك النهارده</h3><a class="hv-link" href="#/prog">التفاصيل ←</a></div>
    <section class="hv-stats">
      ${stat('orange', 'flame', hvNum(gotK), 'سعرة مستهلكة')}
      ${stat('blue', 'muscle', hvNum(gotP), 'بروتين', 'جم')}
      ${stat('green', 'steps', String(water || '—'), 'مياه النهارده', 'لتر')}
    </section>

    <div class="hv-shead"><h3>تمرينك القادم</h3><a class="hv-link" href="#/train">جدول التمارين ←</a></div>
    ${workoutCard}

    <div class="hv-shead"><h3>خطة أكلك</h3><a class="hv-link" href="#/food">كل الوجبات ←</a></div>
    <section class="hv-meals">${mealRows || `<div class="hv-meal"><div class="hv-md"><b>مفيش خطة أكل لسه</b><span>الكابتن هيجهزها قريب.</span></div></div>`}</section>

    <aside class="hv-tip">
      <div class="hv-tipic">${hvIc('bulb')}</div>
      <div><b>نصيحة الكوتش</b><p>اهتم تشرب مياه على مدار اليوم، ومتستناش تحس بالعطش. الترطيب الكويس بيساعدك تحافظ على أدائك.</p></div>
    </aside>

    ${(D.me && !isStaff(D.me.role) && !D.intake) ? `<a class="hv-card hv-linkcard" href="#/start"><b>كمّل بياناتك</b><span>الطول والوزن والهدف — عشان الكابتن يجهز برنامجك.</span></a>` : ''}

    <div class="hv-shead"><h3>متابعة النهارده</h3></div>
    <section class="hv-card hv-follow">
      <div class="hv-flbl">التمرين</div>${chips('ex', [['done','اتمرنت'],['skipped','ما اتمرنتش'],['rest','يوم راحة']])}
      <div class="hv-flbl">الأكل</div>${chips('nu', [['yes','ماشي'],['part','جزئيا'],['no','ما مشيتش']])}
      <div class="hv-flbl">المياه (لتر)</div>${chips('wa', [['0.5','0.5'],['1','1'],['1.5','1.5'],['2','2'],['2.5','2.5'],['3','3+']])}
      <input id="fu-note" class="hv-note" maxlength="300" placeholder="ملاحظة للكابتن (اختياري)" value="${esc(fuGet('note'))}">
      <button class="hv-primary" id="fu-save">حفظ متابعة النهارده</button>
      ${FU.msg ? `<div class="fmsg">${esc(FU.msg)}</div>` : ''}
    </section>
    <div class="hv-toast" id="hv-toast" role="status"></div>
  </div>`;
}
function screenFood(){
  const meals = Array.isArray(D.meals) ? D.meals : [];
  const eaten = eatenGet(), tot={k:0,p:0,c:0,f:0}, got={k:0,p:0,c:0,f:0};
  const rows = meals.map(m=>{ const t=mealTot(m); ['k','p','c','f'].forEach(x=>{ tot[x]+=t[x]; if(eaten[m.id]) got[x]+=t[x]; }); return {m,t}; });
  (D.foodlogs||[]).filter(r=>r.day===TODAY()).forEach(r=>{ got.k+=(+r.kcal||0); got.p+=(+r.protein||0); got.c+=(+r.carbs||0); got.f+=(+r.fat||0); });
  const nt = D.nutrition || null;
  const budget = meals.length ? tot : {k:(nt?nt.kcal:0),p:(nt?nt.protein_g:0),c:(nt?nt.carbs_g:0),f:(nt?nt.fat_g:0)};
  const pct = budget.k ? Math.min(100, Math.round(got.k/budget.k*100)) : 0;
  const left = Math.round(budget.k - got.k);
  const over = Math.round(got.k - budget.k);
  const today = D.chk.find(r=>r.day===TODAY()); const water = today && today.water_l!=null ? +today.water_l : 0;
  const wp = Math.min(100,Math.round(water/3*100));
  const macro = (lbl,ic,a,b,col) => { const p=b?Math.min(100,Math.round(a/b*100)):0; return `<div class="nut-m">
      <div class="nut-m-h"><span class="ic">${ICO(ic)}</span><span>${lbl}</span></div>
      <div class="nut-m-v"><b>${Math.round(a)}</b><small>/ ${Math.round(b)} جم</small></div>
      <div class="mbar"><i style="width:${p}%;background:${col};color:${col}"></i></div>
    </div>`; };
  const ringCard = `<div class="card nut-hero">
    <div class="nut-ring-wrap">
      <div class="kring" style="--p:${pct}">
        <div>
          <b>${Math.round(got.k)}</b>
          <div class="kring-of">/ ${Math.round(budget.k) || '—'}</div>
          <div class="kring-lbl">سعرة حرارية</div>
        </div>
      </div>
      <div class="nut-left">
        <div class="nut-left-n">${over > 0 ? '+' + over : left}</div>
        <div class="nut-left-l">${over > 0 ? 'سعرة زيادة' : 'سعرة متبقية'}</div>
      </div>
    </div>
    <div class="nut-macros">
      ${macro('بروتين','dumbbell',got.p,budget.p,'var(--accent)')}
      ${macro('كارب','sprout',got.c,budget.c,'#4EA8FF')}
      ${macro('دهون','droplet',got.f,budget.f,'#39D98A')}
    </div>
    ${over > 0 ? `<div class="nut-over">تعديت هدف النهاردة بـ ${over} سعرة — راجع اللي سجلته.</div>` : ''}
  </div>`;
  return `<div class="body">
    ${flCard()}
    ${ringCard}
    ${meals.length ? `<div class="sec-h"><span class="ic">${ICO('utensils')}</span>وجبات اليوم</div>
    ${planCard()}
    <div class="mgrid">${rows.map(({m,t})=>`<button class="meal${eaten[m.id]?' on':''}" data-meal="${esc(m.id)}"><span class="mtag">${esc((m.n&&(m.n.ar||m.n))||'وجبة')}</span><b>${Math.round(t.k)}</b><span class="muted" style="font-size:10px">سعرة حرارية</span><span class="muted" style="font-size:10px">بروتين ${Math.round(t.p)} · كارب ${Math.round(t.c)} · دهون ${Math.round(t.f)}</span><span class="mt">${esc(m.time||'')}${eaten[m.id]?' ✓':''}</span><span class="mi">${(m.items||[]).map(it=>{const f=FOOD_BY[it.f];return f?esc(f.ar)+' '+it.g+'جم':''}).filter(Boolean).join('، ')}</span></button>`).join('')}</div>
    <div class="muted" style="font-size:11px;text-align:center">اضغط على الوجبة لما تاكلها. القيم تقريبية، والتأشير محفوظ على جهازك بس.</div>`
    : `<div class="card"><div class="muted" style="font-size:12px">الكابتن لسه ما حطش وجبات في خطتك — سجّل أكلت إيه فوق والسعرات بتتحسب من اللي بتكتبه.</div></div>`}
    <div class="card tight water-card">
      <div class="between"><span class="wc-t"><span class="ic">${ICO('droplet')}</span>المياه</span><span class="muted">${water.toFixed(1)} / 3.0 لتر</span></div>
      <div class="mbar" style="margin-top:10px"><i style="width:${wp}%;background:#4EA8FF;color:#4EA8FF"></i></div>
    </div>
  </div>`;
}

function dayLabel(d,i){ return (d.name && (d.name.ar || d.name)) || ('اليوم '+(i+1)); }
function screenTrain(){
  const days = D.progs;
  const libEntry = `<a class="card tight lcentry" href="#/lib" style="text-decoration:none"><span class="lc-ic"><span class="ic">${ICO('book_open')}</span></span><div class="ar"><div style="font-weight:600">مكتبة التمارين</div><div class="muted" style="font-size:11px">${libAll().length} تمرين بالصور والخطوات</div></div><span class="ico" style="color:var(--accent)">${IC.chev}</span></a>`;
  if(!days.length) return `<div class="body">${libEntry}<div class="card"><div class="h2"><span class="ico">${IC.train}</span>مفيش برنامج لسه</div><div class="muted" style="margin-top:6px">الكابتن هيضيف برنامجك قريب.</div></div></div>`;
  const wk = days.filter(d=>!d.rest).length, rests = days.length - wk;
  const di = Math.min(state.day||0, days.length-1), d0 = days[di];
  const ex = d0.ex || [];
  const doneWk = Math.min(D.chk.filter(r=>r.exercise==='done'&&r.day>=daysBack(7)[0]).length, wk);
  return `<div class="body">
    <div class="tr-top">
      <div class="tr-top-t">
        <div class="tr-kick">برنامجك الأسبوعي</div>
        <div class="tr-count"><b>${doneWk}</b><small>/ ${wk}</small><span>تمرين الأسبوع</span></div>
      </div>
      <a class="pill" href="#/lib" style="text-decoration:none"><span class="ic">${ICO('book_open')}</span>المكتبة</a>
    </div>
    <div class="dchips tr-days">${days.map((d,i)=>`<button class="dchip${i===di?' on':''}" data-day="${i}"><b>${esc(dayLabel(d,i))}</b>${d.rest?'<span>راحة</span>':'<span>'+(d.ex||[]).length+' تمرين</span>'}</button>`).join('')}</div>
    ${(d0.title||d0.sub)?`<div class="tr-daytitle"><div class="tr-dt">${esc(d0.title||dayLabel(d0,di))}</div><div class="muted">${esc(d0.sub||'')}${rests?' · '+rests+' يوم راحة في الأسبوع':''}</div></div>`:''}
    ${d0.rest ? `<div class="card tr-rest"><div class="tr-rest-ic"><span class="ic">${ICO('sun')}</span></div><div><div style="font-weight:600">النهارده راحة</div><div class="muted">اشرب مية وانام كويس.</div></div></div>` :
    ex.length ? `<div class="tr-list">${ex.map((e,i)=>`<div class="excard">
      <div class="ph">${progImg(e)||`<span class="ic" style="color:var(--muted)">${ICO('dumbbell')}</span>`}</div>
      <div class="ex-body">
        <div class="ex-name">${esc(e.name && (e.name.ar || e.name) || '')}</div>
        <div class="ex-sets"><b>${esc(e.sets||'—')}</b><span>مجموعات</span><b>${esc(e.reps||'—')}</b><span>عدة</span><b>${esc(e.rest||'—')}</b><span>ث راحة</span></div>
        <div class="ex-note">${esc((e.note && (e.note.ar || e.note)) || '')}</div>
      </div>
      <div class="tage">${i+1}</div></div>`).join('')}</div>` : `<div class="card"><div class="empty">مفيش تمارين في اليوم ده لسه</div></div>`}
    ${d0.rest?'':`<button class="cta" id="startw">ابدأ تمرين اليوم <span class="ico">${IC.train}</span></button>`}
  </div>`;
}

function buildTag(){ return `<div class="muted" style="font-size:10px;text-align:center;padding:10px 0 4px">النسخة ${esc(NRV_BUILD)}</div>`; }
function screenAcc(){
  const sub = D.sub;
  const end = sub && sub.reviewed_at ? new Date(new Date(sub.reviewed_at).getTime() + (sub.duration_days||30)*864e5) : null;
  return `<div class="body">
    <div class="card"><div class="row">
      <div style="width:74px;height:74px;border-radius:50%;background:#1a2740;border:2px solid var(--orange);display:grid;place-items:center;flex:none;font-size:28px">👤</div>
      <div style="flex:1"><div style="font-size:17px;font-weight:600">${esc((D.me || {}).display_name || '')}</div>
        <div style="color:var(--gold);font-size:13px;margin-top:2px">${sub && sub.status==='active' ? '👑 ' + esc(sub.plan_name||'مشترك') : (sub && sub.status==='pending_review' ? '⏳ ' + esc(sub.plan_name||'') + ' قيد مراجعة الكابتن' : 'مفيش اشتراك نشط')}</div>
        ${end?`<div class="muted" style="margin-top:2px">تجديد الاشتراك: ${end.getFullYear()} / ${String(end.getMonth()+1).padStart(2,'0')} / ${String(end.getDate()).padStart(2,'0')}</div>`:''}
      </div></div></div>
    <div class="card tight" style="padding:4px 6px">
      ${[['تعديل البيانات الشخصية',IC.acc],['تغيير كلمة السر','🔒'],['الإشعارات','🔔'],['اللغة / Language','🌐'],['التواصل مع الكابتن','💬'],['مصادر الصور','🖼️'],['سياسة الاستخدام','🛡️'],['تسجيل الخروج','⏏️']]
        .map(r=>`<div class="between" style="padding:13px 10px;border-bottom:1px solid var(--line)" ${r[0]==='تسجيل الخروج'?'id="logout"':''} ${r[0]==='اللغة / Language'?'data-lang="1"':''} ${r[0]==='مصادر الصور'?'data-credits="1" style="cursor:pointer"':''}>
          <span>${r[0]}</span><span style="color:var(--orange)">${r[1]}</span></div>`).join('')}
    </div>
    <a class="cta" href="#/packs" style="text-decoration:none">تجديد الاشتراك <span class="ico">🔄</span></a>
  </div>`;
}

/* ---------- client intake: 5-step wizard ---------- */
const IN = {step:1, sex:'', age:'', h:'', w:'', goal:'', conditions:'', meds:'', injuries:'', daysOff:'',
  level:'', days:'', train_place:'', tools:[], session_min:'',
  meals_per_day:'', meals_which:[], mt_b:'', mt_l:'', mt_d:'', mt_s:'', cooks:'', food_budget:'', eat_out:'', likes:'', dislikes:'', allergies:'', food_available:'',
  wake_time:'', sleep_time:'', sleep_hours:'', work_type:'', work_hours:'', work_days:'', train_window:'', free_min:'', daily_activity:'', water_target:'',
  notes:'', msg:'', busy:false, loaded:false};
const IN_GOALS = [['lose','تخسيس'],['gain','تضخيم'],['fit','لياقة عامة']];
const IN_SEX = [['male','راجل'],['female','ست']];
const IN_LEVELS = [['never','لسه بادئ'],['stopped','وقفت فترة'],['now','بتمرن دلوقتي']];
const IN_PLACES = [['home','بيت'],['gym','جيم'],['both','الاتنين']];
const IN_TOOLS = [['body','وزن الجسم بس'],['dumbbell','دامبلز'],['barbell','بار وأثقال'],['cable','كابل'],['machine','أجهزة (بنش/سكوات/عقلة)'],['band','أستيك مقاومة'],['kettle','كيتل بل'],['ball','كرة سويسرية'],['cardio','مشاية/عجلة']];
const IN_MEALS = [['b','فطار'],['l','غدا'],['d','عشا'],['s','سناكس']];
const IN_WORK = [['office','مكتبي'],['stand','وقوف طويل'],['physical','شغل بدني'],['mixed','مختلط'],['none','مش بشتغل دلوقتي']];
const IN_ACT = [['low','قاعدي'],['mid','متوسط'],['high','حركة كتير']];
const IN_STEPS = 5;

function inLoad(){
  if(IN.loaded || !D.intake) return;
  const t = D.intake;
  const s = (v, d) => (v == null ? d : String(v));
  IN.age = s(t.age, ''); IN.h = s(t.height_cm, ''); IN.w = s(t.weight_kg, ''); IN.sex = t.sex || '';
  IN.goal = t.goal || ''; IN.conditions = t.conditions || ''; IN.meds = t.meds || '';
  IN.injuries = String(t.injuries || t.health_details || '').replace(/\|\s*أيام التمرين\s*:.*$/,'').replace(/^\s*\|\s*/,'').trim(); IN.daysOff = s(t.days_off, '');
  IN.level = t.level || t.background || ''; IN.days = s(t.days_per_week, '');
  IN.train_place = t.train_place || '';
  IN.tools = Array.isArray(t.tools) ? t.tools.slice() : [];
  if(IN.tools.indexOf('body') >= 0 && IN.tools.length > 1) IN.tools = ['body'];
  IN.session_min = s(t.session_min, '');
  IN.meals_per_day = s(t.meals_per_day, ''); IN.meals_which = Array.isArray(t.meals_which) ? t.meals_which : [];
  const mt = t.meal_times || {};
  IN.mt_b = mt.b || ''; IN.mt_l = mt.l || ''; IN.mt_d = mt.d || ''; IN.mt_s = mt.s || '';
  IN.cooks = t.cooks || ''; IN.food_budget = t.food_budget || ''; IN.eat_out = s(t.eat_out, '');
  IN.likes = t.likes || ''; IN.dislikes = t.dislikes || ''; IN.allergies = t.allergies || ''; IN.food_available = t.food_available || '';
  IN.wake_time = t.wake_time || ''; IN.sleep_time = t.sleep_time || ''; IN.sleep_hours = s(t.sleep_hours, '');
  IN.work_type = t.work_type || ''; IN.work_hours = t.work_hours || ''; IN.work_days = t.work_days || '';
  IN.train_window = t.train_window || ''; IN.free_min = s(t.free_min, ''); IN.daily_activity = t.daily_activity || '';
  IN.water_target = s(t.water_target, '');
  IN.notes = t.notes || t.note || '';
  IN.step = Math.min(IN_STEPS, Math.max(1, +t.step || 1));
  IN.loaded = true;
}

function screenStart(){
  inLoad();
  const inp = (k,l,ph,unit,type)=>`<label class="mf"><span class="muted">${l}</span><input type="${type||'number'}" ${type==='time'?'':'inputmode="decimal" step="0.1"'} data-in="${k}" placeholder="${ph||''}" value="${esc(IN[k])}">${unit?`<em class="muted" style="font-size:10px">${unit}</em>`:''}</label>`;
  const chips = (k,arr,multi)=>`<div class="mfs">${arr.map(([v,l])=>{
      const on = multi ? (IN[k]||[]).indexOf(v) >= 0 : IN[k] === v;
      return `<button class="chip2${on?' on':''}" data-inpick="${k}:${v}${multi?':1':''}">${l}</button>`;}).join('')}</div>`;
  const ta = (k,l,ph)=>`<label class="mf"><span class="muted">${l}</span><input data-in="${k}" value="${esc(IN[k])}" placeholder="${ph||''}"></label>`;
  const pct = Math.round((IN.step-1)/(IN_STEPS-1)*100);
  const head = `<div class="card tight"><div class="between"><div style="font-weight:600">بياناتك — خطوة ${IN.step} من ${IN_STEPS}</div><div class="muted" style="font-size:12px">${pct}%</div></div>
    <div class="mbar" style="margin-top:8px"><i style="width:${pct}%;background:var(--orange)"></i></div>
    <div class="muted" style="font-size:11px;margin-top:6px">${['الجسم والصحة','التمرين والأدوات','الأكل','يومك','مراجعة'][IN.step-1]}</div></div>`;
  let body = '';
  if(IN.step === 1){
    body = `<div class="card">
      <div class="muted">النوع</div>${chips('sex',IN_SEX)}
      <div class="mfs">${inp('age','السن','28','سنة')}${inp('daysOff','أيام راحة في الأسبوع','1','يوم')}</div>
      <div class="mfs">${inp('h','الطول','175','سم')}${inp('w','الوزن','82','كجم')}</div>
      <div class="muted" style="margin-top:12px">هدفك</div>${chips('goal',IN_GOALS)}
      ${ta('conditions','أمراض أو أدوية بتاخدها','السكر، الضغط، الغدة.. اكتب «مفيش» لو مفيش')}
      ${ta('injuries','إصابات قديمة أو حالية','ظهر، ركبة، كتف.. اكتب «مفيش» لو مفيش')}
    </div>`;
  } else if(IN.step === 2){
    body = `<div class="card">
      <div class="muted">خبرتك في التمرين</div>${chips('level',IN_LEVELS)}
      <div class="muted" style="margin-top:12px">عدد أيام التمرين في الأسبوع</div>
      ${chips('days',[['2','2'],['3','3'],['4','4'],['5','5'],['6','6']])}
      <div class="muted" style="margin-top:12px">بتتمرن فين؟</div>${chips('train_place',IN_PLACES)}
      <div class="muted" style="margin-top:12px">الأدوات المتاحة (اختار اللي عندك)</div>${chips('tools',IN_TOOLS,true)}
      <div class="mfs">${inp('session_min','مدة الجلسة اللي تناسبك','45','دقيقة')}</div>
    </div>`;
  } else if(IN.step === 3){
    body = `<div class="card">
      <div class="muted">كام وجبة في اليوم فعلاً؟</div>${chips('meals_per_day',[['1','وجبة'],['2','اتنين'],['3','تلاتة'],['4','أربعة'],['5','خمسة']])}
      <div class="muted" style="margin-top:12px">أنهي وجبات بتاكلها بانتظام؟</div>${chips('meals_which',IN_MEALS,true)}
      <div class="mfs">${inp('mt_b','وقت الفطار','07:30','','time')}${inp('mt_l','وقت الغدا','14:00','','time')}</div>
      <div class="mfs">${inp('mt_d','وقت العشا','21:00','','time')}${inp('mt_s','وقت السناك','17:00','','time')}</div>
      ${ta('cooks','مين بيطبخ في البيت؟','أنا / أمي / الشغالة / أكل بره')}
      ${ta('food_budget','ميزانية الأكل في الأسبوع','مثلاً 1500 جنيه')}
      <div class="mfs">${inp('eat_out','بياكل بره كام مرة في الأسبوع','2','مرة')}</div>
      ${ta('likes','أكل بتحبه','فول، فراخ مشوية، رز..')}
      ${ta('dislikes','أكل مش بتحبه','سمك، بامية..')}
      ${ta('allergies','حساسية أو أكل ممنوع','لاكتوز، مكسرات.. اكتب «مفيش» لو مفيش')}
      ${ta('food_available','الأكل المتاح عندك في البيت','بيض، جبنة، فراخ، رز، خضار مجمدة..')}
    </div>`;
  } else if(IN.step === 4){
    body = `<div class="card">
      <div class="mfs">${inp('wake_time','بتصحى الساعة','06:30','','time')}${inp('sleep_time','بتنام الساعة','23:30','','time')}</div>
      <div class="mfs">${inp('sleep_hours','بتنام كام ساعة في المتوسط','7','ساعة')}${inp('water_target','بتشرب كام لتر مياه','2.5','لتر')}</div>
      <div class="muted" style="margin-top:12px">شغلك إيه؟</div>${chips('work_type',IN_WORK)}
      <div class="mfs">${inp('work_hours','ساعات الشغل','9 ص - 6 م','','text')}${inp('work_days','أيام الشغل','السبت - الخميس','','text')}</div>
      <div class="muted" style="margin-top:12px">مستوى الحركة اليومي</div>${chips('daily_activity',IN_ACT)}
      ${ta('train_window','امتى فاضي تتمرن؟','بعد الشغل 7 م، أو الصبح بدري')}
      <div class="mfs">${inp('free_min','كام دقيقة فاضية للتمرين','45','دقيقة')}</div>
    </div>`;
  } else {
    const L = [['النوع',(IN_SEX.find(g=>g[0]===IN.sex)||[])[1]],['السن',IN.age],['أيام الراحة',IN.daysOff],['الطول',IN.h],['الوزن',IN.w],['الهدف',(IN_GOALS.find(g=>g[0]===IN.goal)||[])[1]],
      ['أمراض/أدوية',IN.conditions],['إصابات قديمة أو حالية',IN.injuries],
      ['الخبرة',(IN_LEVELS.find(g=>g[0]===IN.level)||[])[1]],['أيام التمرين',IN.days],
      ['المكان',(IN_PLACES.find(g=>g[0]===IN.train_place)||[])[1]],
      ['الأدوات',(IN.tools||[]).map(t=>(IN_TOOLS.find(x=>x[0]===t)||[])[1]).filter(Boolean).join(' · ')],
      ['مدة الجلسة',IN.session_min ? IN.session_min+' دقيقة' : ''],
      ['الوجبات', IN.meals_per_day ? (IN.meals_per_day + ' (' + (IN.meals_which||[]).map(t=>(IN_MEALS.find(x=>x[0]===t)||[])[1]).filter(Boolean).join(' · ') + ')') : ''],
      ['مواعيد الأكل',[IN.mt_b,IN.mt_l,IN.mt_d,IN.mt_s].filter(Boolean).join(' · ')],
      ['مين بيطبخ',IN.cooks],['ميزانية الأكل',IN.food_budget],['أكل بره',IN.eat_out ? IN.eat_out+' مرة/أسبوع' : ''],
      ['بيحب',IN.likes],['بيكره',IN.dislikes],['حساسية',IN.allergies],['الأكل المتاح',IN.food_available],
      ['يومه',[IN.wake_time?'بيصحى '+IN.wake_time:'',IN.sleep_time?'بينام '+IN.sleep_time:'',IN.sleep_hours?IN.sleep_hours+' ساعة نوم':'',IN.work_type?(IN_WORK.find(x=>x[0]===IN.work_type)||[])[1]:'',IN.work_hours,IN.work_days].filter(Boolean).join(' · ')],
      ['الحركة اليومية',(IN_ACT.find(x=>x[0]===IN.daily_activity)||[])[1]],['المياه',IN.water_target ? IN.water_target+' لتر' : ''],
      ['وقت التمرين',IN.train_window],['دقايق متاحة',IN.free_min ? IN.free_min+' دقيقة' : ''],['ملاحظات',IN.notes]];
    body = `<div class="card">
      <div class="h2"><span class="ico">${IC.acc}</span>راجع بياناتك</div>
      ${L.filter(x=>x[1]).map(x=>`<div class="between" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="muted">${esc(x[0])}</span><span style="font-size:13px;text-align:left;max-width:60%">${esc(String(x[1]))}</span></div>`).join('')}
      ${ta('notes','ملاحظات حرة للكابتن','أي حاجة تحب تقولها')}
      <button class="cta" id="in-save" style="margin-top:12px"${IN.busy?' disabled':''}>${IN.busy?'بنجهز برنامجك..':'حفظ وابدأ برنامجي'}</button>
      ${IN.msg?`<div class="fmsg">${esc(IN.msg)}</div>`:''}
    </div>`;
  }
  const nav = `<div class="rvbtns">
    ${IN.step>1?`<button class="nob" data-instep="${IN.step-1}">→ السابق</button>`:''}
    ${IN.step<IN_STEPS?`<button class="okb" data-instep="${IN.step+1}">التالي ←</button>`:`<button class="nob" id="in-later">حفظ وكمّل بعدين</button>`}
  </div>`;
  return `<div class="body">${head}${body}${nav}</div>`;
}

async function inSave(partial){
  const num = k => { const x = parseFloat(String(IN[k]).replace(',','.')); return isFinite(x) ? x : null; };
  const h = num('h'), w = num('w');
  if(!partial){
    if(h === null || !(h >= 100 && h <= 250)){ IN.msg = 'اكتب الطول بالسنتيمتر (بين 100 و 250).'; IN.step = 1; render(); return; }
    if(w === null || !(w >= 30 && w <= 300)){ IN.msg = 'اكتب الوزن بالكيلو (بين 30 و 300).'; IN.step = 1; render(); return; }
    if(!IN.sex){ IN.msg = 'اختار النوع (راجل / ست).'; IN.step = 1; render(); return; }
    if(!IN.goal){ IN.msg = 'اختار هدفك.'; IN.step = 1; render(); return; }
    if(!IN.level){ IN.msg = 'اختار خبرتك في التمرين.'; IN.step = 2; render(); return; }
    if(!IN.days){ IN.msg = 'اختار عدد أيام التمرين.'; IN.step = 2; render(); return; }
  }
  IN.busy = true; IN.msg = ''; render();
  const row = {
    client_id: D.me.id, step: IN.step,
    age: num('age'), height_cm: h, weight_kg: w, goal: IN.goal || null, sex: IN.sex || null,
    conditions: (IN.conditions||'').trim() || null, meds: (IN.meds||'').trim() || null,
    injuries: (IN.injuries||'').trim() || null, days_off: num('daysOff'),
    level: IN.level || null, background: IN.level || null, days_per_week: num('days'),
    train_place: IN.train_place || null,
    tools: (function(){ var t=(IN.tools||[]).slice(); if(t.indexOf('body')>=0 && t.length>1) t=['body']; return t.length?t:null; })(),
    session_min: num('session_min'),
    meals_per_day: num('meals_per_day'), meals_which: (IN.meals_which||[]).length ? IN.meals_which : null,
    meal_times: {b:IN.mt_b||null, l:IN.mt_l||null, d:IN.mt_d||null, s:IN.mt_s||null},
    cooks: (IN.cooks||'').trim() || null, food_budget: (IN.food_budget||'').trim() || null, eat_out: num('eat_out'),
    likes: (IN.likes||'').trim() || null, dislikes: (IN.dislikes||'').trim() || null, allergies: (IN.allergies||'').trim() || null, food_available: (IN.food_available||'').trim() || null,
    wake_time: IN.wake_time || null, sleep_time: IN.sleep_time || null, sleep_hours: num('sleep_hours'),
    work_type: IN.work_type || null, work_hours: (IN.work_hours||'').trim() || null, work_days: (IN.work_days||'').trim() || null,
    train_window: (IN.train_window||'').trim() || null, free_min: num('free_min'), daily_activity: IN.daily_activity || null,
    water_target: num('water_target'), notes: (IN.notes||'').trim() || null,
    note: (IN.notes||'').trim() || null, health_issue: false,
    health_details: [ (IN.injuries||'').trim(), (IN.conditions||'').trim() ].filter(Boolean).join(' | ') || null
  };
  const r = await api('/rest/v1/client_intake?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:row});
  IN.busy = false;
  if(!r.ok){ IN.msg = 'مش قادر أحفظ، جرّب تاني.'; render(); return; }
  D.intake = Object.assign({}, D.intake, row);
  if(partial){ IN.msg = 'اتحفظ ✓ كمّل وقت ما تحب'; render(); return; }
  const ex = D.meas.find(m => m.day === TODAY()) || {};
  try {
    await api('/rest/v1/measurements?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return:minimal'}, b:{client_id:D.me.id, day:TODAY(), weight_kg:w, waist_cm:ex.waist_cm||null, chest_cm:ex.chest_cm||null, arm_cm:ex.arm_cm||null, inbody_path:ex.inbody_path||null, updated_at:new Date().toISOString()}});
  } catch(e) { /* the weight row is nice to have; the programme must not depend on it */ }
  const g = await genFor(D.me.id, row);
  if(g.ok){ D.progs = g.progs; D.nutrition = g.nutrition || null; D.autoProg = true; }
  else IN.msg = 'بياناتك اتحفظت، بس البرنامج مش اتولد (' + (g.msg || '') + ') — كلّم الكابتن';
  state.arg = ''; location.hash = '#/home';
  render();
}

/* ---------- starter programme (generated from the intake form) ---------- */
const SPLITS = {
  2: [['صدر','ظهر','بطن'],['أرجل','أكتاف','باي','تراي']],
  3: [['صدر','باي'],['ظهر','تراي'],['أرجل','أكتاف','بطن']],
  4: [['صدر','تراي'],['ظهر','باي'],['أرجل','بطن'],['أكتاف','تراي']],
  5: [['صدر'],['ظهر'],['أرجل'],['أكتاف','بطن'],['باي','تراي']],
  6: [['صدر'],['ظهر'],['أرجل'],['أكتاف'],['باي','تراي'],['بطن']]
};
const LVL_RANK = {beg:0, mid:1, pro:2, adv:3};
const SPLITS_LVL = {
  /* مبتدئ: Push / Pull / Legs */
  beg: {
    3: [['صدر','أكتاف','تراي'],['ظهر','باي'],['أرجل','بطن']],
    4: [['صدر'],['ظهر'],['أكتاف'],['باي','تراي','أرجل']],
    5: [['صدر','أكتاف','تراي'],['ظهر','باي'],['أرجل','بطن'],['صدر','أكتاف','تراي'],['ظهر','باي']],
    6: [['صدر','أكتاف','تراي'],['ظهر','باي'],['أرجل','بطن'],['صدر','أكتاف','تراي'],['ظهر','باي'],['أرجل','بطن']]
  },
  /* متوسط: عضلة واحدة كل يوم */
  mid: {
    3: [['صدر'],['ظهر'],['أرجل']],
    4: [['صدر'],['ظهر'],['أكتاف'],['باي','تراي','أرجل']],
    5: [['صدر'],['ظهر'],['أرجل'],['أكتاف'],['باي','تراي','بطن']],
    6: [['صدر'],['ظهر'],['أرجل'],['أكتاف'],['باي','تراي'],['بطن']]
  },
  /* متقدم: أرنولد — عضلتين كبار مع بعض */
  adv: {
    3: [['صدر','ظهر'],['أكتاف','باي','تراي'],['أرجل','بطن']],
    4: [['صدر'],['ظهر'],['أكتاف'],['باي','تراي','أرجل']],
    5: [['صدر','ظهر'],['أكتاف','باي','تراي'],['أرجل','بطن'],['صدر','ظهر'],['أكتاف','باي','تراي']],
    6: [['صدر','ظهر'],['أكتاف','باي','تراي'],['أرجل','بطن'],['صدر','ظهر'],['أكتاف','باي','تراي'],['أرجل','بطن']]
  }
};

function toolOk(e, tools){
  if(!tools || !tools.length) return true;
  const eq = String(e.eq || '');
  if(/دمبل/.test(eq)) return tools.indexOf('dumbbell') >= 0;
  if(/بار/.test(eq)) return tools.indexOf('barbell') >= 0;
  if(/كيبل|كابل/.test(eq)) return tools.indexOf('cable') >= 0;
  if(/استك|مقاومة/.test(eq)) return tools.indexOf('band') >= 0;
  if(/كرة/.test(eq)) return tools.indexOf('ball') >= 0;
  if(/قرص/.test(eq)) return tools.indexOf('dumbbell') >= 0 || tools.indexOf('barbell') >= 0;
  if(/بنش|جهاز|سميث|عقلة/.test(eq)) return tools.indexOf('machine') >= 0;
  if(e.equip === 'machine') return tools.indexOf('machine') >= 0;
  return true;
}
/* An injury keyword blocks the movements that load it. Simple, conservative lists. */
const INJ_BLOCK = {
  'كتف': ['كتف','رفرفه','ضغط عسكري','ضغط خلف','رفعة جانبية','تجديف مستقيم','بنش','ضغط','فلاي','فتح'],
  'اكتاف': ['كتف','رفرفه','ضغط عسكري','ضغط خلف','رفعة جانبية','بنش','ضغط','فلاي','فتح'],
  'ركب': ['سكوات','لانجز','طعن','قرفصاء','اندفاع','رفعة رومانية'],
  'ركبه': ['سكوات','لانجز','طعن','قرفصاء','اندفاع','رفعة رومانية'],
  'ظهر': ['رفعة','ديدليفت','سكوات','تجديف','سحب أرضي'],
  'ضهر': ['رفعة','ديدليفت','سكوات','تجديف','سحب أرضي'],
  'قطنيه': ['رفعة','ديدليفت','سكوات','تجديف'],
  'كوع': ['ضغط','تجديف','باي','تراي'],
  'رسغ': ['ضغط','تجديف','بار'],
  'رقبه': ['رفعة','شراع','ضغط عسكري']
};
function injBlocked(ik){
  const txt = arN(((ik && ik.injuries) || '') + ' ' + ((ik && ik.health_details) || ''));
  const words = [];
  Object.keys(INJ_BLOCK).forEach(k => { if(txt.indexOf(k) >= 0) words.push.apply(words, INJ_BLOCK[k]); });
  return words;
}
function genProgram(ik){
  const bg = (ik && ik.background) || 'never';
  const maxRank = bg === 'now' ? 2 : 1;
  const blocked = injBlocked(ik);
  const place = (ik && ik.train_place) || '';
  const hasTools = !!(ik && Array.isArray(ik.tools) && ik.tools.length);
  const days0 = Math.max(2, Math.min(6, (ik && ik.days_per_week) || 3));
  // a full training week: anyone training 4+ days gets one extra optional day (never past 6)
  const extraDay = (days0 === 4) ? 1 : 0;   /* ٥ أيام ليها شكل ثابت من الكوتش، فمفيش يوم إضافي */
  const days = Math.min(6, days0 + extraDay);
  const lvlRank = LVL_RANK[(ik && (ik.level || ik.background)) || 'beg'];
  const target = (lvlRank >= 2) ? 7 : (lvlRank >= 1 ? 6 : 5);
  const tools = (ik && Array.isArray(ik.tools)) ? ik.tools : null;
  const pool = libAll().filter(e => e.img && e.group !== 'كارديو' && LVL[e.level] && LVL_RANK[e.level] <= maxRank && toolOk(e, tools)
    && !blocked.some(b => (String(e.ar||'') + ' ' + String(e.en||'')).indexOf(b) >= 0)
    && !(place === 'home' && !hasTools && e.eq && !/دمبل|وزن الجسم/.test(String(e.eq))));
  const byGroup = {};
  pool.forEach(e => { (byGroup[e.group] = byGroup[e.group] || []).push(e); });
  const sess = +((ik && ik.session_min) || 45);
  const perGroup = sess >= 60 ? 3 : (sess >= 35 ? 2 : 1);
  /* التقسيمة حسب المستوى: مبتدئ PPL، متوسط عضلة/يوم، متقدم أرنولد */
  const lvlKey = lvlRank >= 2 ? 'adv' : (lvlRank >= 1 ? 'mid' : 'beg');
  const tbl = SPLITS_LVL[lvlKey] || SPLITS_LVL.beg;
  /* القاعدة: عدد الأيام بيحدد الشكل، والمستوى بيحدد النوع عند ٣ أيام
     ٥ أيام = عضلة كل يوم · ٦ أيام = أرنولد لفتين · ٤ أيام = PPL + يوم لعضلة إضافية */
  const five = [['صدر','ظهر'],['أكتاف','باي','تراي'],['أرجل','بطن'],['صدر','ظهر','أكتاف','باي','تراي'],['أرجل','بطن']];
  const byDays = days >= 6 ? SPLITS_LVL.adv[6] : (days === 5 ? five : null);
  const split = byDays || tbl[days] || tbl[3] || SPLITS[days] || SPLITS[3];
  const progs = split.map((groups, di) => {
    const ex = [];
    groups.forEach(g => {
      const list = byGroup[g] || [];
      if(!list.length) return;
      const want = (g === 'بطن' || g === 'باي' || g === 'تراي') ? Math.min(perGroup, 2) : perGroup;
      const start = (di * 2) % list.length;
      for(let k = 0; k < Math.min(want, list.length); k++){
        const e = list[(start + k) % list.length];
        if(ex.some(x => x.lib === e.en)) continue;
        ex.push({name:{ar:e.ar, en:e.en}, sets:3, reps:'10-12', rest:90, img:'ex/'+e.img, note:{ar:e.cue||''}, lib:e.en});
      }
    });
    // top every day up to the level's target (5 beginner / 6 intermediate / 7 advanced)
    if(ex.length < target){
      /* rotate the filler groups by day so one body part (usually core) does not swallow every slot */
      const exBase = ['أرجل','ظهر','باي','تراي','أكتاف','بطن','صدر'];
      const extras = exBase.slice(di % exBase.length).concat(exBase.slice(0, di % exBase.length));
      for(const g of extras){
        const list = byGroup[g] || [];
        for(let k = 0; k < list.length && ex.length < target; k++){
          const e = list[(di * 2 + k) % list.length];
          if(ex.some(x => x.lib === e.en)) continue;
          ex.push({name:{ar:e.ar, en:e.en}, sets:3, reps:'10-12', rest:90, img:'ex/'+e.img, note:{ar:e.cue||''}, lib:e.en});
        }
        if(ex.length >= target) break;
      }
    }
    const isExtra = extraDay && di === split.length - 1;
    return {name:{ar: isExtra ? 'يوم إضافي (اختياري)' : 'يوم ' + (di+1), en: isExtra ? 'Optional extra day' : 'Day ' + (di+1)}, optional: !!isExtra, rest:false, ex};
  });
  if(days === 5) progs.splice(3, 0, {name:{ar:'يوم راحة', en:'Rest day'}, rest:true, optional:false, ex:[]});
  /* rest days the client said they take, shown as rest cards */
  const offN = Math.max(0, Math.min(4, +((ik && ik.days_off) || 0)));
  for(let r = 0; r < offN && progs.length < 7; r++) progs.push({name:{ar:'يوم راحة', en:'Rest day'}, rest:true, optional:false, ex:[]});
  return progs;
}

/* NRV v30 — new interface (Option B). Shell + real data for the client screens. */

const IC = {
  home:  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
  food:  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 3v8a2 2 0 0 0 4 0V3"/><path d="M9 11v10"/><path d="M16 3c-1.5 2-2 4-2 6 0 1.5.8 2.5 2 2.5S18 10.5 18 9c0-2-.5-4-2-6z"/><path d="M16 11.5V21"/></svg>',
  train: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9v6M6 7v10M18 7v10M21 9v6"/><path d="M6 12h12"/></svg>',
  prog:  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/></svg>',
  acc:   '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4S18.3 16.4 19.5 20"/></svg>',
  bell:  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>',
  cam:   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  chev:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>'
};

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
function dayVal(r){ if(!r) return null; const f=FU_FOOD[r.nutrition]; const hasEx=!!r.exercise, hasNu=(f!=null);
  if(!hasEx && !hasNu) return null;
  if(!hasNu) return (r.exercise==='rest'||r.exercise==='done') ? 100 : 0;
  if(!hasEx) return f*100;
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
  return '<section class="hv-card hv-follow"><h3 class="hv-fhead">متابعة يومك</h3>' +
    '<div class="hv-flbl">حالة التمرين</div>' + chips('ex',[['done','اتمرنت'],['skipped','ما اتمرنتش'],['rest','راحة']]) +
    '<div class="hv-flbl">التزامك بالأكل</div>' + chips('nu',[['yes','ملتزم'],['part','جزئيًا'],['no','مش ملتزم']]) +
    '<div class="hv-flbl">شرب المياه (لتر)</div>' + chips('wa',[['0.5','0.5'],['1','1'],['1.5','1.5'],['2','2'],['2.5','2.5'],['3','3+']]) +
    '<input id="fu-note" class="hv-note" maxlength="300" placeholder="ملاحظة للكابتن (اختياري)" value="' + esc(fuGet('note')) + '">' +
    '<button class="hv-primary" id="fu-save" type="button">حفظ متابعة اليوم</button>' +
    (FU.msg ? '<div class="fmsg">' + esc(FU.msg) + '</div>' : '') + '</section>';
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
const PL = {باكيتين:['باكيت',2], بوكسين:['بوكس',2], حتتين:['قطعه',2], حتتان:['قطعه',2], سندوتشين:['سندوتش',2], طبقين:['طبق',2], كوبيتين:['كوبايه',2], توستتين:['توست',2], بيضتين:['بيضه',2], بفتين:['رغيف',2], بفتان:['رغيف',2], رغيفين:['رغيف',2], عيشين:['رغيف',2], كوبيتين:['كوبايه',2], ملعقتين:['معلقه',2], معلقتين:['معلقه',2], رغيفين:['رغيف',2], بيضتين:['بيضه',2], كوبايتين:['كوبايه',2], معلقتين:['معلقه',2], حبتين:['حبه',2], قطعتين:['قطعه',2], علبتين:['علبه',2], حفنتين:['حفنه',2], شريحتين:['شريحه',2], سكوبين:['سكوب',2], سيخين:['سيخ',2]};
const G_UNIT = {جم:1, جرام:1, جرامات:1, غرام:1, غرامات:1, كجم:1000, كيلو:1000, كيلوجرام:1000};
/* a described portion size has one fixed weight, so "طبق كبير" always counts the same */
const SIZE_W = {كبير:400, كبيره:400, متوسط:250, متوسطه:250, وسط:250, عادي:250, عاديه:250, صغير:150, صغيره:150};
const UG = {كنز:330, كان:330, كوبصغير:150, كوب_صغير:150, معلقهصغيره:5, معلقه_صغيره:5, سندوتش:190, ساندوتش:190, حته:100, حتة:100, حزمه:50, حزمة:50, رغيف:90, ارغفه:90, كوبايه:240, كوب:240, كوبايات:240, اكواب:240, معلقه:15, ملعقه:15, معالق:15, ملاعق:15, طبق:250, اطباق:250, صحن:250, صدر:120, فيليه:120, قرص:30, فخده:110, صفار:17, بياضه:33, بيضه:50, بيضات:50, حبه:100, حبات:100, شريحه:30, شرائح:30, علبه:170, سكوب:30, حفنه:30, قطعه:100, قطع:100, عدد:100, سيخ:60, فنجان:120, كيس:30, مكعب:30, فص:3};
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
  /* "صوص X": X هو اللي يحدد الصوص. لو X مش معروف، الصنف كله يبقى مش متأكد منه
     باسم "صوص X" — مكانش يصح نسميه مايونيز ونسيب X لوحده. */
  if(SAUCE_W[toks[i]]){
    const nx = toks[i + 1] || '';
    const id = SAUCE_BASE[nx] || SAUCE_BASE[flDeAl(nx)];
    if(id && FOOD_BY[id]) return {f:FOOD_BY[id], n:2, plural:false, key:toks[i] + ' ' + nx};
    const unknownNext = nx && !FL_STOP[nx] && !SAUCE_W[nx] && !FL_NUM.test(nx) && nx.length >= 3
      && !M[nx] && QW[nx] == null && UG[nx] == null && !PL[nx] && G_UNIT[nx] == null && SIZE_W[nx] == null;
    if(unknownNext) return {f:null, phrase:'صوص ' + nx, n:2};
    if(FOOD_BY['mayo']) return {f:FOOD_BY['mayo'], n:1, plural:false, key:toks[i]};   /* "صوص" لوحده = مايونيز */
    return null;
  }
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
      /* "بتشيز كيك" = ب + تشيز كيك: جرّب الكلمتين مع بعض قبل الكلمة لوحدها */
      const two = toks[i + 1] ? rest + ' ' + toks[i + 1] : '';
      if(two && M[two]) hit = {f:M[two], n:2, plural:false, key:two};
      else if(M[rest]) hit = {f:M[rest], n:1, plural:false, key:rest};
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
  /* "بطاطس كبير" معناها بطاطس مقلية بحجم، مش مسلوقة — المسلوقة تتكتب باسمها */
  if(hit.f && hit.f.id === 'pot_boil' && FOOD_BY['fries'] && SIZE_W[toks[i + hit.n] || ''] != null)
    return {f:FOOD_BY['fries'], n:hit.n, plural:hit.plural, key:hit.key};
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
  /* a size word: "باكيت بطاطس صغير" / "كوباية شاي كبيرة" */
  const FSZ = (food && FOOD_SIZES[food.id]) ? FOOD_SIZES[food.id] : null;
  let size = null, sizeW = null;
  for(const t of all){
    if(FSZ && FSZ[t] != null){ sizeW = FSZ[t]; break; }
    if(SIZE_W[t] != null){ size = SIZE_W[t]; break; }
  }
  const u2 = UNIT_ALIAS[unit] || unit;
  if(sizeW) return {q:q, unit:'جم', g:Math.round(q * sizeW), raw:Math.round(q * sizeW)};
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
  فول:'fava', مدمس:'fava', مايونيز:'mayo', ماينيز:'mayo', مايو:'mayo', كاتشب:'ketchup', كتشب:'ketchup',
  مسترده:'mustard', خل:'vinegar', مربي:'jam', شطه:'hotsauce', شطة:'hotsauce', هريسه:'hotsauce', زيت:'oil', سمنه:'ghee',
  عسل:'honey', سكر:'sugar', سقعه:'cola', ساقعه:'cola', حاجه_ساقعه:'cola', حاجه_سقعه:'cola', ساقعه:'cola', ساقعة:'cola', ساقع:'cola', مياه:'water', مايه:'water', رز:'rice_ck', مكرونه:'pasta_ck', بطاطس:'pot', بطاطا:'swp', فراخ:'chk_ck', دجاج:'chk_ck',
  لحمة:'beef_ck', لحمة:'beef_ck', سمك:'til_ck', تونه:'tuna', بيض:'egg_bl', بيضه:'egg_bl', زبادي:'gyog', لبن:'milk',
  عدس:'lent', حمص:'chick', شوفان:'oats_ck', خيار:'cuc', طماطم:'tom', سلطه:'salad_baladi', جزر:'carrot', خس:'lettuce'};
/* الصوص: "صوص باربكيو" صنف واحد بسعراته، مش "صوص" (مايونيز) + كلمة غريبة تحته.
   الكلمات دي بتفتح باب الصوص، والاسم اللي بعدها هو اللي بيحدد أي صوص. */
const SAUCE_W = {صوص:1, صوصه:1, صوصات:1, سوس:1};
const SAUCE_BASE = {باربكيو:'bbq_sauce', باريكيو:'bbq_sauce', باربيكيو:'bbq_sauce', بربكيو:'bbq_sauce', bbq:'bbq_sauce',
  رانش:'ranch', رانشه:'ranch', تشيز:'cheese_sauce', جبنه:'cheese_sauce', جبن:'cheese_sauce', شيدر:'cheese_sauce',
  طحينه:'eg_tahina_sauce', مايونيز:'mayo', ماينيز:'mayo', مايو:'mayo', كاتشب:'ketchup', كتشب:'ketchup',
  مسترده:'mustard', مسطرده:'mustard', حار:'hotsauce', شطه:'hotsauce', هريسه:'hotsauce'};
const FL_NUM = /^\d+([.,]\d+)?$/;
const FL_NEG = {بدون:1, بلا:1, غير:1};
const FL_STOP = {بفطر:1, بفطرش:1, بتفطر:1, بغدي:1, بتغدي:1, بعشا:1, بتعشي:1, فطره:1, غدوه:1, عشوه:1, حاجه:1, حاجة:1, حاجات:1, حاجتين:1, بره:1, برة:1, برا:1, الشارع:1, خارج:1, خدت:1, خد:1, اخدت:1, جبت:1, طلبت:1, اشتريت:1, نهارده:1, انهارده:1, النهارده:1, اليوم:1, دلوقتي:1, حالا:1, تاني:1, كلت:1, اكلت:1, اكل:1, بياكل:1, ياكل:1, اكلنا:1, شربت:1, بشرب:1, شرب:1, شربنا:1, صايم:1, صايمه:1, صيام:1,
  فطرت:1, فطرنا:1, اتغديت:1, تغديت:1, غديت:1, اتغدينا:1, تعشيت:1, عشيت:1, تعشينا:1, فاطر:1, فطر:1, فطور:1, فطاري:1, غداء:1, غدايا:1, عشاء:1, عشايا:1, عشيه:1, سناكس:1, عليهم:1, وعليهم:1, عليا:1, معاهم:1, ومعاهم:1, وجبتي:1, وجباتي:1, بدون:1, بلا:1, غير:1, جرام:1, جم:1, جرامات:1, غرام:1, كيلو:1, و:1, مع:1, في:1, على:1, من:1, كان:1, كانت:1, اكلت:1, اكل:1, شربت:1, النهارده:1, انهارده:1, الصبح:1, الظهر:1, بالليل:1, وبعدين:1, كمان:1, تقريبا:1, حوالي:1, انا:1, اني:1, بس:1, شويه:1, حبه:1, برضه:1, تاني:1, عامل:1, عملت:1, وجبه:1, وجبتين:1, فطار:1, غدا:1, عشا:1, سناك:1, بردو:1, وكمان:1, عليه:1, عليها:1, عليهم:1, علي:1, وعليه:1, وعليها:1, وعلي:1, فيه:1, فيها:1, فيهم:1, منه:1, منها:1, معاه:1, معاها:1, معاهم:1, زي:1, يعني:1, بصراحه:1, ساده:1, سادة:1, صبح:1, ظهر:1, ليل:1, باكيت:1, بوكس:1, كومبو:1, ميل:1, رمضان:1, بتاع:1, بتاعت:1, بتاعة:1, امي:1, امى:1, ماما:1, بابا:1, حطيت:1, حطيتله:1, كنتاكي:1, ماكدونالدز:1, هارديز:1, دومينوز:1, بافلو:1, برونتو:1, كووك:1, مؤمن:1, مومن:1, الطازج:1, تازج:1, فرايد:1, حليت:1, تحليت:1, حلي:1, دبل:1, سنجل:1, تريبل:1, سوبر:1, جامبو:1, ميجا:1, سبيشل:1, اكسترا:1, اضافي:1, اضافيه:1, كراميل:1, فانيليا:1, لوتس:1,  مضاف:1, اضافه:1, بالاضافه:1};
/* «صغير/وسط/كبير/باكيت/كنز» = حجم. الوزن بيختلف حسب الصنف،
   فكل صنف ليه جدول أحجامه بدل رقم واحد لكل الأكل. */
const FOOD_SIZES = {
  fries:{صغير:100, صغيره:100, وسط:150, متوسط:150, متوسطه:150, كبير:200, كبيره:200},
  cola:{كنز:330, كان:330, صغير:330, صغيره:330, وسط:500, متوسط:500, كبير:750, كبيره:750},
  cola_diet:{كنز:330, كان:330, صغير:330, صغيره:330, وسط:500, متوسط:500, كبير:750, كبيره:750},
  broasted:{صغير:110, صغيره:110, وسط:150, متوسط:150, كبير:200, كبيره:200},
  broasted_meal:{صغير:520, صغيره:520, وسط:790, متوسط:790, متوسطه:790, كبير:1050, كبيره:1050},
  pizza_slice:{صغير:90, صغيره:90, وسط:110, متوسط:110, كبير:150, كبيره:150},
  shawarma_chk:{صغير:150, صغيره:150, وسط:200, متوسط:200, كبير:260, كبيره:260},
  burger_beef:{صغير:90, صغيره:90, وسط:110, متوسط:110, كبير:160, كبيره:160},
  crunchy_chk:{صغير:170, صغيره:170, وسط:205, متوسط:205, كبير:250, كبيره:250},
  hawawshi:{صغير:150, صغيره:150, وسط:190, كبير:240, كبيره:240},
  tea:{صغير:150, صغيره:150, وسط:240, متوسط:240, كبير:350, كبيره:350},
  tea_milk:{صغير:150, صغيره:150, وسط:240, متوسط:240, كبير:350, كبيره:350},
  coffee:{صغير:80, صغيره:80, وسط:120, متوسط:120, كبير:180, كبيره:180},
  nescafe_milk:{صغير:150, صغيره:150, وسط:200, متوسط:200, كبير:280, كبيره:280},
  cheesecake:{صغير:90, صغيره:90, وسط:125, متوسط:125, كبير:170, كبيره:170},
  mango_juice:{صغير:240, صغيره:240, وسط:330, كبير:400, كبيره:400},
  orange_juice:{صغير:240, صغيره:240, وسط:330, كبير:400, كبيره:400},
  cane_juice:{صغير:240, صغيره:240, وسط:330, كبير:400, كبيره:400},
  latte:{صغير:240, صغيره:240, وسط:350, كبير:470, كبيره:470},
  latte_skim:{صغير:240, صغيره:240, وسط:350, كبير:470, كبيره:470},
  cappuccino:{صغير:180, صغيره:180, وسط:240, كبير:350, كبيره:350},
  flat_white:{صغير:180, صغيره:180, وسط:240, كبير:300, كبيره:300},
  mocha:{صغير:240, صغيره:240, وسط:350, كبير:470, كبيره:470},
  caramel_macchiato:{صغير:240, صغيره:240, وسط:350, كبير:470, كبيره:470},
  americano:{صغير:180, صغيره:180, وسط:240, كبير:350, كبيره:350},
  iced_coffee:{صغير:300, صغيره:300, وسط:400, كبير:500, كبيره:500},
  frappe:{صغير:300, صغيره:300, وسط:400, كبير:500, كبيره:500},
  cold_brew:{صغير:240, صغيره:240, وسط:350, كبير:470, كبيره:470},
  hot_chocolate:{صغير:180, صغيره:180, وسط:240, كبير:350, كبيره:350},
  sahlab:{صغير:180, صغيره:180, وسط:240, كبير:350, كبيره:350},
  milkshake:{صغير:240, صغيره:240, وسط:300, كبير:400, كبيره:400},
  smoothie:{صغير:240, صغيره:240, وسط:300, كبير:400, كبيره:400},
  mojito:{صغير:240, صغيره:240, وسط:330, كبير:400, كبيره:400}
};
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
      if(PL[t] || QW[t] != null || UG[t] != null || G_UNIT[t] != null || SIZE_W[t] != null || FL_NUM.test(t)) qtyBefore.unshift(t);
      else if(FL_STOP[t] || FL_STOP[flDeAl(t)]) continue;   /* "باكيتين بطاطس": وصف الوجبة مبيقطعش الكمية */
      else break;
    }
    const q = flQtyToks(qtyBefore, toks[i], m.f);
    const hasQty = qtyBefore.some(t => PL[t] || QW[t] != null || FL_NUM.test(t) || G_UNIT[t] != null || SIZE_W[t] != null || UG[t] != null);
    const after = toks.slice(i + m.n, i + m.n + 2);
    const FSZ = FOOD_SIZES[m.f.id] || null;
    let qty, unit = q.unit, grams, explicit = !!(q.raw || hasQty), afterUsed = 0;
    if(q.raw){
      grams = q.raw; qty = grams; unit = 'جم';
    } else if(FL_NUM.test(after[0] || '') && /^(جرام|جم|جرامات|غرام)$/.test(after[1] || '')){
      grams = Math.max(1, Math.round(parseFloat(after[0].replace(',', '.')))); qty = grams; unit = 'جم'; explicit = true; afterUsed = 2;
    } else if(FL_NUM.test(after[0] || '') && !hasQty){
      qty = parseFloat(after[0].replace(',', '.')); grams = Math.max(1, Math.round(qty * q.g)); explicit = true; afterUsed = 1;
      /* "بروست ٣ قطع": القطعة بتاعة الصنف، متسيبش الرقم يتكرر على الصنف اللي بعده */
      if(after[1] && (UG[after[1]] != null || PL[after[1]] || GENERIC_COUNT[after[1]])) afterUsed = 2;
    } else {
      qty = (m.plural && !hasQty) ? 3 : q.q;
      /* الحجم بعد الصنف: "باكيت بطاطس صغير" / "كولا دايت كبير" */
      const sizeTok = after.find(t => (FSZ && FSZ[t] != null) || SIZE_W[t] != null);
      if(sizeTok){
        const sg = (FSZ && FSZ[sizeTok] != null) ? FSZ[sizeTok] : SIZE_W[sizeTok];
        grams = Math.max(1, Math.round(qty * sg)); unit = 'جم'; explicit = true;
        afterUsed = after.indexOf(sizeTok) + 1;
      } else {
        grams = Math.max(1, Math.round(qty * q.g));
        /* "رغيف بلدي" / "كوباية شاي": the unit is inside the matched phrase */
        const head = String(m.key || '').split(' ')[0];
        if(UG[head] != null || PL[head] || QW[head] != null) explicit = true;
      }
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
    prevEnd = i + m.n + afterUsed;
    i = prevEnd;
  }
  const tail = toks.slice(prevEnd).filter(flClean);
  if(tail.length) unknown.push({name:tail.join(' '), kcal:null});
  /* a name made only of connectors ("عليها"، "مع"، "و") is not a food — drop it,
     and drop repeats so the same word is not asked about twice */
  const clean = [];
  unknown.forEach(u => {
    const nm = String(u.name || '').split(' ').filter(w => w && w.length >= 2
      && !FL_STOP[w] && !FL_STOP[flDeAl(w)] && !FL_EN_STOP[w] && QW[w] == null && !PL[w]
      && UG[w] == null && G_UNIT[w] == null && SIZE_W[w] == null && !FL_NUM.test(w)).join(' ');
    if(!nm) return;
    if(clean.some(x => x.name === nm)) return;
    clean.push({name:nm, kcal:u.kcal});
  });
  /* قاعدة الكوتش: كل أكل في الجملة يطلع بسعرات. لو الكلمة مش في المكتبة،
     بناخد أقرب صنف منطقي من نفس النوع ونعلّمه «تقدير» بدل ما نسيب سطر من غير سعر.
     ولو مفيش أي حاجة قريبة، الكلمة غالبًا اسم مطعم أو وصف مش أكل — بتتشال. */
  clean.forEach(u => {
    if(u.kcal != null && u.kcal !== '') return;      /* المستخدم كتب سعراته بنفسه */
    const s = flSuggest(u.name);
    const f = s && s[0];
    if(!f) return;
    const g = Math.max(1, Math.round(+f.g || 100)), r = g / 100;
    items.push({id:f.id, name:u.name + ' ≈ ' + f.ar, unit:'جم', qty:g, grams:g, est:true, approx:true, approxFrom:f.ar,
      kcal:Math.round((+f.k || 0) * r), p:+((+f.p || 0) * r).toFixed(1), c:+((+f.c || 0) * r).toFixed(1), f:+((+f.f || 0) * r).toFixed(1),
      per:{k:+f.k || 0, p:+f.p || 0, c:+f.c || 0, f:+f.f || 0}});
  });
  return {items:items, unknown:[]};
}
/* when a word is not in the library, offer the nearest three foods instead of asking for calories.
   Similarity is word-against-word: an exact word, then one word inside the other, then a shared
   first four letters. A three-letter coincidence is not similarity — that is what used to suggest
   «بروكلي» and «بروتين واي» for «بروست». If nothing resembles the word, fall back to its family
   (chicken/fast food, bread, sweets, drinks, sauces, dairy) so the three numbers still make sense. */
const FL_FAMILY = [
  [/فراخ|بروست|كرسبي|كريسبي|دجاج|شاورما|كبده|لحمه|لحم|برجر|كفته|سمك|تونة|ستيك/, ['broasted','broasted_meal','crunchy_chk','shawarma_chk','chk_ck','burger_beef']],
  [/بيتزا|مكرون|رز|كشري|عيش|ساندوتش|سندوتش|فول|طعمي|حواوشي|بطاطس|توست|فينو/, ['pizza_slice','eg_koshari','sandwich_foul','hawawshi','fries','baladi']],
  [/حلو|كيك|تشيزكيك|كراميل|بسكوت|شوكولات|كنافه|بسبوس|ايس/, ['cheesecake','sweets','biscuit']],
  [/عصير|شاي|قهوه|نسكافيه|كولا|بيبسي|مياه|مايه|مشروب|ساقع|سقعه/, ['cola','orange_juice','mango_juice','tea','coffee']],
  [/صوص|رانش|كاتشب|مايونيز|طحينه|باربكيو/, ['bbq_sauce','ranch','cheese_sauce','mayo','ketchup']],
  [/جبنه|جبن|لبن|زبادي/, ['cheese_white','milk','gyog']]
];
function flSimWord(q, w){
  if(!q || !w) return 0;
  if(q === w) return 4;
  const m = Math.min(q.length, w.length);
  if(m >= 3 && (w.indexOf(q) >= 0 || q.indexOf(w) >= 0)) return m >= 4 ? 3 : 2;
  let i = 0;
  while(i < q.length && i < w.length && q[i] === w[i]) i++;
  return i >= 4 ? 2 : 0;
}
function flSuggest(name){
  const q = arN(name);
  const qs = q.split(' ').filter(t => t.length >= 3 && !FL_STOP[t] && !FL_EN_STOP[t])
    .map(t => (t.length > 4 && t.slice(0, 3) === 'بال') ? t.slice(3) : t);
  if(!qs.length) return [];
  const out = [];
  (typeof FOODS !== 'undefined' ? FOODS : []).forEach(f => {
    const hay = arN((f.ar || '') + ' ' + (f.al || '') + ' ' + String(f.en || '').toLowerCase()).split(' ').filter(Boolean);
    let sc = 0;
    qs.forEach(t => { let best = 0; hay.forEach(w => { const v = flSimWord(t, w); if(v > best) best = v; }); sc += best; });
    if(sc > 0) out.push({f:f, sc:sc});
  });
  if(!out.length){
    for(const fam of FL_FAMILY){
      if(fam[0].test(q)) return fam[1].map(id => FOOD_BY[id]).filter(Boolean).slice(0, 3);
    }
    return [];
  }
  return out.sort((a, b) => (b.sc - a.sc) || (String(a.f.ar || '').length - String(b.f.ar || '').length)).slice(0, 3).map(x => x.f);
}
function flUnresolved(){
  return (FL.unknown || []).filter(u => u.kcal == null || u.kcal === '' || !(+u.kcal > 0)).length;
}
function flUnresNames(){
  return (FL.unknown || []).filter(u => u.kcal == null || u.kcal === '' || !(+u.kcal > 0))
    .map(u => u.name).filter(Boolean).join('، ');
}
function flWarnText(){
  const n = flUnresolved();
  return n ? ('فيه ' + n + ' صنف مش متأكد منه (' + flUnresNames() + ') — الإجمالي ناقص لحد ما تختار من الاقتراحات أو تكتب سعراته.') : '';
}
function flRefreshTotals(){
  const t = flTotals(), unres = flUnresolved();
  const tk = document.getElementById('fl-totk'); if(tk) tk.textContent = Math.round(t.k);
  const tm = document.getElementById('fl-totm'); if(tm) tm.textContent = 'بروتين ' + Math.round(t.p) + ' · كارب ' + Math.round(t.c) + ' · دهون ' + Math.round(t.f);
  const w = document.getElementById('fl-warn');
  if(w){ w.style.display = unres ? '' : 'none'; w.textContent = unres ? flWarnText() : ''; }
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
    ? `<div style="font-size:11px;margin:0 0 8px;color:var(--orange)">${inAppBrowser() ? 'انت فاتح التطبيق من متصفح جوه تطبيق تاني (واتساب/انستجرام/فيسبوك) — المايك مش هيشتغل هنا. افتح اللينك من كروم واسمح للميكروفون، أو اكتب بدل الصوت.' : 'المتصفح ده مش بيدعم تحويل الصوت — اكتب بدل الصوت.'}</div>`
    : '';
  return `<div class="card">
    <div class="h2"><span class="ico">🍽️</span>سجّل أكل</div>
    <div class="muted" style="margin:4px 0 8px;font-size:12px">اكتب بالعامية اللي أكلته، والتطبيق يحسبه. مفيش خصم قبل ما تأكد.</div>
    ${vHint}
    <input id="fl-t" class="srch" value="${esc(FL.text || '')}" placeholder="مثال: رغيفين فول وبيضة وكوباية شاي بلبن">
    <div style="display:flex;gap:8px;margin-top:8px">
      <button class="cta" id="fl-go" style="flex:1"${FL.busy?' disabled':''}>حلّل</button>
      <button class="okb" id="fl-mic" style="flex:none;padding:0 16px"${FL.busy?' disabled':''}>${FL.listening ? 'إيقاف' : '🎤'}</button>
      ${FL.listening
        ? `<button class="nob" id="fl-voicecancel" style="flex:none">إلغاء التسجيل</button>`
        : (FL.text ? `<button class="nob" id="fl-clear" style="flex:none">مسح</button>` : '')}
    </div>
    ${FL.voiceNote ? `<div class="fmsg">${esc(FL.voiceNote)}</div>` : ''}
    ${FL.msg?`<div class="fmsg">${esc(FL.msg)}</div>`:''}
    ${editing && (it.length || un.length) && FL.slot ? `<div class="muted" style="font-size:11px;margin-top:10px">الوجبة: <b>${esc(FL.slot)}</b> — الكلمات دي بتتفسر كوقت وجبة مش صنف</div>` : ''}
    ${FL.note ? `<div class="muted" style="font-size:11px;margin-top:6px">ملاحظة على اليوم: <b>${esc(FL.note)}</b></div>` : ''}
    ${editing && (it.length || un.length) ? `<div style="margin-top:12px">
      ${it.map((x, i) => `<div class="exrow" style="gap:8px;align-items:flex-start">
        <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(x.name)}</div>
          <div class="muted" style="font-size:11px">${esc(String(x.qty))} ${esc(x.unit)} — ${x.est ? 'حسبتلك حصة عادية، عدّلها لو مختلفة' : 'عدّل الجرامات لو التقدير مش دقيق'}</div>
          ${x.approx ? `<div class="muted" style="font-size:10px;color:var(--orange)">تقدير على أساس «${esc(x.approxFrom || '')}» — عدّل الجرامات أو امسحه لو مش مظبوط</div>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px">
            <button class="pill" style="font-size:10px;padding:3px 8px" onclick="flScale(${i},0.7)">صغير</button>
            <button class="pill" style="font-size:10px;padding:3px 8px" onclick="flScale(${i},1)">متوسط</button>
            <button class="pill" style="font-size:10px;padding:3px 8px" onclick="flScale(${i},1.4)">كبير</button>
            ${(x.addFat !== false) ? `<button class="pill" style="font-size:10px;padding:3px 8px" onclick="flOil(${i},5)">${x.oilG ? '✓ ' : ''}بالزيت</button>
            <button class="pill" style="font-size:10px;padding:3px 8px" onclick="flOil(${i},3)">${x.oilG === 3 ? '✓ ' : ''}بالسمنة</button>` : ''}
          </div></div>
        <input data-flg="${i}" class="srch" style="width:64px" inputmode="numeric" value="${x.grams}">
        <div style="text-align:left"><b id="flk-${i}">${x.kcal}</b><div class="muted" style="font-size:10px">سعرة</div></div>
        <button class="xbtn" data-flrm="${i}">✕</button></div>`).join('')}
      ${un.map((u, i) => `<div class="exrow" style="gap:8px;align-items:center">
        <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(u.name)}</div>
          <div class="muted" style="font-size:11px;color:var(--orange)">مش متأكد من ده — اختار الأقرب من تحت أو اكتب سعراته</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${flSuggest(u.name).map(f => `<button class="pill" data-flsug="${i}:${esc(f.id)}" style="font-size:11px;padding:4px 8px">${esc(f.ar)} · ${Math.round((+f.k || 0) * ((+f.g || 100) / 100))} سعرة</button>`).join('')}</div></div>
        <input data-flunk="${i}" class="srch" style="width:74px" inputmode="numeric" placeholder="سعرة" value="${u.kcal == null ? '' : u.kcal}">
        <button class="xbtn" data-flurm="${i}">✕</button></div>`).join('')}
      <div class="mrow" style="margin-top:10px"><span>الإجمالي</span><b id="fl-totk">${Math.round(t.k)}</b><span class="muted">سعرة</span><em id="fl-totm">بروتين ${Math.round(t.p)} · كارب ${Math.round(t.c)} · دهون ${Math.round(t.f)}</em></div>
      <div class="fmsg" id="fl-warn" style="${flUnresolved()?'':'display:none'}">${flUnresolved() ? flWarnText() : ''}</div>
      <div class="rvbtns"><button class="okb" id="fl-save"${(FL.busy||flUnresolved())?' disabled':''}>أكد وخصم</button><button class="nob" id="fl-cancel">إلغاء</button></div>
    </div>` : ''}
    ${today.length ? `<div style="margin-top:12px"><div class="muted" style="font-size:11px;margin-bottom:4px">سجلت النهارده</div>
      ${today.map(r => `<div class="exrow" style="gap:8px"><div style="flex:1;min-width:0"><div>${esc(r.name)}</div><div class="muted" style="font-size:11px">${r.grams ? esc(String(r.grams)) + ' جم' : 'إدخال يدوي'}</div></div><div style="text-align:left"><b>${Math.round(r.kcal)}</b><div class="muted" style="font-size:10px">سعرة</div></div>${FL.del === r.id ? `<button class="xbtn" data-fldelyes="${esc(r.id)}" style="width:auto;padding:0 8px;color:#ff7b7b">امسح</button><button class="xbtn" data-fldelno="1" style="width:auto;padding:0 8px">لأ</button>` : `<button class="xbtn" data-fldel="${esc(r.id)}">✕</button>`}</div>`).join('')}</div>` : ''}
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
  return `<nav class="nav${state.tab==='home' && !state.sess ? ' nav-hv' : ''}">${TABS.map(t=>`<a href="#/${t.k}" class="${t.k===state.tab?'on':''}"><span class="ico">${t.ic}</span>${t.t}</a>`).join('')}</nav>`;
}

/* ---------- gate (sign in / sign up) ---------- */
let gate = {mode:'in', u:'', p:'', n:'', err:'', busy:false, googleBusy:false, googleHide:false};
function screenGate(){
  const isReg = gate.mode === 'reg';
  return `<div class="body" style="justify-content:center;padding-top:40px">
    <div style="text-align:center;margin-bottom:8px">
      <div style="font-size:40px;font-weight:600;color:var(--orange);letter-spacing:1px">NRV</div>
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
      ${!gate.googleHide?'<div style="display:flex;align-items:center;gap:12px;margin:18px 0 12px;color:var(--muted);font-size:11px"><span style="height:1px;background:var(--line);flex:1"></span><span>أو</span><span style="height:1px;background:var(--line);flex:1"></span></div><button type="button" id="g-google" class="google-btn" '+(gate.googleBusy?'disabled':'')+' style="width:100%;min-height:48px;display:flex;align-items:center;justify-content:center;gap:10px;border:1px solid var(--line);border-radius:12px;background:#fff;color:#202124;font:inherit;font-weight:600;font-size:14px;cursor:pointer">'+(gate.googleBusy?'جاري التحويل إلى جوجل…':'<svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"/><path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44z"/><path fill="#4CAF50" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8z"/><path fill="#1976D2" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12z"/></svg>الدخول بجوجل')+'</button>':''}
      <div style="text-align:center;margin-top:12px">
        <button class="pill" id="g-switch" style="border:0;background:transparent;color:var(--orange)">${isReg?'عندك حساب؟ سجّل دخول':'حساب جديد؟ سجّل من هنا'}</button>
      </div>
    </div>
  </div>`;
}

/* ---------- progress ---------- */
function chart(series){
  const w=340,h=150,padT=30,padB=26;
  const vals = series.length ? series : [{w:0}];
  const min = Math.min(...vals.map(v=>v.w)) - 0.6, max = Math.max(...vals.map(v=>v.w)) + 0.6;
  const n = vals.length;
  const xs = n===1 ? [w/2] : vals.map((_,i)=> 300 - (i*(264/(n-1))));
  const ys = vals.map(v => padT + ((max - v.w) / ((max-min)||1)) * (h-padT-padB));
  const d = xs.map((x,i)=>(i?'L':'M')+x.toFixed(1)+' '+ys[i].toFixed(1)).join(' ');
  const area = n>1 ? d+` L${xs[n-1].toFixed(1)} ${h-padB} L${xs[0].toFixed(1)} ${h-padB} Z` : '';
  const grid = [0,1,2,3].map(i=> padT + i*(h-padT-padB)/3);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="تطور الوزن">
    <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff8a1f" stop-opacity=".30"/><stop offset="100%" stop-color="#ff8a1f" stop-opacity="0"/></linearGradient></defs>
    ${grid.map((y,i)=>`<line x1="24" y1="${y.toFixed(1)}" x2="${w-6}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.07)"/>
      <text x="18" y="${(y+3.5).toFixed(1)}" font-size="10" fill="#93a0b8" text-anchor="end">${(max - i*(max-min)/3).toFixed(1)}</text>`).join('')}
    ${area?`<path d="${area}" fill="url(#ga)"/>`:''}
    ${n>1?`<path d="${d}" fill="none" stroke="#ff8a1f" stroke-width="2.5" stroke-linecap="round"/>`:''}
    ${xs.map((x,i)=>`<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="3.6" fill="#0d1626" stroke="#ff8a1f" stroke-width="2"/>`).join('')}
    ${xs.map((x,i)=>{ const last=i===n-1, bw=last?62:54, bh=last?22:18;
      return `<rect x="${(x-bw/2).toFixed(1)}" y="${(ys[i]-bh-10).toFixed(1)}" rx="${last?8:6}" width="${bw}" height="${bh}" fill="${last?'#ff8a1f':'#101a2e'}" stroke="${last?'none':'rgba(255,255,255,.10)'}"/>
      <text x="${x.toFixed(1)}" y="${(ys[i]-bh-10+(last?15:13)).toFixed(1)}" font-size="11" font-weight="600" text-anchor="middle" fill="${last?'#20140a':'#eef3fb'}">${vals[i].w}</text>`; }).join('')}
  </svg>`;
}

function ibSummary(){
  const m = (D.meas || []).find(x => x.fat_pct != null || x.muscle_kg != null || x.visceral_fat != null || x.bmr != null || x.inbody_score != null);
  if(!m) return '';
  const cell = (l, v, u) => `<div class="m"><span class="muted">${l}</span><b>${v != null ? v + (u || '') : '—'}</b></div>`;
  return `<div class="card">
    <div class="h2"><span class="ico">${IC.cam}</span>آخر تقرير InBody${m.day ? ' — ' + esc(m.day) : ''}</div>
    <div class="meas" style="margin-top:12px">
      ${cell('دهون', m.fat_pct, '%')}<div class="vr"></div>${cell('عضل', m.muscle_kg, ' كجم')}<div class="vr"></div>${cell('دهون حشوية', m.visceral_fat)}
    </div>
    <div class="meas" style="margin-top:10px">
      ${cell('BMR', m.bmr, ' kcal')}<div class="vr"></div>${cell('تقييم InBody', m.inbody_score, ' /100')}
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
  const ring = s.adherence == null ? `<div class="ring" style="--p:0"><div class="in"><b>—</b><span>الالتزام</span><span>آخر أسبوعين</span></div></div>`
    : `<div class="ring" style="--p:${s.adherence}"><div class="in"><b>${s.adherence}%</b><span>الالتزام</span><span>آخر أسبوعين</span></div></div>`;
  return `<div class="body pr-ui pr-ui-progress">\n    <div class="pr-heading"><span>YOUR JOURNEY</span><h2>تقدمك</h2><p>تابع التزامك وتغيّر قياسات جسمك خطوة بخطوة.</p></div>
    <div class="card"><div class="row" style="align-items:center;gap:14px">${ring}
      <div style="flex:1">
        <div style="font-size:17px;font-weight:600">أحسنت يا ${esc(name || 'بطل')}!</div>
        <div class="muted" style="margin:2px 0 12px">${s.adherence == null ? 'لسه مفيش متابعة مسجلة' : (s.adherence >= 80 ? '💪 التزامك ممتاز' : 'خليك مكمل، كل يوم بيفرق')}</div>
        <div class="row" style="gap:0">
          <div class="stat"><b>${s.meals} / ${s.mealsMax}</b><span>وجبات مسجلة</span></div>
          <div class="vr"></div>
          <div class="stat"><b>${s.done} / ${s.planned || '—'}</b><span>تمرين مكتمل</span></div>
        </div>
      </div></div></div>
    <div class="card">
      <div class="between"><div class="h2"><span class="ico">${IC.prog}</span>تطور الوزن</div>
        <button class="pill"><span class="ico">${IC.chev}</span>آخر ${Math.max(s.weight.length,1)} قياس</button></div>
      ${s.weight.length ? chart(s.weight.slice().reverse().slice(-6)) : `<div class="empty" style="padding:24px 0">مفيش قياسات لسه</div>`}
    </div>
    ${ibSummary()}
    ${measSummary()}
    ${measCard()}
    <div class="card"><div class="h2"><span class="ico">🏆</span>شارات الإنجاز</div>
      <div class="badges" style="margin-top:12px">
        <div class="badge"><div class="b">👑</div><b>NRV Elite</b><span>(3000 نقطة)</span></div>
        <div class="badge"><div class="b">🎖️</div><b>تحقيق الهدف</b><span>(14 يوم)</span></div>
        <div class="badge"><div class="b">💧</div><b>Water Master</b><span>(${s.water}/7 أيام)</span></div>
        <div class="badge"><div class="b">🏋️</div><b>First Workout</b><span>${s.done ? 'اتعمل ✓' : '(أول تمرين)'}</span></div>
      </div></div>
  </div>`;
}

/* ---------- other screens ---------- */
function homeHeader(){
  const nb = (D.me && D.sub && (D.sub.status === 'pending_review' || D.sub.status === 'rejected')) ? 1 : 0;
  return '<header class="hv-top">' +
    '<div class="hv-brand"><div class="hv-mark">' + IC.train + '</div><div><div class="hv-name">NRV</div><div class="hv-sub">FITNESS</div></div></div>' +
    '<div class="hv-acts"><span class="hv-icon" aria-hidden="true">' + IC.bell + (nb ? '<i class="hv-dot"></i>' : '') + '</span>' + accAvatar() + '</div>' +
  '</header>';
}

function screenHome(){
  const s = stats();
  const name = String((D.me || {}).display_name || '').trim().split(/\s+/)[0] || 'بطل';
  const today = D.progs[0] || null;
  const ex = today && Array.isArray(today.ex) ? today.ex : [];
  const first = ex[0] || null;
  const dayName = today ? ((today.name && (today.name.ar || today.name)) || today.title || 'تمرين اليوم') : '';
  const pct = s.adherence == null ? 0 : Math.max(0, Math.min(100, s.adherence));
  const offset = (163.4 * (1 - pct / 100)).toFixed(1);
  const mealRows = (Array.isArray(D.meals) ? D.meals : []).slice(0, 3).map(function(m, i){
    const t = mealTot(m);
    const nm = (m.n && (m.n.ar || m.n)) || ('الوجبة ' + (i + 1));
    const items = (m.items || []).map(function(it){ const f = FOOD_BY[it.f]; return f ? f.ar : ''; }).filter(Boolean).slice(0, 3).join('، ');
    return '<div class="hv-meal"><div class="hv-thumb m' + (i % 3) + '">' + (i === 0 ? IC.food : (i === 1 ? '🥗' : '🍽️')) + '</div>' +
      '<div class="hv-md"><b>' + esc(nm) + '</b><span>' + esc(items || m.time || 'تفاصيل وجبتك في التغذية') + '</span></div>' +
      '<div class="hv-kcal">' + Math.round(t.k) + ' kcal</div></div>';
  }).join('');
  const intake = (D.me && !isStaff(D.me.role) && !D.intake) ? '<a class="hv-card hv-linkcard" href="#/start"><b>كمّل بياناتك الشخصية</b><span>الطول والوزن والهدف — عشان الكابتن يظبط خطتك بدقة.</span></a>' : '';
  const workout = today ? '<section class="hv-card">' +
      '<div class="hv-wrow"><div class="hv-art">' + (first ? (progImg(first) || IC.train) : IC.train) + '</div>' +
      '<div class="hv-winfo"><b>' + esc(dayName) + '</b><span>' + (today.rest ? 'يوم راحة واستشفاء' : (ex.length ? (ex.length + ' تمارين في خطتك') : 'برنامجك جاهز للمراجعة')) + '</span>' +
      '<div class="hv-meta"><span>◉ ' + (today.rest ? 'راحة' : (ex.length + ' تمارين')) + '</span><span>NRV Training</span></div></div></div>' +
      '<a class="hv-primary" href="#/train">' + (today.rest ? 'عرض برنامجك' : 'ابدأ تمرين اليوم') + ' ' + IC.chev + '</a></section>' :
      '<section class="hv-card"><div class="hv-wrow"><div class="hv-art">' + IC.train + '</div><div class="hv-winfo"><b>برنامجك بيتجهز</b><span>الكابتن هيضيف جدولك التدريبي قريب.</span></div></div><a class="hv-primary" href="#/train">استكشف التمارين ' + IC.chev + '</a></section>';
  return '<div class="hv-wrap">' +
    '<section class="hv-greet"><div class="hv-eyebrow">YOUR FITNESS JOURNEY</div><h1>أهلاً يا ' + esc(name) + ' 👋</h1><div class="hv-sub2">جاهز تحقق خطوة جديدة النهارده؟</div></section>' +
    '<section class="hv-hero"><div class="hv-hero-top"><span class="hv-tag">ملخص نشاطك</span><span class="hv-week">آخر 14 يوم</span></div>' +
      '<h2>استمر — كل خطوة بتفرق</h2><p>' + (s.complete ? 'أنت بتبني عادة صحية، حافظ على استمراريتك.' : 'ابدأ بتسجيل أول متابعة ليظهر تقدمك هنا.') + '</p>' +
      '<div class="hv-hero-b"><div class="hv-hstat"><strong>' + (s.adherence == null ? '—' : s.adherence + '%') + '</strong><span>معدل الالتزام</span></div>' +
      '<div class="hv-ring" role="img" aria-label="الالتزام ' + (s.adherence == null ? 'غير متاح' : s.adherence + ' بالمئة') + '"><svg viewBox="0 0 68 68" aria-hidden="true"><circle class="track" cx="34" cy="34" r="26"></circle><circle class="value" cx="34" cy="34" r="26" style="stroke-dashoffset:' + offset + '"></circle></svg><b>' + (s.adherence == null ? '—' : s.adherence + '%') + '</b></div></div></section>' +
    '<div class="hv-shead"><h3>ملخص الأسبوع</h3><a class="hv-link" href="#/prog">عرض التقدم ' + IC.chev + '</a></div>' +
    '<section class="hv-stats">' +
      '<div class="hv-scard"><div class="hv-sic orange">' + IC.train + '</div><strong>' + s.done + '<span class="hv-unit">تمرين</span></strong><small>تمارين مكتملة</small></div>' +
      '<div class="hv-scard"><div class="hv-sic blue">' + IC.food + '</div><strong>' + s.meals + '<span class="hv-unit">/ 7</span></strong><small>أيام متابعة الأكل</small></div>' +
      '<div class="hv-scard"><div class="hv-sic green">💧</div><strong>' + s.water + '<span class="hv-unit">/ 7</span></strong><small>أيام شرب المياه</small></div>' +
    '</section>' +
    intake +
    '<div class="hv-shead"><h3>تمرينك القادم</h3><a class="hv-link" href="#/train">كل التمارين ' + IC.chev + '</a></div>' + workout +
    '<div class="hv-shead"><h3>وجبات خطتك</h3><a class="hv-link" href="#/food">التغذية ' + IC.chev + '</a></div>' +
    (mealRows ? '<section class="hv-meals">' + mealRows + '</section>' : '<section class="hv-card"><div class="hv-winfo"><b>لسه مفيش وجبات مضافة</b><span>لما الكابتن يضيف خطتك الغذائية هتظهر هنا.</span></div><a class="hv-primary" href="#/food">افتح التغذية ' + IC.chev + '</a></section>') +
    '<section class="hv-tip"><div class="hv-tipic">✦</div><div><b>خطوة صغيرة كل يوم</b><p>سجّل تمرينك وأكلك ومياهك بانتظام عشان تتابع تقدمك بوضوح.</p></div></section>' +
    '<div class="hv-follow">' + followCard() + '</div>' +
    (DAY_CARD_ON ? '<div style="margin-top:14px">' + dayCard() + '</div>' : '') +
  '</div>';
}

const FOOD_BY = {}; (typeof FOODS!=='undefined'?FOODS:[]).forEach(f=>FOOD_BY[f.id]=f);
function mealTot(m){ const t={k:0,p:0,c:0,f:0}; (m.items||[]).forEach(it=>{ const f=FOOD_BY[it.f]; if(!f) return; const r=(+it.g||0)/100; t.k+=f.k*r; t.p+=f.p*r; t.c+=f.c*r; t.f+=f.f*r; }); return t; }
function eatenKey(){ return 'nrv30.eaten.'+(D.me?D.me.id:'')+'.'+TODAY(); }
function eatenGet(){ try{ return JSON.parse(localStorage.getItem(eatenKey())||'{}'); }catch(e){ return {}; } }
function eatenSet(o){ try{ localStorage.setItem(eatenKey(), JSON.stringify(o)); }catch(e){} }
function bar(lbl,ic,a,b,col){ const p=b?Math.min(100,Math.round(a/b*100)):0; return `<div class="mc"><div class="between"><span class="muted">${lbl}</span><span>${ic}</span></div><div class="mnum"><b>${Math.round(a)}</b> / ${Math.round(b)} g</div><div class="mbar"><i style="width:${p}%;background:${col}"></i></div><div class="muted" style="font-size:10px;text-align:center">${p}%</div></div>`; }

/* ---------- خطة النهاردة: العميل يقول هيعمل إيه، والتطبيق يحسب له يومه ---------- */
function planGet(){ try{ return JSON.parse(localStorage.getItem('nrv_plan_'+TODAY()) || 'null'); }catch(e){ return null; } }
function planDraftGet(){ try{ return localStorage.getItem('nrv_plan_draft_'+TODAY()) || ''; }catch(e){ return ''; } }
function planDraftSave(v){ try{ localStorage.setItem('nrv_plan_draft_'+TODAY(), String(v||'')); }catch(e){} }
function planSet(v){ try{ localStorage.setItem('nrv_plan_'+TODAY(), JSON.stringify(v)); }catch(e){} }
function planCalc(text){
  const r = flParse(String(text || ''));
  const t = {k:0,p:0,c:0,f:0}; let n = 0;
  (r.items || []).forEach(it => { const f = FOOD_BY[it.id]; if(!f || !it.grams) return; n++; t.k += fK(f,it.grams); t.p += fP(f,it.grams); t.c += fC(f,it.grams); t.f += fF(f,it.grams); });
  return {t:t, matched:n, unknown:(r.unknown || []).length};
}
function planSave(btn){
  const box = document.getElementById('plan-txt'); if(!box) return;
  const text = box.value.trim();
  planSet({text:text, at:new Date().toISOString()}); planDraftSave('');
  render();
}
function planClear(){ planSet(null); render(); }
function planCard(){
  const p = planGet(); const text = p && p.text ? p.text : planDraftGet();
  const nt = D.nutrition || null;
  if(!nt) return '';
  const tgt = {k:Math.round(nt.kcal), p:Math.round(nt.protein_g||0), c:Math.round(nt.carbs_g||0), f:Math.round(nt.fat_g||0)};
  const c = text ? planCalc(text) : null;
  const d = k => c ? Math.round(c.t[k]) : 0;
  const row = (lbl, got, want, unit) => {
    const diff = got - want, pctv = want ? Math.min(100, Math.round(got / want * 100)) : 0;
    const col = Math.abs(diff) <= want*0.08 ? '#9be3b0' : (diff < 0 ? '#F6C76B' : '#ff9a9a');
    return `<div class="mrow"><span>${lbl}</span><b style="color:${col}">${got}</b><span class="muted">/ ${want} ${unit}</span><em style="color:${col}">${diff>=0?'+':'−'}${Math.abs(diff)}</em><div class="bar" style="flex-basis:100%"><i style="width:${pctv}%;background:${col}"></i></div></div>`;
  };
  return `<div class="card">
    <div class="h2"><span class="ico">🗓️</span>خطة النهاردة</div>
    <div class="muted" style="font-size:11px;margin:2px 0 8px">اكتب هتاكل إيه النهاردة (أو عدّل اختياراتك) — التطبيق يحسب السعرات والماكروز ويقارنها بهدفك.</div>
    <textarea id="plan-txt" class="srch" rows="3" oninput="planDraftSave(this.value)" placeholder="مثال: ٣ بيضات وفول وربع رغيف، فرخة ٢٠٠ جم، رز ١٥٠ جم، زبادي">${esc(text)}</textarea>
    <div class="rvbtns" style="margin-top:8px"><button class="okb" onclick="planSave(this)">احسب خطة النهاردة</button>${text?`<button class="nob" onclick="planClear()">مسح</button>`:''}</div>
    ${c ? `<div style="margin-top:10px">
      ${row('سعرات', d('k'), tgt.k, 'سعرة')}
      ${row('بروتين', d('p'), tgt.p, 'جم')}
      ${row('كارب', d('c'), tgt.c, 'جم')}
      ${row('دهون', d('f'), tgt.f, 'جم')}
      ${c.unknown ? `<div class="empty" style="font-size:11px;color:var(--orange)">فيه ${c.unknown} حاجة مش متأكد منها — اكتبها بصيغة أوضح (مثلاً: رز ١٥٠ جم) وأنا أحسبها.</div>` : ''}
      ${c.matched ? `<div class="empty" style="font-size:11px">محسوب من ${c.matched} صنف في المكتبة.</div>` : ''}
      <div class="empty" style="font-size:10px">ده حساب خطة، مش تسجيل أكل. اللي بتأكله فعلاً سجّله تحت عشان الالتزام يتحسب صح.</div>
    </div>` : ''}
  </div>`;
}
function screenFood(){
  const meals = Array.isArray(D.meals) ? D.meals : [];
  const eaten = eatenGet(), tot={k:0,p:0,c:0,f:0}, got={k:0,p:0,c:0,f:0};
  const rows = meals.map(m=>{ const t=mealTot(m); ['k','p','c','f'].forEach(x=>{ tot[x]+=t[x]; if(eaten[m.id]) got[x]+=t[x]; }); return {m,t}; });
  (D.foodlogs||[]).filter(r=>r.day===TODAY()).forEach(r=>{ got.k+=(+r.kcal||0); got.p+=(+r.protein||0); got.c+=(+r.carbs||0); got.f+=(+r.fat||0); });
  const pct = tot.k ? Math.min(100,Math.round(got.k/tot.k*100)) : 0;
  const over = Math.round(got.k - tot.k);
  const today = D.chk.find(r=>r.day===TODAY()); const water = today && today.water_l!=null ? +today.water_l : 0;
  const wp = Math.min(100,Math.round(water/3*100));
  const nt = D.nutrition || null;
  const tgt = nt ? Math.round(nt.kcal) : 0;
  const targetCard = (!meals.length && tgt) ? `<div class="card tight"><div class="foodtop">
      <div class="kring" style="--p:${Math.min(100, Math.round(got.k / tgt * 100))}"><div><div class="muted" style="font-size:10px">🔥</div><b>${Math.round(got.k)}</b><div class="muted" style="font-size:10px">/ ${tgt}</div><div class="muted" style="font-size:9px">سعرة حرارية</div></div></div>
      <div class="krem"><b>${Math.max(0, Math.round(tgt - got.k))}</b><span class="muted">سعرة متبقية</span></div></div>
      <div class="mrow" style="margin-top:10px">
        <span>بروتين</span><b>${Math.round(got.p)} / ${nt.protein_g}</b><span class="muted">جم</span>
        <span>كارب</span><b>${Math.round(got.c)} / ${nt.carbs_g}</b><span class="muted">جم</span>
        <span>دهون</span><b>${Math.round(got.f)} / ${nt.fat_g}</b><span class="muted">جم</span>
      </div>
    </div>
    ${Math.round(got.k) > tgt ? `<div class="card tight"><div style="color:#ff7b7b;font-weight:600">⚠️ تعديت هدف النهاردة بـ ${Math.round(got.k - tgt)} سعرة</div></div>` : ''}` : '';
  return `<div class="body fd-ui fd-ui-food">\n    <div class="fd-heading"><span>DAILY NUTRITION</span><h2>تغذيتك</h2><p>سجّل أكلك، تابع سعراتك، وخليك قريب من هدفك كل يوم.</p></div>
    ${flCard()}
    ${targetCard}
    ${meals.length ? `<div class="card tight"><div class="foodtop">
      <div class="kring" style="--p:${pct}"><div><div class="muted" style="font-size:10px">🔥</div><b>${Math.round(got.k)}</b><div class="muted" style="font-size:10px">/ ${Math.round(tot.k)}</div><div class="muted" style="font-size:9px">سعرة حرارية</div></div></div>
      <div class="krem"><b>${Math.max(0,Math.round(tot.k-got.k))}</b><span class="muted">سعرة متبقية</span></div></div></div>
    ${over>0?`<div class="card tight"><div style="color:#ff7b7b;font-weight:600">⚠️ تعديت هدف النهاردة بـ ${over} سعرة</div><div class="muted" style="font-size:11px;margin-top:2px">المسجل ${Math.round(got.k)} من ${Math.round(tot.k)} سعرة. راجع اللي سجلته وامسح أي حاجة غلط.</div></div>`:''}
    <div class="mrow">${bar('البروتين','💪',got.p,tot.p,'var(--orange)')}${bar('الكربوهيدرات','🌾',got.c,tot.c,'#3aa0ff')}${bar('الدهون','💧',got.f,tot.f,'#38b26d')}</div>
    <div class="card tight"><div class="between"><span style="font-weight:600">💧 المياه</span><span class="muted">${water.toFixed(1)} / 3.0 لتر</span></div><div class="mbar" style="margin-top:8px"><i style="width:${wp}%;background:#3aa0ff"></i></div></div>
    <div class="h2" style="margin-top:4px"><span class="ico">${IC.food}</span>وجبات اليوم</div>
    ${planCard()}
    <div class="mgrid">${rows.map(({m,t})=>`<button class="meal${eaten[m.id]?' on':''}" data-meal="${esc(m.id)}"><span class="mtag">${esc((m.n&&(m.n.ar||m.n))||'وجبة')}</span><b>${Math.round(t.k)}</b><span class="muted" style="font-size:10px">سعرة حرارية</span><span class="muted" style="font-size:10px">بروتين ${Math.round(t.p)} · كارب ${Math.round(t.c)} · دهون ${Math.round(t.f)}</span><span class="mt">${esc(m.time||'')}${eaten[m.id]?' ✓':''}</span><span class="mi">${(m.items||[]).map(it=>{const f=FOOD_BY[it.f];return f?esc(f.ar)+' '+it.g+'جم':''}).filter(Boolean).join('، ')}</span></button>`).join('')}</div>
    <div class="muted" style="font-size:11px;text-align:center">اضغط على الوجبة لما تاكلها. القيم تقريبية، والتأشير محفوظ على جهازك بس.</div>`
    : `<div class="card"><div class="muted" style="font-size:12px">الكابتن لسه ما حطش وجبات في خطتك — سجّل أكلت إيه فوق والسعرات بتتحسب من اللي بتكتبه.</div></div>`}
  </div>`;
}

function dayLabel(d,i){ return (d.name && (d.name.ar || d.name)) || ('اليوم '+(i+1)); }
function screenTrain(){
  const days = D.progs;
  const libEntry = `<a class="card tight lcentry" href="#/lib" style="text-decoration:none"><span style="font-size:22px">📚</span><div class="ar"><div style="font-weight:600">مكتبة التمارين</div><div class="muted" style="font-size:11px">${libAll().length} تمرين بالصور والخطوات</div></div><span class="ico" style="color:var(--orange)">${IC.chev}</span></a>`;
  if(!days.length) return `<div class="body ex-ui ex-ui-train"><div class="ex-ui-heading"><span>NRV TRAINING</span><h2>تمارينك</h2><p>خطتك التدريبية ومكتبة التمارين في مكان واحد.</p></div>${libEntry}<div class="card"><div class="h2"><span class="ico">${IC.train}</span>مفيش برنامج لسه</div><div class="muted" style="margin-top:6px">الكابتن هيضيف برنامجك قريب.</div></div></div>`;
  const wk = days.filter(d=>!d.rest).length, rests = days.length - wk;
  const di = Math.min(state.day||0, days.length-1), d0 = days[di];
  const ex = d0.ex || [];
  return `<div class="body ex-ui ex-ui-train">
    <div class="ex-ui-heading"><span>NRV TRAINING</span><h2>تمارينك</h2><p>خطتك التدريبية ومكتبة التمارين في مكان واحد.</p></div>
    ${libEntry}
    <div class="card tight"><div class="between"><div><div style="font-weight:600">برنامجك الأسبوعي</div><div class="muted" style="margin-top:2px">${wk} أيام تدريب${rests?' - '+rests+' يوم راحة':''}</div></div>
      <div style="text-align:left"><div class="muted">الأسبوع الحالي</div><div class="num" style="color:var(--orange)">${Math.min(D.chk.filter(r=>r.exercise==='done'&&r.day>=daysBack(7)[0]).length,wk)} / ${wk}</div></div></div></div>
    <div class="dchips">${days.map((d,i)=>`<button class="dchip${i===di?' on':''}" data-day="${i}"><b>${esc(dayLabel(d,i))}</b>${d.rest?'<span>(راحة)</span>':''}</button>`).join('')}</div>
    ${(d0.title||d0.sub)?`<div class="card tight dtitle"><div style="font-weight:600;font-size:16px">${esc(d0.title||dayLabel(d0,di))}</div><div class="muted" style="margin-top:2px">${esc(d0.sub||'')}</div></div>`:''}
    ${d0.rest ? `<div class="card"><div class="muted">النهارده راحة. اشرب مية وانام كويس.</div></div>` :
    ex.length ? ex.map((e,i)=>{
      const image=progImg(e)||'<span style="display:grid;place-items:center;height:100%;font-size:22px">💪</span>';
      const video=typeof e.video==='string'?e.video.trim():'';
      const videoAction=video?'<div class="ex-video"><button type="button" class="ex-video-btn" data-train-video="'+esc(video)+'" aria-label="تشغيل فيديو التمرين">▶ <span>شاهد فيديو التمرين</span></button></div>':'';
      const ar=(e&&((e.name&&(e.name.ar||e.name))||e.ar))||'';
      let en=(e&&(e.lib||(e.name&&e.name.en)||e.en))||'';
      if(!en&&ar){const found=libAll().find(x=>x.ar===ar);if(found)en=found.en;}
      const A=en?assetEntry('ex',en):null;
      const canMorph=!!(A&&A.start&&A.end);
      const legacy=(e&&e.img)?(String(e.img).indexOf('ex/')===0?String(e.img):'ex/'+e.img):'';
      const alt=String((e&&(e.name&&(e.name.ar||e.name)||e.ar))||'').replace(/"/g,'&quot;');
      const startImg=canMorph?assetImg(A.start,{legacy:legacy,alt:alt}):image;
      const endImg=canMorph?assetImg(A.end,{legacy:legacy,alt:alt}):image;
      const poses=canMorph
        ? '<div class="ex-poses ex-morph" aria-label="انتقال متحرك بين وضع البداية والنهاية"><div class="ph ex-morph-a" aria-label="وضع البداية والنهاية"><span class="ex-pose ex-pose-start">'+startImg+'</span><span class="ex-pose ex-pose-end">'+endImg+'</span></div><div class="ph ex-morph-b" aria-label="وضع النهاية والبداية"><span class="ex-pose ex-pose-start">'+startImg+'</span><span class="ex-pose ex-pose-end">'+endImg+'</span></div></div>'
        : '<div class="ex-poses" aria-label="صور التمرين: البداية والنهاية"><div class="ph" aria-label="وضع البداية">'+image+'</div><div class="ph" aria-label="وضع النهاية">'+image+'</div></div>';
      return '<div class="excard"><div class="ex-media">'+poses+videoAction+'</div><div class="ex-info"><div style="font-weight:600">'+esc(e.name && (e.name.ar || e.name) || '')+'</div><div class="muted">'+esc((e.note && (e.note.ar || e.note)) || '')+'</div><div class="stats"><div><b>'+esc(e.sets||'')+'</b>مجموعات</div><div><b>'+esc(e.reps||'')+'</b>عدة</div><div><b>'+esc(e.rest||'')+' ث</b>راحة</div></div></div><div class="tage">'+(i+1)+'</div></div>';
    }).join('') : '<div class="card"><div class="muted">مفيش تمارين في اليوم ده لسه.</div></div>'}
    ${d0.rest?'':`<button class="cta" id="startw">ابدأ تمرين اليوم <span class="ico">${IC.train}</span></button>`}
  </div>`;
}

function buildTag(){ return `<div class="muted" style="font-size:10px;text-align:center;padding:10px 0 4px">النسخة ${esc(NRV_BUILD)}</div>`; }
/* ---------- account security ---------- */
const SEC={busy:false,error:'',notice:'',next:'',confirm:'',step:'request',email:'',code:'',sessions:[],sessionsLoaded:false};
function secPasswordRules(v){const p=String(v||'');return {length:p.length>=8,upper:/[A-Z]/.test(p),lower:/[a-z]/.test(p),number:/[0-9]/.test(p),symbol:/[^A-Za-z0-9]/.test(p)};}
function secRulesMarkup(v){const r=secPasswordRules(v),l={length:'8 أحرف على الأقل',upper:'حرف كبير (A–Z)',lower:'حرف صغير (a–z)',number:'رقم واحد (0–9)',symbol:'رمز خاص مثل @ أو #'};return Object.keys(r).map(k=>'<div class="sec-rule '+(r[k]?'is-ok':'')+'"><span>'+(r[k]?'✓':'○')+'</span>'+l[k]+'</div>').join('');}
function secFeedback(){return SEC.error?'<div class="sec-feedback is-error" role="alert">'+esc(SEC.error)+'</div>':SEC.notice?'<div class="sec-feedback is-ok" role="status">'+esc(SEC.notice)+'</div>':'';}
function screenSecurityPassword(){return '<div class="body sec-body"><div class="card sec-card"><div class="h2">🔐 تغيير كلمة السر</div><p class="muted">أكد كلمة السر الحالية، وبعدها اختار كلمة جديدة.</p><label class="sec-label">كلمة السر الحالية<input id="sec-current" type="password" autocomplete="current-password"></label><label class="sec-label">كلمة السر الجديدة<input id="sec-next" type="password" autocomplete="new-password" value="'+esc(SEC.next)+'"></label><div class="sec-rules"><b>قواعد كلمة السر</b>'+secRulesMarkup(SEC.next)+'</div><label class="sec-label">تأكيد كلمة السر الجديدة<input id="sec-confirm" type="password" autocomplete="new-password" value="'+esc(SEC.confirm)+'"></label>'+secFeedback()+'<button class="cta" id="sec-change" '+(SEC.busy?'disabled':'')+'>'+(SEC.busy?'جاري التحقق والحفظ…':'حفظ كلمة السر الجديدة')+'</button><a class="pill" href="#/recover">نسيت كلمة السر؟</a></div><button class="pill sec-back" data-sec-back>رجوع للحساب</button></div>';}
function screenSecurityRecovery(){const t={request:'استعادة كلمة السر',code:'تأكيد رمز الاستعادة',password:'اختيار كلمة سر جديدة',done:'تم تحديث كلمة السر'};let b='';if(SEC.step==='request'){b='<p class="muted">حسابات NRV الحالية تستخدم بريدًا اصطناعيًا ينتهي بـ @nrv-demo.test، وليس بريدًا حقيقيًا لاستقبال رسائل الاستعادة.</p><label class="sec-label">بريد الاسترداد الحقيقي<input id="sec-email" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="'+esc(SEC.email)+'"></label><div class="sec-feedback">الاستعادة متوقفة حتى ربط بريد حقيقي بحساب Supabase. لن نرسل طلبًا إلى البريد الاصطناعي.</div><button class="cta" id="sec-send" disabled>إرسال رمز الاستعادة بعد ربط البريد</button>';}else if(SEC.step==='code'){b='<p class="muted">أدخل رمز الاستعادة الذي أرسله Supabase إلى البريد المرتبط بالحساب.</p><label class="sec-label">رمز الاستعادة<input id="sec-code" inputmode="numeric" autocomplete="one-time-code" value="'+esc(SEC.code)+'"></label><button class="cta" id="sec-verify">تأكيد الرمز</button>';}else if(SEC.step==='password'){b='<p class="muted">تم التحقق من رمز الاستعادة. اختار كلمة سر جديدة.</p><label class="sec-label">كلمة السر الجديدة<input id="sec-next" type="password" autocomplete="new-password"></label><div class="sec-rules"><b>قواعد كلمة السر</b>'+secRulesMarkup(SEC.next)+'</div><label class="sec-label">تأكيد كلمة السر<input id="sec-confirm" type="password" autocomplete="new-password"></label><button class="cta" id="sec-reset">حفظ كلمة السر</button>';}else{b='<div class="sec-done">✓</div><p>كلمة السر اتغيرت بنجاح. تقدر تسجل دخولك من جديد.</p><a class="cta" href="#/home">العودة لتسجيل الدخول</a>';}return '<div class="body sec-body"><div class="card sec-card"><div class="h2">'+t[SEC.step]+'</div>'+b+secFeedback()+'</div><button class="pill sec-back" data-sec-back>رجوع لتسجيل الدخول</button></div>';}
function secHumanTime(v){if(!v)return 'وقت النشاط غير متاح';const m=Math.max(0,Math.floor((Date.now()-new Date(v).getTime())/60000));if(m<1)return 'نشط الآن';if(m<60)return 'آخر نشاط منذ '+m+' دقيقة';const h=Math.floor(m/60);if(h<24)return 'آخر نشاط منذ '+h+' ساعة';const d=Math.floor(h/24);if(d===1)return 'آخر نشاط أمس';if(d<7)return 'آخر نشاط منذ '+d+' أيام';return 'آخر نشاط '+new Date(v).toLocaleDateString('ar-EG');}
async function fetchSessions(){/* Supabase anon key لا يتيح قائمة الجلسات؛ يلزم RPC آمن في Postgres يتحقق من auth.uid(). لا توجد RPC كهذه في المشروع حاليًا. */return [];}
function screenSecuritySessions(){const ua=(typeof navigator!=='undefined'&&navigator.userAgent)?navigator.userAgent:'المتصفح الحالي';return '<div class="body sec-body"><div class="card sec-card"><div class="h2">📱 الجلسات المفتوحة</div><p class="muted">الجهاز الحالي مؤكد. عرض الأجهزة الأخرى يحتاج دالة آمنة على السيرفر.</p><div class="sec-session"><div class="sec-device">▣</div><div class="sec-session-info"><b>الجهاز الحالي</b><span class="muted">'+esc(ua.slice(0,100))+'</span><span class="sec-active">● الجلسة دي متصلة الآن</span></div><span class="sec-current-tag">أنت هنا</span></div>'+(SEC.sessions.length?SEC.sessions.map(x=>'<div class="sec-session"><div class="sec-device">▣</div><div class="sec-session-info"><b>'+esc(x.device||'جهاز آخر')+'</b><span class="muted">'+esc(secHumanTime(x.last_seen))+'</span></div><button class="pill" data-sec-end="'+esc(x.id)+'">إنهاء جلسة</button></div>').join(''):'<div class="sec-empty">'+(SEC.sessionsLoaded?'لا توجد جلسات أخرى متاحة للعرض.':'جاري تحميل الجلسات…')+'</div>')+secFeedback()+'<button class="cta sec-global" id="sec-global" '+(SEC.busy?'disabled':'')+'>تسجيل الخروج من كل الأجهزة</button></div><button class="pill sec-back" data-sec-back>رجوع للحساب</button></div>';}
async function secChangePassword(){const current=document.getElementById('sec-current')?.value||'',password=SEC.next,confirmation=SEC.confirm,username=(D.me&&D.me.username)||gate.u||'',valid=secPasswordRules(password);SEC.error='';SEC.notice='';if(!current||!Object.values(valid).every(Boolean)||password!==confirmation){SEC.error='راجع كلمة السر الحالية، وطبّق القواعد الخمسة، وتأكد من تطابق كلمتي السر.';render();return;}if(!username){SEC.error='تعذر تحديد اسم المستخدم المرتبط بالجلسة.';render();return;}SEC.busy=true;render();try{const checked=await raw('/auth/v1/token?grant_type=password',{m:'POST',b:{email:emailOf(username),password:current},token:SB.key});if(!checked.ok||!checked.j||!checked.j.access_token){SEC.error='كلمة السر الحالية غير صحيحة أو تعذر التحقق منها.';return;}const updated=await raw('/auth/v1/user',{m:'PUT',b:{password},token:checked.j.access_token});if(!updated.ok){SEC.error='Supabase لم يؤكد تغيير كلمة السر. حاول مرة أخرى.';return;}sessSave(checked.j);SEC.next='';SEC.confirm='';SEC.notice='تم تغيير كلمة السر بنجاح.';}catch(e){SEC.error='حصل خطأ أثناء تغيير كلمة السر. حاول مرة أخرى.';}finally{SEC.busy=false;render();}}
async function secSendRecovery(){SEC.email=(document.getElementById('sec-email')?.value||'').trim();/* TODO: تسجيل الحساب يحوّل اسم المستخدم إلى emailOf(username) وينشئ @nrv-demo.test. أضف بريد استرداد حقيقي موثّق واربطه بـ auth.users.email قبل تفعيل /auth/v1/recover أو resetPasswordForEmail. */SEC.error='استعادة كلمة السر غير مفعّلة للحسابات الحالية حتى إضافة بريد استرداد حقيقي وربطه بحساب Supabase.';render();}
async function secVerifyRecovery(){SEC.code=(document.getElementById('sec-code')?.value||'').trim();if(!SEC.code){SEC.error='اكتب رمز الاستعادة أولًا.';render();return;}/* TODO: فعّل /auth/v1/verify مع type=recovery بعد إعداد بريد حقيقي وقالب OTP في Supabase. */SEC.error='التحقق بالرمز ينتظر ربط بريد استرداد حقيقي وإعداد قالب OTP في Supabase.';render();}
async function secResetRecoveryPassword(){const password=document.getElementById('sec-next')?.value||'',confirmation=document.getElementById('sec-confirm')?.value||'';if(!Object.values(secPasswordRules(password)).every(Boolean)||password!==confirmation){SEC.error='كلمة السر لا تحقق القواعد أو أن التأكيد غير مطابق.';render();return;}SEC.busy=true;SEC.error='';render();try{const r=await api('/auth/v1/user',{m:'PUT',b:{password}});if(!r.ok){SEC.error='تعذر حفظ كلمة السر الجديدة.';return;}SEC.step='done';SEC.notice='تم تحديث كلمة السر.';}catch(e){SEC.error='جلسة الاستعادة غير صالحة أو انتهت. اطلب رمزًا جديدًا.';}finally{SEC.busy=false;render();}}
async function secGlobalSignOut(){const token=SB.sess&&SB.sess.access_token;if(!token){SEC.error='لا توجد جلسة نشطة.';render();return;}SEC.busy=true;SEC.error='';render();let ok=false;try{const r=await raw('/auth/v1/logout?scope=global',{m:'POST',token});ok=!!r.ok;}catch(e){}const uid=SB.sess&&SB.sess.user&&SB.sess.user.id;if(uid)accSaveAll(accAll().filter(x=>x.id!==uid));sessSave(null);D.me=null;D.ready=false;CO.ready=false;state.tab='home';SEC.busy=false;if(!ok)gate.err='تم إنهاء الجلسة على هذا الجهاز، لكن لم يصل تأكيد من Supabase لإنهاء باقي الجلسات.';render();}
function bindSecurity(){const n=document.getElementById('sec-next');if(n)n.oninput=()=>{SEC.next=n.value;const box=document.querySelector('.sec-rules');if(box)box.innerHTML='<b>قواعد كلمة السر</b>'+secRulesMarkup(SEC.next);};const c=document.getElementById('sec-confirm');if(c)c.oninput=()=>{SEC.confirm=c.value;};const change=document.getElementById('sec-change');if(change)change.onclick=secChangePassword;const send=document.getElementById('sec-send');if(send)send.onclick=secSendRecovery;const verify=document.getElementById('sec-verify');if(verify)verify.onclick=secVerifyRecovery;const reset=document.getElementById('sec-reset');if(reset)reset.onclick=secResetRecoveryPassword;const global=document.getElementById('sec-global');if(global)global.onclick=secGlobalSignOut;document.querySelectorAll('[data-sec-back]').forEach(b=>b.onclick=()=>{location.hash=state.tab==='recover'?'#/home':'#/acc';});document.querySelectorAll('[data-sec-end]').forEach(b=>b.onclick=()=>{/* TODO: إنهاء جلسة منفردة يحتاج RPC آمن يتحقق من ملكية session_id قبل الإبطال. */SEC.error='إنهاء جلسة منفردة غير متاح قبل إنشاء RPC آمن على السيرفر.';render();});if(state.tab==='security-sessions'&&!SEC.sessionsLoaded){SEC.sessionsLoaded=true;fetchSessions().then(rows=>{SEC.sessions=Array.isArray(rows)?rows:[];if(state.tab==='security-sessions')render();});}}


const ACC_PAGE={profile:{busy:false,msg:''}};
function screenAccountProfile(){return `<div class="body ac-ui"><div class="card ac-menu"><div class="h2">تعديل البيانات الشخصية</div><label class="sec-label">الاسم الظاهر<input id="acc-profile-name" maxlength="40" value="${esc(D.me.display_name||'')}" autocomplete="name"></label><div class="muted" style="font-size:11px;margin-top:8px">اسم المستخدم: ${esc(D.me.username||'—')} (لا يمكن تغييره من الشاشة دي).</div>${ACC_PAGE.profile.msg?`<div class="sec-feedback">${esc(ACC_PAGE.profile.msg)}</div>`:''}<button class="cta" id="acc-profile-save" ${ACC_PAGE.profile.busy?'disabled':''}>${ACC_PAGE.profile.busy?'جاري الحفظ…':'حفظ البيانات'}</button></div><button class="pill" data-account-back>رجوع للحساب</button></div>`;}
async function saveAccountProfile(){const name=(document.getElementById('acc-profile-name')?.value||'').trim();if(name.length<2||name.length>40){ACC_PAGE.profile.msg='اكتب اسمًا من 2 إلى 40 حرفًا.';render();return;}ACC_PAGE.profile.busy=true;ACC_PAGE.profile.msg='';render();try{const r=await api('/rest/v1/profiles?id=eq.'+encodeURIComponent(D.me.id),{m:'PATCH',h:{Prefer:'return=minimal'},b:{display_name:name}});if(!r.ok){ACC_PAGE.profile.msg='تعذر حفظ الاسم. راجع الاتصال والصلاحيات وحاول مرة تانية.';return;}D.me.display_name=name;ACC_PAGE.profile.msg='تم حفظ البيانات ✓';}catch(e){ACC_PAGE.profile.msg='حصل خطأ أثناء الحفظ. حاول مرة تانية.';}finally{ACC_PAGE.profile.busy=false;render();}}
function screenAccountNotifications(){const supported=typeof Notification!=='undefined',permission=supported?Notification.permission:'unsupported',label=permission==='granted'?'مسموح من المتصفح':permission==='denied'?'مرفوض من إعدادات المتصفح':permission==='default'?'لم يتم طلب الإذن بعد':'المتصفح لا يدعم الإشعارات';return `<div class="body ac-ui"><div class="card ac-menu"><div class="h2">الإشعارات</div><div class="muted" style="margin:8px 0 12px">حالة إذن الإشعارات في المتصفح: <b>${label}</b>.</div><button class="cta" id="acc-notify-enable" ${!supported||permission!=='default'?'disabled':''}>طلب إذن الإشعارات</button><div class="sec-feedback">السماح هنا يمنح المتصفح الإذن فقط؛ إرسال تنبيهات فعلية من التطبيق يحتاج ربط خدمة الإشعارات، وده مش متفعّل في المرحلة الحالية.</div></div><button class="pill" data-account-back>رجوع للحساب</button></div>`;}
function screenAccountContact(){return `<div class="body ac-ui"><div class="card ac-menu"><div class="h2">التواصل مع الكابتن</div><p class="muted">بيانات التواصل المباشر للكابتن مش موجودة ضمن بيانات الحساب الحالية، فمش هنعرض رقم أو رابط غير مؤكد.</p><p class="muted">تقدر ترجع للصفحة دي بعد إضافة وسيلة التواصل المعتمدة للحساب.</p></div><button class="pill" data-account-back>رجوع للحساب</button></div>`;}
function screenAccountPolicy(){return `<div class="body ac-ui"><div class="card ac-menu"><div class="h2">سياسة الاستخدام</div><p class="muted">استخدم التطبيق لمتابعة التمرين والتغذية والتقدم، وقدّم بيانات صحيحة ومحدّثة قدر الإمكان.</p><p class="muted">المحتوى التدريبي والغذائي إرشادي ولا يُعد تشخيصًا طبيًا أو بديلًا عن الطبيب أو أخصائي التغذية. أوقف النشاط واطلب تقييمًا مختصًا عند ظهور ألم حاد أو أعراض غير معتادة.</p><p class="muted">بيانات حسابك وسجلاتك تُستخدم لتشغيل خدمات NRV ومتابعة البرنامج. لا تشارك كلمة السر أو رموز الدخول مع أي شخص.</p><p class="muted">استمرارك في استخدام التطبيق يعني التزامك باستخدامه بطريقة قانونية وعدم إساءة استخدام الحساب أو محتوى التطبيق.</p></div><button class="pill" data-account-back>رجوع للحساب</button></div>`;}
function bindAccountPages(){const save=document.getElementById('acc-profile-save');if(save)save.onclick=saveAccountProfile;const back=document.querySelector('[data-account-back]');if(back)back.onclick=()=>{location.hash='#/acc';};const notify=document.getElementById('acc-notify-enable');if(notify)notify.onclick=async()=>{if(typeof Notification==='undefined')return;try{await Notification.requestPermission();}catch(e){}render();};}

function screenAcc(){
  const sub = D.sub;
  const end = sub && sub.reviewed_at ? new Date(new Date(sub.reviewed_at).getTime() + (sub.duration_days||30)*864e5) : null;
  return `<div class="body ac-ui">
    <div class="card ac-profile"><div class="row ac-profile-row">
      <div class="ac-avatar">👤</div>
      <div class="ac-identity"><div class="ac-name">${esc((D.me || {}).display_name || '')}</div>
        <div class="ac-status">${sub && sub.status==='active' ? '👑 ' + esc(sub.plan_name||'مشترك') : (sub && sub.status==='pending_review' ? '⏳ ' + esc(sub.plan_name||'') + ' قيد مراجعة الكابتن' : 'مفيش اشتراك نشط')}</div>
        ${end?`<div class="ac-renew">تجديد الاشتراك: ${end.getFullYear()} / ${String(end.getMonth()+1).padStart(2,'0')} / ${String(end.getDate()).padStart(2,'0')}</div>`:''}
      </div><span class="ac-profile-mark">NRV MEMBER</span></div></div>
    <div class="ac-section"><div class="ac-section-title">إعدادات الحساب</div>
    <div class="card tight ac-menu" style="padding:4px 6px">
      ${[['تعديل البيانات الشخصية',IC.acc,'profile'],['تغيير كلمة السر','🔒','password'],['الإشعارات','🔔','notifications'],['التواصل مع الكابتن','💬','contact'],['مصادر الصور','🖼️','credits'],['سياسة الاستخدام','🛡️','policy'],['تسجيل الخروج','⏏️','logout']]
        .map(r=>`<div class="between ac-item" role="button" tabindex="0" style="padding:13px 10px;border-bottom:1px solid var(--line);cursor:pointer" ${r[2]==='logout'?'id="logout"':''} ${r[2]==='password'?'data-sec-open="password"':''} ${['profile','notifications','contact','policy'].includes(r[2])?'data-account-open="'+r[2]+'"':''} ${r[2]==='credits'?'data-credits="1"':''}>
          <span class="ac-item-label">${r[0]}</span><span class="ac-item-icon">${r[1]}</span></div>`).join('')}
    </div></div>
    <a class="cta ac-renew-btn" href="#/packs" style="text-decoration:none">تجديد الاشتراك <span class="ico">🔄</span></a>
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
function genNutrition(ik){
  const E = (typeof NRVEnergy !== 'undefined') ? NRVEnergy : null;
  if(!E || !ik) return null;
  const weight = +ik.weight_kg || null, height = +ik.height_cm || null, age = +ik.age || null;
  if(!weight || !height) return null;
  const sex = (ik.sex === 'female' || ik.sex === 'f') ? 'female' : 'male';
  const actMap = { sedentary:'sedentary', light:'light', mid:'moderate', high:'high', athlete:'athlete' };
  const activity = actMap[ik.daily_activity] || 'light';
  const goalMap = { lose:'cut', maintain:'recomp', gain:'gain', fit:'recomp' };
  const goal = goalMap[ik.goal] || 'recomp';
  const b = E.bmr({}, {weightKg:weight, heightCm:height, age:age || 30, sex});
  const p = E.plan({bmrValue:b.value, activity, goal, weightKg:weight, leanKg:null});
  if(!p) return null;
  const meals = Array.isArray(ik.meals_per_day) ? ik.meals_per_day : null;
  const n = Math.max(2, Math.min(5, (typeof ik.meals_per_day === 'number' ? ik.meals_per_day : 3)));
  const shares = n === 2 ? [0.45, 0.55] : n === 3 ? [0.3, 0.4, 0.3] : n === 4 ? [0.25, 0.35, 0.25, 0.15] : [0.2, 0.3, 0.3, 0.12, 0.08];
  const names = n === 2 ? ['غدا','عشا'] : n === 3 ? ['فطار','غدا','عشا'] : n === 4 ? ['فطار','غدا','سناك','عشا'] : ['فطار','سناك','غدا','سناك','عشا'];
  /* meal times: what the client wrote first, otherwise spaced from the wake time */
  const MT = (ik && ik.meal_times) || {};
  const keyOf = nm => nm === 'فطار' ? 'b' : nm === 'غدا' ? 'l' : nm === 'عشا' ? 'd' : 's';
  const wake = String((ik && ik.wake_time) || '');
  const wakeH = /^\d{1,2}:\d{2}$/.test(wake) ? (+wake.split(':')[0] + (+wake.split(':')[1]) / 60) : null;
  const spread = i => {
    if(wakeH == null) return '';
    const gap = 4.5;
    const h = Math.floor((wakeH + 0.5 + i * gap) % 24), mi = 0;
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  };
  const mealTimes = names.map((nm, i) => {
    const t = MT[keyOf(nm)];
    return t ? String(t) : spread(i);
  });
  return {
    kcal: p.target, protein_g: p.proteinG, carbs_g: p.carbsG, fat_g: p.fatG,
    maintenance: p.maintenance, bmr: b.value, bmr_source: b.from,
    goal: p.goal, goal_ar: p.goalAr, activity,
    meals: names.map((nm, i) => ({name: nm, time: mealTimes[i] || '', kcal: Math.round(p.target * shares[i]),
      protein_g: Math.round(p.proteinG * shares[i]), carbs_g: Math.round(p.carbsG * shares[i]), fat_g: Math.round(p.fatG * shares[i])})),
    cooks: (ik && ik.cooks) || null,
    eat_out: (ik && +ik.eat_out) || 0,
    eat_out_note: (ik && +ik.eat_out > 0) ? ('عنده ' + (+ik.eat_out) + ' وجبة بره البيت في الأسبوع — الأفضل يحسبها من قائمة الأكل وقتها') : null,
    generated_at: new Date().toISOString()
  };
}

// Build the actual meals from the food library so the client's calorie ring has something to count.
/* the time a meal is eaten: what the client wrote, else spaced from their wake time */
function mealTimeFor(nm, ik){
  const MT = (ik && ik.meal_times) || {};
  const key = nm === 'فطار' ? 'b' : nm === 'غدا' ? 'l' : nm === 'عشا' ? 'd' : 's';
  if(MT[key]) return String(MT[key]);
  const w = String((ik && ik.wake_time) || '');
  if(!/^\d{1,2}:\d{2}$/.test(w)) return '';
  const h0 = +w.split(':')[0] + (+w.split(':')[1]) / 60;
  const order = ['فطار','سناك','غدا','سناك','عشا'];
  const idx = Math.max(0, order.indexOf(nm));
  const h = Math.floor((h0 + 0.5 + idx * 3.5) % 24);
  return String(h).padStart(2, '0') + ':00';
}
/* split a target into meal targets, keeping the client's current meal count and names */
function mealSplitFor(n, prevMeals){
  const prev = Array.isArray(prevMeals) ? prevMeals : [];
  const k = Math.max(2, Math.min(5, prev.length || 3));
  const shares = k === 2 ? [0.45, 0.55] : k === 3 ? [0.3, 0.4, 0.3] : k === 4 ? [0.25, 0.35, 0.25, 0.15] : [0.2, 0.3, 0.3, 0.12, 0.08];
  const names = k === 2 ? ['غدا','عشا'] : k === 3 ? ['فطار','غدا','عشا'] : k === 4 ? ['فطار','غدا','سناك','عشا'] : ['فطار','سناك','غدا','سناك','عشا'];
  const kcal = +n.kcal || 0, P = +n.protein_g || 0, C = +n.carbs_g || 0, F = +n.fat_g || 0;
  return shares.map((sh, i) => ({
    name: (prev[i] && ((prev[i].n && prev[i].n.ar) || prev[i].name)) || names[i],
    kcal: Math.round(kcal * sh), protein_g: Math.round(P * sh),
    carbs_g: Math.round(C * sh), fat_g: Math.round(F * sh)
  }));
}
/* ---------- meal builder ----------
   A meal is several things eaten together, not one big plate: the Egyptian breakfast is eggs + fava +
   cheese + salad + the two loaves; lunch is a main + carbs + salad; dinner is light but still two or
   three items. Each meal gets its own main, and no main ingredient repeats inside the same day.
   `day` rotates the pools so a whole week does not repeat itself either. */
const MGF = {
  egg_bl:'egg', egg_raw:'egg', omelet:'egg', egg_fried:'egg', egg_scram:'egg', egg_white:'egg',
  fava:'legume', fava_oil:'legume', fava_tomato:'legume', falafel:'legume', falafel_baked:'legume',
  lupin_ck:'legume', chick:'legume', lent:'legume', lentil_soup:'legume',
  cott:'dairy', cheese_white:'dairy', gyog:'dairy', feta:'dairy', halloumi:'dairy', labna:'dairy',
  rayeb_khiar:'dairy', milk:'dairy', milk_skim:'dairy',
  chk_ck:'chicken', chk_whole_ck:'chicken', thigh_ck:'chicken', shish:'chicken', chk_raw:'chicken',
  beef_ck:'beef', beef_steak:'beef', gnd95_ck:'beef', beef_boiled:'beef', beef_raw:'beef', beef_lean:'beef',
  liv_chk:'liver', gizzards:'liver',
  til_ck:'fish', mack_ck:'fish', mullet_ck:'fish', denees:'fish', ghar_baid:'fish', sardine:'fish',
  tuna:'tuna', tuna_oil:'tuna'
};
const MGP = {
  bEgg:  ['egg_bl','omelet','egg_fried','egg_scram','egg_raw'],
  bLeg:  ['fava','fava_oil','fava_tomato','falafel_baked','lupin_ck','chick'],
  bChz:  ['cott','cheese_white','gyog','feta','halloumi'],
  bVeg:  ['salad_baladi','cuc','tom','arugula','carrot','salad_green'],
  lChk:  ['chk_ck','chk_whole_ck','shish','thigh_ck'],
  lBef:  ['beef_ck','beef_steak','gnd95_ck','beef_boiled'],
  lLiv:  ['liv_chk','gizzards'],
  lFsh:  ['til_ck','mack_ck','mullet_ck','denees','ghar_baid'],
  lCarb: ['rice_ck','pasta_ck','pot','pot_boil','freekeh','bulgur_ck','rice_sh'],
  salad: ['salad_baladi','salad_green','cuc','tom','arugula','lettuce','cabbage'],
  dDai:  ['cott','gyog','cheese_white','labna','rayeb_khiar'],
  dTun:  ['tuna','tuna_oil'],
  dFsh:  ['sardine','mack_ck','til_ck'],
  dSoup: ['lentil_soup','veg_soup','chicken_soup'],
  dVeg:  ['cuc','tom','carrot','cabbage','salad_baladi','green_pepper','grilled_veg'],
  dCarb: ['pot_boil','freekeh','toast_brown','bulgur_ck'],
  fruit: ['banana','apple','orange','guava','straw','dates']
};
/* the lunch main rotates chicken → beef → liver → fish, so the week is not the same plate */
const MGMAIN = [['chicken','lChk'], ['beef','lBef'], ['liver','lLiv'], ['fish','lFsh']];
function mgPool(list, okFood, likes){
  const arr = (list || []).map(id => FOOD_BY[id]).filter(f => f && f.k > 0 && okFood(f));
  if(!likes || !likes.length) return arr;
  /* what the client said they like comes first, the rest stays as the safe fallback */
  const liked = f => likes.some(w => (String(f.ar || '') + ' ' + String(f.al || '') + ' ' + String(f.en || '')).indexOf(w) >= 0);
  return arr.filter(liked).concat(arr.filter(f => !liked(f)));
}
function mgPick(pool, used, seed){
  if(!pool || !pool.length) return null;
  for(let k = 0; k < pool.length; k++){
    const f = pool[(seed + k) % pool.length];
    if(!used.has(f.id)) return f;
  }
  return pool[seed % pool.length];
}
function mgCalc(items){
  const t = {k:0,p:0,c:0,f:0};
  (items || []).forEach(it => { const f = FOOD_BY[it.f]; if(!f) return; const r = it.g / 100;
    t.k += f.k*r; t.p += f.p*r; t.c += f.c*r; t.f += f.f*r; });
  return {k:Math.round(t.k), p:Math.round(t.p), c:Math.round(t.c), f:Math.round(t.f)};
}
/* close a meal to its calorie target with its own carb, then a little oil if it is still short */
function mgFill(items, carb, target, used){
  const ci = carb ? items.find(x => x.f === carb.id) : null;
  let t = mgCalc(items);
  if(ci && carb.k > 0 && target - t.k > 25){
    ci.g = Math.min(420, Math.round((ci.g + (target - t.k) / (carb.k / 100)) / 5) * 5);
  }
  t = mgCalc(items);
  const oil = FOOD_BY['oil'];
  if(oil && target - t.k > 100 && !used.has('oil')){
    items.push({f:'oil', g: Math.min(20, Math.max(5, Math.round((target - t.k) / (oil.k / 100) / 5) * 5))});
    used.add('oil');
  }
  return items;
}
/* pull a meal back to its target when the portions overshoot; fixed items (the loaves) are never touched */
function mgTrim(items, target){
  let t = mgCalc(items);
  if(t.k <= target * 1.10) return items;
  const order = items.filter(x => !x.fx).sort((a, b) => {
    const fa = FOOD_BY[a.f], fb = FOOD_BY[b.f];
    return (fb.k * b.g / 100) - (fa.k * a.g / 100);
  });
  for(const it of order){
    t = mgCalc(items);
    if(t.k <= target * 1.06) break;
    const f = FOOD_BY[it.f];
    if(!f || !f.k) continue;
    const cut = (t.k - target * 1.02) / (f.k / 100);
    const lo = Math.max(20, Math.round(it.g * 0.6));
    it.g = Math.max(lo, Math.round((it.g - cut) / 5) * 5);
  }
  return items;
}
/* three slots: breakfast (many items, two loaves fixed), lunch (main + carbs + salad), dinner (light) */
function mgDay(plan, ik, day){
  const lib = (typeof FOODS !== 'undefined' && Array.isArray(FOODS)) ? FOODS : [];
  if(!lib.length || !plan) return [];
  day = Math.max(0, +day || 0);
  const bad = (arN(((ik && ik.allergies) || '') + ' ' + ((ik && ik.dislikes) || ''))).split(/[\s،,]+/).filter(w => w.length >= 3);
  const okFood = f => !bad.some(w => (String(f.ar || '') + ' ' + String(f.al || '') + ' ' + String(f.en || '')).indexOf(w) >= 0);
  const likes = (arN(((ik && ik.likes) || '')).split(/[\s،,]+/)).filter(w => w.length >= 3);
  const P = k => mgPool(MGP[k], okFood, likes);
  const used = new Set();                  /* everything eaten today, so no ingredient comes twice */
  const slots = (Array.isArray(plan.meals) && plan.meals.length) ? plan.meals
    : [{name:'فطار'},{name:'غدا'},{name:'عشا'}];
  const n = slots.length;
  const SH = n === 2 ? [[0.42,0.45],[0.58,0.55]]
    : n === 3 ? [[0.35,0.33],[0.40,0.40],[0.25,0.27]]
    : n === 4 ? [[0.30,0.28],[0.35,0.36],[0.25,0.26],[0.10,0.10]]
    : [[0.28,0.26],[0.10,0.09],[0.32,0.33],[0.10,0.09],[0.20,0.23]];
  const TK = +plan.kcal || 0, TP = +plan.protein_g || 0;
  const tgt = i => {
    const m = slots[i] || {};
    return {k: (+m.kcal || Math.round(TK * SH[Math.min(i, SH.length-1)][0])),
            p: (+m.protein_g || Math.round(TP * SH[Math.min(i, SH.length-1)][1]))};
  };
  const out = [];
  const add = (name, time, items) => {
    const t = mgCalc(items);
    out.push({id:'m' + (out.length + 1), n:{ar:name, en:name}, time:time || '', items, k:t.k, p:t.p, c:t.c, f:t.f});
  };
  const times = slots.map((m, i) => m.time || '');
  for(let i = 0; i < n; i++){
    const T = tgt(i);
    if(i === 0 || (n === 2 && i === 0)){
      /* breakfast: eggs in a different form, a bean dish, a cheese, salad, and the two loaves */
      const egg = mgPick(P('bEgg'), used, day) ; if(egg) used.add(egg.id);
      const leg = mgPick(P('bLeg'), used, day + 1); if(leg) used.add(leg.id);
      const chz = mgPick(P('bChz'), used, day + 2); if(chz) used.add(chz.id);
      const veg = mgPick(P('bVeg'), used, day + 3); if(veg) used.add(veg.id);
      const bread = FOOD_BY['baladi'];
      const items = [];
      if(egg) items.push({f:egg.id, g:150});                       /* ~3 eggs */
      if(leg) items.push({f:leg.id, g: leg.k > 250 ? 200 : 250});   /* a bowl of beans or ta'meya */
      if(chz) items.push({f:chz.id, g: chz.k > 200 ? 60 : 100});
      if(veg) items.push({f:veg.id, g:120, fx:1});
      if(bread) items.push({f:bread.id, g:180, fx:1});             /* the two loaves stay fixed */
      mgTrim(items, T.k);
      add(slots[i].name || 'فطار', times[i], items);
      continue;
    }
    if(i === 1 || (n >= 3 && i === 1)){
      /* lunch: one main + its own carb + a salad, the main changes every day */
      const fam = MGMAIN[day % MGMAIN.length];
      const main = mgPick(P(fam[1]), used, day); if(main) used.add(main.id);
      const carb = mgPick(P('lCarb'), used, day + 1); if(carb) used.add(carb.id);
      const sal = mgPick(P('salad'), used, day + 2); if(sal) used.add(sal.id);
      const items = [];
      if(main){
        const g = Math.max(120, Math.min(320, Math.round((T.p * 0.9) / ((main.p || 1) / 100) / 10) * 10));
        items.push({f:main.id, g});
      }
      if(carb) items.push({f:carb.id, g:200});
      if(sal) items.push({f:sal.id, g:150, fx:1});
      mgFill(items, carb, T.k, used);
      const ci = items.find(x => carb && x.f === carb.id);
      if(ci) ci.g = Math.min(400, ci.g);
      mgTrim(items, T.k);
      add(slots[i].name || 'غدا', times[i], items);
      continue;
    }
    if(i === 2 || (n === 2 && i === 1)){
      /* dinner: light, and never the same main as lunch — dairy, tuna, fish or a lentil soup */
      const fam = MGMAIN[day % MGMAIN.length][0];
      const dai = mgPick(P('dDai'), used, day + 1);
      const fsh = mgPick(fam === 'fish' ? P('dTun') : P('dTun').concat(P('dFsh')), used, day);
      const soup = (fam === 'fish' || !fsh) ? mgPick(P('dSoup'), used, day + 2) : null;
      const veg = mgPick(P('dVeg'), used, day + 3);
      const carb = mgPick(P('dCarb'), used, day);
      [dai, fsh, soup, veg, carb].forEach(f => { if(f) used.add(f.id); });
      const items = [];
      if(dai) items.push({f:dai.id, g: dai.k > 200 ? 120 : 250});
      if(fsh){
        const g = Math.max(100, Math.min(200, Math.round((T.p * 0.35) / ((fsh.p || 1) / 100) / 10) * 10));
        items.push({f:fsh.id, g});
      }
      if(soup) items.push({f:soup.id, g:300});
      if(veg) items.push({f:veg.id, g:150, fx:1});
      if(carb) items.push({f:carb.id, g:120});
      mgFill(items, carb, T.k, used);
      mgTrim(items, T.k);
      add(slots[i].name || 'عشا', times[i], items);
      continue;
    }
    /* any extra slot: a snack of fruit + dairy, still nothing that is already on the day */
    const fr = mgPick(P('fruit'), used, day + i); if(fr) used.add(fr.id);
    const dy = mgPick(P('dDai'), used, day + i + 1); if(dy) used.add(dy.id);
    const items = [];
    if(fr) items.push({f:fr.id, g:150});
    if(dy) items.push({f:dy.id, g:150});
    add(slots[i].name || 'سناك', times[i], items);
  }
  return out;
}
function genMeals(plan, ik){ return mgDay(plan, ik, 0); }
async function genFor(clientId, intake){
  if(!intake) return {ok:false, msg:'مفيش بيانات بداية'};
  const progs = genProgram(intake);
  if(!progs.length) return {ok:false, msg:'مفيش تمارين مناسبة'};
  const nutrition = genNutrition(intake);
  if(nutrition) nutrition.meal_plan = genMeals(nutrition, intake);
  const stamp = new Date().toISOString();
  // plans is the coach's store (the client reads it first); client_program is the client's own store.
  // A coach may write plans but not another client's client_program, and a client the other way round.
  const cur = (CO.plans[clientId] && CO.plans[clientId].data) || {};
  /* a target the coach set by hand wins over the generated one */
  const keepN = (cur.nutrition && cur.nutrition.manual) ? cur.nutrition : nutrition;
  const keepMeals = genMeals(keepN, intake);
  const merged = Object.assign({}, cur, {progs, nutrition:keepN, meals:(keepMeals.length ? keepMeals : (cur.meals || [])), generated_at:stamp, source:'intake'});
  const p2 = await api('/rest/v1/plans?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=representation'}, b:{client_id:clientId, data:merged}});
  if(p2.ok && p2.j && p2.j[0]) CO.plans[clientId] = p2.j[0];
  const r = await api('/rest/v1/client_program?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return:minimal'}, b:{client_id:clientId, data:{progs, nutrition, generated_at:stamp, source:'intake'}}});
  if(p2.ok || r.ok) return {ok:true, progs, nutrition};
  return {ok:false, msg:'الحفظ فشل (' + ((p2.s || '') + '/' + (r.s || '')) + ')'};
}
async function genAndSave(){
  if(!D.intake) return;
  const progs = genProgram(D.intake);
  if(!progs.length) return;
  const r = await api('/rest/v1/client_program?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:{client_id:D.me.id, data:{progs, generated_at:new Date().toISOString(), source:'intake'}}});
  if(r.ok){ D.progs = progs; D.autoProg = true; }
}

/* ---------- packages ---------- */
const APP_INC = ['التمارين بالصور والتصحيح','تسجيل الأوزان والعدّات','متابعة المدرب'];
const PACKS = [
  {k:'training', n:'تمرين + متابعة', s:'برنامج تدريبي ومتابعة مستمرة', p:'1000', f:['برنامج تدريبي مناسب لهدفك','متابعة الأداء والالتزام']},
  {k:'nutrition', n:'تغذية + متابعة', s:'خطة غذائية ومتابعة مستمرة', p:'1000', f:['خطة تغذية مناسبة لهدفك','متابعة الالتزام والتعديلات']},
  {k:'full', n:'تمرين + تغذية + متابعة', s:'الخطة الشاملة لتدريبك وتغذيتك', p:'1500', f:['برنامج تدريبي شهري','خطة أكل محسوبة','متابعة يومية وتقرير أسبوعي'], best:1},
  {k:'vip', n:'VIP', s:'محدودة لـ10 عملاء — متابعة مباشرة مع الكابتن', p:'2000', f:['كل مميزات الباقة الشاملة','متابعة مباشرة مع الكابتن','أولوية في الرد','خطة تتغير حسب تقدمك'], vip:1}
];
function steps(){
  const st=[['اختيار الباقة',1],['إرسال الطلب',1],['مراجعة الكابتن',0],['تأكيد الدفع',0],['تفعيل الاشتراك',0]];
  return `<div class="card tight"><div class="h2" style="font-size:14px"><span class="ico">${IC.prog}</span>خطوات الاشتراك</div>
    <div class="steps">${st.map(([t,done],i)=>`<div class="stp ${done?'done':''}"><div class="dot">${done?'✓':i+1}</div><div class="lbl">${t}</div></div>`).join('<div class="sline"></div>')}</div></div>`;
}
function screenPacks(){
  if(PK.pick) return screenCheckout();
  const sb = D.sub;
  const banner = PK.done ? `<div class="card" style="border-color:rgba(61,220,132,.45)"><div class="h2"><span class="ico">✅</span>طلبك وصل</div><div class="muted" style="margin-top:4px">${esc(PK.done)}</div></div>`
    : (sb && sb.status === 'pending_review' ? `<div class="card" style="border-color:rgba(255,138,31,.45)"><div class="h2"><span class="ico">⏳</span>طلبك قيد مراجعة الكابتن</div><div class="muted" style="margin-top:4px">${esc(sb.plan_name || '')}${sb.price_egp ? ' · ' + esc(sb.price_egp) + ' ج' : ''} · الكابتن بيراجع إثبات الدفع ويفعّل باقتك</div></div>`
    : (sb && sb.status === 'rejected' ? `<div class="card" style="border-color:#5b3a3a"><div class="h2"><span class="ico">✕</span>طلبك اترفض</div><div class="muted" style="margin-top:4px">${esc(sb.review_note || 'كلّم الكابتن عشان تعرف السبب')}</div></div>` : ''));
  return `<div class="body">
    ${banner}
    <div class="card" style="padding:14px 16px"><div class="row"><div style="flex:1">
      <div style="font-size:18px;font-weight:600">اختار رحلتك</div><div class="muted">ابدأ التغيير مع NRV</div></div><div style="font-size:30px">💪</div></div></div>
    <div class="prow">${PACKS.map(p=>`<div class="pcard ${p.best?'best':''} ${p.vip?'vip':''}">
      ${p.best?'<div class="ptag">⭐ الأكثر طلبًا</div>':''}${p.vip?'<div class="ptag vip">👑 VIP</div>':''}
      <div class="pname">${p.n}</div><div class="psub">${p.s}</div>
      <div class="pprice"><b>${p.p}</b><span>ج / شهر</span></div>
      <div class="papp"><div class="papph">📱 تطبيق NRV داخل الباقة</div>${APP_INC.map(a=>`<div class="pf">✓ ${a}</div>`).join('')}</div>
      <div class="pfeat">${p.f.map(f=>`<div class="pf">✓ ${f}</div>`).join('')}</div>
      <button class="pbtn2" data-pk="${p.k}">اشترك الآن</button></div>`).join('')}</div>
    <div class="card" style="border-color:rgba(61,220,132,.4)"><div class="h2" style="font-size:14px"><span class="ico">🛡️</span>ضمان الخدمة</div><div class="muted" style="margin-top:4px">لو مردتش عليك في ٢٤ ساعة أو خطتك اتأخرت، الشهر اللي بعده مجاني.</div></div>
    ${steps()}
    <div class="empty">الأسعار النهائية المتفق عليها · الدفع تحويل على إنستا باي أو فودافون كاش ثم موافقة الكابتن</div>
  </div>`;
}


/* ---------- exercise library (content) ---------- */
const BM = {'صدر':'bm-chest','ظهر':'bm-back','أكتاف':'bm-shoulders','باي':'bm-biceps','تراي':'bm-triceps','أرجل':'bm-legs','بطن':'bm-abs'};
const GROUPS = ['صدر','ظهر','أكتاف','باي','تراي','أرجل','بطن','كارديو'];
const LVL = {beg:'مبتدئ', mid:'متوسط', pro:'متقدم', adv:'متقدم جدًا'};
const LIB = {q:'', g:'', mode:'gym', n:40};
const libAll = () => (typeof EXP !== 'undefined' && Array.isArray(EXP)) ? EXP : [];
const isHome = e => !!(e && e._home && String(e._home).toLowerCase() !== 'none');
const mapOf = e => BM[e.group] ? `<img class="libmap" src="ex/${BM[e.group]}.webp" alt="">` : '';
const dots = lv => { const n = lv === 'beg' ? 1 : lv === 'mid' ? 2 : 3; return `<i class="dots">${[1,2,3].map(i=>`<s class="${i<=n?'f':''}"></s>`).join('')}</i>`; };
function libList(){
  const q = LIB.q.trim().toLowerCase();
  return libAll().filter(e => {
    if(LIB.mode === 'home' && !isHome(e)) return false;
    if(LIB.g && e.group !== LIB.g) return false;
    if(q && !((e.ar||'').toLowerCase().includes(q) || (e.en||'').toLowerCase().includes(q))) return false;
    return true;
  });
}
function libCard(e, pick){
  const inner = `<span class="libph">${e.img?assetImg((function(A){return A?(A.start||A.hold||A.end||A):null;})(assetEntry('ex',e.en)),{legacy:'ex/'+esc(e.img),alt:e.ar}):'<span style="display:grid;place-items:center;height:100%;font-size:28px">'+(e.group==='كارديو'?'🏃':'💪')+'</span>'}${mapOf(e)}</span>
      <b>${esc(e.ar)}</b><small>${esc(e.en)}</small>
      ${e.img?'':'<span class="nopic">بدون صورة</span>'}
      <span class="libmeta">${dots(e.level)}<em>${esc(LVL[e.level]||'')}</em></span>`;
  const q = esc(((e.ar||'')+' '+(e.en||'')).toLowerCase());
  return pick
    ? `<button class="libcard" data-pick="${esc(e.en)}" data-q="${q}">${inner}</button>`
    : `<a class="libcard" href="#/ex/${encodeURIComponent(e.en)}" data-q="${q}">${inner}</a>`;
}
function libChips(){
  return `<div class="gchips">${GROUPS.map(g=>`<button class="gchip${LIB.g===g?' on':''}" data-g="${esc(g)}">${assetEntry('muscle',MUSCLE_KEY[g])?assetImg(assetEntry('muscle',MUSCLE_KEY[g]),{alt:g,sizes:'64px'}):'<span style="font-size:20px">🏃</span>'}<span>${esc(g)}</span></button>`).join('')}</div>
    <div class="lbtog"><button class="${LIB.mode==='gym'?'on':''}" data-mode="gym">🏋️ جيم</button><button class="${LIB.mode==='home'?'on':''}" data-mode="home">🏠 بيت</button></div>`;
}
function screenCoachLib(){
  const list = libList(), picking = !!CO.pick;
  const back = picking
    ? `<button class="pill" data-cancelpick="1">→ رجوع للبرنامج</button>`
    : `<a class="pill" href="#/home" style="text-decoration:none">→ لوحة التحكم</a>`;
  return `<div class="body ex-ui ex-ui-coach-library">
    <div class="ex-ui-heading"><span>COACH EXERCISE LIBRARY</span><h2>مكتبة التمارين</h2><p>اختار التمرين لإضافته إلى برنامج العميل أو مراجعة شرحه.</p></div>
    <div class="card tight"><div class="between">${back}<div style="font-weight:600">مكتبة التمارين</div></div>
      <div class="muted" style="font-size:11px;margin-top:6px">${picking?'اختار تمرين عشان ينزل في يوم العميل':'اضغط على أي تمرين تشوف صورته وخطواته'} · <span id="libcount">${list.length}</span> تمرين</div></div>
    <div class="card tight"><input id="lq" class="srch" value="${esc(LIB.q)}" placeholder="ابحث عن تمرين أو عضلة.."></div>
    ${libChips()}
    <div class="libgrid">${list.slice(0,LIB.n).map(e=>libCard(e,picking)).join('') || `<div class="empty" style="grid-column:1/-1">مفيش نتائج للبحث ده</div>`}</div>
    ${list.length > LIB.n ? `<button class="cta" data-libmore="1" style="margin-top:10px">شوف ${Math.min(40, list.length-LIB.n)} كمان من ${list.length - LIB.n}</button>` : ''}
    <div class="empty" style="font-size:10px">صور التمارين من Everkinetic (CC BY-SA 4.0) وبعضها من الكابتن</div>
  </div>`;
}
function screenLib(){
  const list = libList();
  return `<div class="body ex-ui ex-ui-library">
    <div class="ex-ui-heading"><span>EXERCISE LIBRARY</span><h2>مكتبة التمارين</h2><p>اختار العضلة، وحدد مكان التمرين، وافتح أي تمرين للتفاصيل.</p></div>
    <div class="card tight"><div class="between"><a class="pill" href="#/train" style="text-decoration:none">→ برنامجي</a><div style="font-weight:600">مكتبة التمارين</div></div>
      <div class="muted" style="font-size:11px;margin-top:6px">اختر العضلة أو التمرين اللي تريده · <span id="libcount">${list.length}</span> تمرين</div></div>
    <div class="card tight"><input id="lq" class="srch" value="${esc(LIB.q)}" placeholder="ابحث عن تمرين أو عضلة.."></div>
    <div class="gchips">${GROUPS.map(g=>`<button class="gchip${LIB.g===g?' on':''}" data-g="${esc(g)}">${assetEntry('muscle',MUSCLE_KEY[g])?assetImg(assetEntry('muscle',MUSCLE_KEY[g]),{alt:g,sizes:'64px'}):'<span style="font-size:20px">🏃</span>'}<span>${esc(g)}</span></button>`).join('')}</div>
    <div class="lbtog"><button class="${LIB.mode==='gym'?'on':''}" data-mode="gym">🏋️ جيم</button><button class="${LIB.mode==='home'?'on':''}" data-mode="home">🏠 بيت</button></div>
    <div class="libgrid">${list.slice(0,LIB.n).map(e=>libCard(e,false)).join('') || `<div class="empty" style="grid-column:1/-1">مفيش نتائج للبحث ده</div>`}</div>
    ${list.length > LIB.n ? `<button class="cta" data-libmore="1" style="margin-top:10px">شوف ${Math.min(40, list.length-LIB.n)} كمان من ${list.length - LIB.n}</button>` : ''}
    <div class="empty" style="font-size:10px">صور التمارين من Everkinetic (CC BY-SA 4.0) وبعضها من الكابتن</div>
  </div>`;
}
function screenEx(){
  const en = decodeURIComponent(state.arg || '');
  const e = libAll().find(x => x.en === en);
  if(!e) return `<div class="body ex-ui ex-ui-detail"><div class="ex-ui-heading"><span>EXERCISE GUIDE</span><h2>شرح التمرين</h2><p>التمرين المطلوب مش موجود في المكتبة.</p></div><div class="card"><div class="muted">التمرين مش موجود.</div></div><a class="cta" href="#/lib" style="text-decoration:none">رجوع للمكتبة</a></div>`;
  const steps = String(e.cue || '').split(/\.\s*/).map(x=>x.trim()).filter(Boolean);
  return `<div class="body ex-ui ex-ui-detail">
    <div class="ex-ui-heading"><span>EXERCISE GUIDE</span><h2>شرح التمرين</h2><p>شوف الوضع الصحيح وخطوات الأداء قبل ما تبدأ.</p></div>
    <div class="card tight"><div class="between"><a class="pill" href="#/lib" style="text-decoration:none">→ المكتبة</a><div style="font-weight:600">${esc(e.group)}</div></div></div>
    ${(()=>{const A=assetEntry('ex',e.en);
      if(A && A.hold) return `<div class="exhero exhold"><span class="tag">ثابت</span><img src="${ASSET_BASE+(A.hold.m||A.hold.s)}" srcset="${assetSrcset(A.hold)}" sizes="(max-width:520px) 92vw, 420px" alt="وضع ثابت" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${ASSET_PH}'">${mapOf(e)}</div>`;
      if(A && A.start && A.end) return `<div class="exhero2"><figure><img src="${ASSET_BASE+(A.start.m||A.start.s)}" srcset="${assetSrcset(A.start)}" sizes="(max-width:520px) 46vw, 200px" alt="بداية" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${ASSET_PH}'"><figcaption>بداية</figcaption></figure><figure><img src="${ASSET_BASE+(A.end.m||A.end.s)}" srcset="${assetSrcset(A.end)}" sizes="(max-width:520px) 46vw, 200px" alt="نهاية" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${ASSET_PH}'"><figcaption>نهاية</figcaption></figure></div>`;
      return `<div class="exhero">${e.img?assetImg(A,{legacy:'ex/'+esc(e.img),alt:e.ar,sizes:'(max-width:520px) 92vw, 420px'}):'<span style="display:grid;place-items:center;height:100%;font-size:48px">'+(e.group==='كارديو'?'🏃':'💪')+'</span>'}${mapOf(e)}</div>`;})()}
    <div class="card"><div class="exnm">${esc(e.ar)}</div><div class="exen">${esc(e.en)}</div>
      <div class="exrow"><span class="pill on">${esc(e.group)}</span><span class="muted" style="font-size:12px">${esc(e.muscle || '')}</span></div>
      <div class="exstats"><div><b>${esc(LVL[e.level]||'—')}</b><span>المستوى</span></div><div><b>${esc(e.eq||'—')}</b><span>الأدوات</span></div><div><b>${isHome(e)?'بيت':'جيم'}</b><span>المكان</span></div></div>
    </div>
    ${steps.length?`<div class="card"><div class="h2"><span class="ico">📋</span>خطوات الأداء</div><ol class="steps">${steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`:''}
    <div class="card"><div class="h2"><span class="ico">🎯</span>العضلات المستهدفة</div><div class="mus">${assetEntry('muscle',MUSCLE_KEY[e.group])?assetImg(assetEntry('muscle',MUSCLE_KEY[e.group]),{alt:e.group,sizes:'120px'}):(BM[e.group]?`<img src="ex/${BM[e.group]}.webp" alt="">`:'')}<div class="muted" style="font-size:12px">${esc(e.muscle || e.group)}</div></div></div>
    ${e.breath?`<div class="card"><div class="h2"><span class="ico">🫁</span>التنفس</div><div class="exrow"><span class="muted" style="font-size:12px">${esc(e.breath)}</span></div></div>`:''}
    ${(e.mistakes && D.me && isStaff(D.me.role))?`<div class="card coachonly"><div class="h2"><span class="ico">⚠️</span>أخطاء شائعة <em class="coachtag">للكوتش بس</em></div><div class="exrow"><span class="muted" style="font-size:12px">${esc(e.mistakes)}</span></div></div>`:''}
    ${(Array.isArray(e.alt)&&e.alt.length)?`<div class="card"><div class="h2"><span class="ico">🔁</span>بدائل التمرين</div><div class="altrow">${e.alt.map(a=>`<a class="altchip" href="#/ex/${encodeURIComponent(a.en||a)}">${esc(a.ar||a)}</a>`).join('')}</div></div>`:''}
    <div class="attrib">صور التمارين: Open Exercise Illustrations — CC0 1.0<br>خريطة العضلات: muscle-graph (MIT) و react-muscle-highlighter (MIT) — github.com/lilbuda/muscle-graph</div>
    ${(D.me && isStaff(D.me.role)) ? `<a class="cta" href="#/lib" style="text-decoration:none">رجوع للمكتبة <span class="ico">${IC.train}</span></a>` : `<a class="cta" href="#/train" style="text-decoration:none">روح لبرنامجي <span class="ico">${IC.train}</span></a>`}
  </div>`;
}

/* محتوى الكوتش بس (أخطاء شائعة/تنفس) — بييجي من /api/coach-ex اللي بيتحقق من الدور على السيرفر.
   مش موجود في أي ملف عام، فالعميل مش بيقدر يوصله حتى لو نزّل ملفات الموقع. */
const COACH_EX = {ready:false, data:{}};
function loadCoachEx(){
  if(COACH_EX.ready) return Promise.resolve(COACH_EX);
  if(!(D.me && isStaff(D.me.role)) || typeof SB === 'undefined' || !SB.sess) return Promise.resolve(COACH_EX);
  return fetch('/api/coach-ex', {method:'POST', headers:{'Authorization':'Bearer ' + SB.sess.access_token}})
    .then(r => r.ok ? r.json() : null)
    .then(j => {
      if(j && j.ok && j.data) COACH_EX.data = j.data;
      COACH_EX.ready = true;
      libAll().forEach(e => { const d = COACH_EX.data[e.en]; if(d){ if(d.mistakes) e.mistakes = d.mistakes; if(d.breath) e.breath = d.breath; } });
      return COACH_EX;
    })
    .catch(() => { COACH_EX.ready = true; return COACH_EX; });
}
const MUSCLE_KEY = {'صدر':'chest','ظهر':'back','أكتاف':'shoulders','باي':'biceps','تراي':'triceps','أرجل':'legs','بطن':'core','كارديو':'cardio'};
function fCalc(id, v){
  const f = (typeof FOOD_BY!=='undefined' && FOOD_BY[id]) ? FOOD_BY[id] : null;
  const out = document.getElementById('fo-'+id);
  if(!f || !out) return;
  const g = parseFloat(String(v).replace(',', '.'));
  if(!isFinite(g) || g <= 0){ out.textContent = '—'; return; }
  const k = g/100;
  out.textContent = Math.round(f.k*k) + ' سعرة · ' + (f.p*k).toFixed(1) + ' بروتين · ' + (f.c*k).toFixed(1) + ' كارب · ' + (f.f*k).toFixed(1) + ' دهون';
}
function screenCredits(){
  const att = [];
  Object.keys(ASSETS.food||{}).forEach(k => { const v = ASSETS.food[k]; if(v && v.attribution_required) att.push({id:k, ar:v.ar||k, en:v.en||'', credit:v.credit||'', license:v.license||'', url:v.source_url||''}); });
  return `<div class="body">
    <div class="card tight"><div class="between"><a class="pill" href="#/acc" style="text-decoration:none">→ رجوع</a><div style="font-weight:600">مصادر الصور</div></div></div>
    <div class="card"><div class="h2"><span class="ico">🖼️</span>صور الأكل</div>
      <div class="muted" style="font-size:11px;line-height:1.9">أغلب الصور من Pexels بترخيص Pexels License. الصور اللي تحت من ويكيميديا كومنز ومحتاجة إسناد:</div>
      ${att.length ? att.map(a=>`<div class="exrow" style="align-items:flex-start"><div style="flex:1"><div style="font-weight:600">${esc(a.ar)}</div><div class="muted" style="font-size:11px">${esc(a.en)}</div><div class="muted" style="font-size:11px">${esc(a.credit)} · ${esc(a.license)}</div>${a.url?`<a class="muted" style="font-size:10px" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.url)}</a>`:''}</div></div>`).join('') : '<div class="empty">مفيش صور محتاجة إسناد</div>'}
    </div>
    <div class="card"><div class="h2"><span class="ico">💪</span>صور التمارين</div>
      <div class="muted" style="font-size:11px;line-height:1.9">Open Exercise Illustrations — CC0 1.0<br>خريطة العضلات: muscle-graph (MIT) و react-muscle-highlighter (MIT) — github.com/lilbuda/muscle-graph</div>
    </div>
  </div>`;
}
const SCREENS = {
  'account-profile':['البيانات الشخصية', IC.acc, screenAccountProfile],
  'account-notifications':['الإشعارات', '🔔', screenAccountNotifications],
  'account-contact':['التواصل مع الكابتن', '💬', screenAccountContact],
  'account-policy':['سياسة الاستخدام', '🛡️', screenAccountPolicy],
  credits:['مصادر الصور', '🖼️', screenCredits],
  home:['الرئيسية', IC.home, screenHome], food:['التغذية', IC.food, screenFood],
  train:['التمارين', IC.train, screenTrain], prog:['تقدمي', IC.prog, screenProg],
  acc:['حسابي', IC.acc, screenAcc], packs:['الباقات', IC.prog, screenPacks],
  lib:['مكتبة التمارين', IC.train, screenLib], ex:['التمرين', IC.train, screenEx],
  start:['بياناتك', IC.acc, screenStart]
};

function screenCoachFoodLib(){
  const q = (CO.fq || '').trim().toLowerCase();
  const grpOf = f => f.grp || (f.out ? 'out' : 'home');
  const list = FOODS.filter(f => (!CO.fout || grpOf(f) === CO.fout)
    && (!q || (f.ar||'').toLowerCase().includes(q) || (f.en||'').toLowerCase().includes(q)));
  const picking = !!CO.fpick;
  const back = picking ? `<button class="pill" data-cancelfpick="1">→ رجوع للبرنامج</button>` : `<a class="pill" href="#/home" style="text-decoration:none">→ لوحة التحكم</a>`;
  return `<div class="body">
    <div class="card tight"><div class="between">${back}<div style="font-weight:600">مكتبة الأكل</div></div>
      <div class="muted" style="font-size:11px;margin-top:6px">${picking?'اختار صنف واكتب الجرام عشان ينزل في وجبة العميل':'السعرات لكل 100 جرام صافي'} · <span id="fcount">${list.length}</span> صنف</div></div>
    <div class="card tight">
      <div class="gchips" style="margin:0 0 8px">
        <button class="gchip${!CO.fout?' on':''}" data-fout="0">الكل</button>
        <button class="gchip${CO.fout==='home'?' on':''}" data-fout="home">🏠 أكل البيت</button>
        <button class="gchip${CO.fout==='out'?' on':''}" data-fout="out">🍔 أكل برّه</button>
        <button class="gchip${CO.fout==='snack'?' on':''}" data-fout="snack">🛒 سوبر ماركت</button>
        <button class="gchip${CO.fout==='cafe'?' on':''}" data-fout="cafe">☕ كافيه</button>
      </div>
      <input id="fq" class="srch" value="${esc(CO.fq||'')}" placeholder="ابحث عن صنف.. (فول، رز، فراخ)"></div>
    <div class="flist big">${list.slice(0,(CO.fn||40)).map(f=>{
      const pr = priceOf(f.id), ed = CO.fprice === f.id;
      return `<div class="fitem" data-n="${esc(((f.ar||"")+" "+(f.en||"")).toLowerCase())}">
        <button class="frow" data-fpick="${esc(f.id)}">${assetEntry('food',f.id)?`<span class="fthumb">${assetImg(assetEntry('food',f.id),{alt:f.ar,sizes:'48px'})}</span>`:''}<span class="fn">${(f.grp||(f.out?'out':'home'))!=='home'?`<span class="pill" style="font-size:9px;padding:1px 6px;margin-inline-end:4px">${{out:'برّه',snack:'سناك',cafe:'كافيه'}[f.grp||'out']||''}</span>`:''}${esc(f.ar)}<em>${esc(f.en)}</em></span><span class="fk">${f.k} سعرة<em>لكل 100جم</em>${f.u?`<em>${esc(f.u)} ≈ ${f.g} جم</em>`:''}</span></button>
                <div class="fmac">بروتين ${f.p} · كارب ${f.c} · دهون ${f.f} <em>لكل 100 جم</em></div>
        <div class="fcalc"><input class="srch" inputmode="decimal" placeholder="اكتب الجرام" oninput="fCalc('${esc(f.id)}',this.value)"><div class="fcout" id="fo-${esc(f.id)}">—</div></div>
        <div class="fprow"><button class="pchip" data-fprice="${esc(f.id)}">${pr!=null ? esc(priceLabel(f.id,pr)) : 'بدون سعر — حدّده'}</button></div>
        ${ed ? `<div class="eform" style="margin:0 10px 8px"><input id="fp-v" class="srch" inputmode="decimal" placeholder="سعر 100 جرام بالجنيه" value="${pr!=null?esc(pr):''}">
          <div class="rvbtns"><button class="okb" data-fpsave="${esc(f.id)}">حفظ السعر</button>${pr!=null?`<button class="nob" data-fpclear="${esc(f.id)}">مسح</button>`:''}<button class="nob" data-fpcancel="1">إلغاء</button></div></div>` : ''}
      </div>`;
    }).join('') || '<div class="empty">مفيش نتائج للبحث ده</div>'}</div>
    ${list.length > (CO.fn||40) ? `<button class="cta" data-fmore="1" style="margin-top:8px">شوف ${Math.min(40, list.length-(CO.fn||40))} كمان من ${list.length - (CO.fn||40)}</button>` : ''}
    <div class="empty" style="font-size:10px">القيم لكل 100 جرام صافي من USDA FoodData Central · السعر اللي بتعدّله بيتحفظ على الجهاز اللي بتشتغل عليه، بتاريخ يوم التعديل</div>
  </div>`;
}

/* ---------- targets, cost and day builder ---------- */
const FOOD_EGP_DATE = '2026-12-08';
const FOOD_EGP = { rice_ck: 1.4 };            // EGP per 100g, estimates the coach can edit
const FOOD_HOME = { egg_raw:1, egg_bl:1, fava:1, cott:1, milk:1, bread:1, pita:1, rice_raw:1, rice_ck:1, chk_raw:1, chk_ck:1, lent:1, cuc:1, tom:1, onion:1, pep:1, pot:1, oil:1 };
const ACTS = [[1.2,'قاعدي'],[1.375,'خفيف'],[1.55,'متوسط'],[1.725,'عالي'],[1.9,'عالي جدًا']];
const fK = (f,g) => f.k * g / 100, fP = (f,g) => (f.p||0) * g / 100, fC = (f,g) => (f.c||0) * g / 100, fF = (f,g) => (f.f||0) * g / 100;
const todayISO = () => ymd(new Date());
function egpGet(){ try{ return JSON.parse(localStorage.getItem('nrv_egp') || '{}') || {}; }catch(e){ return {}; } }
function egpSet(o){ try{ localStorage.setItem('nrv_egp', JSON.stringify(o)); }catch(e){} }
function priceOf(id){ const o = egpGet(); const r = o[id]; if(r && typeof r.p === 'number') return r.p; return FOOD_EGP[id] != null ? FOOD_EGP[id] : null; }
function priceDate(id){ const o = egpGet(); const r = o[id]; if(r && r.d) return r.d; return FOOD_EGP_DATE; }
function priceSrc(id){ const o = egpGet(); const r = o[id]; if(r && typeof r.p === 'number') return 'own'; return FOOD_EGP[id] != null ? 'est' : null; }
const AR_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arDate(iso){ const p=String(iso||'').split('-').map(Number); if(p.length<3||!p[0]) return ''; return p[2]+' '+AR_MONTHS[p[1]-1]+' '+p[0]; }
function priceLabel(id,pr){ const who = priceSrc(id)==='own' ? 'سعرك' : 'تقديري'; return who+': '+pr+' ج لكل 100 جم — '+arDate(priceDate(id)); }
const fCost = (f,g) => (priceOf(f.id) || 0) * g / 100;
const hasPrice = f => priceOf(f.id) != null;
const isHomeFood = f => !!FOOD_HOME[f.id];
const isStaff = r => r === 'coach' || r === 'admin' || r === 'owner' || r === 'assistant';
/* who may do the destructive things: only a full admin. Assistants follow up and edit, nothing else. */
const isAdmin = r => r === 'admin' || r === 'owner';

function calcTargets(t){
  const w = +t.w || 0, h = +t.h || 0, age = +t.age || 0, sex = t.sex === 'f' ? 'f' : 'm';
  const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161);
  const act = +t.act || 1.55, delta = +t.delta || 0, pgkg = +t.pgkg || 1.8;
  const tdee = bmr * act;
  const kcal = Math.round(tdee * (1 + delta));
  const p = Math.round(pgkg * w);
  const f = Math.round(kcal * 0.25 / 9);
  const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return {w:w, h:h, age:age, sex:sex, act:act, delta:delta, pgkg:pgkg, bmr:Math.round(bmr), tdee:Math.round(tdee), kcal:kcal, p:p, c:c, f:f};
}
function targetLine(t){
  const sgn = t.delta < 0 ? '−' : '+';
  return `BMR (Mifflin-St Jeor) = 10×${t.w} + 6.25×${t.h} − 5×${t.age} ${t.sex === 'm' ? '+ 5' : '− 161'} = ${t.bmr} · TDEE = ${t.bmr} × ${t.act} = ${t.tdee} · الهدف = ${t.tdee} ${sgn} ${Math.abs(Math.round(t.delta * 100))}% = ${t.kcal} سعرة · بروتين ${t.pgkg} جم/كجم = ${t.p} جم · دهون 25% من السعرات = ${t.f} جم · كارب الباقي = ${t.c} جم`;
}
const MEALS_DEF = [
  {n:'فطار', r:0.30, prot:['egg_bl','fava','cott','gyog'], carb:['pita','bread','oats_ck'], fat:['tahini','oil'], veg:['cuc','tom']},
  {n:'غدا',  r:0.40, prot:['chk_ck','beef_ck','tuna','salmon'], carb:['rice_ck','pasta_ck','pot'], fat:['oil'], veg:['tom','cuc','broc']},
  {n:'عشا',  r:0.30, prot:['cott','gyog','tuna','egg_bl'], carb:['pita','pot','bread'], fat:['alm','tahini'], veg:['broc','spin','cuc']}
];
function foodOk(f, prefs){
  if(!f) return false;
  const bad = [].concat(prefs && prefs.dislikes || [], prefs && prefs.allergies || []);
  return bad.indexOf(f.id) < 0;
}
function pickFood(ids, prefs){
  const liked = (prefs && prefs.likes) || [];
  const avail = ids.map(id => FOOD_BY[id]).filter(f => foodOk(f, prefs));
  if(!avail.length) return null;
  const home = avail.filter(isHomeFood);
  const pool = home.length ? home : avail;
  const likedPool = pool.filter(f => liked.indexOf(f.id) >= 0);
  return (likedPool.length ? likedPool : pool)[0];
}
function solve3(A, b){
  const det = m => m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1]) - m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0]) + m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
  const D = det(A); if(Math.abs(D) < 1e-9) return null;
  const rep = (col, val) => A.map((r,i) => r.map((v,j) => j === col ? val[i] : v));
  return [det(rep(0,b))/D, det(rep(1,b))/D, det(rep(2,b))/D];
}
function solve2(a1,b1,a2,b2,c1,c2){
  const D = a1*b2 - a2*b1; if(Math.abs(D) < 1e-9) return null;
  return [(c1*b2 - c2*b1)/D, (a1*c2 - a2*c1)/D];
}
function pickFit(ids, prefs, macro, need, fatBudget){
  const liked = (prefs && prefs.likes) || [];
  const cand = ids.map(id => FOOD_BY[id]).filter(f => foodOk(f, prefs));
  const home = cand.filter(isHomeFood);
  const pool = home.length ? home : cand;
  const likedPool = pool.filter(f => liked.indexOf(f.id) >= 0);
  const list = likedPool.length ? likedPool : pool;
  for(const f of list){
    const per = macro === 'p' ? (f.p || 0) : (f.c || 0);
    if(per <= 0) continue;
    const g = need / per * 100;
    const fat = (f.f || 0) * g / 100;
    if(fat <= fatBudget && g <= 450) return f;
  }
  return list[0] || null;
}
function genDay(d){
  const t = d.targets;
  if(!t) return {err:'لازم تحسب الهدف الأول'};
  const prefs = d.prefs || {};
  const nm = ids => (ids || []).map(x => (FOOD_BY[x] && FOOD_BY[x].ar) || x).join(' ');
  const ik = {likes:nm(prefs.likes), dislikes:nm(prefs.dislikes), allergies:nm(prefs.allergies), family_plate:!!d.family_plate};
  const have = Array.isArray(d.meals) ? d.meals : [];
  const slots = MEALS_DEF.map((m, i) => ({name:(have[i] && have[i].n && (have[i].n.ar || have[i].n)) || m.n,
    time:(have[i] && have[i].time) || m.time || '', kcal:Math.round((t.kcal||0)*m.r), protein_g:Math.round((t.p||0)*m.r)}));
  const meals = mgDay({kcal:t.kcal, protein_g:t.p, carbs_g:t.c, fat_g:t.f, meals:slots}, ik, +(d.dayShift||0));
  if(!meals.length) return {err:'مش قادر أبني اليوم — راجع جرامات الهدف أو الحساسية'};
  const thin = !(prefs.likes||[]).length && !(prefs.dislikes||[]).length && !(prefs.allergies||[]).length;
  return {meals:meals, missing:[], note: thin ? 'بيانات أكل العميل ناقصة — اليوم مبني على أكل مصري عام. كمّل تفضيلاته عشان يبقى على مزاجه.' : (d.family_plate ? 'طبق البيت — نفس أكل الأسرة بكمية أكبر.' : '')};
}
function dayTotals(meals){
  let k=0,p=0,c=0,f=0,cost=0,unpriced=0;
  (meals||[]).forEach(m => (m.items||[]).forEach(it => {
    const fo = FOOD_BY[it.f]; if(!fo) return;
    k += fK(fo,it.g); p += fP(fo,it.g); c += fC(fo,it.g); f += fF(fo,it.g);
    if(hasPrice(fo)) cost += fCost(fo,it.g); else unpriced++;
  }));
  return {k:k, p:p, c:c, f:f, cost:cost, unpriced:unpriced};
}
function macroRow(label, actual, target, unit){
  const diff = actual - target;
  const sign = diff > 0 ? '+' : (diff < 0 ? '−' : '');
  const col = Math.abs(diff) <= (target * 0.05) ? '#9be3b0' : (Math.abs(diff) <= target * 0.12 ? 'var(--orange)' : '#ff9a9a');
  return `<div class="mrow"><span>${label}</span><b>${Math.round(actual)}</b><span class="muted">/ ${Math.round(target)} ${unit}</span><em style="color:${col}">${sign}${Math.abs(Math.round(diff))}</em></div>`;
}

/* ---------- coach side ---------- */
const CO = {clients:null, subs:[], chk:[], meas:[], plans:{}, proof:{}, ready:false, err:'', msg:'', q:'', busy:false, pick:null, pre:null, fpick:null, fsel:null, fq:'', fprice:null, ed:{ex:null, meal:null}, del:null, intakes:{}, genmsg:''};

async function loadCoach(){
  const from = daysBack(14)[0];
  const [pr, sb, ch, ms, pl, ik, fl] = await Promise.all([
    api('/rest/v1/profiles?select=*&order=created_at.desc&limit=500'),
    api('/rest/v1/subscriptions?select=*&order=created_at.desc&limit=200'),
    api('/rest/v1/daily_checkins?select=client_id,day,exercise,nutrition,water_l,note&day=gte.'+from+'&order=day.desc&limit=1000'),
    api('/rest/v1/measurements?select=client_id,day,weight_kg,waist_cm,chest_cm,arm_cm&order=day.desc&limit=300'),
    api('/rest/v1/plans?select=client_id,data&limit=200'),
    api('/rest/v1/client_intake?select=*&limit=500'),
    api('/rest/v1/food_logs?select=client_id,kcal,day&day=gte.'+TODAY()+'&limit=2000')
  ]);
  if(pr.ok && Array.isArray(pr.j)){
    /* a coach sees their own clients only; an admin sees every client */
    const meName = String(D.me.display_name || '').trim().toLowerCase();
  /* حساب الكابتن الشخصي (لو مسجل كعميل بنفس اسمه) مش بيظهر في قائمة العملاء ولا في العدادات */
  CO.clients = pr.j.filter(p => !isStaff(p.role) && p.id !== D.me.id &&
    !(meName && String(p.display_name || '').trim().toLowerCase() === meName) &&
    (isAdmin(D.me.role) || !p.coach_id || p.coach_id === D.me.id));
    CO.err = '';
  }
  else { CO.clients = CO.clients || []; CO.err = 'مش قادر أقرا قائمة العملاء (' + (pr.s || '') + ')'; }
  CO.subs = (sb.ok && sb.j) || [];
  CO.chk = (ch.ok && ch.j) || [];
  CO.meas = (ms.ok && ms.j) || [];
  CO.plans = {};
  if(pl.ok && Array.isArray(pl.j)) pl.j.forEach(r => { CO.plans[r.client_id] = r; });
  CO.intakes = {};
  if(ik.ok && Array.isArray(ik.j)) ik.j.forEach(r => { CO.intakes[r.client_id] = r; });
  CO.foodToday = {};
  if(fl && fl.ok && Array.isArray(fl.j)) fl.j.forEach(r => {
    const t = CO.foodToday[r.client_id] = CO.foodToday[r.client_id] || {kcal:0, n:0};
    t.kcal += (+r.kcal || 0); t.n++;
  });
  CO.ready = true;
}

const pendSubs = () => (CO.subs || []).filter(s => s.status === 'pending_review');
const subsOf = id => (CO.subs || []).filter(s => s.client_id === id);
const subOf = id => subsOf(id).find(s => s.status === 'active') || subsOf(id).find(s => s.status === 'pending_review') || subsOf(id)[0] || null;
const activeSub = id => subsOf(id).find(s => s.status === 'active') || null;
const endOf = s => (s && s.reviewed_at) ? new Date(new Date(s.reviewed_at).getTime() + (s.duration_days || 30) * 864e5) : null;
const chkOf = id => (CO.chk || []).filter(r => r.client_id === id);
const measOf = id => (CO.meas || []).filter(m => m.client_id === id);
function adherence(list){
  let sum = 0, cnt = 0;
  (list || []).forEach(r => { const v = dayVal(r); if(v !== null){ sum += v; cnt++; } });
  return cnt ? Math.round(sum / cnt) : null;
}
const DAYS_AR = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const clName = c => (c && (c.display_name || c.username)) || 'عميل';
const fmtD = d => d ? (d.getFullYear() + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + String(d.getDate()).padStart(2,'0')) : '';

function coachStats(){
  const total = (CO.clients || []).length;
  const adh = adherence(CO.chk);
  let expSoon = 0;
  (CO.clients || []).forEach(c => { const e = endOf(activeSub(c.id)); if(e){ const d = (e - Date.now()) / 864e5; if(d >= 0 && d <= 3) expSoon++; } });
  return {total, adh, pend: pendSubs().length, expSoon};
}
function weekPts(){
  const d7 = daysBack(7), by = {};
  (CO.chk || []).forEach(r => { if(d7.indexOf(r.day) >= 0){ (by[r.day] = by[r.day] || []).push(r); } });
  return d7.map(d => {
    const rows = by[d] || [];
    const lbl = DAYS_AR[new Date(d + 'T00:00:00').getDay()];
    if(!rows.length) return {lbl, t:null, f:null};
    let t = 0, f = 0;
    rows.forEach(r => {
      if(r.exercise === 'done' || r.exercise === 'rest') t++;
      const n = {yes:1, part:.5, no:0}[r.nutrition]; f += (n == null ? 0 : n);
    });
    return {lbl, t: Math.round(t / rows.length * 100), f: Math.round(f / rows.length * 100)};
  });
}
function coachChart(){
  const pts = weekPts(), W = 340, H = 168, padR = 10, padT = 10, padB = 26, padL = 32;
  const iw = W - padR - padL, ih = H - padT - padB;
  const X = i => padL + iw - (iw * i / (pts.length - 1 || 1));
  const Y = v => padT + ih - (ih * v / 100);
  const path = k => { let s = '', open = false; pts.forEach((p, i) => { if(p[k] == null){ open = false; return; } s += (open ? ' L' : ' M') + X(i).toFixed(1) + ' ' + Y(p[k]).toFixed(1); open = true; }); return s; };
  const grid = [0,25,50,75,100].map(v => `<line x1="${padL}" x2="${W-padR}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.07)"/><text x="2" y="${Y(v)+3.5}" fill="#93a0b8" font-size="9">${v}%</text>`).join('');
  const dots = k => pts.map((p, i) => p[k] == null ? '' : `<circle cx="${X(i).toFixed(1)}" cy="${Y(p[k]).toFixed(1)}" r="2.6" fill="${k === 't' ? '#ff8a1f' : '#8fa3c8'}"/>`).join('');
  const labels = pts.map((p, i) => `<text x="${X(i).toFixed(1)}" y="${H-8}" fill="#93a0b8" font-size="8.5" text-anchor="middle">${p.lbl}</text>`).join('');
  const none = pts.every(p => p.t == null && p.f == null);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${grid}
    <path d="${path('t')}" fill="none" stroke="#ff8a1f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots('t')}
    <path d="${path('f')}" fill="none" stroke="#8fa3c8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots('f')}
    ${labels}</svg>${none ? '<div class="empty" style="padding:2px 0">مفيش متابعة مسجلة آخر 7 أيام</div>' : ''}`;
}
function coachAlerts(){
  const out = [];
  pendSubs().slice(0, 3).forEach(s => {
    const c = (CO.clients || []).find(x => x.id === s.client_id);
    out.push({t: 'طلب اشتراك من ' + clName(c), s: (s.plan_name || '') + (s.price_egp ? ' · ' + s.price_egp + ' ج' : '')});
  });
  (CO.clients || []).forEach(c => {
    const a = activeSub(c.id), e = endOf(a);
    if(e){
      const d = Math.ceil((e - Date.now()) / 864e5);
      if(d >= 0 && d <= 3) out.push({t: 'اشتراك ' + clName(c) + ' بيخلص بعد ' + d + ' يوم', s: 'منتهي ' + fmtD(e)});
      if(d < 0) out.push({t: 'اشتراك ' + clName(c) + ' انتهى — الحساب مقفول', s: 'انتهى ' + fmtD(e)});
    }
    const last = chkOf(c.id)[0];
    if(a && last){
      const gap = Math.floor((Date.now() - new Date(last.day + 'T00:00:00').getTime()) / 864e5);
      if(gap >= 3) out.push({t: clName(c) + ' مش مسجل متابعة من ' + gap + ' أيام', s: 'آخر تسجيل ' + last.day});
    } else if(a && !last){
      out.push({t: clName(c) + ' لسه مفيش متابعة', s: 'محتاج متابعة'});
    }
  });
  return out.slice(0, 6);
}
function cstat(ic, val, lbl, sub){
  return `<div class="cstat"><div class="csi">${ic}</div><div><div class="csv">${val}</div><div class="csl">${lbl}</div>${sub ? `<div class="css">${sub}</div>` : ''}</div></div>`;
}
function coachHeader(){
  const raw = ((D.me && (D.me.display_name || D.me.username)) || '').trim();
  const titled = /^(كابتن|coach|captain)/i.test(raw);
  const greet = raw ? (titled ? 'مرحبا ' + raw : 'مرحبا كابتن ' + raw) : 'مرحبا كابتن';
  const n = pendSubs().length;
  return `<header class="ctop">
    <div class="cav">${esc(raw.slice(0,1) || 'ك')}</div>
    <div class="cinfo"><div class="cb">NRV <b>Coach</b></div><div class="cn">${esc(greet)}</div><div class="cs">مدرب النخبة الأول</div></div>
    <div class="bell">${IC.bell}${n ? `<i>${n}</i>` : ''}${accAvatar()}</div>
  </header>`;
}
const IC_USERS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c.9-3.4 3.4-5.2 6.5-5.2s5.6 1.8 6.5 5.2"/><path d="M16.5 5.2a3.4 3.4 0 0 1 0 6.6M18 14.6c2.1.5 3.4 2.2 3.9 5.4"/></svg>';
const CTABS = [
  {k:'home', t:'الرئيسية', ic:IC.home},
  {k:'clients', t:'العملاء', ic:IC_USERS},
  {k:'acc', t:'حسابي', ic:IC.acc}
];
function coachNav(){
  return `<nav class="nav">${CTABS.map(t => `<a href="#/${t.k}" class="${t.k === state.tab ? 'on' : ''}"><span class="ico">${t.ic}</span>${t.t}</a>`).join('')}</nav>`;
}

function screenCoachHome(){
  const st = coachStats(), pend = pendSubs(), alerts = coachAlerts();
  return `<div class="body cc-ui cc-home"><div class="cc-screenhead"><div class="cc-eyebrow">NRV COACH</div><div class="cc-title">لوحة الكابتن</div><div class="cc-subtitle">نظرة سريعة على العملاء والمتابعة والاشتراكات.</div></div>
    <div class="cstats">
      ${cstat('👥', st.total, 'إجمالي العملاء', '')}
      ${cstat('🎯', st.adh == null ? '—' : st.adh + '%', 'متوسط الالتزام', 'آخر أسبوعين')}
      ${cstat('🗂', st.pend, 'طلبات اشتراك جديدة', st.pend ? 'محتاجة مراجعة' : '')}
      ${cstat('👑', st.expSoon, 'اشتراكات قاربت الانتهاء', 'خلال 3 أيام')}
    </div>
    <a class="card tight lcentry" href="#/report" style="text-decoration:none"><span style="font-size:22px">📋</span><div class="ar"><div style="font-weight:600">التقرير اليومي</div><div class="muted" style="font-size:11px">كل العملاء في شاشة واحدة: تمرين، أكل، وزن، تأخير، اشتراك</div></div><span class="ico" style="color:var(--orange)">${IC.chev}</span></a>
    <a class="card tight lcentry" href="#/lib" style="text-decoration:none"><span style="font-size:22px">📚</span><div class="ar"><div style="font-weight:600">مكتبة التمارين</div><div class="muted" style="font-size:11px">${libAll().length} تمرين بالصور والخطوات — اختار تمرين وانزله في برنامج العميل</div></div><span class="ico" style="color:var(--orange)">${IC.chev}</span></a>
    <a class="card tight lcentry" href="#/foodlib" style="text-decoration:none"><span style="font-size:22px">🍽️</span><div class="ar"><div style="font-weight:600">مكتبة الأكل</div><div class="muted" style="font-size:11px">${FOODS.length} صنف بسعراته لكل 100 جرام — اختار واكتب الجرام</div></div><span class="ico" style="color:var(--orange)">${IC.chev}</span></a>
    <div class="card">
      <div class="h2"><span class="ico">${IC.prog}</span>الالتزام الأسبوعي</div>
      <div class="cleg"><span><i style="background:#ff8a1f"></i>تمرين</span><span><i style="background:#8fa3c8"></i>تغذية</span></div>
      ${coachChart()}
    </div>
    <div class="card">
      <div class="between"><div class="h2"><span class="ico">🗂</span>طلبات الاشتراك المعلقة</div><span class="muted">${pend.length}</span></div>
      ${pend.length ? pend.map(s => {
        const c = (CO.clients || []).find(x => x.id === s.client_id), nm = clName(c);
        return `<div class="crow"><div class="cav2">${esc(nm.slice(0,1))}</div>
          <div style="flex:1;min-width:0"><div class="cnm">${esc(nm)}</div>
          <div class="muted" style="font-size:11px">${esc(s.plan_name || '')}${s.price_egp ? ' · ' + esc(s.price_egp) + ' ج' : ''} · ${esc(String(s.created_at || '').slice(0,10))}</div></div>
          <button class="rbtn" data-review="${esc(s.id)}" data-cl="${esc(s.client_id)}">مراجعة</button></div>`;
      }).join('') : `<div class="empty" style="padding:16px 0">مفيش طلبات جديدة</div>`}
    </div>
    <div class="card">
      <div class="h2"><span class="ico">🔔</span>التنبيهات</div>
      ${alerts.length ? alerts.map(a => `<div class="arow"><span class="adot"></span><div style="flex:1"><div>${esc(a.t)}</div>${a.s ? `<div class="muted" style="font-size:11px">${esc(a.s)}</div>` : ''}</div></div>`).join('') : `<div class="empty" style="padding:16px 0">مفيش تنبيهات</div>`}
    </div>
    ${CO.err ? `<div class="card" style="border-color:#5b3a3a"><div class="muted">${esc(CO.err)}</div></div>` : ''}
  </div>`;
}

/* ---------- daily report: one row per client, the numbers the coach reads every morning ---------- */
function reportRow(c){
  const today = TODAY();
  const chk = (CO.chk || []).find(x => x.client_id === c.id && x.day === today) || null;
  const food = (CO.foodToday || {})[c.id] || {kcal:0, n:0};
  const pl = (CO.plans || {})[c.id];
  const target = (pl && pl.data && pl.data.nutrition && +pl.data.nutrition.kcal) || null;
  const ms = (CO.meas || []).filter(m => m.client_id === c.id && m.weight_kg).sort((a,b)=> a.day < b.day ? 1 : -1)[0] || null;
  const lastChk = (CO.chk || []).filter(x => x.client_id === c.id).sort((a,b)=> a.day < b.day ? 1 : -1)[0] || null;
  const gap = lastChk ? Math.floor((new Date(today + 'T00:00:00') - new Date(lastChk.day + 'T00:00:00')) / 864e5) : null;
  const a = activeSub(c.id), e = endOf(a);
  const left = e ? Math.ceil((e - Date.now()) / 864e5) : null;
  const ex = chk ? (chk.exercise === 'done' ? 'اتمرن' : chk.exercise === 'partial' ? 'جزئي' : chk.exercise === 'rest' ? 'راحة' : (chk.exercise === 'skipped' || chk.exercise === 'none') ? 'ما اتمرنش' : '—') : '—';
  const foodTxt = food.n ? (Math.round(food.kcal) + (target ? ' / ' + target : '')) : '—';
  const flags = [];
  if(gap === null) flags.push('لسه مابدأش');
  else if(gap >= 3) flags.push('متأخر');
  if(left !== null && left <= 3 && left >= 0) flags.push('الاشتراك بيخلص');
  if(left !== null && left < 0) flags.push('منتهي');
  if(!a && (CO.subs || []).some(x => x.client_id === c.id)) flags.push('مستني موافقة');
  const inb = (CO.meas || []).filter(m => m.client_id === c.id && m.inbody_path).sort((x,y)=> x.day < y.day ? 1 : -1)[0] || null;
  if(inb && !inb.weight_kg) flags.push('تقرير InBody ناقص');
  return {name: clName(c), ex:ex, food:foodTxt, weight: ms ? (ms.weight_kg + ' كجم · ' + ms.day) : '—',
    gap: gap === null ? 'مفيش متابعة' : (gap === 0 ? 'النهاردة' : 'من ' + gap + ' يوم'),
    sub: a ? ('نشط' + (left !== null ? ' · باقي ' + left + ' يوم' : '')) : ((CO.subs || []).some(x => x.client_id === c.id && x.status === 'pending_review') ? 'مستني موافقة' : 'مفيش اشتراك'),
    flags: flags};
}
function screenDailyReport(){
  const rows = (CO.clients || []).map(c => ({c:c, r:reportRow(c)}));
  const trained = rows.filter(x => x.r.ex === 'اتمرن' || x.r.ex === 'جزئي').length;
  const ate = rows.filter(x => x.r.food !== '—').length;
  const late = rows.filter(x => x.r.flags.indexOf('متأخر') >= 0).length;
  const notStarted = rows.filter(x => x.r.flags.indexOf('لسه مابدأش') >= 0).length;
  const inbMissing = rows.filter(x => x.r.flags.indexOf('تقرير InBody ناقص') >= 0).length;
  const pending = (CO.subs || []).filter(s => s.status === 'pending_review').length;
  const expired = rows.filter(x => x.r.flags.indexOf('منتهي') >= 0).length;
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const fresh = (CO.clients || []).filter(c => (c.created_at || '') >= weekAgo).length;
  return `<div class="body cc-ui cc-report"><div class="cc-screenhead"><div class="cc-eyebrow">NRV COACH</div><div class="cc-title">التقرير اليومي</div><div class="cc-subtitle">ملخص حالة العملاء ومتابعتهم خلال اليوم.</div></div>
    <div class="card"><div class="h2"><span class="ico">📋</span>التقرير اليومي — ${esc(TODAY())}</div>
      <div class="muted" style="font-size:11px;margin-top:4px">كل عميل: تمرين النهاردة، الأكل مقابل الهدف، آخر وزن، آخر متابعة، والاشتراك.</div>
      <div class="cstats" style="margin-top:10px">
        ${cstat('👥', rows.length, 'عملاء', '')}
        ${cstat('🏋️', trained, 'سجلوا تمرين', 'النهاردة')}
        ${cstat('🍽️', ate, 'سجلوا أكل', 'النهاردة')}
        ${cstat('⏰', late, 'متأخرين', '٣ أيام أو أكتر')}
      </div>
      <div class="cstats" style="margin-top:8px">
        ${cstat('🌱', notStarted, 'لسه مابدأوش', 'مفيش متابعة خالص')}
        ${cstat('📷', inbMissing, 'تقارير ناقصة', 'مرفوعة بأرقام ناقصة')}
        ${cstat('🗂', pending, 'طلبات اشتراك', 'مستنية موافقة')}
        ${cstat('🔒', expired, 'اشتراكات منتهية', 'حساب مقفول')}
        ${cstat('✨', fresh, 'عملاء جدد', 'آخر ٧ أيام')}
      </div>
    </div>
    <div class="card">
      ${rows.length ? rows.map(x => `<div class="crow" style="align-items:flex-start">
        <div class="cav2">${esc(x.r.name.slice(0,1))}</div>
        <div style="flex:1;min-width:0">
          <div class="cnm">${esc(x.r.name)} ${x.r.flags.map(f => `<span class="pill" style="font-size:9px;padding:1px 6px">${esc(f)}</span>`).join(' ')}</div>
          <div class="muted" style="font-size:11px">تمرين: ${esc(x.r.ex)} · أكل: ${esc(x.r.food)} · وزن: ${esc(x.r.weight)}</div>
          <div class="muted" style="font-size:11px">آخر متابعة: ${esc(x.r.gap)} · ${esc(x.r.sub)}</div>
        </div></div>`).join('') : `<div class="empty" style="padding:16px 0">مفيش عملاء لسه</div>`}
    </div>
  </div>`;
}

function screenClients(){
  const list = CO.clients || [];
  return `<div class="body cc-ui cc-clients"><div class="cc-screenhead"><div class="cc-eyebrow">NRV COACH</div><div class="cc-title">عملاؤك</div><div class="cc-subtitle">ابحث عن عميل وافتح ملفه لمتابعة تقدمه.</div></div>
    ${inviteCard()}
    <div class="card tight"><input id="cq" class="srch" value="${esc(CO.q || '')}" placeholder="ابحث بالاسم أو رقم الموبايل"></div>
    <div class="muted" style="padding:0 4px">${list.length} عميل</div>
    ${list.map(c => {
      const s = subOf(c.id), a = activeSub(c.id), ch = chkOf(c.id)[0], adh = adherence(chkOf(c.id));
      const st = a ? 'نشط' : (s && s.status === 'pending_review' ? 'طلب معلق' : (s && s.status === 'rejected' ? 'مرفوض' : 'بدون اشتراك'));
      const cls = a ? 'on' : (s && s.status === 'pending_review' ? 'pend' : 'off');
      const nm = clName(c);
      return `<a class="clirow" href="#/c/${esc(c.id)}" data-name="${esc((nm + ' ' + (c.username || '')).toLowerCase())}">
        <div class="cav2">${esc(nm.slice(0,1))}</div>
        <div style="flex:1;min-width:0"><div class="cnm">${esc(nm)}</div>
          <div class="muted" style="font-size:11px">${esc((s && s.plan_name) || 'بدون باقة')} · ${adh == null ? 'مفيش متابعة' : adh + '% التزام'}${ch ? ' · آخر متابعة ' + esc(ch.day.slice(5)) : ''}</div></div>
        <span class="sbadge ${cls}">${st}</span><span class="chev">${IC.chev}</span></a>`;
    }).join('') || `<div class="empty">مفيش عملاء لسه</div>`}
  </div>`;
}

function prefsCard(id){
  const d = (CO.plans[id] && CO.plans[id].data) || {};
  const pf = d.prefs || {};
  const names = arr => (arr || []).map(x => (FOOD_BY[x] ? FOOD_BY[x].ar : x)).join('، ');
  return `<div class="card">
    <div class="h2"><span class="ico">🍽️</span>أكل العميل</div>
    <div class="muted" style="font-size:11px;margin-bottom:8px">اللي بيحبه، اللي مش بياكله، والحساسية. اليوم المقترح بيتبني على ده.</div>
    <input id="pf-like" class="srch" placeholder="بيحبه: فراخ، رز، فول" value="${esc(names(pf.likes))}">
    <input id="pf-bad" class="srch" placeholder="مش بياكله: سمك، لبن" value="${esc(names(pf.dislikes))}" style="margin-top:8px">
    <input id="pf-all" class="srch" placeholder="حساسية: مكسرات، لاكتوز" value="${esc(names(pf.allergies))}" style="margin-top:8px">
    <label class="exrow" style="margin-top:8px;gap:8px"><input type="checkbox" id="pf-family"${d.family_plate ? ' checked' : ''} style="width:18px;height:18px"><span style="flex:1;font-size:12px">بياكل مع أسرته — نفس الأطباق بكمية أكبر</span></label>
    <button class="okb" data-saveprefs="${esc(id)}" style="margin-top:10px">حفظ التفضيلات</button>
    ${(!pf.likes && !pf.dislikes && !pf.allergies) ? `<div class="empty" style="font-size:10px;margin-top:6px">مفيش تفضيلات مسجلة — الاقتراح مش هيشتغل غير لما تتسجل</div>` : ''}
  </div>`;
}
async function purgeClientFiles(id){
  const tok = (typeof SB !== 'undefined' && SB.sess && SB.sess.access_token) || '';
  if(!tok || !id) return;
  for(const bucket of ['inbody','payments']){
    try{
      const list = await fetch(SB.url + '/storage/v1/object/list/' + bucket, {
        method:'POST',
        headers:{apikey:SB.key, Authorization:'Bearer ' + tok, 'Content-Type':'application/json'},
        body: JSON.stringify({prefix: id + '/', limit: 1000})
      }).then(r => r.json());
      const paths = (Array.isArray(list) ? list : []).filter(x => x && x.id).map(x => id + '/' + x.name);
      if(paths.length) await fetch(SB.url + '/storage/v1/object/' + bucket, {
        method:'DELETE',
        headers:{apikey:SB.key, Authorization:'Bearer ' + tok, 'Content-Type':'application/json'},
        body: JSON.stringify({prefixes: paths})
      });
    }catch(e){}
  }
}
async function delClient(id){
  /* never depend on the client still being in the loaded list — the id is enough */
  const c = (CO.clients || []).find(x => x.id === id) || {};
  const nm = clName(c) || 'العميل';
  CO.msg = 'بحذف ' + nm + '..'; render();
  let r = null;
  try{
    /* الصور بتتشال من التخزين الأول — Supabase بترفض الحذف المباشر من storage.objects */
    await purgeClientFiles(id);
    /* one call on the server: every table + the login account, in one transaction */
    r = await api('/rest/v1/rpc/nrv_delete_client', {m:'POST', b:{cid:id}});
  }catch(e){
    CO.msg = 'مقدرتش أحذف ' + nm + ': الجلسة محتاجة تسجيل دخول تاني.';
    render(); return;
  }
  const code = (r && r.j && (r.j.message || r.j.code)) || '';
  if(!r || !r.ok || code){
    const why = /NOTSTAFF/i.test(code) ? 'الحساب اللي بتحذف بيه مش كوتش'
      : /SELF/i.test(code) ? 'مش ممكن تحذف حسابك أنت'
      : /NOAUTH/i.test(code) ? 'الجلسة خلصت — سجّل دخول تاني'
      : /function|schema cache|does not exist/i.test(code) ? 'دالة الحذف مش موجودة على السيرفر بعد'
      : 'السيرفر رفض الحذف (' + ((r && r.s) || '') + ')';
    CO.msg = 'مقدرتش أحذف ' + nm + ': ' + why + '. جرّب تاني، ولو فضلت كلّم الدعم.';
    render(); return;
  }
  CO.clients = (CO.clients || []).filter(x => x.id !== id);
  CO.del = null;
  CO.msg = 'اتحذف ' + nm + ' بكل بياناته ✓';
  location.hash = '#/clients';
  render();
}
function screenClient(id){
  const c = (CO.clients || []).find(x => x.id === id) || (CO.one && CO.one.id === id ? CO.one : null);
  if(!c) return `<div class="body"><div class="card"><div class="muted">العميل مش موجود.</div></div><a class="cta" href="#/clients" style="text-decoration:none">رجوع للعملاء</a></div>`;
  const nm = clName(c), s = subsOf(id).find(x => x.status === 'pending_review') || subOf(id), a = activeSub(id), end = endOf(a);
  const left = end ? Math.max(0, Math.ceil((end - Date.now()) / 864e5)) : null;
  const ch = chkOf(id), adh = adherence(ch), mm = measOf(id);
  const ws = mm.filter(m => m.weight_kg != null);
  const lastM = ws[0], prevM = ws[1];
  const rev = (s && s.status === 'pending_review') ? `<div class="card rev">
      <div class="h2"><span class="ico">🧾</span>طلب اشتراك محتاج مراجعة</div>
      <div class="between" style="margin-top:8px"><div><div style="font-weight:600">${esc(s.plan_name || '')}</div>
        <div class="muted" style="font-size:11px">${esc(s.price_egp || '')} جنيه · ${esc(String(s.created_at || '').slice(0,10))}</div></div>
        ${s.proof_path ? `<button class="pill" data-proof="${esc(s.proof_path)}">إثبات الدفع</button>` : `<span class="muted" style="font-size:11px">مفيش صورة</span>`}
      ${hasActiveSub(s) ? `<span class="pill" style="background:rgba(255,138,31,.15);border-color:rgba(255,138,31,.5)">عنده باقة شغالة</span>` : ''}</div>
      ${s.proof_path && CO.proof[s.proof_path] ? `<a href="${esc(CO.proof[s.proof_path])}" target="_blank" rel="noopener" style="display:block;margin-top:10px"><img src="${esc(CO.proof[s.proof_path])}" alt="proof" style="width:100%;border-radius:12px"></a><div class="empty" style="font-size:10px">اضغط الصورة تفتح بالحجم الكامل</div>` : ''}
      <input id="rv-note" class="srch" style="margin-top:10px" placeholder="ملاحظة للعميل (اختياري)">
      <div class="rvbtns"><button class="okb" data-approve="${esc(s.id)}">موافقة وتفعيل</button><button class="nob" data-reject="${esc(s.id)}">رفض</button></div>
      ${CO.msg ? `<div class="muted" style="text-align:center;margin-top:8px;color:#9be3b0">${esc(CO.msg)}</div>` : ''}
    </div>` : '';
  const planRow = CO.plans[id];
  const pd = (planRow && planRow.data) || {};
  const nDays = Array.isArray(pd.progs) ? pd.progs.filter(d => !d.rest).length : 0;
  const nMeals = Array.isArray(pd.meals) ? pd.meals.length : 0;
  const nEx = Array.isArray(pd.progs) ? pd.progs.reduce((n, d) => n + ((d.ex || []).length), 0) : 0;
  return `<div class="body">
    <div class="card"><div class="row">
      <div class="cav2" style="width:56px;height:56px;font-size:22px">${esc(nm.slice(0,1))}</div>
      <div style="flex:1"><div style="font-size:17px;font-weight:600">${esc(nm)}</div>
        <div class="muted" style="font-size:11px" dir="ltr">${esc(c.username || '')}</div>
        <div style="color:${a ? 'var(--green)' : 'var(--muted)'};font-size:12px;margin-top:2px">${a ? '👑 ' + esc(a.plan_name || 'مشترك') + (left != null ? ' · باقي ' + left + ' يوم' : '') : (s && s.status === 'pending_review' ? 'طلب اشتراك معلق' : (s && s.status === 'rejected' ? 'الطلب مرفوض' : 'مفيش اشتراك'))}</div>
      </div></div>
      <div class="measrow">
        <div><b>${adh == null ? '—' : adh + '%'}</b><span>الالتزام</span></div>
        <div><b>${ch.length}</b><span>يوم متابعة</span></div>
        <div><b>${lastM ? lastM.weight_kg : '—'}</b><span>آخر وزن</span></div>
      </div></div>
    ${rev}
    ${prefsCard(id)}
    <div class="card"><div class="between"><div class="h2"><span class="ico">${IC.train}</span>البرنامج</div>
      <a class="pill" href="#/plan/${esc(id)}" style="text-decoration:none">تعديل</a></div>
      <div class="muted" style="margin-top:6px">${nDays} أيام تدريب · ${nEx} تمرين · ${nMeals} وجبات</div></div>
    <div class="card"><div class="h2"><span class="ico">${IC.prog}</span>المتابعة اليومية</div>
      <div class="adhere">${adh == null ? '<span class="muted">مفيش متابعة مسجلة</span>' : `<b>${adh}%</b><span class="muted">متوسط الالتزام آخر أسبوعين</span>`}</div>
      ${ch.length ? ch.slice(0, 8).map(r => `<div class="chkrow"><span class="d">${esc(r.day.slice(5))}</span>
        <span class="t">${r.exercise === 'done' ? 'تمرين ✓' : (r.exercise === 'rest' ? 'راحة' : ((r.exercise === 'none' || r.exercise === 'skipped') ? 'متمرنش' : '—'))}</span>
        <span class="t">${r.nutrition === 'yes' ? 'أكل ✓' : (r.nutrition === 'part' ? 'جزئي' : (r.nutrition === 'no' ? 'مخالف' : '—'))}</span>
        <span class="w">${r.water_l != null ? r.water_l + ' ل' : '—'}</span></div>${r.note ? `<div class="cnote">📝 ${esc(r.note)}</div>` : ''}`).join('') : `<div class="empty">مفيش متابعة لسه</div>`}
    </div>
    <div class="card"><div class="h2"><span class="ico">📏</span>القياسات</div>
      ${lastM ? `<div class="measrow">
        <div><b>${lastM.weight_kg}</b><span>وزن (كجم)</span></div>
        <div><b>${lastM.waist_cm || '—'}</b><span>وسط (سم)</span></div>
        <div><b>${lastM.chest_cm || '—'}</b><span>صدر (سم)</span></div>
        <div><b>${lastM.arm_cm || '—'}</b><span>ذراع (سم)</span></div></div>
        <div class="muted" style="font-size:11px;margin-top:8px">آخر قياس ${esc(lastM.day)}${prevM ? ' · الفرق ' + (lastM.weight_kg - prevM.weight_kg > 0 ? '+' : '') + (lastM.weight_kg - prevM.weight_kg).toFixed(1) + ' كجم' : ''}</div>`
        : `<div class="empty">مفيش قياسات لسه</div>`}
    </div>
    <div class="card">
      <div class="h2"><span class="ico">⚡</span>توليد البرنامج من بيانات البداية</div>
      <div class="muted" style="font-size:11px;margin-top:6px">${CO.intakes && CO.intakes[id] ? 'البيانات موجودة — التوليد يكتب البرنامج على حسابه وبيظهر له فورًا' : 'مفيش بيانات بداية لسه، مش هينفع التوليد'}</div>
      <button class="okb" data-genprog="${esc(id)}" style="margin-top:10px"${CO.intakes && CO.intakes[id] ? '' : ' disabled'}>ولّد البرنامج دلوقتي</button>
      ${CO.genmsg ? `<div class="muted" style="margin-top:8px">${esc(CO.genmsg)}</div>` : ''}
    </div>
    ${(isAdmin(D.me.role) || (isStaff(D.me.role) && (c.coach_id === D.me.id || !c.coach_id))) ? `<div class="card" style="border-color:#5b2f2f">
      <div class="h2" style="color:#ff9c9c"><span class="ico">⚠️</span>حذف العميل</div>
      <div class="muted" style="font-size:11px;margin-top:6px">حذف نهائي: الحساب وكل بياناته (برنامج، متابعة، قياسات، أكل، اشتراكات). مفيش رجوع بعد التأكيد.</div>
      ${CO.del === id ? `<div style="margin-top:10px">
        <div class="fmsg" style="color:#ff9c9c">متأكد إنك عايز تحذف «${esc(nm)}»؟</div>
        <button class="nob" data-delok="${esc(id)}" style="margin-top:8px">تأكيد الحذف نهائي</button>
        <button class="pill" data-delcancel="1" style="margin-top:8px">إلغاء</button>
        ${CO.msg ? `<div class="muted" style="margin-top:8px">${esc(CO.msg)}</div>` : ''}
      </div>` : `<button class="nob" data-delclient="${esc(id)}" style="margin-top:10px">حذف العميل</button>`}
    </div>` : ''}
  </div>`;
}


/* هل العميل ده عنده باقة شغالة بالفعل؟ (للتنبيه في شاشة الكوتش) */
function hasActiveSub(sub){
  const cid = sub && (sub.client_id || sub.cid);
  if(!cid || !Array.isArray(CO.subs)) return false;
  return CO.subs.some(x => x && x.client_id === cid && x.status === 'active' && subEnd(x) && subEnd(x).getTime() > Date.now());
}
async function proofShow(path){
  if(CO.proof[path]){ delete CO.proof[path]; render(); return; }
  CO.msg = 'بفتح صورة الدفع…'; render();
  let url = '', code = '';
  try{
    const r = await api('/storage/v1/object/sign/payments/' + path, {m:'POST', b:{expiresIn:600}});
    code = String(r.s || '');
    if(r.ok && r.j){
      const su = r.j.signedURL || r.j.signedUrl || '';
      if(su){
        if(/^https?:/i.test(su)) url = su;                                  /* رابط كامل جاهز */
        else if(su.indexOf('/storage/v1') === 0) url = SB.url + su;          /* المسار كامل */
        else url = SB.url + '/storage/v1' + (su.charAt(0) === '/' ? '' : '/') + su;
      }
    }
  }catch(e){ code = 'net'; }
  if(!url){
    delete CO.proof[path];
    CO.msg = 'مش قادر أفتح صورة الدفع' + (code ? ' (كود ' + code + ')' : '') + ' — التوقيع فشل. مفيش مسار عام للصور دي (بيانات عملاء)، فالمشكلة صلاحية قراءة على مجلد payments. ابعتلي الكود ده.';
    render(); return;
  }
  CO.proof[path] = url; CO.msg = ''; render();
  const probe = new Image();
  probe.onload = () => { CO.msg = 'الصورة اتفتحت ✓'; render(); };
  probe.onerror = () => {
    delete CO.proof[path];
    CO.msg = 'الصورة مش بتفتح' + (code ? ' (كود ' + code + ')' : '') + ' — غالبًا صلاحية القراءة على مجلد payments. ابعتلي الكود ده.';
    render();
  };
  probe.src = url;
}
async function reviewSub(id, ok){
  if(CO.busy) return;
  CO.busy = true;
  const noteEl = document.getElementById('rv-note');
  const note = noteEl ? (noteEl.value || '').trim().slice(0, 300) : '';
  const body = {status: ok ? 'active' : 'rejected', reviewed_at: new Date().toISOString()};
  if(note) body.review_note = note;
  const r = await api('/rest/v1/subscriptions?id=eq.' + id, {m:'PATCH', h:{Prefer:'return=representation'}, b:body});
  if(r.ok){
    const i = CO.subs.findIndex(x => x.id === id);
    const row = Object.assign({}, (i >= 0 ? CO.subs[i] : {id:id}), body);
    if(i >= 0) CO.subs[i] = row; else CO.subs.push(row);
    CO.msg = ok ? 'تم التفعيل ✓' : 'تم الرفض';
  } else {
    CO.msg = 'مش قادر أنفذ الطلب (' + (r.s || '') + ')';
  }
  try{ await api('/rest/v1/audit_log', {m:'POST', b:{actor_id: D.me.id, action: ok ? 'subscription_approve' : 'subscription_reject', entity:'subscriptions', entity_id: String(id), meta:{note}}}); }catch(e){}
  CO.busy = false;
  render();
}

/* ---------- coach plan editor ---------- */
async function savePlan(id){
  const row = CO.plans[id] || {client_id: id, data: {}};
  const r = await api('/rest/v1/plans?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=representation'}, b:{client_id: id, data: row.data}});
  if(r.ok && r.j && r.j[0]){ CO.plans[id] = r.j[0]; CO.msg = 'اتحفظ ✓'; }
  else { CO.msg = 'مش قادر أحفظ (' + (r.s || '') + ')'; }
  render();
}
function planData(id){
  const row = CO.plans[id] || (CO.plans[id] = {client_id: id, data: {}});
  const d = row.data || (row.data = {});
  if(!Array.isArray(d.progs)) d.progs = [];
  if(!Array.isArray(d.meals)) d.meals = [];
  return d;
}
async function loadClientLogs(id){
  CO.logs = CO.logs || {};
  CO.logs[id] = 'loading'; render();
  const r = await api('/rest/v1/workout_logs?select=day,ex_key,set_no,kg,reps&client_id=eq.'+id+'&order=day.desc&limit=300');
  CO.logs[id] = (r.ok && Array.isArray(r.j)) ? r.j : [];
  render();
}
async function openInbody(id){
  CO.inb = CO.inb || {};
  CO.inb[id] = 'loading'; render();
  const tok = (JSON.parse(localStorage.getItem('nrv30.sess') || '{}').access_token) || '';
  const m = await api('/rest/v1/measurements?select=day,inbody_path&client_id=eq.' + id + '&inbody_path=not.is.null&order=day.desc&limit=1');
  const row = (m.ok && m.j && m.j[0]) || null;
  if(!row){ CO.inb[id] = 'none'; render(); return; }
  const hdr = {apikey:SB.key, Authorization:'Bearer ' + tok, 'Content-Type':'application/json'};
  const sg = await fetch(SB.url + '/storage/v1/object/sign/inbody/' + row.inbody_path, {method:'POST', headers:hdr, body:JSON.stringify({expiresIn:3600})});
  const sj = await sg.json().catch(() => ({}));
  if(!sg.ok || !sj.signedURL){ CO.inb[id] = 'err'; render(); return; }
  window.open(SB.url + '/storage/v1' + sj.signedURL, '_blank');
  CO.inb[id] = 'ok'; render();
}
/* a client can upload the sheet and leave before confirming the numbers. The coach then
   gets the report flagged and can type the numbers in himself, from the image. */
const CI = {id:null, v:{}, msg:'', busy:false};
function coachInbMissing(id){
  const inb = (CO.meas || []).filter(m => m.client_id === id && m.inbody_path).sort((x,y)=> x.day < y.day ? 1 : -1)[0] || null;
  return (inb && !inb.weight_kg) ? inb : null;
}
function coachInbForm(id){
  const row = coachInbMissing(id);
  if(!row) return '';
  if(CI.id !== id){ CI.id = id; CI.v = {}; CI.msg = ''; CI.busy = false; }
  const f = (k, l) => `<label class="mf"><span class="muted">${l}</span><input type="number" inputmode="decimal" step="0.1" data-cib="${k}" value="${esc(CI.v[k] == null ? '' : CI.v[k])}"></label>`;
  return `<div class="card" style="border-color:#5b3a3a">
    <div class="h2"><span class="ico">${IC.cam}</span>تقرير InBody مرفوع بدون أرقام</div>
    <div class="muted" style="font-size:11px;margin:4px 0 8px">العميل رفع التقرير يوم ${esc(row.day)} والأرقام مااتسجلتش. افتح الصورة، اكتب الأرقام هنا، والهدف هيتعدل لوحده لو فيه تقرير سابق.</div>
    <button class="pill" data-openinb="${esc(id)}">افتح صورة التقرير</button>
    <div class="mfs" style="margin-top:8px">${f('w','الوزن (كجم)')}${f('fat','دهون %')}${f('smm','عضل كجم')}${f('visc','دهون حشوية')}${f('bmr','BMR')}${f('score','التقييم /100')}</div>
    <button class="cta" id="cib-save" style="margin-top:10px"${CI.busy ? ' disabled' : ''}>احفظ الأرقام وعدّل الهدف</button>
    ${CI.msg ? `<div class="fmsg">${esc(CI.msg)}</div>` : ''}</div>`;
}
async function coachInbSave(id){
  const row = coachInbMissing(id);
  if(!row) return;
  const w = parseFloat(String(CI.v.w == null ? '' : CI.v.w).replace(',', '.'));
  if(!isFinite(w) || w < 30 || w > 300){ CI.msg = 'الوزن لازم بين 30 و 300 كجم'; render(); return; }
  CI.busy = true; CI.msg = 'بحفظ..'; render();
  const num = k => { const v = parseFloat(String(CI.v[k] == null ? '' : CI.v[k]).replace(',', '.')); return isFinite(v) ? v : null; };
  const body = {client_id:id, day:row.day, weight_kg:Math.round(w*10)/10, fat_pct:num('fat'), muscle_kg:num('smm'),
    visceral_fat:num('visc'), bmr:num('bmr'), inbody_score:num('score'), inbody_path:row.inbody_path, updated_at:new Date().toISOString()};
  const up = b => api('/rest/v1/measurements?on_conflict=client_id,day', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=minimal'}, b:b});
  let r = await up(body);
  if(!r.ok){
    const core = {client_id:id, day:row.day, weight_kg:body.weight_kg, fat_pct:body.fat_pct, muscle_kg:body.muscle_kg, inbody_path:row.inbody_path, updated_at:body.updated_at};
    r = await up(core);
  }
  if(!r.ok){ CI.busy = false; CI.msg = 'مش قادر أحفظ، جرّب تاني.'; render(); return; }
  const i = (CO.meas || []).findIndex(m => m.client_id === id && m.day === row.day);
  if(i >= 0) CO.meas[i] = Object.assign({}, CO.meas[i], body); else CO.meas.unshift(body);
  try{
    const prev = (CO.meas || []).filter(m => m.client_id === id && m.weight_kg && m.day < row.day).sort((x,y)=> x.day < y.day ? 1 : -1)[0];
    const pd = planData(id); const cur = pd.nutrition;
    const A = (typeof NRVInbodyAdjust !== 'undefined') ? NRVInbodyAdjust : null;
    if(A && prev && cur && cur.kcal){
      const res = A.adjust({day:prev.day, weightKg:+prev.weight_kg, fatPct:+prev.fat_pct || 0, smmKg:+prev.muscle_kg || 0},
        {day:row.day, weightKg:body.weight_kg, fatPct:body.fat_pct || 0, smmKg:body.muscle_kg || 0},
        cur, {goal:(cur.goal || 'cut'), bmrFloor:+cur.bmr || 0});
      if(res && res.ok){
        const n = Object.assign({}, cur, res.after, {adjusted_at:new Date().toISOString(), adjust_note:res.summary, manual:true});
        let meals = pd.meals || [];
        try{
          const rebuilt = genMeals(Object.assign({}, n, {meals: mealSplitFor(n, meals)}), (CO.intakes && CO.intakes[id]) || {});
          if(rebuilt.length){
            meals = rebuilt.map((m, k) => Object.assign({}, m, {id:(meals[k] && meals[k].id) || m.id, time:(meals[k] && meals[k].time) || m.time || ''}));
            n.meal_plan = meals.map(m => ({id:m.id, n:{ar:m.n.ar, en:m.n.en}, time:m.time || '', items:m.items}));
          }
        }catch(e){}
        const hist = [].concat(pd.inbody_history || []).slice(0, 9);
        hist.unshift({at:n.adjusted_at, w:body.weight_kg, before:res.before, after:res.after,
          meta:{ratePct:res.ratePct, weeks:res.weeks, smmDeltaKg:res.smmDeltaKg, actions:res.actions}});
        const saved = await api('/rest/v1/plans?on_conflict=client_id', {m:'POST', h:{Prefer:'resolution=merge-duplicates,return=representation'},
          b:{client_id:id, data:Object.assign({}, pd, {nutrition:n, meals:meals, inbody_history:hist, adjusted_at:n.adjusted_at})}});
        if(saved.ok && saved.j && saved.j[0]) CO.plans[id] = saved.j[0];
        CI.busy = false; CI.msg = 'اتحفظ ✓ واتعدل الهدف: ' + res.summary; render(); return;
      }
    }
  }catch(e){}
  CI.busy = false; CI.msg = 'اتحفظت الأرقام ✓'; render();
}
function inbodyCard(id){
  CO.inb = CO.inb || {};
  const st = CO.inb[id];
  return `<div class="card"><div class="h2"><span class="ico">${IC.cam}</span>تقرير InBody</div>
    <div class="muted" style="font-size:11px;margin-top:4px">${st === 'none' ? 'العميل لسه مارفعش تقرير — مفيش حاجة تتفتح.' : (st === 'err' ? 'مش قادر أفتح الملف — جرّب تاني.' : 'لينك مؤقت للتقرير المرفوع، صالح ساعة.')}</div>
    ${st === 'none' ? '' : `<button class="pill" data-openinb="${esc(id)}" style="margin-top:8px">${st === 'loading' ? 'بجهز اللينك..' : 'افتح تقرير الإن بودي'}</button>`}</div>`;
}
function logsCard(id){
  CO.logs = CO.logs || {};
  const L = CO.logs[id];
  if(L === 'loading') return `<div class="card"><div class="muted">بجيب أوزان العميل..</div></div>`;
  if(!L) return `<button class="pill" data-loadlogs="${esc(id)}" style="align-self:flex-start">اعرض أوزان وعدّات العميل</button>`;
  if(!L.length) return `<div class="card"><div class="h2"><span class="ico">${IC.train}</span>متابعة التمرين</div><div class="muted" style="margin-top:6px">العميل لسه مسجلش أي أوزان.</div></div>`;
  const byDay = {};
  L.forEach(x => { const d = byDay[x.day] = byDay[x.day] || {}; (d[x.ex_key] = d[x.ex_key] || []).push(x); });
  const days = Object.keys(byDay).sort().reverse().slice(0, 4);
  return `<div class="card"><div class="h2"><span class="ico">${IC.train}</span>متابعة التمرين · آخر ${days.length} يوم</div>
    ${days.map(d => `<div style="margin-top:8px"><div class="muted" style="font-size:11px">${esc(d)}</div>
      ${Object.keys(byDay[d]).map(k => { const sets = byDay[d][k].sort((a,b) => a.set_no - b.set_no).map(x => (x.kg==null?'—':x.kg)+'×'+(x.reps==null?'—':x.reps)).join(' · ');
        return `<div class="exrow"><div style="flex:1">${esc(k)}</div><div class="muted" style="font-size:11px"><span dir="ltr" style="unicode-bidi:isolate">${esc(sets)}</span></div></div>`; }).join('')}
    </div>`).join('')}
    <button class="pill" data-loadlogs="${esc(id)}" style="margin-top:8px">حدّث</button></div>`;
}
/* three suggested days for the coach to look at before choosing one */
function daysCard(id){
  const d = planData(id), tg = d.targets || {};
  if(!tg.kcal) return '';
  CO.days = CO.days || {};
  const dd = CO.days[id];
  const pf = d.prefs || {};
  const thin = !(pf.likes || []).length && !(pf.dislikes || []).length && !(pf.allergies || []).length;
  const head = `<div class="h2"><span class="ico">${IC.food}</span>٣ أيام مختلفة</div>
    <div class="muted" style="font-size:11px;margin-top:4px">كل وجبة كذا صنف مع بعض، كل وجبة ليها طبقها، ومفيش صنف أساسي متكرر في نفس اليوم.</div>
    ${d.family_plate ? `<div class="muted" style="font-size:11px;margin-top:6px">طبق البيت: نفس أكل الأسرة، والفرق في الكمية بس.</div>` : ''}
    ${thin ? `<div class="muted" style="font-size:11px;color:var(--orange);margin-top:6px">بيانات أكل العميل ناقصة (بيحب إيه / مش بياكله / حساسية) — الاقتراح على أكل مصري عام. كمّلها فوق عشان التنويع يبقى على مزاجه.</div>` : ''}`;
  if(!dd) return `<div class="card">${head}<button class="okb" data-days="${esc(id)}" style="margin-top:10px">اعرض ٣ أيام</button></div>`;
  const names = ['يوم ١','يوم ٢','يوم ٣'];
  return `<div class="card">${head}
    ${dd.map((ms, i) => { const t = ms.reduce((a, m) => { const x = mgCalc(m.items); a.k += x.k; a.p += x.p; return a; }, {k:0, p:0});
      return `<div style="margin-top:12px;border-top:1px solid rgba(255,255,255,.07);padding-top:8px">
      <div class="between"><div style="font-weight:600">${names[i] || ('يوم ' + (i + 1))}</div>
        <div class="muted" style="font-size:11px">${t.k} سعرة · ${t.p} بروتين</div></div>
      ${ms.map(m => `<div style="margin-top:6px"><div class="muted" style="font-size:11px">${esc(m.time ? m.time + ' · ' : '')}${esc(m.n.ar)} · ${m.k} سعرة · ${m.p} بروتين</div>
        ${(m.items || []).map(it => { const f = FOOD_BY[it.f]; return f ? `<div class="exrow"><div style="flex:1;font-size:12px">${esc(f.ar)}</div><div class="muted" style="font-size:11px">${it.g} جم · ${Math.round(f.k * it.g / 100)} سعرة</div></div>` : ''; }).join('')}
      </div>`).join('')}
      <button class="pill" data-useday="${esc(id)}:${i}" style="margin-top:6px">اعتمد اليوم ده</button></div>`; }).join('')}
    <button class="pill" data-days="${esc(id)}" style="margin-top:10px">اقترح ٣ أيام تاني</button></div>`;
}
function screenPlan(id){
  const c = (CO.clients || []).find(x => x.id === id);
  if(!c) return `<div class="body"><div class="card"><div class="muted">العميل مش موجود.</div></div></div>`;
  const d = planData(id), progs = d.progs, meals = d.meals, nm = clName(c);
  const tg = d.targets || {}, pf = d.prefs || {}, tot = dayTotals(meals);
  const tgtCard = `<div class="card">
      <div class="h2"><span class="ico">🎯</span>هدف اليوم</div>
      <div class="erow"><input id="tg-w" class="srch" inputmode="numeric" placeholder="الوزن كجم" value="${tg.w||''}"><input id="tg-h" class="srch" inputmode="numeric" placeholder="الطول سم" value="${tg.h||''}"><input id="tg-a" class="srch" inputmode="numeric" placeholder="العمر" value="${tg.age||''}"></div>
      <div class="erow"><select id="tg-sex" class="srch"><option value="m"${tg.sex!=='f'?' selected':''}>راجل</option><option value="f"${tg.sex==='f'?' selected':''}>ست</option></select>
        <select id="tg-act" class="srch">${ACTS.map(a=>`<option value="${a[0]}"${String(tg.act||1.55)===String(a[0])?' selected':''}>${a[1]} (${a[0]})</option>`).join('')}</select>
        <select id="tg-delta" class="srch">${[[-0.2,'عجز 20%'],[-0.15,'عجز 15%'],[-0.1,'عجز 10%'],[0,'ثبات'],[0.1,'زيادة 10%']].map(o=>`<option value="${o[0]}"${String(tg.delta||0)===String(o[0])?' selected':''}>${o[1]}</option>`).join('')}</select></div>
      <div class="erow"><input id="tg-pgkg" class="srch" inputmode="decimal" placeholder="بروتين جم/كجم" value="${tg.pgkg||1.8}"><button class="okb" data-calc="1">احسب الهدف</button></div>
      ${tg.kcal ? `<div class="muted" style="font-size:11px;line-height:1.7;margin-top:8px">${esc(targetLine(tg))}</div>
        <div class="mrow"><span>الهدف</span><b>${tg.kcal}</b><span class="muted">سعرة</span><em>${tg.p} بروتين · ${tg.c} كارب · ${tg.f} دهون</em></div>` : `<div class="muted" style="font-size:11px;margin-top:6px">اكتب الوزن والطول والعمر والنشاط، والتطبيق يحسب BMR و TDEE والهدف.</div>`}
      <div class="erow" style="margin-top:10px"><input id="tg-k" class="srch" inputmode="numeric" placeholder="سعرة" value="${tg.kcal||''}"><input id="tg-p2" class="srch" inputmode="numeric" placeholder="بروتين" value="${tg.p||''}"><input id="tg-c2" class="srch" inputmode="numeric" placeholder="كارب" value="${tg.c||''}"><input id="tg-f2" class="srch" inputmode="numeric" placeholder="دهون" value="${tg.f||''}"></div>
      <button class="pill" data-setmanual="1" style="margin-top:8px">احفظ الهدف بالأرقام دي</button>
      <button class="okb" data-gen="1" style="margin-top:10px">🍽️ اقترح وجبات اليوم من المكتبة</button>
    </div>`;
  const totCard = meals.length && tg.kcal ? `<div class="card">
      <div class="h2"><span class="ico">📊</span>اليوم مقابل الهدف</div>
      ${macroRow('السعرات', tot.k, tg.kcal, 'سعرة')}
      ${macroRow('بروتين', tot.p, tg.p, 'جم')}
      ${macroRow('كارب', tot.c, tg.c, 'جم')}
      ${macroRow('دهون', tot.f, tg.f, 'جم')}
      <div class="mrow"><span>تكلفة اليوم</span><b>${(Math.round(tot.cost*10)/10)}</b><span class="muted">ج تقديري</span><em>${tot.unpriced ? tot.unpriced+' صنف بدون سعر' : ''}</em></div>
      ${(Math.abs(tot.k-tg.kcal) > tg.kcal*0.1 || Math.abs(tot.p-tg.p) > tg.p*0.1 || Math.abs(tot.c-tg.c) > tg.c*0.1 || Math.abs(tot.f-tg.f) > tg.f*0.1) ? `<div class="muted" style="font-size:11px;color:var(--orange);margin-top:6px">الفرق أكبر من 10% في صنف أو أكثر — بدّل صنف أو ظبّط الجرامات قبل ما تبعتها للعميل</div>` : ''}
      <div class="empty" style="font-size:10px;margin-top:4px">سطر السعرات هو مجموع الأصناف، والماكروز محسوبة كل واحدة لوحدها، والفرق الصغير بينهم من الألياف والتقريب</div>
      <div class="empty" style="font-size:10px">السعر اللي بتكتبه أنت هو اللي بيتحسب (وبيتحفظ بتاريخه) · الباقي تقديري بتاريخ ${FOOD_EGP_DATE}</div>
    </div>` : '';
  const exForm = i => `<div class="eform">
      ${(CO.pre && CO.pre.day === i) ? `<div class="exrow" style="gap:8px"><span class="exthumb">${progImg({img:CO.pre.img,name:{ar:CO.pre.ar,en:CO.pre.en}})||'💪'}</span><div style="flex:1;min-width:0"><div style="font-weight:600">${esc(CO.pre.ar)}</div><div class="muted" style="font-size:11px">${esc(CO.pre.en)}</div></div><button class="xbtn" data-clearpre="1">✕</button></div>` : ''}
      <input id="ex-n" class="srch" placeholder="اسم التمرين" value="${(CO.pre && CO.pre.day === i) ? esc(CO.pre.ar) : ''}">
      <div class="erow"><input id="ex-s" class="srch" inputmode="numeric" placeholder="مجموعات"><input id="ex-r" class="srch" placeholder="عدة"><input id="ex-t" class="srch" inputmode="numeric" placeholder="راحة ث"></div>
      <div class="rvbtns"><button class="okb" data-addex="${i}">أضف التمرين</button><button class="nob" data-picklib="${i}">📚 من المكتبة</button></div></div>`;
  const foodForm = i => {
    const sel = CO.fsel ? FOOD_BY[CO.fsel] : null;
    const q = (CO.fq || '').trim().toLowerCase();
    const hits = FOODS.filter(f => !q || (f.ar||'').toLowerCase().includes(q) || (f.en||'').toLowerCase().includes(q)).slice(0, 12);
    return `<div class="eform">
      <input id="fd-q" class="srch" value="${esc(CO.fq||'')}" placeholder="ابحث عن صنف بالاسم.. (فول، رز، فراخ)">
      ${sel ? `<div class="exrow" style="gap:8px"><div style="flex:1"><div style="font-weight:600">${esc(sel.ar)}</div><div class="muted" style="font-size:11px">${esc(sel.en)} · ${sel.k} سعرة/100جم</div></div><button class="xbtn" data-clearfsel="1">✕</button></div>
        <input id="fd-g" class="srch" inputmode="numeric" placeholder="الجرام">
        <div id="fd-k" class="muted" style="font-size:12px"></div>`
      : `<div class="flist">${hits.map(f=>`<button class="frow" data-fpick="${esc(f.id)}" data-n="${esc(((f.ar||"")+" "+(f.en||"")).toLowerCase())}"><span class="fn">${esc(f.ar)}</span><span class="fk">${f.k} سعرة/100جم${f.u?`<em style="display:block;font-size:10px;color:var(--muted)">${esc(f.u)} ≈ ${f.g} جم</em>`:''}</span></button>`).join('') || '<div class="empty">مفيش نتائج</div>'}</div>`}
      <div class="rvbtns"><button class="okb" data-addfood="${i}"${sel?'':' disabled'}>أضف الصنف</button><button class="nob" data-cancel="1">إلغاء</button></div></div>`;
  };
  return `<div class="body">
    <div class="card tight"><div class="between"><div><div style="font-weight:600">برنامج ${esc(nm)}</div>
      <div class="muted" style="font-size:11px">${progs.filter(x => !x.rest).length} أيام تدريب · ${meals.length} وجبات</div></div>
      <a class="pill" href="#/c/${esc(id)}" style="text-decoration:none">العميل</a></div>
      ${CO.msg ? `<div class="muted" style="text-align:center;margin-top:6px;color:#9be3b0">${esc(CO.msg)}</div>` : ''}</div>
    ${logsCard(id)}
    ${foodCoachCard(id)}
    ${dayCoachCard(id)}
    ${coachInbForm(id)}
    ${inbodyCard(id)}
    ${tgtCard}
    ${totCard}
    ${daysCard(id)}
    <div class="h2" style="padding:0 4px"><span class="ico">${IC.train}</span>أيام التمرين</div>
    ${progs.map((day, i) => `<div class="card tight">
      <div class="between"><div style="font-weight:600">${esc((day.name && (day.name.ar || day.name)) || ('يوم ' + (i + 1)))}</div>
        <button class="xbtn" data-delday="${i}">✕</button></div>
      ${(day.ex || []).map((e, j) => `<div class="exrow"><span class="exthumb">${progImg(e)||'💪'}</span><div style="flex:1"><div>${esc((e.name && (e.name.ar || e.name)) || '')}</div>
        <div class="muted" style="font-size:11px">${esc(e.sets || '')} مجموعات · ${esc(e.reps || '')} عدة · ${esc(e.rest || '')} ث راحة</div></div>
        <button class="xbtn" data-delex="${i}:${j}">✕</button></div>`).join('')}
      ${CO.ed.ex === i ? exForm(i) : `<button class="pill" data-addrow="${i}" style="margin-top:8px">+ أضف تمرين</button>`}
    </div>`).join('') || `<div class="card"><div class="muted">مفيش أيام لسه. اضغط «يوم جديد».</div></div>`}
    <button class="pill" data-addday="1" style="align-self:flex-start">+ يوم جديد</button>
    <div class="h2" style="padding:0 4px;margin-top:6px"><span class="ico">${IC.food}</span>وجبات اليوم</div>
    ${meals.map((m, i) => `<div class="card tight">
      <div class="between"><div style="font-weight:600">${esc((m.n && (m.n.ar || m.n)) || 'وجبة')}</div>
        <div style="display:flex;gap:6px;align-items:center"><input class="srch mt" style="width:74px;padding:4px 8px;font-size:12px" dir="ltr" inputmode="numeric" placeholder="13:00" value="${esc(m.time || '')}" data-mtime="${i}"><button class="xbtn" data-delmeal="${i}">✕</button></div></div>
      ${(m.items || []).map((it, j) => { const f = FOOD_BY[it.f]; const kc = f ? Math.round(f.k * it.g / 100) : null; return `<div class="exrow"><div style="flex:1">${esc(f ? f.ar : it.f)} · ${esc(it.g)} جم${kc!==null?' · '+kc+' سعرة':''}</div><button class="xbtn" data-delfood="${i}:${j}">✕</button></div>`; }).join('')}
      ${CO.ed.meal === i ? foodForm(i) : `<button class="pill" data-additem="${i}" style="margin-top:8px">+ أضف صنف</button>`}
    </div>`).join('') || `<div class="card"><div class="muted">مفيش وجبات لسه.</div></div>`}
    <div class="eform"><input id="ml-n" class="srch" placeholder="اسم الوجبة (مثال: فطار)"><button class="pill" data-addmeal="1" style="align-self:flex-start">+ وجبة جديدة</button></div>
  </div>`;
}
function screenCoachAcc(){
  const nm = (D.me && (D.me.display_name || D.me.username)) || 'كابتن';
  return `<div class="body cc-ui cc-account"><div class="cc-screenhead"><div class="cc-eyebrow">NRV COACH</div><div class="cc-title">حساب الكابتن</div><div class="cc-subtitle">إدارة حسابك والوصول الآمن.</div></div>
    <div class="card"><div class="row">
      <div class="cav2" style="width:56px;height:56px;font-size:22px">${esc(nm.slice(0,1))}</div>
      <div><div style="font-size:17px;font-weight:600">${esc(nm)}</div>
        <div class="muted" style="margin-top:2px">مدرب · <span dir="ltr">${esc((D.me && D.me.username) || '')}</span></div></div></div></div>
    <div class="card tight"><div class="between" style="padding:13px 10px" id="logout"><span>تسجيل الخروج</span><span style="color:var(--orange)">⏏️</span></div></div>
  </div>`;
}
const COACH_SCREENS = {
  home:['لوحة التحكم', IC.prog, screenCoachHome],
  clients:['العملاء', IC.acc, screenClients],
  report:['التقرير اليومي', IC.prog, screenDailyReport],
  acc:['حسابي', IC.acc, screenCoachAcc],
  c:['بيانات العميل', IC.acc, () => screenClient(state.arg)],
  plan:['تعديل البرنامج', IC.train, () => screenPlan(state.arg)],
  lib:['مكتبة التمارين', IC.train, screenCoachLib],
  foodlib:['مكتبة الأكل', IC.food, screenCoachFoodLib],
  credits:['مصادر الصور', '🖼️', screenCredits],
  ex:['التمرين', IC.train, screenEx]
};

/* ---------- packages payment (client) ---------- */
const PK = {pick:null, busy:false, msg:'', err:'', done:''};
const PAY_NUMS = {ip:'0100 000 0000', vc:'0100 000 0000'};
const COACH_PHONE = '201000000000';
const INVITE_URL = 'https://nrv-coach.pages.dev';
const pkOf = k => PACKS.find(p => p.k === k);
function inviteCard(){
  return `<div class="card tight">
    <div class="h2"><span class="ico">${IC.bell}</span>ابعت التطبيق لعميل</div>
    <div class="muted" style="font-size:11px;margin-top:6px" dir="ltr">${INVITE_URL}</div>
    <div class="rvbtns" style="grid-template-columns:1fr 1fr">
      <button class="okb" data-inv="wa">واتساب</button>
      <button class="nob" data-inv="copy" style="color:var(--ink);border-color:#33456a">نسخ اللينك</button>
    </div></div>`;
}
function screenCheckout(){
  const p = pkOf(PK.pick) || PACKS[0];
  return `<div class="body">
    <div class="card tight"><div class="between"><button class="pill" data-pkback="1">→ رجوع للباقات</button>
      <div style="font-weight:600">${esc(p.n)}</div></div></div>
    <div class="card">
      <div class="between"><div><div class="muted" style="font-size:11px">الباقة المختارة</div><div style="font-size:16px;font-weight:600;margin-top:2px">${esc(p.n)}</div>
        <div class="muted" style="font-size:11px;margin-top:2px">${esc(p.s)} · 30 يوم</div></div>
        <div class="pprice"><b>${p.p}</b><span>ج / شهر</span></div></div>
    </div>
    <div class="card">
      <div class="h2"><span class="ico">💳</span>الدفع</div>
      <div class="muted" style="font-size:12px;margin-top:4px">المبلغ يوصل لحساب الكابتن مباشرة، من غير وسيط ومن غير عمولة عليك:</div>
      <div class="payrow"><span>إنستا باي</span><b dir="ltr">${PAY_NUMS.ip}</b><button class="pill" data-copy="ip">نسخ</button></div>
      <div class="payrow"><span>فودافون كاش</span><b dir="ltr">${PAY_NUMS.vc}</b><button class="pill" data-copy="vc">نسخ</button></div>
    </div>
    <div class="card">
      <div class="h2"><span class="ico">${IC.cam}</span>إثبات الدفع</div>
      <div class="muted" style="font-size:12px;margin-top:4px">ارفع سكرين شوت التحويل. الصورة بتتشاف من الكابتن بس عشان يراجعها.</div>
      <input id="pk-f" type="file" accept="image/*" class="srch" style="margin-top:10px;padding:9px 12px">
      ${PK.err ? `<div style="color:#ff9a9a;font-size:12px;margin-top:8px">${esc(PK.err)}</div>` : ''}
      <button class="cta" id="pk-send" ${PK.busy ? 'disabled' : ''}>${PK.busy ? 'جاري الإرسال...' : 'ابعت طلب الاشتراك'}</button>
    </div>
    <div class="empty">الأسعار النهائية المتفق عليها · الكابتن بيراجع إثبات الدفع ويفعّل الباقة</div>
  </div>`;
}
async function shrinkImg(file){
  /* صورة إثبات الدفع: تصغير + ضغط قبل الرفع — الرفع على نت الموبايل هو أبطأ خطوة */
  const bm = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  const enc = (t, q) => new Promise(r => c.toBlob(r, t, q));
  let blob = await enc('image/webp', .62);
  if(!blob || blob.type !== 'image/webp') blob = await enc('image/jpeg', .68);
  if(blob && blob.size > 220000) blob = await enc('image/jpeg', .5);
  return blob;
}
let PKUP = null;
async function pkPrewarm(f){
  if(!f) return;
  try{
    const blob = await shrinkImg(f);
    const ext = (blob && blob.type === 'image/webp') ? 'webp' : 'jpg';
    const path = D.me.id + '/' + Date.now().toString(36) + '.' + ext;
    const promise = fetch(SB.url + '/storage/v1/object/payments/' + path, {
      method:'POST',
      headers:{apikey:SB.key, Authorization:'Bearer ' + SB.sess.access_token, 'Content-Type':(blob && blob.type) || 'image/jpeg'},
      body: blob
    }).then(r => { if(!r.ok) throw new Error('up ' + r.status); return path; });
    PKUP = {file:f, path:path, promise:promise};
    promise.catch(() => { if(PKUP && PKUP.path === path) PKUP = null; });
  }catch(e){ PKUP = null; }
}
async function pkSend(){
  if(PK.busy) return;
  const f = (document.getElementById('pk-f') || {}).files && document.getElementById('pk-f').files[0];
  if(!f){ PK.err = 'لازم صورة إثبات الدفع عشان الكابتن يراجعها'; render(); return; }
  const p = pkOf(PK.pick);
  if(!p) return;
  PK.busy = true; PK.err = ''; render();
  try{
    let path = null;
    /* الصورة بتترفع أول ما يختارها العميل، فالضغط على «ابعت» مش بيستنى الرفع */
    if(PKUP && PKUP.file === f){ try{ path = await PKUP.promise; }catch(e){ path = null; } }
    if(!path){
      const blob = await shrinkImg(f);
      const ext = (blob && blob.type === 'image/webp') ? 'webp' : 'jpg';
      path = D.me.id + '/' + Date.now().toString(36) + '.' + ext;
      const up = await fetch(SB.url + '/storage/v1/object/payments/' + path, {
        method:'POST',
        headers:{apikey:SB.key, Authorization:'Bearer ' + SB.sess.access_token, 'Content-Type':(blob && blob.type) || 'image/jpeg'},
        body: blob
      });
      if(!up.ok) throw new Error('up ' + up.status);
    }
    /* ما ينفعش طلب جديد وانت عندك باقة شغالة — لازم تأكيد واضح */
    const cur = subState();
    if(cur.k === 'active'){
      const d = cur.end ? (cur.end.getFullYear() + '/' + String(cur.end.getMonth()+1).padStart(2,'0') + '/' + String(cur.end.getDate()).padStart(2,'0')) : '';
      const go = confirm('عندك باقة شغالة' + (d ? (' لحد ' + d) : '') + (cur.left != null ? (' (فاضل ' + cur.left + ' يوم)') : '') + '.\nمتأكد عايز تبعت طلب اشتراك جديد؟');
      if(!go){ PK.busy = false; PK.err = 'مبعتناش طلب جديد — باقتك الحالية شغالة.'; render(); return; }
    }
    const r = await api('/rest/v1/subscriptions', {m:'POST', h:{Prefer:'return=representation'}, b:{
      client_id: D.me.id, plan_key: p.k, plan_name: p.n, price_egp: +p.p, duration_days: 30, proof_path: path, status: 'pending_review'
    }});
    if(!r.ok || !r.j || !r.j[0]) throw new Error('sub ' + r.s);
    D.sub = r.j[0];
    PK.pick = null;
    PK.done = 'طلبك وصل ✓ الكابتن هيراجع إثبات الدفع ويفعّل باقتك.';
  }catch(e){
    PK.err = 'حصلت مشكلة في الإرسال. جرّب تاني.';
  }
  PK.busy = false;
  render();
}

/* ---------- render ---------- */
/* ---------- subscription lifecycle: approval starts a 30-day window ---------- */
function subEnd(sub){
  if(!sub || !sub.reviewed_at) return null;
  return new Date(new Date(sub.reviewed_at).getTime() + (+sub.duration_days || 30) * 864e5);
}
function subState(){
  const s = D.sub;
  if(!s) return {k:'none'};                                  /* legacy client, never had a request: leave them in */
  if(s.status === 'pending_review') return {k:'pending'};
  if(s.status === 'rejected') return {k:'rejected'};
  if(s.status === 'active'){
    const e = subEnd(s);
    if(e && e.getTime() < Date.now()) return {k:'expired', end:e};
    return {k:'active', end:e, left: e ? Math.ceil((e.getTime() - Date.now()) / 864e5) : null};
  }
  return {k:'none'};
}
function screenLocked(st){
  const msg = st.k === 'pending'
    ? {t:'طلبك وصل للكابتن', d:'حسابك مقفول لحد ما الكابتن يوافق على الاشتراك. هيتفتح على طول بعد الموافقة.'}
    : st.k === 'rejected'
      ? {t:'طلب الاشتراك مرفوض', d:'كلّم الكابتن أو ابعت طلب جديد.'}
      : {t:'اشتراكك انتهى — جدد', d:'برنامجك وبياناتك محفوظة زي ما هي. جدد الاشتراك وهترجع تكمل من نفس المكان.'};
  const end = st.end ? `<div class="muted" style="margin-top:6px">انتهى في ${end.getFullYear()}/${String(end.getMonth()+1).padStart(2,'0')}/${String(end.getDate()).padStart(2,'0')}</div>` : '';
  return `<div class="body"><div class="card" style="text-align:center;padding:22px 14px">
    <div style="font-size:34px">🔒</div>
    <div class="h2" style="justify-content:center;margin-top:8px">${esc(msg.t)}</div>
    <div class="muted" style="margin-top:6px">${esc(msg.d)}</div>${end}
    <a class="cta" href="#/packs" style="text-decoration:none;margin-top:14px;display:block">${st.k === 'pending' ? 'اختار باقة تانية' : 'جدد الاشتراك'} <span class="ico">🔄</span></a>
  </div></div>`;
}
function renderBase(){
  const app = document.getElementById('app');
  if(state.tab==='recover'){app.innerHTML=header('استعادة كلمة السر','')+screenSecurityRecovery();bindSecurity();return;}
  if(state.tab==='security-password'||state.tab==='security-sessions'){if(!SB.sess){app.innerHTML=screenGate();bindGate();return;}app.innerHTML=header('أمان الحساب','')+(state.tab==='security-password'?screenSecurityPassword():screenSecuritySessions());bindSecurity();return;}
  if(!SB.sess || ACC.adding){ app.innerHTML = screenGate(); bindGate(); return; }
  if(!D.ready){ app.innerHTML = header('NRV','') + `<div class="body"><div class="card"><div class="muted">جاري التحميل...</div></div></div>`; return; }
  if(!D.me){ app.innerHTML = header('NRV','') + `<div class="body"><div class="card"><div class="h2">مش قادر أجيب بيانات حسابك</div><div class="muted" style="margin-top:6px">اتأكد من النت وجرّب تاني.</div></div><button class="cta" id="reload-app">تحديث</button></div>`; const rb = document.getElementById('reload-app'); if(rb) rb.onclick = () => location.reload(); return; }
  if(D.me && isStaff(D.me.role)){
    if(!CO.ready){ app.innerHTML = coachHeader() + `<div class="body"><div class="card"><div class="muted">جاري التحميل...</div></div></div>`; return; }
    const cs = COACH_SCREENS[state.tab] || COACH_SCREENS.home;
    app.innerHTML = (state.tab === 'home' ? coachHeader() : header(cs[0], cs[1])) + cs[2]() + coachNav();
    bind(); return;
  }
  const stt = subState();
  if((stt.k === 'pending' || stt.k === 'expired' || stt.k === 'rejected') && ['packs','acc'].indexOf(state.tab) < 0){
    app.innerHTML = header('الاشتراك', '') + screenLocked(stt) + nav();
    bind(); return;
  }
  const s = state.sess ? ['تسجيل التمرين', IC.train, screenLog] : (SCREENS[state.tab] || SCREENS.home);
  const isHome = !state.sess && state.tab === 'home';
  app.innerHTML = (isHome ? homeHeader() : header(s[0], s[1])) + s[2]() + nav();
  bind();
}

const NRV_BUILD = 'v180';
/* ---------- accounts on this device: one saved session per account, switch without a password ---------- */
const ACC = {open:false, busy:'', slow:false, lastId:''};
const ACCK = 'nrv30.accounts';
function accAll(){
  try{ const a = JSON.parse(localStorage.getItem(ACCK) || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; }
}
function accSaveAll(a){ try{ localStorage.setItem(ACCK, JSON.stringify(a.slice(0, 6))); }catch(e){} }
function accRemember(){
  const s = SB.sess || sessLoad();
  if(!s || !s.access_token || !D.me) return;
  const a = accAll().filter(x => x.id !== D.me.id);
  a.unshift({id:D.me.id, name:(D.me.display_name || D.me.username || 'حساب'), user:D.me.username || '',
    role:D.me.role || 'client', sess:s, at:Date.now()});
  accSaveAll(a);
}
function accSwitch(id){
  /* a second tap while a switch is running used to race the first one and freeze the app */
  if(ACC.busy) return;
  const a = accAll().find(x => x.id === id);
  if(!a || !a.sess || !a.sess.access_token){ ACC.open = true; render(); return; }
  ACC.open = false; ACC.lastId = id; ACC.slow = false;
  ACC.busy = String(a.name || 'الحساب');
  D.me = null; D.ready = false; D.err = ''; CO.ready = false; CO.clients = null; CO.plans = {};
  CO.days = {}; CO.intakes = {}; CO.subs = []; CO.chk = []; CO.meas = []; CO.logs = {}; CO.inb = {};
  sessSave(a.sess);
  state.sess = null; state.tab = 'home'; state.arg = '';
  render();                                    /* the loading sheet is on screen before any network call */
  const to = setTimeout(() => { if(ACC.busy){ ACC.slow = true; render(); } }, 8000);
  boot().then(() => {
    clearTimeout(to); ACC.busy = ''; ACC.slow = false;
    if(D.me) accRemember();
    render();
  }).catch(() => {
    clearTimeout(to); ACC.busy = ''; ACC.slow = false;
    render();
  });
}
async function accSignOutCurrent(){
  const cur = D.me && D.me.id;
  if(cur) accSaveAll(accAll().filter(x => x.id !== cur));
  ACC.open = false;
  await signOut();
  D.me = null; D.ready = false; CO.ready = false;
  render();
}
function accAvatar(){
  if(!D.me) return '';
  const nm = String(D.me.display_name || D.me.username || '?');
  const staff = isStaff(D.me.role);
  return `<button type="button" class="accb ${staff ? 'st' : 'cl'}" id="acc-btn" aria-label="الحسابات" title="${staff ? 'كوتش' : 'عميل'} — الحسابات">${esc(nm.slice(0,1))}</button>`;
}
function accSheet(){
  if(ACC.busy) return `<div class="accwrap" id="acc-wrap"><div class="accsheet">
    <div class="acch">ببدّل الحساب</div>
    <div style="text-align:center;padding:16px 6px">
      <div class="spin"></div>
      <div style="margin-top:12px;font-weight:600">${esc(ACC.busy)}</div>
      <div class="muted" style="font-size:11px;margin-top:4px">${ACC.slow ? 'النت بطيء… لسه بحاول' : 'ثانية واحدة…'}</div>
    </div>
    ${ACC.slow ? `<button class="okb" id="acc-retry">جرّب تاني</button>` : ''}
    <button class="nob" id="acc-cancel" style="margin-top:8px">إلغاء</button>
    ${buildTag()}</div></div>`;
  if(!ACC.open || !D.me) return '';
  const list = accAll();
  return `<div class="accwrap" id="acc-wrap">
    <div class="accsheet">
      <div class="acch">الحسابات على الجهاز ده</div>
      ${list.map(a => `<button class="accrow${a.id === D.me.id ? ' on' : ''}" data-acc="${esc(a.id)}">
        <span class="accav">${esc(String(a.name).slice(0,1))}</span>
        <span class="accmid"><b>${esc(a.name)}</b><span class="muted">${a.role === 'client' ? 'عميل' : 'كوتش'}${a.user ? ' · ' + esc(a.user) : ''}</span></span>
        ${a.id === D.me.id ? '<span class="accchk">✓</span>' : ''}
      </button>`).join('')}
      <button class="accrow" id="acc-add"><span class="accav">+</span><span class="accmid"><b>إضافة حساب</b><span class="muted">تسجيل دخول حساب تاني</span></span></button>
      <button class="accrow" id="acc-out"><span class="accav">⎋</span><span class="accmid"><b>تسجيل خروج</b><span class="muted">من الحساب الحالي بس</span></span></button>
      <button class="nob" id="acc-close" style="margin-top:10px">قفل</button>
      ${buildTag()}
    </div></div>`;
}
function accMount(){
  const root = document.getElementById('acc-root');
  if(!root) return;
  root.innerHTML = accSheet();
  const b = document.getElementById('acc-btn'); if(b) b.onclick = () => { ACC.open = true; accMount(); };
  const c = document.getElementById('acc-close'); if(c) c.onclick = () => { ACC.open = false; accMount(); };
  const w = document.getElementById('acc-wrap'); if(w) w.onclick = (e) => { if(e.target === w){ ACC.open = false; accMount(); } };
  document.querySelectorAll('[data-acc]').forEach(x => x.onclick = () => accSwitch(x.dataset.acc));
  const o = document.getElementById('acc-out'); if(o) o.onclick = () => accSignOutCurrent();
  const rt = document.getElementById('acc-retry'); if(rt) rt.onclick = () => { const id = ACC.lastId; ACC.busy = ''; ACC.slow = false; accSwitch(id); };
  const cn = document.getElementById('acc-cancel'); if(cn) cn.onclick = () => { ACC.busy = ''; ACC.slow = false; ACC.open = false; render(); };
  const ad = document.getElementById('acc-add'); if(ad) ad.onclick = () => {
    ACC.open = false;
    accRemember();          /* keep the current session saved; it is not signed out */
    ACC.adding = true;      /* show the sign-in screen on top of it */
    gate.mode = 'in'; gate.u = ''; gate.p = ''; gate.err = '';
    render();
  };
}
function render(){ renderBase(); accMount(); }

function bind(){
  bindSecurity();bindAccountPages();
  document.querySelectorAll('[data-sec-open="password"]').forEach(el=>el.onclick=()=>{location.hash='#/security-password';});
  document.querySelectorAll('[data-account-open]').forEach(el=>el.onclick=()=>{location.hash='#/account-'+el.dataset.accountOpen;});
  const lg = document.querySelector('[data-lang]');
  if(lg) lg.onclick = () => langSheet();
  const lo = document.getElementById('logout');
  if(lo) lo.onclick = secGlobalSignOut;
  document.querySelectorAll('[data-train-video]').forEach(b=>b.onclick=()=>{
    if(b.dataset.loading==='1') return;
    let url;
    try{url=new URL(b.dataset.trainVideo,location.href);if(url.protocol!=='https:'&&url.protocol!=='http:') return;}catch(e){return;}
    b.dataset.loading='1';
    const video=document.createElement('video');
    video.controls=true;video.playsInline=true;video.preload='none';video.setAttribute('aria-label','فيديو توضيحي للتمرين');
    video.src=url.href;
    b.parentNode.replaceChildren(video);
    video.load();
    const play=video.play();if(play&&typeof play.catch==='function')play.catch(()=>{});
  });
  document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{state.day=+b.dataset.day;render()});
  const lq = document.getElementById('lq');
  if(lq) lq.oninput = () => { const q = lq.value.trim().toLowerCase(); LIB.q = lq.value; LIB.n = 40; let n = 0; document.querySelectorAll('.libcard').forEach(a => { const hit = !q || (a.dataset.q||'').includes(q); a.style.display = hit ? '' : 'none'; if(hit) n++; }); const c = document.getElementById('libcount'); if(c) c.textContent = n; };
  document.querySelectorAll('[data-credits]').forEach(el => el.onclick = () => { location.hash = '#/credits'; });
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { LIB.g = (LIB.g === b.dataset.g ? '' : b.dataset.g); LIB.n = 40; render(); });
  document.querySelectorAll('[data-libmore]').forEach(b => b.onclick = () => { LIB.n = (LIB.n||40) + 40; render(); });
  document.querySelectorAll('[data-fmore]').forEach(b => b.onclick = () => { CO.fn = (CO.fn||40) + 40; render(); });
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { LIB.mode = b.dataset.mode; render(); });
  document.querySelectorAll('[data-fout]').forEach(b => b.onclick = () => { CO.fout = b.dataset.fout === '0' ? '' : b.dataset.fout; CO.fn = 40; render(); });
  const sw0 = document.getElementById('startw'); if(sw0) sw0.onclick=startSession;
  if(state.sess) bindLog();
  document.querySelectorAll('[data-meal]').forEach(b=>b.onclick=()=>{const o=eatenGet();o[b.dataset.meal]=!o[b.dataset.meal];eatenSet(o);render()});
  document.querySelectorAll('[data-fu]').forEach(b=>b.onclick=()=>{ const n=document.getElementById('fu-note'); if(n) FU.note=n.value; FU[b.dataset.fu]=(FU[b.dataset.fu]===b.dataset.v)?'':b.dataset.v; FU.msg=''; render(); });
  const fs=document.getElementById('fu-save'); if(fs) fs.onclick=fuSave;
  document.querySelectorAll('[data-m]').forEach(i=>i.oninput=()=>{ FU.mm[i.dataset.m]=i.value; });
  const ms=document.getElementById('m-save'); if(ms) ms.onclick=measSave;
  document.querySelectorAll('[data-dy]').forEach(b=>b.onclick=()=>{ const [k,v]=b.dataset.dy.split(':'); DY[k]=v; DY.msg=''; render(); });
  const dyn=document.querySelector('[data-dynote]'); if(dyn) dyn.oninput=()=>{ DY.note=dyn.value; };
  const dys=document.getElementById('dy-save'); if(dys) dys.onclick=dySave;
  document.querySelectorAll('[data-loadday]').forEach(b=>b.onclick=()=>loadClientDay(b.dataset.loadday));
  const flgo=document.getElementById('fl-go'); if(flgo) flgo.onclick=flGo;
  const flmic=document.getElementById('fl-mic'); if(flmic) flmic.onclick=()=>{ if(FL.listening || FL.hold) voiceStop(); else voiceStart(); };
  const fls=document.getElementById('fl-save'); if(fls) fls.onclick=flSave;
  const flc=document.getElementById('fl-cancel'); if(flc) flc.onclick=()=>{ FL.items=null; FL.unknown=[]; FL.msg=''; render(); };
  document.querySelectorAll('[data-flsug]').forEach(b=>b.onclick=()=>{
    const parts = b.dataset.flsug.split(':'); const i = +parts[0], f = FOOD_BY[parts[1]];
    if(!f) return;
    const g = f.g || 100, r = g / 100;
    FL.items = FL.items || [];
    FL.items.push({id:f.id, name:f.ar, unit:'جم', qty:g, grams:g, est:true,
      kcal:Math.round(f.k * r), p:+(f.p * r).toFixed(1), c:+(f.c * r).toFixed(1), f:+(f.f * r).toFixed(1),
      per:{k:f.k, p:f.p, c:f.c, f:f.f}});
    if(FL.unknown) FL.unknown.splice(i, 1);
    FL.msg = ''; render();
  });
  document.querySelectorAll('[data-flrm]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.flrm; if(FL.items && FL.items[i]) FL.items.splice(i,1); else if(FL.unknown) FL.unknown.splice(i,1); render(); });
  document.querySelectorAll('[data-flunk]').forEach(inp=>inp.oninput=()=>{ const i=+inp.dataset.flunk; if(FL.unknown && FL.unknown[i]) FL.unknown[i].kcal = inp.value; flRefreshTotals(); });
  document.querySelectorAll('[data-flg]').forEach(inp=>inp.oninput=()=>flGrams(+inp.dataset.flg, inp.value));
  document.querySelectorAll('[data-fldel]').forEach(b=>b.onclick=()=>flAskDelete(b.dataset.fldel));
  document.querySelectorAll('[data-fldelyes]').forEach(b=>b.onclick=()=>flDelete(b.dataset.fldelyes));
  document.querySelectorAll('[data-fldelno]').forEach(b=>b.onclick=()=>flCancelDelete());
  const flclr=document.getElementById('fl-clear'); if(flclr) flclr.onclick=()=>flClear();
  const flvc=document.getElementById('fl-voicecancel'); if(flvc) flvc.onclick=()=>voiceCancel();
  document.querySelectorAll('[data-loadfood]').forEach(b=>b.onclick=()=>loadClientFood(b.dataset.loadfood));
  document.querySelectorAll('[data-in]').forEach(i=>i.oninput=()=>{ IN[i.dataset.in]=i.value; });
  document.querySelectorAll('[data-inpick]').forEach(b=>b.onclick=()=>{
    const parts=b.dataset.inpick.split(':'); const k=parts[0], v=parts[1], multi=parts[2]==='1';
    if(multi){
      let arr=Array.isArray(IN[k])?IN[k].slice():[];
      const i=arr.indexOf(v);
      if(i>=0) arr.splice(i,1);
      else if(v==='body'){ arr=['body']; }
      else { arr=arr.filter(x=>x!=='body'); arr.push(v); }
      IN[k]=arr;
    }
    else IN[k]=v;
    IN.msg=''; render();
  });
  document.querySelectorAll('[data-instep]').forEach(b=>b.onclick=()=>{ IN.step=+b.dataset.instep; IN.msg=''; render(); });
  const inl=document.getElementById('in-later'); if(inl) inl.onclick=()=>inSave(true);
  const ins=document.getElementById('in-save'); if(ins) ins.onclick=()=>inSave(false);
  const ib = document.getElementById('inbody');
  const ibf = document.getElementById('inbody-file');
  if(ib && ibf) ib.onclick = () => ibf.click();
  if(ibf) ibf.onchange = () => { const f = ibf.files && ibf.files[0]; ibf.value = ''; if(f) inbodyUpload(f); };
  document.querySelectorAll('[data-ib]').forEach(i => i.oninput = () => { IB[i.dataset.ib] = i.value; render(); });
  const ibs = document.getElementById('ib-save'); if(ibs) ibs.onclick = inbodyConfirm;
  const ibc = document.getElementById('ib-cancel'); if(ibc) ibc.onclick = () => { IB.stage = ''; IB.note = ''; render(); };
  const ibr = document.getElementById('ib-reject'); if(ibr) ibr.onclick = () => inbodyReject();
  bindCoach();
}

function bindCoach(){
  document.querySelectorAll('[data-loadlogs]').forEach(b => b.onclick = () => loadClientLogs(b.dataset.loadlogs));
  document.querySelectorAll('[data-openinb]').forEach(b => b.onclick = () => openInbody(b.dataset.openinb));
  document.querySelectorAll('[data-cib]').forEach(inp => inp.oninput = () => { CI.v[inp.dataset.cib] = inp.value; });
  const cib = document.getElementById('cib-save'); if(cib) cib.onclick = () => coachInbSave(CI.id);
  document.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { PK.pick = b.dataset.pk; PK.err = ''; PK.done = ''; render(); });
  const pkb = document.querySelector('[data-pkback]'); if(pkb) pkb.onclick = () => { PK.pick = null; PK.err = ''; render(); };
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try{ await navigator.clipboard.writeText(PAY_NUMS[b.dataset.copy].replace(/\s/g, '')); b.textContent = 'اتنسخ'; }catch(e){} });
  const pks = document.getElementById('pk-send'); if(pks) pks.onclick = pkSend;
  const pkf = document.getElementById('pk-f'); if(pkf) pkf.onchange = () => { const f = pkf.files && pkf.files[0]; if(f) pkPrewarm(f); };
  document.querySelectorAll('[data-inv]').forEach(b => b.onclick = async () => {
    const txt = 'تطبيق NRV — سجل حسابك واختار باقتك: ' + INVITE_URL;
    if(b.dataset.inv === 'wa'){ window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
    else { try{ await navigator.clipboard.writeText(INVITE_URL); b.textContent = 'اتنسخ ✓'; }catch(e){} }
  });
  const cq = document.getElementById('cq');
  if(cq) cq.oninput = () => { const q = cq.value.trim().toLowerCase(); CO.q = cq.value; document.querySelectorAll('.clirow').forEach(a => { a.style.display = ((a.dataset.name||'').indexOf(q) >= 0) ? '' : 'none'; }); };
  document.querySelectorAll('[data-review]').forEach(b => b.onclick = () => { location.hash = '#/c/' + b.dataset.cl; });
  document.querySelectorAll('[data-proof]').forEach(b => b.onclick = () => proofShow(b.dataset.proof));
  document.querySelectorAll('[data-genprog]').forEach(b => b.onclick = async () => {
    const id2 = b.dataset.genprog; CO.genmsg = 'بولد..'; render();
    const r = await genFor(id2, CO.intakes && CO.intakes[id2]);
    CO.genmsg = r.ok ? 'البرنامج اتولد واتحفظ ✓' : ('مش قادر أولد: ' + (r.msg || ''));
    render();
  });
  document.querySelectorAll('[data-delclient]').forEach(b => b.onclick = () => { CO.del = b.dataset.delclient; CO.msg = ''; render(); });
  document.querySelectorAll('[data-delcancel]').forEach(b => b.onclick = () => { CO.del = null; CO.msg = ''; render(); });
  document.querySelectorAll('[data-delok]').forEach(b => b.onclick = () => delClient(b.dataset.delok));
  document.querySelectorAll('[data-approve]').forEach(b => b.onclick = () => reviewSub(b.dataset.approve, true));
  document.querySelectorAll('[data-reject]').forEach(b => b.onclick = () => reviewSub(b.dataset.reject, false));
  const pid = state.arg;
  document.querySelectorAll('[data-addrow]').forEach(b => b.onclick = () => { CO.ed = {ex:+b.dataset.addrow, meal:null}; CO.msg=''; render(); });
  document.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => { CO.ed = {ex:null, meal:null}; render(); });
  document.querySelectorAll('[data-addex]').forEach(b => b.onclick = () => {
    const d = planData(pid), i = +b.dataset.addex, nm = (document.getElementById('ex-n')||{}).value || '';
    if(!nm.trim()){ CO.msg = 'اكتب اسم التمرين'; render(); return; }
    d.progs[i].ex = d.progs[i].ex || [];
    const entry = {name:{ar:nm.trim()}, sets:+(document.getElementById('ex-s')||{}).value||3, reps:(document.getElementById('ex-r')||{}).value||'10', rest:+(document.getElementById('ex-t')||{}).value||90};
    if(CO.pre && CO.pre.day === i){
      entry.name = {ar: CO.pre.ar, en: CO.pre.en};
      entry.img = CO.pre.img ? ('ex/' + CO.pre.img) : '';
      entry.note = {ar: CO.pre.cue || ''};
      entry.lib = CO.pre.en;
    }
    d.progs[i].ex.push(entry);
    CO.pre = null; CO.ed = {ex:null, meal:null}; CO.msg=''; savePlan(pid);
  });
  document.querySelectorAll('[data-picklib]').forEach(b => b.onclick = () => { CO.pick = {client: pid, day:+b.dataset.picklib}; CO.msg=''; location.hash = '#/lib'; });
  document.querySelectorAll('[data-saveprefs]').forEach(b => b.onclick = () => {
    const cid = b.dataset.saveprefs;
    const d = planData(cid);
    const parse = v => String(v || '').split(/[،,]/).map(x => x.trim()).filter(Boolean).map(n => {
      const hit = FOODS.find(f => f.ar === n || f.en.toLowerCase() === n.toLowerCase() || f.ar.indexOf(n) === 0);
      return hit ? hit.id : n;
    });
    const g = id => (document.getElementById(id) || {}).value || '';
    d.prefs = {likes:parse(g('pf-like')), dislikes:parse(g('pf-bad')), allergies:parse(g('pf-all'))};
    d.family_plate = !!(document.getElementById('pf-family') || {}).checked;
    CO.msg = ''; savePlan(cid);
  });
  document.querySelectorAll('[data-setmanual]').forEach(b => b.onclick = () => {
    const g = id => +((document.getElementById(id) || {}).value) || 0;
    const k = g('tg-k'), p = g('tg-p2'), c = g('tg-c2'), f = g('tg-f2');
    if(!k || !p){ CO.msg = 'اكتب السعرات والبروتين على الأقل'; render(); return; }
    const d = planData(pid);
    d.targets = Object.assign({}, d.targets || {}, {kcal:k, p:p, c:c || Math.round((k - p*4 - f*9)/4), f:f || Math.round(k*0.25/9), manual:true});
    const n = Object.assign({}, d.nutrition || {});
    n.kcal = k; n.protein_g = p; n.carbs_g = d.targets.c; n.fat_g = d.targets.f; n.manual = true; n.updated_at = new Date().toISOString();
    d.nutrition = n;
    CO.msg = 'الهدف اتظبط ✓'; savePlan(pid);
  });
  document.querySelectorAll('[data-calc]').forEach(b => b.onclick = () => {
    const g = id => (document.getElementById(id) || {}).value;
    const d = planData(pid);
    const w = +g('tg-w') || 0, h = +g('tg-h') || 0, age = +g('tg-a') || 0;
    if(!w || !h || !age){ CO.msg = 'اكتب الوزن والطول والعمر الأول'; render(); return; }
    const t = calcTargets({w:w, h:h, age:age, sex:g('tg-sex'), act:g('tg-act'), delta:g('tg-delta'), pgkg:g('tg-pgkg')});
    d.targets = t;
    /* the coach's target is what the client's calorie ring counts from, so write it into nutrition too */
    const oldK = (d.nutrition && +d.nutrition.kcal) ? +d.nutrition.kcal : (t.tdee || t.kcal);
    const ratio = oldK > 0 ? (t.kcal / oldK) : 1;
    const n = Object.assign({}, d.nutrition || {});
    n.kcal = t.kcal; n.protein_g = t.p; n.carbs_g = t.c; n.fat_g = t.f;
    n.bmr = t.bmr; n.maintenance = t.tdee;
    n.goal = t.delta < 0 ? 'cut' : (t.delta > 0 ? 'gain' : 'recomp');
    n.manual = true; n.updated_at = new Date().toISOString();
    if(Array.isArray(n.meals)) n.meals = n.meals.map(m => Object.assign({}, m, {kcal:Math.round((+m.kcal||0)*ratio), protein_g:Math.round((+m.protein_g||0)*ratio), carbs_g:Math.round((+m.carbs_g||0)*ratio), fat_g:Math.round((+m.fat_g||0)*ratio)}));
    d.nutrition = n;
    CO.msg = 'اتحفظ الهدف ✓'; savePlan(pid);
  });
  document.querySelectorAll('[data-days]').forEach(b => b.onclick = () => {
    const id = b.dataset.days, d = planData(id), tg = d.targets || {};
    if(!tg.kcal){ CO.msg = 'احسب هدف اليوم الأول'; render(); return; }
    CO.days = CO.days || {};
    const pf = d.prefs || {};
    const nm = ids => (ids || []).map(x => (FOOD_BY[x] && FOOD_BY[x].ar) || x).join(' ');
    const ik = {likes:nm(pf.likes), dislikes:nm(pf.dislikes), allergies:nm(pf.allergies), family_plate:!!d.family_plate};
    const SH = [[0.35,0.33],[0.40,0.40],[0.25,0.27]];
    const have = Array.isArray(d.meals) ? d.meals : [];
    const slots = MEALS_DEF.map((m, i) => ({name:(have[i] && have[i].n && (have[i].n.ar || have[i].n)) || m.n,
      time:(have[i] && have[i].time) || '', kcal:Math.round(tg.kcal * SH[i][0]), protein_g:Math.round((tg.p || 0) * SH[i][1])}));
    const plan = {kcal: tg.kcal, protein_g: tg.p, carbs_g: tg.c, fat_g: tg.f, meals: slots};
    CO.dayShift = (CO.dayShift || 0) + 3;
    CO.days[id] = [0,1,2].map(k => mgDay(plan, ik, CO.dayShift + k));
    CO.msg = ''; render();
  });
  document.querySelectorAll('[data-useday]').forEach(b => b.onclick = () => {
    const parts = b.dataset.useday.split(':');
    const id = parts[0], i = +parts[1];
    const day = ((CO.days || {})[id] || [])[i];
    if(!day || !day.length) return;
    const d = planData(id);
    d.meals = day;
    CO.msg = 'اتعتمد ' + (['اليوم الأول','اليوم التاني','اليوم التالت'][i] || 'اليوم') + ' ✓';
    savePlan(id);
  });
  document.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => {
    const d = planData(pid);
    const res = genDay(d);
    if(res.err){ CO.msg = res.err; render(); return; }
    d.meals = res.meals;
    CO.msg = res.missing && res.missing.length ? ('اتعمل اليوم، بس ' + res.missing.join(' و') + ' ناقصة أصناف') : 'اتعمل اليوم ✓';
    savePlan(pid);
  });
  document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    const e = libAll().find(x => x.en === b.dataset.pick);
    if(!e || !CO.pick) return;
    CO.pre = {day: CO.pick.day, en: e.en, ar: e.ar, img: e.img || '', cue: e.cue || ''};
    const cl = CO.pick.client; CO.pick = null; CO.ed = {ex: CO.pre.day, meal:null}; CO.msg='';
    location.hash = '#/plan/' + cl;
  });
  document.querySelectorAll('[data-cancelpick]').forEach(b => b.onclick = () => { const cl = CO.pick ? CO.pick.client : ''; CO.pick = null; CO.msg=''; location.hash = cl ? '#/plan/'+cl : '#/home'; });
  document.querySelectorAll('[data-clearpre]').forEach(b => b.onclick = () => { CO.pre = null; render(); });
  document.querySelectorAll('[data-fpick]').forEach(b => b.onclick = () => { CO.fsel = b.dataset.fpick; render(); });
  document.querySelectorAll('[data-fprice]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const id = b.dataset.fprice; CO.fprice = (CO.fprice === id ? null : id); render(); });
  document.querySelectorAll('[data-fpsave]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const v = (document.getElementById('fp-v') || {}).value; const n = parseFloat(String(v).replace(',', '.')); if(!isFinite(n) || n < 0){ CO.msg = 'اكتب سعر صحيح'; render(); return; } const o = egpGet(); o[b.dataset.fpsave] = {p: Math.round(n*100)/100, d: todayISO()}; egpSet(o); CO.fprice = null; CO.msg = 'اتحفظ السعر ✓'; render(); });
  document.querySelectorAll('[data-fpclear]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const o = egpGet(); delete o[b.dataset.fpclear]; egpSet(o); CO.fprice = null; render(); });
  document.querySelectorAll('[data-fpcancel]').forEach(b => b.onclick = (e) => { e.stopPropagation(); CO.fprice = null; render(); });
  document.querySelectorAll('[data-clearfsel]').forEach(b => b.onclick = () => { CO.fsel = null; render(); });
  document.querySelectorAll('[data-cancelfpick]').forEach(b => b.onclick = () => { const cl = CO.fpick ? CO.fpick.client : ''; CO.fpick = null; CO.msg=''; location.hash = cl ? '#/plan/'+cl : '#/home'; });
  const fqEl = document.getElementById('fq');
  if(fqEl) fqEl.oninput = () => { CO.fq = fqEl.value; const q = CO.fq.trim().toLowerCase(); let n=0; document.querySelectorAll('.fitem').forEach(r => { const hit = !q || (r.dataset.n||'').includes(q); r.style.display = hit ? '' : 'none'; if(hit) n++; }); const c = document.getElementById('fcount'); if(c) c.textContent = n; };
  const fdq = document.getElementById('fd-q');
  if(fdq) fdq.oninput = () => { CO.fq = fdq.value; const q = CO.fq.trim().toLowerCase(); document.querySelectorAll('.eform .frow').forEach(r => { const hit = !q || (r.dataset.n||'').includes(q); r.style.display = hit ? '' : 'none'; }); };
  const fdg = document.getElementById('fd-g');
  if(fdg) fdg.oninput = () => { const f = CO.fsel ? FOOD_BY[CO.fsel] : null; const k = document.getElementById('fd-k'); if(f && k) k.textContent = (+fdg.value ? Math.round(f.k * (+fdg.value) / 100) + ' سعرة للكمية دي' : ''); };
  document.querySelectorAll('[data-addday]').forEach(b => b.onclick = () => { const d = planData(pid); d.progs.push({name:{ar:'يوم ' + (d.progs.length+1)}, title:'', ex:[]}); CO.msg=''; savePlan(pid); });
  document.querySelectorAll('[data-delday]').forEach(b => b.onclick = () => { const d = planData(pid); d.progs.splice(+b.dataset.delday,1); CO.ed={ex:null,meal:null}; CO.msg=''; savePlan(pid); });
  document.querySelectorAll('[data-delex]').forEach(b => b.onclick = () => { const d = planData(pid), ij = b.dataset.delex.split(':').map(Number); if(d.progs[ij[0]]) (d.progs[ij[0]].ex||[]).splice(ij[1],1); CO.msg=''; savePlan(pid); });
  document.querySelectorAll('[data-mtime]').forEach(inp => inp.onchange = () => {
    const d = planData(pid), i = +inp.dataset.mtime;
    const v = String(inp.value || '').trim();
    if(v && !/^\d{1,2}:\d{2}$/.test(v)){ CO.msg = 'اكتب الوقت زي 13:00'; render(); return; }
    if(d.meals[i]) d.meals[i].time = v;
    CO.msg = ''; savePlan(pid);
  });
  document.querySelectorAll('[data-addmeal]').forEach(b => b.onclick = () => { const d = planData(pid), nm=(document.getElementById('ml-n')||{}).value||''; if(!nm.trim()){CO.msg='اكتب اسم الوجبة';render();return;} d.meals.push({id:'m'+Date.now(), n:{ar:nm.trim()}, items:[]}); CO.msg=''; savePlan(pid); });
  document.querySelectorAll('[data-delmeal]').forEach(b => b.onclick = () => { const d = planData(pid); d.meals.splice(+b.dataset.delmeal,1); CO.ed={ex:null,meal:null}; CO.msg=''; savePlan(pid); });
  document.querySelectorAll('[data-additem]').forEach(b => b.onclick = () => { CO.ed = {ex:null, meal:+b.dataset.additem}; CO.msg=''; render(); });
  document.querySelectorAll('[data-addfood]').forEach(b => b.onclick = () => { const d = planData(pid), i=+b.dataset.addfood, g=+(document.getElementById('fd-g')||{}).value||0; if(!CO.fsel){CO.msg='اختار صنف الأول';render();return;} if(!g){CO.msg='اكتب الجرام';render();return;} d.meals[i].items = d.meals[i].items||[]; d.meals[i].items.push({f:CO.fsel, g:g}); CO.fsel=null; CO.fq=''; CO.ed={ex:null,meal:null}; CO.msg=''; savePlan(pid); });
  document.querySelectorAll('[data-delfood]').forEach(b => b.onclick = () => { const d = planData(pid), ij=b.dataset.delfood.split(':').map(Number); if(d.meals[ij[0]]) (d.meals[ij[0]].items||[]).splice(ij[1],1); CO.msg=''; savePlan(pid); });
}

function bindGate(){
  const google = document.getElementById('g-google');
  if(google) google.onclick = async () => {
    gate.googleBusy = true; gate.err=''; render();
    try{ await googleAuthorize(); }
    catch(e){ gate.googleBusy=false; gate.googleHide=true; gate.err='مش قادر أفتح تسجيل الدخول بجوجل. تأكد من الاتصال وحاول تاني.'; render(); }
  };
  const sw = document.getElementById('g-switch');
  if(sw) sw.onclick = () => { gate.mode = gate.mode==='in'?'reg':'in'; gate.err=''; render(); };
  const go = document.getElementById('g-go');
  if(go) go.onclick = async () => {
    gate.u = (document.getElementById('g-u').value||'').trim();
    gate.p = document.getElementById('g-p').value||'';
    const nEl = document.getElementById('g-n'); gate.n = nEl ? nEl.value.trim() : '';
    if(gate.u.length < 3 || gate.p.length < 8){ gate.err='رقم الموبايل 3 أرقام على الأقل، وكلمة السر 8 حروف على الأقل'; render(); return; }
    gate.busy = true; gate.err=''; render();
    const r = gate.mode==='in' ? await signIn(gate.u, gate.p) : await signUp(gate.u, gate.p, gate.n);
    gate.busy = false;
    if(!r.ok){ gate.err = r.err; render(); return; }
    ACC.adding = false;
    await boot();
  };
}

async function boot(){
  if(!sessLoad()){ render(); return; }
  render();
  setTimeout(() => { if(!D.ready && !D.err){ D.err = 'الاتصال بطيء — حدّث الصفحة وحاول تاني'; D.ready = true; render(); } }, 15000);
  try{
    D.me = await me();
    if(!D.me){ await signOut(); D.me = null; D.ready = false; render(); return; }
    if(isStaff(D.me.role)){ await loadCoach(); await loadCoachEx(); } else await loadData();
    accRemember();
  }catch(e){ await signOut(); D.me = null; D.ready = false; D.err = String(e && e.message || e); }
  D.ready = true;
  render();
}

addEventListener('hashchange', () => { if(state.sess){ state.sess=null; clearInterval(tmr); } const h=(location.hash||'#/home').slice(2) || 'home'; const p=h.split('/'); state.tab = p[0] || 'home'; state.arg = p[1] || ''; CO.msg=''; CO.ed = CO.pre ? {ex:CO.pre.day, meal:null} : {ex:null,meal:null}; render(); });
if('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
assetLoad().then(() => { try{ render(); }catch(e){} });
authCallback().then(result => {
  if(!result.ok){ gate.err=result.err||'تعذر تسجيل الدخول بجوجل.'; gate.googleHide=true; }
  else if(result.callback){ gate.googleHide=false; gate.googleBusy=false; }
}).catch(() => {
  gate.err='حصل خطأ أثناء استلام حساب جوجل. جرّب تسجيل الدخول مرة تانية.';
  gate.googleHide=true;
}).finally(() => boot());

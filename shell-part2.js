/* NRV shell.js — part 2 of 2 (continues from shell-part1.js). */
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
  {k:'full',  n:'الباقة الشاملة', s:'تمرين + تغذية + متابعة يومية', p:'1500', f:['برنامج تدريبي شهري','خطة أكل محسوبة','متابعة يومية وتقرير أسبوعي'], best:1},
  {k:'vip',   n:'باقة VIP', s:'متابعة شخصية مع الكابتن — لحد ١٠ عملاء', p:'2000', f:['كل مميزات الشاملة','متابعة شخصية من الكابتن','أولوية في الرد','خطة تتغير كل أسبوع'], vip:1}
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
      ${p.best?'<div class="ptag">⭐ الأكثر اشتراكًا</div>':''}${p.vip?'<div class="ptag vip">👑 VIP</div>':''}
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
const isHome = e => !!(e && e._home);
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
  return `<div class="body">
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
  return `<div class="body">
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
  if(!e) return `<div class="body"><div class="card"><div class="muted">التمرين مش موجود.</div></div><a class="cta" href="#/lib" style="text-decoration:none">رجوع للمكتبة</a></div>`;
  const steps = String(e.cue || '').split(/\.\s*/).map(x=>x.trim()).filter(Boolean);
  return `<div class="body">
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
  credits:['مصادر الصور', '🖼️', screenCredits],
  home:['الرئيسية', IC.home, screenHome], food:['التغذية', IC.food, screenFood],
  train:['التمارين', IC.train, screenTrain], prog:['تقدمي', IC.prog, screenProg],
  acc:['حسابي', IC.acc, screenAcc], packs:['الباقات', IC.prog, screenPacks],
  lib:['مكتبة التمارين', IC.train, screenLib], ex:['التمرين', IC.train, screenEx],
  start:['بياناتك', IC.acc, screenStart]
};

function screenCoachFoodLib(){
  const q = (CO.fq || '').trim().toLowerCase();
  const list = FOODS.filter(f => !q || (f.ar||'').toLowerCase().includes(q) || (f.en||'').toLowerCase().includes(q));
  const picking = !!CO.fpick;
  const back = picking ? `<button class="pill" data-cancelfpick="1">→ رجوع للبرنامج</button>` : `<a class="pill" href="#/home" style="text-decoration:none">→ لوحة التحكم</a>`;
  return `<div class="body">
    <div class="card tight"><div class="between">${back}<div style="font-weight:600">مكتبة الأكل</div></div>
      <div class="muted" style="font-size:11px;margin-top:6px">${picking?'اختار صنف واكتب الجرام عشان ينزل في وجبة العميل':'السعرات لكل 100 جرام صافي'} · <span id="fcount">${list.length}</span> صنف</div></div>
    <div class="card tight"><input id="fq" class="srch" value="${esc(CO.fq||'')}" placeholder="ابحث عن صنف.. (فول، رز، فراخ)"></div>
    <div class="flist big">${list.slice(0,(CO.fn||40)).map(f=>{
      const pr = priceOf(f.id), ed = CO.fprice === f.id;
      return `<div class="fitem" data-n="${esc(((f.ar||"")+" "+(f.en||"")).toLowerCase())}">
        <button class="frow" data-fpick="${esc(f.id)}">${assetEntry('food',f.id)?`<span class="fthumb">${assetImg(assetEntry('food',f.id),{alt:f.ar,sizes:'48px'})}</span>`:''}<span class="fn">${esc(f.ar)}<em>${esc(f.en)}</em></span><span class="fk">${f.k} سعرة<em>لكل 100جم</em>${f.u?`<em>${esc(f.u)} ≈ ${f.g} جم</em>`:''}</span></button>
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
  const pts = weekPts(), W = 340, H = 176, padR = 10, padT = 20, padB = 26, padL = 34;
  const iw = W - padR - padL, ih = H - padT - padB;
  const X = i => padL + iw - (iw * i / (pts.length - 1 || 1));
  const Y = v => padT + ih - (ih * v / 100);
  const path = k => { let s = '', open = false; pts.forEach((p, i) => { if(p[k] == null){ open = false; return; } s += (open ? ' L' : ' M') + X(i).toFixed(1) + ' ' + Y(p[k]).toFixed(1); open = true; }); return s; };
  const grid = [0,25,50,75,100].map(v => `<line x1="${padL}" x2="${W-padR}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.06)" stroke-width="1"/><text x="${padL-6}" y="${Y(v)+3.4}" fill="#8C99AF" font-size="9" text-anchor="end" direction="ltr">${v}%</text>`).join('');
  const axis = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H-padB}" stroke="rgba(233,192,122,.18)" stroke-width="1"/>`;
  const dots = k => pts.map((p, i) => p[k] == null ? '' : `<circle cx="${X(i).toFixed(1)}" cy="${Y(p[k]).toFixed(1)}" r="2.6" fill="${k === 't' ? '#ff8a1f' : '#8fa3c8'}"/>`).join('');
  const labels = pts.map((p, i) => `<text x="${X(i).toFixed(1)}" y="${H-8}" fill="#93a0b8" font-size="8.5" text-anchor="middle">${p.lbl}</text>`).join('');
  const none = pts.every(p => p.t == null && p.f == null);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${grid}${axis}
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
  return `<div class="body">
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
  const ex = chk ? (chk.exercise === 'done' ? 'اتمرن' : chk.exercise === 'partial' ? 'جزئي' : chk.exercise === 'rest' ? 'راحة' : '—') : '—';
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
  return `<div class="body">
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
  return `<div class="body">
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
          <div class="muted" style="font-size:11px">${esc((s && s.plan_name) || 'بدون باقة')} · ${adh == null ? 'مفيش متابعة' : adh + '% التزام'}${ch ? ' · آخر متابعة ' + esc(ch.day.slice(5)) : ''}</div>
          ${adh == null ? '' : `<div class="adh" title="${adh}% التزام"><i style="width:${Math.max(3, Math.min(100, adh))}%;background:${adh >= 80 ? '#39D98A' : adh >= 50 ? 'var(--accent)' : '#FF5C5C'};color:${adh >= 80 ? '#39D98A' : adh >= 50 ? 'var(--accent)' : '#FF5C5C'}"></i></div>`}</div>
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
  const canDel = isAdmin(D.me.role) || (isStaff(D.me.role) && (c.coach_id === D.me.id || !c.coach_id));
  const pend = !!(s && s.status === 'pending_review');
  const statusBadge = a ? `<span class="sbadge on">نشط</span>`
    : pend ? `<span class="sbadge pend">طلب معلق</span>`
    : (s && s.status === 'rejected') ? `<span class="sbadge off">الطلب مرفوض</span>`
    : `<span class="sbadge off">بدون اشتراك</span>`;
  const packLine = a
    ? `<div class="cl-pack"><span class="cl-crown">♛</span>${esc(a.plan_name || 'مشترك')}${left != null ? `<span class="dot">·</span>باقي ${left} يوم` : ''}</div>`
    : `<div class="cl-pack off"><span class="cl-crown">♛</span>${pend ? 'طلب اشتراك مستني مراجعتك' : 'مفيش اشتراك شغال'}</div>`;
  const rev = pend ? `<div class="card cl-rev">
      <div class="h2"><span class="ico cl-ic">${ICO('receipt')}</span>طلب اشتراك محتاج مراجعة</div>
      <div class="cl-rev-row">
        <div>
          <div class="cl-rev-name">${esc(s.plan_name || '')}</div>
          <div class="muted"><span dir="ltr" style="unicode-bidi:isolate">${esc(String(s.created_at || '').slice(0,10))}</span> · ${esc(s.price_egp || '')} جنيه</div>
        </div>
        ${s.proof_path ? `<button class="pill" data-proof="${esc(s.proof_path)}">إثبات الدفع</button>` : `<span class="muted" style="font-size:11px">مفيش صورة</span>`}
      </div>
      ${hasActiveSub(s) ? `<div class="muted" style="font-size:11px;margin-top:8px;color:var(--gold)">عنده باقة شغالة بالفعل</div>` : ''}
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
    <div class="card cl-hero">
      <div class="cl-top">
        <div class="cl-av">${esc(nm.slice(0,1))}</div>
        <div class="cl-id">
          <div class="cl-name">${esc(nm)}</div>
          <div class="cl-user" dir="ltr">${esc(c.username || '')}</div>
        </div>
        ${statusBadge}
      </div>
      ${packLine}
      <div class="cl-acts">
        <a class="pill" href="#/plan/${esc(id)}" style="text-decoration:none">تعديل البرنامج</a>
        ${pend && s.proof_path ? `<button class="pill" data-proof="${esc(s.proof_path)}">إثبات الدفع</button>` : `<a class="pill" href="#/clients" style="text-decoration:none">كل العملاء</a>`}
        ${canDel ? `<button class="pill danger" data-delclient="${esc(id)}">حذف</button>` : ''}
      </div>
      ${canDel && CO.del === id ? `<div class="cl-del">
        <div class="muted" style="color:#ff9c9c;font-size:12px">متأكد إنك عايز تحذف «${esc(nm)}»؟ الحساب وكل بياناته هيروحوا.</div>
        <div class="rvbtns"><button class="nob" data-delok="${esc(id)}">تأكيد الحذف نهائي</button><button class="pill" data-delcancel="1">إلغاء</button></div>
        ${CO.msg ? `<div class="muted" style="margin-top:8px">${esc(CO.msg)}</div>` : ''}
      </div>` : ''}
    </div>
    <div class="tiles">
      <div class="tile"><div class="t-ic"><span class="ic">${ICO('target')}</span></div><div class="t-v">${adh == null ? '—' : adh + '<small>%</small>'}</div><div class="t-l">الالتزام</div></div>
      <div class="tile"><div class="t-ic"><span class="ic">${ICO('scale')}</span></div><div class="t-v">${lastM ? lastM.weight_kg : '—'}${lastM ? '<small>كجم</small>' : ''}</div><div class="t-l">آخر وزن</div></div>
      <div class="tile"><div class="t-ic"><span class="ic">${ICO('check')}</span></div><div class="t-v">${ch.length}</div><div class="t-l">يوم متابعة</div></div>
      <div class="tile"><div class="t-ic"><span class="ic">${ICO('dumbbell')}</span></div><div class="t-v">${nEx}</div><div class="t-l">تمرين في البرنامج</div></div>
    </div>
    ${rev}
    <div class="card">
      <div class="between"><div class="h2"><span class="ico">${IC.train}</span>البرنامج</div>
        <a class="pill" href="#/plan/${esc(id)}" style="text-decoration:none">تعديل</a></div>
      <div class="cl-prog">
        <div><b>${nDays}</b><span>أيام تدريب</span></div><div class="vr"></div>
        <div><b>${nEx}</b><span>تمرين</span></div><div class="vr"></div>
        <div><b>${nMeals}</b><span>وجبات</span></div>
      </div>
      <div class="muted" style="font-size:11px">${nDays || nMeals ? 'البرنامج متولّد على حساب العميل وبيظهر له فورًا.' : 'لسه مفيش برنامج على حساب العميل.'}</div>
    </div>
    <div class="card">
      <div class="h2"><span class="ico">${IC.prog}</span>المتابعة اليومية</div>
      <div class="adhere">${adh == null ? '<span class="muted">مفيش متابعة مسجلة</span>' : `<b>${adh}%</b><span class="muted">متوسط الالتزام آخر أسبوعين</span>`}</div>
      ${ch.length ? ch.slice(0, 8).map(r => `<div class="chkrow"><span class="d">${esc(r.day.slice(5))}</span>
        <span class="t">${r.exercise === 'done' ? 'تمرين ✓' : (r.exercise === 'rest' ? 'راحة' : (r.exercise === 'none' ? 'متمرنش' : '—'))}</span>
        <span class="t">${r.nutrition === 'yes' ? 'أكل ✓' : (r.nutrition === 'part' ? 'جزئي' : (r.nutrition === 'no' ? 'مخالف' : '—'))}</span>
        <span class="w">${r.water_l != null ? r.water_l + ' ل' : '—'}</span></div>${r.note ? `<div class="cnote">${esc(r.note)}</div>` : ''}`).join('') : `<div class="empty">مفيش متابعة لسه</div>`}
    </div>
    <div class="card">
      <div class="h2"><span class="ico">${ICO('ruler')}</span>القياسات</div>
      ${lastM ? `<div class="meas meas-4">
        <div class="m"><span class="muted">وزن</span><b>${lastM.weight_kg} كجم</b></div><div class="vr"></div>
        <div class="m"><span class="muted">وسط</span><b>${lastM.waist_cm || '—'}</b></div><div class="vr"></div>
        <div class="m"><span class="muted">صدر</span><b>${lastM.chest_cm || '—'}</b></div><div class="vr"></div>
        <div class="m"><span class="muted">ذراع</span><b>${lastM.arm_cm || '—'}</b></div></div>
        <div class="muted" style="font-size:11px;margin-top:10px">آخر قياس <span dir="ltr" style="unicode-bidi:isolate">${esc(lastM.day)}</span>${prevM ? ' · الفرق ' + (lastM.weight_kg - prevM.weight_kg > 0 ? '+' : '') + (lastM.weight_kg - prevM.weight_kg).toFixed(1) + ' كجم' : ''}</div>`
        : `<div class="empty">مفيش قياسات لسه</div>`}
    </div>
    ${prefsCard(id)}
    <div class="card">
      <div class="h2"><span class="ico">${ICO('spark')}</span>توليد البرنامج من بيانات البداية</div>
      <div class="muted" style="font-size:11px;margin-top:6px">${CO.intakes && CO.intakes[id] ? 'البيانات موجودة — التوليد يكتب البرنامج على حسابه وبيظهر له فورًا' : 'مفيش بيانات بداية لسه، مش هينفع التوليد'}</div>
      <button class="okb" data-genprog="${esc(id)}" style="margin-top:10px;width:100%"${CO.intakes && CO.intakes[id] ? '' : ' disabled'}>ولّد البرنامج دلوقتي</button>
      ${CO.genmsg ? `<div class="muted" style="margin-top:8px">${esc(CO.genmsg)}</div>` : ''}
    </div>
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
  return `<div class="body">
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
  if(!SB.sess || ACC.adding){ app.innerHTML = screenGate(); bindGate(); return; }
  if(!D.ready){ app.innerHTML = header('NRV','') + `<div class="body"><div class="card"><div class="sk-card"><div class="sk sk-line" style="width:44%"></div><div class="sk sk-line" style="width:76%"></div><div class="sk sk-line" style="width:58%"></div></div></div></div>`; return; }
  if(!D.me){ app.innerHTML = header('NRV','') + `<div class="body"><div class="card"><div class="h2">مش قادر أجيب بيانات حسابك</div><div class="muted" style="margin-top:6px">اتأكد من النت وجرّب تاني.</div></div><button class="cta" id="reload-app">تحديث</button></div>`; const rb = document.getElementById('reload-app'); if(rb) rb.onclick = () => location.reload(); return; }
  if(D.me && isStaff(D.me.role)){
    if(!CO.ready){ app.innerHTML = coachHeader() + `<div class="body"><div class="card"><div class="sk-card"><div class="sk sk-line" style="width:44%"></div><div class="sk sk-line" style="width:76%"></div><div class="sk sk-line" style="width:58%"></div></div></div></div>`; return; }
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
  /* the home screen carries its own top bar; every other screen keeps the shared header,
     and an open training log always keeps its own header */
  const hdr = (!state.sess && state.tab === 'home') ? homeTop() : header(s[0], s[1]);
  app.innerHTML = hdr + s[2]() + nav();
  bind();
}

const NRV_BUILD = 'v144';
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
  const lg = document.querySelector('[data-lang]');
  if(lg) lg.onclick = () => langSheet();
  const lo = document.getElementById('logout');
  if(lo) lo.onclick = async () => { await signOut(); D.ready=false; D.me=null; render(); };
  document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{state.day=+b.dataset.day;render()});
  const lq = document.getElementById('lq');
  if(lq) lq.oninput = () => { const q = lq.value.trim().toLowerCase(); LIB.q = lq.value; LIB.n = 40; let n = 0; document.querySelectorAll('.libcard').forEach(a => { const hit = !q || (a.dataset.q||'').includes(q); a.style.display = hit ? '' : 'none'; if(hit) n++; }); const c = document.getElementById('libcount'); if(c) c.textContent = n; };
  document.querySelectorAll('[data-credits]').forEach(el => el.onclick = () => { location.hash = '#/credits'; });
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { LIB.g = (LIB.g === b.dataset.g ? '' : b.dataset.g); LIB.n = 40; render(); });
  document.querySelectorAll('[data-libmore]').forEach(b => b.onclick = () => { LIB.n = (LIB.n||40) + 40; render(); });
  document.querySelectorAll('[data-fmore]').forEach(b => b.onclick = () => { CO.fn = (CO.fn||40) + 40; render(); });
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { LIB.mode = b.dataset.mode; render(); });
  const sw0 = document.getElementById('startw'); if(sw0) sw0.onclick=startSession;
  if(state.sess) bindLog();
  document.querySelectorAll('[data-meal]').forEach(b=>b.onclick=()=>{const o=eatenGet();o[b.dataset.meal]=!o[b.dataset.meal];eatenSet(o);render()});
  document.querySelectorAll('[data-fu]').forEach(b=>b.onclick=()=>{ const n=document.getElementById('fu-note'); if(n) FU.note=n.value; FU[b.dataset.fu]=(FU[b.dataset.fu]===b.dataset.v)?'':b.dataset.v; FU.msg=''; render(); });
  const fs=document.getElementById('fu-save'); if(fs) fs.onclick=fuSave;
  const hb=document.getElementById('hv-bell'); if(hb) hb.onclick=()=>{
    const pend = D.sub && (D.sub.status==='pending_review' || D.sub.status==='rejected');
    if(pend) location.hash='#/packs'; else hvToast('مفيش إشعارات جديدة');
  };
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
boot();

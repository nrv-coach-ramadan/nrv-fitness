'use strict';
// NRV energy engine: from the InBody report to a daily calorie and macro plan.
// Pure functions, no DOM, no network, so it can be tested on its own and reused by the coach view.
// Sources: Mifflin-St Jeor for BMR (the report's own BMR wins when it has one), standard activity
// multipliers for TDEE, MET values for exercise burn, and 7700 kcal per kg of body mass for projections.
(function (root) {
  const KCAL_PER_KG = 7700;

  const ACTIVITY = {
    sedentary: { f: 1.2, ar: 'قاعد أغلب اليوم' },
    light: { f: 1.375, ar: 'نشاط خفيف: تمرين ١–٣ أيام' },
    moderate: { f: 1.55, ar: 'نشاط متوسط: تمرين ٣–٥ أيام' },
    high: { f: 1.725, ar: 'نشاط عالي: تمرين ٦–٧ أيام' },
    athlete: { f: 1.9, ar: 'شديد: تمرين مرتين في اليوم' }
  };

  // MET values by exercise family. Conservative on purpose: the app shows an estimate, not a promise.
  const MET = {
    strength: 5.0,        // weights, moderate effort with rest between sets
    strengthHard: 6.0,    // heavy compounds, short rests
    bodyweight: 4.0,
    cardioMachine: 7.0,   // treadmill/bike/elliptical, moderate
    intervals: 9.0,       // HIIT / sprint intervals including recovery
    walk: 3.5,
    jog: 7.0,
    run: 9.8,
    jumpRope: 11.0,
    stretch: 2.3
  };

  const GOALS = {
    cut: { ar: 'نزول', pct: -0.15 },     // 15% below maintenance
    recomp: { ar: 'ثبات وإعادة تشكيل', pct: 0 },
    gain: { ar: 'زيادة', pct: 0.10 }     // 10% above maintenance
  };

  function mifflin(weightKg, heightCm, age, sex) {
    if (!(weightKg > 0) || !(heightCm > 0) || !(age > 0)) return null;
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return Math.round(base + (sex === 'female' ? -161 : 5));
  }

  // BMR: the InBody figure when the report gave one, otherwise Mifflin-St Jeor.
  function bmr(inbody, profile) {
    if (inbody && inbody.bmr) return { value: inbody.bmr, from: 'report' };
    const v = mifflin(profile.weightKg, profile.heightCm, profile.age, profile.sex);
    return v ? { value: v, from: 'mifflin' } : null;
  }

  function tdee(bmrValue, activityKey) {
    const a = ACTIVITY[activityKey] || ACTIVITY.light;
    return Math.round(bmrValue * a.f);
  }

  // Exercise burn in kcal: MET * 3.5 * kg / 200 * minutes
  function exerciseBurn(weightKg, met, minutes) {
    if (!(weightKg > 0) || !(minutes > 0)) return null;
    return Math.round((met * 3.5 * weightKg / 200) * minutes);
  }

  // Daily plan. Protein is set per kg of LEAN mass (not total weight), which is the sane basis for a
  // high-body-fat client: 1.8 g/kg lean for a cut, 1.6 for maintenance, 2.0 for a gain phase.
  function plan(o) {
    const goal = GOALS[o.goal] ? o.goal : 'recomp';
    const b = o.bmrValue;
    if (!b) return null;
    const maint = tdee(b, o.activity);
    let target = Math.round(maint * (1 + GOALS[goal].pct));
    const floor = Math.round(b * 1.1);              // never below 110% of BMR
    if (target < floor) target = floor;
    const lean = o.leanKg && o.leanKg > 0 ? o.leanKg : null;
    const pPerKg = goal === 'cut' ? 1.8 : goal === 'gain' ? 2.0 : 1.6;
    const protein = Math.round((lean || o.weightKg * 0.8) * pPerKg);
    const fat = Math.round(target * 0.27 / 9);
    const carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
    const delta = target - maint;
    const weeksToKg = delta === 0 ? null : Math.round((KCAL_PER_KG / (Math.abs(delta) * 7)) * 10) / 10;  // weeks to move 1 kg
    return {
      goal, goalAr: GOALS[goal].ar, maintenance: maint, target,
      proteinG: protein, fatG: fat, carbsG: carbs,
      deltaKcal: delta,
      kgPerWeek: delta === 0 ? 0 : Math.round((delta * 7 / KCAL_PER_KG) * 100) / 100,
      weeksPerKg: weeksToKg
    };
  }

  // Plain-language analysis of the report, for the client card and the coach view.
  function analyse(ib, profile) {
    const out = [];
    if (!ib) return out;
    if (ib.fat != null && ib.fat > 30) out.push({ k: 'fat', level: 'high', ar: 'نسبة الدهون مرتفعة' });
    else if (ib.fat != null && ib.fat > 20) out.push({ k: 'fat', level: 'mid', ar: 'نسبة الدهون أعلى من المدى المريح' });
    else if (ib.fat != null) out.push({ k: 'fat', level: 'good', ar: 'نسبة الدهون في المدى الجيد' });
    if (ib.visc != null && ib.visc > 9) out.push({ k: 'visc', level: 'high', ar: 'الدهون الحشوية مرتفعة' });
    if (ib.bmi != null && ib.bmi >= 30) out.push({ k: 'bmi', level: 'high', ar: 'مؤشر كتلة الجسم في نطاق السمنة' });
    if (ib.seg) {
      const pairs = [['armR', 'armL', 'الذراعين'], ['legR', 'legL', 'الساقين']];
      for (const [a, b, label] of pairs) {
        const x = ib.seg[a], y = ib.seg[b];
        if (x && y && x.pct && y.pct) {
          const diff = Math.abs(x.pct - y.pct);
          if (diff >= 5) out.push({ k: 'asym-' + a, level: 'mid', ar: 'فرق ملحوظ بين ' + label + ' (' + diff.toFixed(1) + '%)' });
        }
      }
    }
    return out;
  }

  const api = { ACTIVITY, MET, GOALS, KCAL_PER_KG, mifflin, bmr, tdee, exerciseBurn, plan, analyse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NRVEnergy = api;
})(typeof window !== 'undefined' ? window : globalThis);

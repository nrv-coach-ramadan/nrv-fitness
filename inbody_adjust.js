/* NRV — automatic InBody adjustment.
   Pure functions, no DOM, no network, so the rules can be tested on their own.

   The coach's rules (recorded 2026-12-29):
   - healthy loss = 0.5% to 1% of bodyweight per week
   - two weeks with no loss        -> cut calories 10-15% or add cardio
   - loss faster than 1.5%/week    -> raise calories
   - protein stays 1.6-2.2 g per kg of lean mass
   - training volume follows the muscle change (SMM down -> less cardio, hold volume;
     SMM up -> a little more volume)
   Every change keeps a before/after copy. */
(function (root) {
  'use strict';
  var KG = 7700; /* kcal in a kg of fat */

  function pct(part, whole) { return whole > 0 ? (part / whole) * 100 : 0; }
  function round(x) { return Math.round(x); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  /* weeks between two ISO dates, never below one day */
  function weeksBetween(fromISO, toISO) {
    var a = new Date(fromISO).getTime(), b = new Date(toISO).getTime();
    var d = Math.abs(b - a) / 864e5;
    return Math.max(1 / 7, d / 7);
  }

  /* weekly weight change as a percentage of the starting weight */
  function ratePct(prevKg, nextKg, weeks) {
    if (!(prevKg > 0) || !(weeks > 0)) return 0;
    return ((nextKg - prevKg) / weeks / prevKg) * 100;
  }

  function leanKg(weightKg, bodyFatPct) {
    if (!(weightKg > 0)) return null;
    if (!(bodyFatPct > 0) || bodyFatPct >= 60) return null;
    return weightKg * (1 - bodyFatPct / 100);
  }

  /* protein grams per day, 1.6-2.2 g per kg of lean mass */
  function proteinG(weightKg, bodyFatPct, goal) {
    var lean = leanKg(weightKg, bodyFatPct);
    if (!lean) return null;
    var perKg = goal === 'gain' ? 2.0 : goal === 'cut' ? 2.2 : 1.8;
    return round(clamp(lean * perKg, lean * 1.6, lean * 2.2));
  }

  /* The decision. prev/next are {day, weightKg, fatPct, smmKg}; plan is {kcal, protein_g, carbs_g, fat_g}. */
  function adjust(prev, next, plan, opts) {
    opts = opts || {};
    if (!prev || !next || !plan) return { ok: false, reason: 'بيانات ناقصة' };
    if (!(prev.weightKg > 0) || !(next.weightKg > 0)) return { ok: false, reason: 'الوزن مش مقروء' };

    var weeks = weeksBetween(prev.day, next.day);
    var rate = ratePct(prev.weightKg, next.weightKg, weeks);
    var lost = prev.weightKg - next.weightKg;
    var smmDelta = (next.smmKg > 0 && prev.smmKg > 0) ? next.smmKg - prev.smmKg : 0;
    var fatPctDelta = (next.fatPct > 0 && prev.fatPct > 0) ? next.fatPct - prev.fatPct : 0;

    var kcal = +plan.kcal || 0;
    var actions = [];
    var newKcal = kcal;
    var cardioAdd = 0;
    var volumeDelta = 0;

    if (!(kcal > 0)) return { ok: false, reason: 'الهدف السعري مش محسوب' };

    /* no loss at all, or weight went up while the goal is fat loss */
    if (rate > -0.1) {
      var cutPct = weeks >= 2 ? 0.15 : 0.10;
      newKcal = round(kcal * (1 - cutPct));
      actions.push('النزول وقف ' + (weeks >= 2 ? 'أسبوعين' : 'الأسبوع') + ' → قلل السعرات ' + round(cutPct * 100) + '%');
      cardioAdd = 2;
    } else if (rate < -1.5) {
      newKcal = round(kcal * 1.07);
      actions.push('النزول سريع (' + rate.toFixed(1) + '% في الأسبوع) → زوّد السعرات ٧٪');
    } else if (rate < -1.0) {
      newKcal = round(kcal * 1.04);
      actions.push('النزول أسرع من المعدل (' + rate.toFixed(1) + '% في الأسبوع) → زوّد السعرات ٤٪');
    } else if (rate >= -0.5) {
      /* inside the healthy band: hold, but nudge if it is the slow edge for two weeks */
      if (weeks >= 2 && rate > -0.7) {
        newKcal = round(kcal * 0.93);
        actions.push('النزول بطيء (' + rate.toFixed(1) + '% في الأسبوع) → قلل السعرات ٧٪');
      } else {
        actions.push('النزول في المعدل الصح (' + rate.toFixed(1) + '% في الأسبوع) → الهدف ثابت');
      }
    } else {
      actions.push('النزول في المعدل الصح (' + rate.toFixed(1) + '% في الأسبوع) → الهدف ثابت');
    }

    /* never go under the BMR floor the engine uses (110% of BMR) */
    var floor = opts.bmrFloor > 0 ? round(opts.bmrFloor * 1.1) : 0;
    if (floor && newKcal < floor) { newKcal = floor; actions.push('اتوقف عند حد أدنى ' + floor + ' سعرة (١١٠٪ من الـBMR)'); }

    /* muscle: losing muscle means too much deficit or too much cardio */
    if (smmDelta <= -0.6) {
      cardioAdd = Math.max(0, cardioAdd - 1);
      volumeDelta = -1;
      actions.push('الكتلة العضلية نزلت ' + Math.abs(smmDelta).toFixed(1) + ' كجم → قلل الكارديو وحافظ على الأوزان');
    } else if (smmDelta >= 0.6) {
      volumeDelta = 1;
      actions.push('الكتلة العضلية زادت ' + smmDelta.toFixed(1) + ' كجم → زوّد مجموعة واحدة في التمارين الأساسية');
    }

    var p = proteinG(next.weightKg, next.fatPct, opts.goal);
    var fatG = round((newKcal * 0.27) / 9);
    var carbsG = round(Math.max(0, (newKcal - (p || 0) * 4 - fatG * 9)) / 4);

    var out = {
      ok: true,
      weeks: +weeks.toFixed(1),
      ratePct: +rate.toFixed(2),
      weightDeltaKg: +(next.weightKg - prev.weightKg).toFixed(1),
      fatPctDelta: +fatPctDelta.toFixed(1),
      smmDeltaKg: +smmDelta.toFixed(1),
      actions: actions,
      cardioSessionsAdded: cardioAdd,
      volumeDelta: volumeDelta,
      before: { kcal: kcal, protein_g: +plan.protein_g || 0, carbs_g: +plan.carbs_g || 0, fat_g: +plan.fat_g || 0 },
      after: { kcal: newKcal, protein_g: p || +plan.protein_g || 0, carbs_g: carbsG, fat_g: fatG },
      projectedWeeklyKg: +(newKcal - kcal) === 0 ? +rate.toFixed(2) : +(((newKcal - kcal) * 7 / KG)).toFixed(2)
    };
    out.summary = actions.join(' · ');
    return out;
  }

  var api = { adjust: adjust, ratePct: ratePct, weeksBetween: weeksBetween, leanKg: leanKg, proteinG: proteinG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NRVInbodyAdjust = api;
})(typeof window !== 'undefined' ? window : globalThis);

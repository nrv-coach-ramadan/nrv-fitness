/* ==========================================================================
   NRV — Design layer runtime (preview branch: design-v1)
   Presentation only. It never reads or writes app data, never calls the
   network, and never changes what a screen does:
     - swaps emoji glyphs for brand icons (same stroke, same 24 grid)
     - counts numbers up on entry
     - fills the calorie / adherence rings from zero
     - turns bare "—" placeholders into designed ones
     - turns empty lists into an icon + line + action block
   ========================================================================== */
(function () {
  'use strict';

  /* ---- brand icon set: 24x24, stroke 1.8, round caps ---- */
  var P = {
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.6 20c.9-3.4 3.4-5.2 6.4-5.2s5.5 1.8 6.4 5.2"/><path d="M16.4 5.2a3.4 3.4 0 0 1 0 6.6"/><path d="M18 14.6c2 .6 3.3 2.3 3.8 5.4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    folder: '<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h7A1.5 1.5 0 0 1 19 10v7.5A1.5 1.5 0 0 1 17.5 19h-13A1.5 1.5 0 0 1 3 17.5z"/>',
    crown: '<path d="M3 8.5l3.6 2.9L12 5l5.4 6.4L21 8.5v8.6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9.5 4V2.5h5V4"/><path d="M8.6 10h6.8M8.6 14h6.8M8.6 18h4.2"/>',
    dumbbell: '<path d="M4 9v6M7 6.8v10.4M17 6.8v10.4M20 9v6M7 12h10"/>',
    utensils: '<path d="M7 3v8a2 2 0 0 0 4 0V3"/><path d="M9 11v10"/><path d="M16.5 3c-1.4 2-2 4-2 6 0 1.5.7 2.4 1.9 2.4s1.9-.9 1.9-2.4c0-2-.6-4-1.8-6z"/><path d="M16.4 11.4V21"/>',
    droplet: '<path d="M12 3.2s6 6.3 6 10.1A6 6 0 0 1 6 13.3C6 9.5 12 3.2 12 3.2z"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H19v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M8 4v16"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10" rx="2.4"/><path d="M8 10V7.6a4 4 0 0 1 8 0V10"/>',
    listchecks: '<path d="M4 7.2l2 2 3-3.2M4 15.2l2 2 3-3.2"/><path d="M12.5 8.4h7.5M12.5 16.4h7.5"/>',
    flame: '<path d="M12 3c3.1 3.6 5 6 5 9.1a5 5 0 0 1-10 0c0-1.7.6-3 1.7-4.3C9.9 6.5 12 5.1 12 3z"/><path d="M12 19.5c1.2-1 1.9-2 1.9-3.2 0-1-.6-1.9-1.9-3.1-1.3 1.2-1.9 2.1-1.9 3.1 0 1.2.7 2.2 1.9 3.2z"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    shield: '<path d="M12 3l7 3v6c0 4.2-3 7.2-7 9-4-1.8-7-4.8-7-9V6z"/><path d="M9 12.2l2.2 2.2 4-4.4"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4.2V8.6h-4.4"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.2 9.4V21h13.6V9.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    trophy: '<path d="M8 4h8v4.2a4 4 0 0 1-8 0z"/><path d="M8 5H5v1.8A3.2 3.2 0 0 0 8.2 10M16 5h3v1.8A3.2 3.2 0 0 1 15.8 10"/><path d="M12 12.2V16M9 20.5h6"/>',
    award: '<circle cx="12" cy="14.5" r="4.8"/><path d="M9.2 10L7 3h10l-2.2 7"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.1-3.5 3.8-5.3 7-5.3s5.9 1.8 7 5.3"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.6 12h16.8"/><path d="M12 3.6c2.3 2.4 3.5 5.3 3.5 8.4S14.3 18 12 20.4C9.7 18 8.5 15.1 8.5 12S9.7 6 12 3.6z"/>',
    message: '<path d="M4 6.4A2.4 2.4 0 0 1 6.4 4h11.2A2.4 2.4 0 0 1 20 6.4v7.2a2.4 2.4 0 0 1-2.4 2.4H9.4L5 19.6V6.4z"/>',
    check: '<path d="M4.6 12.6l4.9 4.9 9.9-10.4"/>',
    checkcircle: '<circle cx="12" cy="12" r="8.5"/><path d="M8.4 12.2l2.5 2.5 4.7-5.2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    star: '<path d="M12 3.6l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z"/>',
    smartphone: '<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.8 18.6h2.4"/>',
    activity: '<path d="M3 12.4h4l2.6-6.4 4 12.4 2.4-6h5"/>',
    repeat: '<path d="M4 10.4V8.6A2.6 2.6 0 0 1 6.6 6h11"/><path d="M15 3.4L18 6l-3 2.6"/><path d="M20 13.6v1.8A2.6 2.6 0 0 1 17.4 18h-11"/><path d="M9 20.6L6 18l3-2.6"/>',
    sprout: '<path d="M12 21v-7.4"/><path d="M12 13.6c0-3-2-5-5-5H5c0 3 2 5 5 5z"/><path d="M12 11.6c0-3 2-5 5-5h2c0 3-2 5-5 5z"/>',
    camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
    sparkles: '<path d="M11 3.6l1.6 4.3 4.3 1.6-4.3 1.6L11 15.4 9.4 11.1 5.1 9.5l4.3-1.6z"/><path d="M17.8 14.6l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8.4h6M9 12.4h6"/>',
    pencil: '<path d="M4 20.4l4.2-1L19.4 8.2a2.1 2.1 0 0 0-3-3L5.2 16.4z"/>',
    ruler: '<path d="M4 14.2L14.2 4l5.8 5.8L9.8 20z"/><path d="M9 9.2l2 2M11.8 6.4l2 2M6.2 12l2 2"/>',
    zap: '<path d="M13.2 2.6L5.4 13.4h5.6l-1 8 8-11h-5.6z"/>',
    barchart: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="M3 10h18M6.5 14.6h4"/>',
    mic: '<rect x="9" y="2.8" width="6" height="10.4" rx="3"/><path d="M5.4 11a6.6 6.6 0 0 0 13.2 0M12 17.6V21M9 21h6"/>',
    alert: '<path d="M12 4.2l9 15.6H3z"/><path d="M12 10v4.2M12 17h.01"/>',
    image: '<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17.4l5-4.4 4 3.4 3-2.4 4 3.4"/>',
    scale: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.4 12.6a3.6 3.6 0 0 1 7.2 0"/><path d="M12 12.6l2-2"/>',
    trending: '<path d="M3 17l6-6 4 4 7-7"/><path d="M14 8h6v6"/>',
    lungs: '<path d="M12 4.2v9"/><path d="M12 9.2c-1.6 0-3.1.5-3.9 2.3l-1.7 4.7a2.1 2.1 0 0 0 2.6 2.7L12 17.4"/><path d="M12 9.2c1.6 0 3.1.5 3.9 2.3l1.7 4.7a2.1 2.1 0 0 1-2.6 2.7L12 17.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    flag: '<path d="M5 21V3.4"/><path d="M5 4.4h9l-1.4 3.6H19l-2 4 2 4H5"/>',
    chev: '<path d="M15 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M8 5.4l10 6.6-10 6.6z"/>',
    book_open: '<path d="M3.5 5.6A2 2 0 0 1 5.5 4H11v16H5.5a2 2 0 0 0-2 1.6z"/><path d="M20.5 5.6A2 2 0 0 0 18.5 4H13v16h5.5a2 2 0 0 1 2 1.6z"/>',
    watch: '<circle cx="12" cy="12" r="6"/><path d="M9.4 6.2L9 3h6l-.4 3.2M9.4 17.8L9 21h6l-.4-3.2"/><path d="M12 9.6V12l1.8 1.2"/>'
  };

  var EMOJI = {
    '\u2713': 'check', '\u2714': 'check', '\u2705': 'checkcircle',
    '\u2715': 'x', '\u2716': 'x', '\u274C': 'x',
    '\u{1F4AA}': 'dumbbell', '\u{1F3CB}': 'dumbbell',
    '\u26A0': 'alert', '\u{1F6A8}': 'alert',
    '\u{1F37D}': 'utensils', '\u{1F373}': 'utensils',
    '\u{1F451}': 'crown', '\u{1F3C6}': 'trophy', '\u{1F396}': 'award',
    '\u{1F5BC}': 'image', '\u{1F3C3}': 'activity', '\u{1F3C1}': 'flag',
    '\u2600': 'sun', '\u{1F4A7}': 'droplet', '\u{1F4DA}': 'book',
    '\u{1F510}': 'lock', '\u{1F4CB}': 'clipboard', '\u{1F5C2}': 'folder',
    '\u{1F525}': 'flame', '\u{1F514}': 'bell', '\u{1F6E1}': 'shield',
    '\u{1F504}': 'refresh', '\u{1F3E0}': 'home', '\u{1F465}': 'users',
    '\u{1F3A4}': 'mic', '\u{1F5D3}': 'calendar', '\u{1F33E}': 'sprout',
    '\u{1F464}': 'user', '\u{1F310}': 'globe', '\u{1F4AC}': 'message',
    '\u2B50': 'star', '\u{1F4F1}': 'smartphone', '\u{1FAC1}': 'lungs',
    '\u{1F501}': 'repeat', '\u{1F331}': 'sprout', '\u{1F4F7}': 'camera',
    '\u2728': 'sparkles', '\u{1F9FE}': 'receipt', '\u{1F4DD}': 'pencil',
    '\u{1F4CF}': 'ruler', '\u26A1': 'zap', '\u{1F4CA}': 'barchart',
    '\u{1F4B3}': 'card', '\u{1F3AF}': 'target', '\u{1F4C2}': 'folder',
    '\u{1F4C5}': 'calendar', '\u{1F4E3}': 'bell', '\u{1F512}': 'lock',
    '\u{1F4C8}': 'trending', '\u2696': 'scale', '\u{1F9CD}': 'user',
    '\u{1F957}': 'utensils', '\u{1F966}': 'sprout', '\u{1F34E}': 'sprout'
  };

  function icon(name, cls) {
    if (window.nrvIcon) return window.nrvIcon(name, 18, cls || 'i');
    var p = P[name] || P.sparkles;
    return '<svg class="' + (cls || 'i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
  }

  var EMOJI_RE = /([\u2600-\u27BF\u2B00-\u2BFF\u{1F300}-\u{1FAFF}\uFE0F\u200D]+)/gu;

  function isEmojiToken(t) {
    var bare = t.replace(/[\uFE0F\u200D]/g, '').trim();
    return !!bare && !!EMOJI[bare];
  }

  /* ---------- 1. emoji -> brand icons ---------- */
  function swapEmoji(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !EMOJI_RE.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        EMOJI_RE.lastIndex = 0;
        var p = n.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        var tag = p.nodeName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'svg' || tag === 'SVG') return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('.ic,svg,.no-icons')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var text = node.nodeValue, out = '', last = 0, changed = false, m;
      EMOJI_RE.lastIndex = 0;
      while ((m = EMOJI_RE.exec(text))) {
        var tok = m[1];
        if (!isEmojiToken(tok)) continue;
        var name = EMOJI[tok.replace(/[\uFE0F\u200D]/g, '').trim()];
        out += text.slice(last, m.index);
        out += '<span class="ic">' + icon(name) + '</span>';
        last = m.index + tok.length;
        changed = true;
      }
      if (!changed) return;
      out += text.slice(last);
      var span = document.createElement('span');
      span.className = 'ic-line';
      span.innerHTML = out;
      node.parentNode.replaceChild(span, node);
    });
  }

  /* ---------- 2. calorie ring: number centred, unit beside ---------- */
  function tidyKring(root) {
    root.querySelectorAll('.kring').forEach(function (k) {
      if (k.dataset.tidy) return;
      k.dataset.tidy = '1';
      var box = k.firstElementChild;
      if (!box) return;
      var num = box.querySelector('b');
      var kids = Array.prototype.slice.call(box.children);
      var of = null, lbl = null, flame = null;
      kids.forEach(function (el) {
        if (el === num) return;
        var t = (el.textContent || '').trim();
        if (/^[\/\u2044]/.test(t)) of = el;
        else if (/سعرة|كالوري/.test(t)) lbl = el;
        else if (el.querySelector && el.querySelector('svg') || /^[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(t)) flame = el;
      });
      if (of) { of.className = 'kring-of'; }
      if (lbl) { lbl.className = 'kring-lbl'; }
      if (flame) {
        var wrap = document.createElement('div');
        wrap.className = 'ico';
        wrap.innerHTML = icon('flame');
        flame.parentNode.replaceChild(wrap, flame);
      }
      if (num && of) {
        var row = document.createElement('div');
        row.className = 'kring-num';
        box.insertBefore(row, num);
        row.appendChild(num);
        row.appendChild(of);
      }
    });
  }

  /* ---------- 3. bare dashes become designed placeholders ---------- */
  function fixDashes(root) {
    root.querySelectorAll('b,.num,.csv,.stat span,.muted').forEach(function (el) {
      if (el.dataset.na) return;
      if (el.children.length) return;
      var t = (el.textContent || '').trim();
      if (t !== '\u2014' && t !== '-' && t !== '\u2013') return;
      el.dataset.na = '1';
      el.classList.add('na');
      el.setAttribute('title', 'لسه مفيش بيانات');
    });
  }

  /* ---------- 4. empty states: icon + line + action ---------- */
  var EMPTY_RULES = [
    { re: /وزن|قياس/, ic: 'scale', a: { t: 'أضف قياس', h: '#/prog' } },
    { re: /أكل|وجب|تغذية|سعرات/, ic: 'utensils', a: { t: 'سجّل أكل', h: '#/food' } },
    { re: /تمرين|برنامج|تمارين/, ic: 'dumbbell', a: { t: 'شوف التمارين', h: '#/train' } },
    { re: /متابعة|سجل|تسجيل/, ic: 'clipboard', a: { t: 'سجّل النهارده', h: '#/home' } },
    { re: /عميل|مشترك/, ic: 'users', a: null },
    { re: /إشعار|تنبيه/, ic: 'bell', a: null },
    { re: /صورة|صور/, ic: 'image', a: null }
  ];

  function isCoach() {
    try { return !!(window.D && window.D.me && /coach|admin|staff/i.test(String(window.D.me.role || ''))); }
    catch (e) { return false; }
  }

  function enrichEmpty(root) {
    root.querySelectorAll('.empty').forEach(function (el) {
      if (el.dataset.ds) return;
      el.dataset.ds = '1';
      var text = (el.textContent || '').trim();
      if (!text) return;
      var rule = null;
      for (var i = 0; i < EMPTY_RULES.length; i++) { if (EMPTY_RULES[i].re.test(text)) { rule = EMPTY_RULES[i]; break; } }
      var name = rule ? rule.ic : 'sparkles';
      var action = rule && rule.a && !isCoach()
        ? '<a class="empty-a" href="' + rule.a.h + '">' + rule.a.t + '<span class="ic">' + icon('chev') + '</span></a>' : '';
      el.innerHTML = '<span class="empty-ic">' + icon(name) + '</span>' +
        '<span class="empty-t">' + text + '</span>' + action;
    });
  }

  /* ---------- 5. number count-up ---------- */
  function countUp(el, done) {
    var raw = (el.textContent || '').trim();
    var m = raw.match(/^(-?\d+(?:[.,]\d+)?)(.*)$/);
    if (!m) return;
    var target = parseFloat(m[1].replace(',', '.'));
    var suffix = m[2] || '';
    if (!isFinite(target) || target === 0 || Math.abs(target) > 99999) return;
    var dec = (m[1].split(/[.,]/)[1] || '').length;
    var start = performance.now(), dur = 620;
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      var v = target * e;
      el.textContent = (dec ? v.toFixed(dec) : Math.round(v)) + suffix;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = (dec ? target.toFixed(dec) : Math.round(target)) + suffix;
    }
    requestAnimationFrame(frame);
  }

  function animateNumbers(root) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var sel = '.kring b,.krem b,.ring .in b,.num,.stat b,.csv,.mnum b,.pprice b,.badge b,.cstat .csv';
    root.querySelectorAll(sel).forEach(function (el) {
      if (el.dataset.cu || el.children.length) return;
      el.dataset.cu = '1';
      countUp(el);
    });
  }

  /* ---------- 6. rings fill from zero ---------- */
  function animateRings(root) {
    root.querySelectorAll('.kring,.ring').forEach(function (el) {
      if (el.dataset.rf) return;
      el.dataset.rf = '1';
      var target = el.style.getPropertyValue('--p');
      if (!target) return;
      el.style.setProperty('--p', '0');
      void el.offsetWidth;
      requestAnimationFrame(function () { el.style.setProperty('--p', target); });
    });
  }

  /* ---------- 7. client rows: a gold progress rail from the badge colour ---- */
  /* an earned badge is the one whose caption is not a locked "(...)" note */
  function markBadges(root) {
    root.querySelectorAll('.badge').forEach(function (b) {
      if (b.dataset.bd) return;
      b.dataset.bd = '1';
      var cap = b.querySelector('span');
      var t = cap ? (cap.textContent || '').trim() : '';
      if (t && t.charAt(0) !== '(') b.classList.add('on');
    });
  }

  function tidyRows(root) {
    root.querySelectorAll('.clirow').forEach(function (row) {
      if (row.dataset.dr) return;
      row.dataset.dr = '1';
    });
  }

  function polish(root) {
    if (!root) return;
    swapEmoji(root);
    tidyKring(root);
    fixDashes(root);
    enrichEmpty(root);
    tidyRows(root);
    markBadges(root);
    animateRings(root);
    animateNumbers(root);
  }

  var pending = null;
  function schedule() {
    if (pending) return;
    pending = requestAnimationFrame(function () {
      pending = null;
      polish(document.getElementById('app') || document.body);
    });
  }

  /* accent variant: ?accent=gold  (or a saved choice) switches the whole palette */
  function bootAccent() {
    try {
      var q = new URLSearchParams(location.search).get('accent');
      if (q) { try { localStorage.setItem('nrv.accent', q); } catch (e) {} }
      var a = q || localStorage.getItem('nrv.accent') || 'gold';
      /* gold is the default (coach's pick). orange stays available as the alternate. */
      if (a === 'orange') document.documentElement.dataset.accent = 'orange';
      else document.documentElement.dataset.accent = 'gold';
    } catch (e) {}
  }
  bootAccent();

  function boot() {
    polish(document.getElementById('app') || document.body);
    var target = document.getElementById('app') || document.body;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { schedule(); return; }
      }
    }).observe(target, { childList: true, subtree: true });
    // route changes re-render #app; the observer above catches them
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.NRVIcons = { icon: icon, polish: polish };
})();

/* NRV assets — صور التمارين والأكل من Supabase Storage.
   المانيفست (assets-manifest.json) بيربط المعرف الثابت بأسماء ملفات فيها hash للمحتوى،
   وكل صورة ليها ٣ مقاسات WebP (s=320, m=640, l=960) عشان الموبايل ينزّل اللي يكفيه بس.
   لو المانيفست مش موجود أو الصورة فشلت، بترجع للصورة القديمة أو للـplaceholder — مفيش صورة مكسورة. */
var ASSET_BASE = 'https://tdckamtjtvwxvxbfjcqh.supabase.co';   /* المسارات في المانيفست بتبدأ بـ/storage/v1/object/public/nrv-assets/ */
var ASSETS = {ready:false, ex:{}, food:{}, muscle:{}, version:0};
var ASSET_W = {s:320, m:640, l:960};
var ASSET_PH = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="16" fill="#0e1626"/><text x="60" y="74" font-size="36" text-anchor="middle" fill="#3f5570">&#128170;</text></svg>');

function assetLoad(){
  if(ASSETS.ready) return Promise.resolve(ASSETS);
  return fetch('assets-manifest.json', {cache:'no-cache'}).then(function(r){ return r.ok ? r.json() : null; }).then(function(m){
    if(m && m.exercises){ ASSETS.ex = m.exercises || {}; ASSETS.food = m.foods || {}; ASSETS.muscle = m.muscles || {}; ASSETS.version = m.version || 0; }
    ASSETS.ready = true; return ASSETS;
  }).catch(function(){ ASSETS.ready = true; return ASSETS; });
}
function assetEntry(kind, key){ var m = ASSETS[kind]; return (m && key && m[key]) ? m[key] : null; }
function assetAbs(u){ return /^https?:/i.test(u) ? u : (u.indexOf('assets/') === 0 ? u : ASSET_BASE + u); }
function assetSrc(e){ return e ? assetAbs(e.m || e.s || e.l) : ''; }
function assetSrcset(e){
  if(!e) return '';
  return ['s','m','l'].filter(function(k){ return e[k]; }).map(function(k){ return assetAbs(e[k]) + ' ' + ASSET_W[k] + 'w'; }).join(', ');
}
/* بيرجّع <img> جاهز: lazy + srcset + onerror بيرجع placeholder. لو مفيش أصل، بيرجّع الصورة القديمة. */
function assetImg(entry, o){
  o = o || {};
  var alt = String(o.alt || '').replace(/"/g, '&quot;');
  if(entry && !(entry.s || entry.m || entry.l || entry.start || entry.end || entry.hold)) entry = null;   /* مدخل فيه خريطة بس */
  if(!entry){
    if(o.legacy) return '<img src="' + o.legacy + '" alt="' + alt + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + ASSET_PH + '\'">';
    return '<span class="aph">' + (o.ph || '') + '</span>';
  }
  var ss = assetSrcset(entry);
  return '<img src="' + assetSrc(entry) + '"' + (ss ? ' srcset="' + ss + '"' : '') +
    ' sizes="' + (o.sizes || '(max-width:520px) 45vw, 160px') + '" alt="' + alt + '" loading="lazy" decoding="async"' +
    ' onerror="this.onerror=null;this.src=\'' + ASSET_PH + '\'">';
}

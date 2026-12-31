# النشر — NRV (اقرأ ده قبل أي نشر)

## الحقيقة المهمة
مشروع Cloudflare Pages اسمه `nrv-coach` هو **Direct Upload، مش مربوط بـGit**.
يعني **الدمج في `main` مش بينشر أي حاجة**. لازم نشر يدوي كل مرة.

## بيانات المشروع
- حساب Cloudflare: `nrv-inbody`
- Account ID: `c2657b85990ac2b83906f14d68983969`
- المشروع: `nrv-coach` — https://nrv-coach.pages.dev
- مشروع التصميم التجريبي: `design` — https://design.nrv-coach.pages.dev

## إزاي تنشر
1. افتح الداشبورد: https://dash.cloudflare.com/c2657b85990ac2b83906f14d68983969/pages/view/nrv-coach
2. **Create deployment** — اختار **Production** — ارفع ملف zip.
3. **Save and deploy**، واستنى دقيقة.

## مهم جدا: الـzip لازم يكون كامل
الريبو ده **مفيهوش** مجلد `assets/` ولا `assets-manifest.json` (فيهم صور التمارين والأكل).
لو رفعت الريبو لوحده، **كل الصور هتقع**.
الطريقة الصح:

```
curl -sL https://codeload.github.com/nrv-coach-ramadan/nrv-fitness/tar.gz/refs/heads/main -o main.tgz
mkdir -p deploy && tar xzf main.tgz -C deploy --strip-components=1
# حط الأصول من نسخة الإنتاج الحالية: assets/ + assets-manifest.json + ex/ + fonts/ + functions/
cd deploy && zip -qr ../nrv-deploy.zip .
```

## التحقق بعد النشر
```
curl -s https://nrv-coach.pages.dev/sw.js | grep -o 'nrv-v[0-9-]*'
curl -s https://nrv-coach.pages.dev/ | grep -o '?v=[0-9]*' | sort -u
curl -s -o /dev/null -w '%{http_code}' https://nrv-coach.pages.dev/assets-manifest.json
```
لازم رقم الكاش في `sw.js` يطابق `?v=` في `index.html`، والمانيفست يرجّع 200.

## ملاحظات تشغيل
- **الداشبورد مش بيفتح من كل المتصفحات:** `config-b` بيرجع 502، و`config-c` بيرندر الشريط الجانبي بس. **`config-h` هو اللي بيفتح Cloudflare**.
- قبل أي نشر، خد نسخة rollback (نفس الـzip بملفات `index.html` و`shell.js` و`sw.js` القديمة).
- حدّث `sw.js` وكل `?v=` في `index.html` مع بعض، وإلا الكاش هيلخبط.

آخر نشر: **v180** — `nrv-v31-180`.

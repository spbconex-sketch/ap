# مستندات توسعه

- **فایل‌ها:** `index.html` (همه‌چیز)، `sw.js` (کش آفلاین `banagar-v12.0.0`)، `version.json` (هش فایل‌ها)، `sale-config.json`.
- **جداسازی کسب‌وکارها:** `NSK12(key)`؛ کسب‌وکار `main` بدون پیشوند، بقیه `w_<id>_<key>`؛ IndexedDB با نام `banagar5` یا `banagar5_<id>`. کلیدهای مشترک: `bn12_*`، `bn11_dev`، `bn11_lic`.
- **مهاجرت:** `mig12()` فقط `D.k12` را اضافه می‌کند (ایدمپوتنت)؛ `D.k12 = {eng, cm:{mods,recs}, otd, stages}`.
- **ثبت بخش تازه:** `reg12(id, icon, title, desc, color, category, renderFnName)`؛ ماژول‌های سفارشی با `cm_` شروع می‌شوند.
- **لایسنس:** ECDSA P-256؛ کلید عمومی در `PUB11`؛ توکن = `base64url(payload).base64url(sig)`؛ payload = `{id, dev, days, iat}`.
- **Backend لازم برای آینده:** حساب کاربری و نشست سمت سرور، پایگاه داده مشترک و sync، TURN/STUN، OAuth شبکه‌های اجتماعی، نگهداری لایسنس سمت سرور.

محرمانه — این پوشه را در GitHub یا کنار برنامهٔ مشتری قرار ندهید (کلید خصوصی دارد).
۱) صدور دستی: node make-license.js D-XXXXX 183   (۶ ماهه)  |  365 (۱ ساله)
۲) پرداخت خودکار (اختیاری): MERCHANT_ID=... PUBLIC_URL=https://api.your-domain.ir ALLOW_ORIGIN=https://your.github.io node server.js
   تست محلی: node mock-gateway.js (پورت 9100) و GATEWAY_BASE=http://127.0.0.1:9100 node server.js
   با درگاه واقعی آزمایش نشده؛ مسیرها را با مستندات درگاه خود تطبیق دهید.
۳) آدرس سرور را در sale-config.json (فیلد api) و در CSP فایل index.html (connect-src) اضافه کنید.

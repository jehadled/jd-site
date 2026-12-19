# إعداد نظام الحسابات — JD LED Tools

تمت إضافة بوابة دخول إجبارية للموقع مع دعم البريد وكلمة المرور، Google، Apple، ورقم الهاتف عبر SMS. الجلسة تحفظ تلقائياً في المتصفح، ويوجد تسجيل خروج واستعادة كلمة المرور. الحاسبة وأدوات الفيديو والشات لا تصبح قابلة للاستخدام من الواجهة قبل وجود مستخدم مسجل.

## إعداد Supabase

أنشئ أو استخدم مشروع Supabase، ثم من **Project Settings → API** انسخ Project URL وanon public key فقط. نفّذ ملف `supabase.sql` في SQL Editor، وبعدها ضع القيم الحقيقية مكان `YOUR_SUPABASE_URL` و`YOUR_SUPABASE_ANON_KEY` داخل إعداد الصفحة.

في **Authentication → URL Configuration** استخدم:

```text
Site URL: https://jd-led-site.ghad951357.workers.dev/
Redirect URL: https://jd-led-site.ghad951357.workers.dev/**
Redirect URL: https://jihad-2026-led-tools.github.io/2026/**
```

من **Authentication → Providers** فعّل Email. ولتفعيل Google وApple، أنشئ OAuth application في Google Cloud وApple Developer وأدخل Client ID وClient Secret وبيانات callback التي يعرضها Supabase. لتفعيل الهاتف، فعّل Phone واربط مزود SMS مثل Twilio أو MessageBird أو Vonage داخل Supabase؛ هذه البيانات لا توضع في ملفات المشروع.

## متغيرات Worker

أضف متغيرات Runtime/Secrets للمشروع `jd-led-site`:

```text
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

أبقِ `GEMINI_API_KEY` كـ Secret. بعد ذلك انشر فرع `auth`. يتحقق Worker من رمز Bearer عبر Supabase قبل تمرير أي طلب إلى `/api/chat`؛ الطلب بدون جلسة صالحة يرجع HTTP 401.

> ملفات GitHub Pages أو Cloudflare الثابتة يمكن تقنياً تنزيلها، لكن الواجهة تقفل كل الوظائف قبل تسجيل الدخول، وAPI الشات محمي من جهة الخادم. لا تضع `service_role` أو Gemini key داخل HTML أو JavaScript.

# إعداد نظام الحسابات — JD LED Tools

## ما تم تنفيذه

- تسجيل حساب جديد وتسجيل الدخول والخروج واستعادة كلمة المرور عبر Supabase Auth.
- واجهة عربية RTL مضافة فوق التصميم الحالي بدون حذف الحاسبة أو الشات أو أدوات الفيديو.
- حفظ الجلسة محليًا عبر Supabase client مع تحديث تلقائي للتوكن.
- ملف `supabase.sql` ينشئ جدول `profiles` ويفعّل RLS بحيث يرى المستخدم ملفه فقط.
- الشات يرسل Bearer session token عند تسجيل الدخول، مع بقاء Gemini API key داخل Cloudflare Secret فقط.
- `security.mjs` يضيف ترويسات حماية للـ Worker. ملف `security.mjs` لم يكن موجودًا قبل هذا الفرع.

## الإعداد المطلوب في Supabase

1. أنشئ/استخدم مشروع Supabase.
2. من Project Settings → API انسخ **Project URL** و**anon public key** فقط. الـ anon key ليس مفتاحًا سريًا، لكن لا تضع `service_role` key في الموقع.
3. نفّذ محتوى `supabase.sql` من SQL Editor.
4. من Authentication → URL Configuration أضف رابط الموقع القديم ضمن Site URL/Redirect URLs، مثل:
   `https://jihad-2026-led-tools.github.io/2026/`
5. ضع القيم في `window.JD_SUPABASE_CONFIG` داخل `index.html` على فرع `auth` مكان `YOUR_SUPABASE_URL` و`YOUR_SUPABASE_ANON_KEY`.
6. فعّل Confirm email إذا أردت إلزام المستخدم بتأكيد بريده. رابط الاستعادة يعود إلى نفس صفحة الموقع.

لا يحتاج Worker إلى Supabase service-role secret لهذه النسخة؛ ولا يتم وضع Gemini أو service-role keys في الواجهة.

/* JD LED Tools — Supabase Auth gate: email, phone OTP, Google and Apple */
(() => {
  const cfg = window.JD_SUPABASE_CONFIG || {};
  const root = document.createElement('div');
  root.id = 'jd-auth-root';
  root.innerHTML = `
    <style>
      .jd-auth-open{position:fixed;top:18px;left:18px;z-index:140;border:1px solid #6d5dfc;background:#17152b;color:#fff;border-radius:999px;padding:9px 14px;cursor:pointer;font:inherit}
      .jd-auth-modal{position:fixed;inset:0;z-index:130;display:grid;place-items:center;background:#050611f2;padding:18px}
      .jd-auth-modal[hidden]{display:none}.jd-auth-card{position:relative;width:min(460px,100%);max-height:calc(100dvh - 36px);overflow:auto;background:#111426;color:#f5f7ff;border:1px solid #343a60;border-radius:20px;padding:26px;box-shadow:0 20px 80px #0008}
      .jd-auth-card h2{margin:0 0 8px}.jd-auth-card p{margin:8px 0;color:#b9c4df}.jd-auth-card label{display:block;margin-top:13px}.jd-auth-card input{display:block;box-sizing:border-box;width:100%;margin-top:5px;border:1px solid #40486f;background:#090c19;color:#fff;border-radius:10px;padding:11px;font:inherit}
      .jd-auth-actions{display:flex;gap:8px;margin-top:18px}.jd-auth-actions button,.jd-auth-card .link,.jd-auth-provider{border:0;border-radius:10px;padding:10px 13px;background:#7061ff;color:#fff;cursor:pointer;font:inherit}.jd-auth-actions .secondary,.jd-auth-card .link{background:transparent;color:#b9b5ff}.jd-auth-card .link{padding-inline:0}.jd-auth-close{position:absolute;top:8px;left:12px;background:none;border:0;color:#fff;font-size:28px;cursor:pointer}.jd-auth-close[hidden]{display:none}.jd-auth-status{min-height:1.6em;color:#b8f7d0}.jd-auth-status[data-error="1"]{color:#ffaaa8}.jd-auth-providers{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.jd-auth-provider{background:#202746;border:1px solid #40486f}.jd-auth-provider.apple{background:#050505}.jd-auth-divider{display:flex;align-items:center;gap:8px;margin:14px 0;color:#7782a8;font-size:13px}.jd-auth-divider:before,.jd-auth-divider:after{content:"";height:1px;background:#343a60;flex:1}.jd-auth-switches{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}.jd-auth-switches button{background:none;border:0;color:#b9b5ff;cursor:pointer;font:inherit;padding:0}.jd-auth-phone[hidden],.jd-auth-email-form[hidden]{display:none}
      .jd-auth-locked body>*:not(#jd-auth-root){visibility:hidden!important;pointer-events:none!important}
    </style>
    <button id="jd-auth-open" class="jd-auth-open" type="button">تسجيل الدخول</button>
    <div id="jd-auth-modal" class="jd-auth-modal" hidden dir="rtl" role="dialog" aria-modal="true" aria-labelledby="jd-auth-title">
      <div class="jd-auth-card">
        <button id="jd-auth-close" class="jd-auth-close" type="button" aria-label="إغلاق" hidden>×</button>
        <h2 id="jd-auth-title">أهلاً في JD LED Tools</h2>
        <p id="jd-auth-intro">سجّل دخولك أو أنشئ حساباً حتى تستخدم الحاسبة والشات وأدوات الموقع.</p>
        <p id="jd-auth-status" class="jd-auth-status"></p>
        <div class="jd-auth-providers"><button class="jd-auth-provider" data-provider="google" type="button">الدخول عبر Google</button><button class="jd-auth-provider apple" data-provider="apple" type="button">الدخول عبر Apple</button></div>
        <div class="jd-auth-divider">أو بالبريد / الهاتف</div>
        <div class="jd-auth-email-form">
          <label id="jd-auth-name-wrap" hidden>الاسم<input id="jd-auth-name" type="text" autocomplete="name"></label>
          <label>البريد الإلكتروني<input id="jd-auth-email" type="email" autocomplete="email"></label>
          <label id="jd-auth-password-wrap">كلمة المرور<input id="jd-auth-password" type="password" autocomplete="current-password" minlength="8"></label>
        </div>
        <div class="jd-auth-phone" hidden>
          <label>رقم الهاتف مع مفتاح الدولة<input id="jd-auth-phone-input" type="tel" autocomplete="tel" placeholder="+9627xxxxxxxx"></label>
          <label id="jd-auth-code-wrap" hidden>رمز التحقق<input id="jd-auth-code" inputmode="numeric" autocomplete="one-time-code"></label>
        </div>
        <div class="jd-auth-actions"><button id="jd-auth-submit" type="button">دخول</button><button id="jd-auth-switch" type="button" class="secondary">إنشاء حساب</button></div>
        <div class="jd-auth-switches"><button id="jd-auth-phone-toggle" type="button">الدخول برقم الهاتف</button><button id="jd-auth-email-toggle" type="button" hidden>الدخول بالبريد الإلكتروني</button><button id="jd-auth-reset" type="button">نسيت كلمة المرور؟</button></div>
      </div>
    </div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const modal = $('#jd-auth-modal'), open = $('#jd-auth-open'), status = $('#jd-auth-status');
  const email = $('#jd-auth-email'), password = $('#jd-auth-password'), name = $('#jd-auth-name');
  const phone = $('#jd-auth-phone-input'), code = $('#jd-auth-code'), submit = $('#jd-auth-submit');
  const switcher = $('#jd-auth-switch'), reset = $('#jd-auth-reset');
  let mode = 'login', channel = 'email', phoneStage = 'send', client = null;
  const configured = () => Boolean(cfg.url && cfg.anonKey && !String(cfg.url).includes('YOUR_') && !String(cfg.anonKey).includes('YOUR_'));
  const setStatus = (text, error = false) => { status.textContent = text || ''; status.dataset.error = error ? '1' : '0'; };
  const lock = (yes) => document.documentElement.classList.toggle('jd-auth-locked', yes);
  const show = () => { modal.hidden = false; if (channel === 'email') email.focus(); else phone.focus(); };
  const hide = () => { if (window.JD_AUTH_SESSION) modal.hidden = true; };
  const setMode = (next) => { mode = next; $('#jd-auth-name-wrap').hidden = mode !== 'signup' || channel !== 'email'; submit.textContent = mode === 'signup' ? 'إنشاء حساب' : mode === 'recovery' ? 'حفظ كلمة المرور' : phoneStage === 'verify' ? 'تأكيد الرمز' : 'دخول'; switcher.textContent = mode === 'login' ? 'إنشاء حساب' : 'لدي حساب بالفعل'; switcher.hidden = mode === 'recovery' || channel === 'phone'; reset.hidden = mode !== 'login' || channel !== 'email'; setStatus(''); };
  const setChannel = (next) => { channel = next; $('.jd-auth-email-form').hidden = channel !== 'email'; $('.jd-auth-phone').hidden = channel !== 'phone'; $('#jd-auth-phone-toggle').hidden = channel === 'phone'; $('#jd-auth-email-toggle').hidden = channel !== 'phone'; phoneStage = 'send'; $('#jd-auth-code-wrap').hidden = true; setMode(mode === 'recovery' ? 'login' : mode); };
  const refresh = (session) => { window.JD_AUTH_SESSION = session || null; const logged = Boolean(session?.user); lock(!logged); if (logged) { const u = session.user; open.textContent = (u.user_metadata?.full_name || u.email || u.phone || 'حسابي') + ' · خروج'; open.dataset.loggedIn = '1'; modal.hidden = true; } else { open.textContent = 'تسجيل الدخول'; delete open.dataset.loggedIn; modal.hidden = false; } };
  async function oauth(provider) { if (!client) return setStatus('إعداد Supabase غير مكتمل.', true); setStatus('جاري فتح تسجيل الدخول...'); const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: location.href } }); if (error) setStatus(error.message, true); }
  async function submitAction() {
    if (!client) return setStatus('إعداد Supabase غير مكتمل. أضف Project URL وAnon key.', true);
    submit.disabled = true; setStatus('جاري التنفيذ...');
    try {
      let result;
      if (channel === 'phone') {
        if (phoneStage === 'send') { result = await client.auth.signInWithOtp({ phone: phone.value.trim(), options: { shouldCreateUser: true, channel: 'sms' } }); if (!result.error) { phoneStage = 'verify'; $('#jd-auth-code-wrap').hidden = false; setMode('login'); setStatus('تم إرسال رمز التحقق إلى هاتفك.'); } }
        else { result = await client.auth.verifyOtp({ phone: phone.value.trim(), token: code.value.trim(), type: 'sms' }); }
      } else if (mode === 'recovery') result = await client.auth.updateUser({ password: password.value });
      else if (mode === 'login') result = await client.auth.signInWithPassword({ email: email.value.trim(), password: password.value });
      else result = await client.auth.signUp({ email: email.value.trim(), password: password.value, options: { data: { full_name: name.value.trim() }, emailRedirectTo: location.href } });
      if (result?.error) setStatus(result.error.message, true); else if (channel === 'email') { setStatus(mode === 'signup' ? 'تم إنشاء الحساب. افحص بريدك للتأكيد إذا كان مفعّلاً.' : mode === 'recovery' ? 'تم تغيير كلمة المرور.' : 'تم تسجيل الدخول.'); if (mode !== 'signup' || result.data.session) setTimeout(hide, 500); }
    } finally { submit.disabled = false; }
  }
  const init = async () => { if (!configured() || !window.supabase?.createClient) { lock(true); setStatus('الموقع ينتظر إعداد Supabase من صاحب الموقع.', true); return; } client = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); const { data } = await client.auth.getSession(); refresh(data.session); client.auth.onAuthStateChange((event, session) => { refresh(session); if (event === 'PASSWORD_RECOVERY') { show(); setMode('recovery'); setStatus('أدخل كلمة المرور الجديدة.'); } }); open.onclick = async () => { if (window.JD_AUTH_SESSION) { await client.auth.signOut(); refresh(null); setStatus('تم تسجيل الخروج.'); } else show(); }; };
  $('#jd-auth-close').onclick = hide; switcher.onclick = () => setMode(mode === 'login' ? 'signup' : 'login'); submit.onclick = submitAction; reset.onclick = async () => { if (!client || !email.value.trim()) return setStatus('اكتب بريدك الإلكتروني أولاً.', true); const { error } = await client.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.href }); setStatus(error ? error.message : 'تم إرسال رابط الاستعادة إلى بريدك.'); }; $('#jd-auth-phone-toggle').onclick = () => setChannel('phone'); $('#jd-auth-email-toggle').onclick = () => setChannel('email'); root.querySelectorAll('[data-provider]').forEach((b) => b.onclick = () => oauth(b.dataset.provider)); setMode('login'); setChannel('email'); init();
})();

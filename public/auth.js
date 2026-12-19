/* JD LED Tools — Supabase Auth (configuration is public, secrets are not) */
(() => {
  const cfg = window.JD_SUPABASE_CONFIG || {};
  const root = document.createElement('div');
  root.id = 'jd-auth-root';
  root.innerHTML = `
    <button id="jd-auth-open" class="jd-auth-open" type="button">تسجيل الدخول</button>
    <style>.jd-auth-open{position:fixed;top:18px;left:18px;z-index:40;border:1px solid #6d5dfc;background:#17152b;color:#fff;border-radius:999px;padding:9px 14px;cursor:pointer;font:inherit}.jd-auth-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#050611cc;padding:18px}.jd-auth-modal[hidden]{display:none}.jd-auth-card{position:relative;width:min(420px,100%);background:#111426;color:#f5f7ff;border:1px solid #343a60;border-radius:20px;padding:26px;box-shadow:0 20px 80px #0008}.jd-auth-card h2{margin:0 0 8px}.jd-auth-card label{display:block;margin-top:13px}.jd-auth-card input{display:block;box-sizing:border-box;width:100%;margin-top:5px;border:1px solid #40486f;background:#090c19;color:#fff;border-radius:10px;padding:11px;font:inherit}.jd-auth-actions{display:flex;gap:8px;margin-top:18px}.jd-auth-actions button,.jd-auth-card .link{border:0;border-radius:10px;padding:10px 13px;background:#7061ff;color:#fff;cursor:pointer;font:inherit}.jd-auth-actions .secondary,.jd-auth-card .link{background:transparent;color:#b9b5ff}.jd-auth-card .link{padding-inline:0}.jd-auth-close{position:absolute;top:8px;left:12px;background:none;border:0;color:#fff;font-size:28px;cursor:pointer}.jd-auth-status{min-height:1.6em;color:#b8f7d0}.jd-auth-status[data-error="1"]{color:#ffaaa8}</style>
    <div id="jd-auth-modal" class="jd-auth-modal" hidden dir="rtl" role="dialog" aria-modal="true" aria-labelledby="jd-auth-title">
      <div class="jd-auth-card">
        <button id="jd-auth-close" class="jd-auth-close" type="button" aria-label="إغلاق">×</button>
        <h2 id="jd-auth-title">حساب JD LED Tools</h2>
        <p id="jd-auth-status" class="jd-auth-status"></p>
        <label>البريد الإلكتروني<input id="jd-auth-email" type="email" autocomplete="email" required></label>
        <label id="jd-auth-name-wrap" hidden>الاسم<input id="jd-auth-name" type="text" autocomplete="name"></label>
        <label>كلمة المرور<input id="jd-auth-password" type="password" autocomplete="current-password" minlength="8"></label>
        <div class="jd-auth-actions">
          <button id="jd-auth-submit" type="button">دخول</button>
          <button id="jd-auth-switch" type="button" class="secondary">إنشاء حساب</button>
        </div>
        <button id="jd-auth-reset" type="button" class="link">نسيت كلمة المرور؟</button>
      </div>
    </div>`;
  document.body.appendChild(root);
  const modal = root.querySelector('#jd-auth-modal');
  const open = root.querySelector('#jd-auth-open');
  const status = root.querySelector('#jd-auth-status');
  const email = root.querySelector('#jd-auth-email');
  const password = root.querySelector('#jd-auth-password');
  const name = root.querySelector('#jd-auth-name');
  const nameWrap = root.querySelector('#jd-auth-name-wrap');
  const submit = root.querySelector('#jd-auth-submit');
  const switcher = root.querySelector('#jd-auth-switch');
  const reset = root.querySelector('#jd-auth-reset');
  let mode = 'login';
  let client = null;
  const setStatus = (text, error = false) => { status.textContent = text; status.dataset.error = error ? '1' : '0'; };
  const configured = () => Boolean(cfg.url && cfg.anonKey && !String(cfg.url).includes('YOUR_') && !String(cfg.anonKey).includes('YOUR_'));
  const setMode = (next) => {
    mode = next;
    nameWrap.hidden = mode !== 'signup';
    submit.textContent = mode === 'login' ? 'دخول' : (mode === 'signup' ? 'إنشاء حساب' : 'حفظ كلمة المرور');
    switcher.textContent = mode === 'login' ? 'إنشاء حساب' : 'لدي حساب بالفعل';
    switcher.hidden = mode === 'recovery';
    reset.hidden = mode !== 'login';
    setStatus('');
  };
  const show = () => { modal.hidden = false; email.focus(); };
  const hide = () => { modal.hidden = true; };
  const refresh = (session) => {
    window.JD_AUTH_SESSION = session || null;
    if (session?.user) {
      const label = session.user.user_metadata?.full_name || session.user.email || 'حسابي';
      open.textContent = label + ' · خروج';
      open.dataset.loggedIn = '1';
    } else { open.textContent = 'تسجيل الدخول'; delete open.dataset.loggedIn; }
  };
  const init = async () => {
    if (!configured() || !window.supabase?.createClient) {
      open.title = 'أضف إعدادات Supabase في JD_SUPABASE_CONFIG';
      open.onclick = () => { show(); setStatus('أضف رابط مشروع Supabase وAnon key في إعدادات الموقع أولاً.', true); };
      return;
    }
    client = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data } = await client.auth.getSession(); refresh(data.session);
    client.auth.onAuthStateChange((event, session) => { refresh(session); if (event === 'PASSWORD_RECOVERY') { show(); setMode('recovery'); setStatus('أدخل كلمة المرور الجديدة.'); } });
    open.onclick = async () => {
      if (window.JD_AUTH_SESSION) { await client.auth.signOut(); refresh(null); setStatus('تم تسجيل الخروج.'); return; }
      show();
    };
  };
  root.querySelector('#jd-auth-close').onclick = hide;
  modal.addEventListener('click', e => { if (e.target === modal) hide(); });
  switcher.onclick = () => setMode(mode === 'login' ? 'signup' : 'login');
  reset.onclick = async () => {
    if (!client || !email.value.trim()) return setStatus('اكتب بريدك الإلكتروني أولاً.', true);
    const { error } = await client.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.href });
    setStatus(error ? error.message : 'تم إرسال رابط استعادة كلمة المرور إلى بريدك.');
  };
  submit.onclick = async () => {
    if (!client) return;
    submit.disabled = true; setStatus('جاري التنفيذ...');
    try {
      let result;
      if (mode === 'login') result = await client.auth.signInWithPassword({ email: email.value.trim(), password: password.value });
      else if (mode === 'recovery') result = await client.auth.updateUser({ password: password.value });
      else result = await client.auth.signUp({ email: email.value.trim(), password: password.value, options: { data: { full_name: name.value.trim() } } });
      if (result.error) setStatus(result.error.message, true);
      else { setStatus(mode === 'signup' ? 'تم إنشاء الحساب. افحص بريدك إذا كان تأكيد البريد مفعّلاً.' : (mode === 'recovery' ? 'تم تغيير كلمة المرور.' : 'تم تسجيل الدخول.')); if (mode !== 'signup' || result.data.session) setTimeout(hide, 600); }
    } finally { submit.disabled = false; }
  };
  setMode('login'); init();
})();

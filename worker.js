// Cloudflare Workers: يقدّم /api/chat ويحميه بجلسة Supabase، ويمرّر باقي الطلبات للموقع الثابت.
import { handleChat } from './chat-core.mjs';
import { withSecurity } from './security.mjs';

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

async function requireSupabaseUser(request, env) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return { ok: false, response: json(401, { error: 'يلزم تسجيل الدخول لاستخدام الشات.' }) };
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return { ok: false, response: json(503, { error: 'إعداد حماية المستخدمين غير مكتمل على الخادم.' }) };
  try {
    const response = await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
      headers: { apikey: env.SUPABASE_ANON_KEY, authorization: auth },
    });
    if (!response.ok) return { ok: false, response: json(401, { error: 'جلسة الدخول غير صالحة. سجّل الدخول من جديد.' }) };
    return { ok: true };
  } catch {
    return { ok: false, response: json(503, { error: 'تعذر التحقق من جلسة الدخول حالياً.' }) };
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/chat') {
      if (request.method === 'OPTIONS') return withSecurity(await handleChat(request, env));
      const user = await requireSupabaseUser(request, env);
      if (!user.ok) return withSecurity(user.response);
      return withSecurity(await handleChat(request, env));
    }
    return withSecurity(await env.ASSETS.fetch(request));
  },
};

// Cloudflare Workers: يقدّم /api/chat ويمرّر باقي الطلبات للموقع الثابت (مجلد public)
import { handleChat } from './chat-core.mjs';
import { withSecurity } from './security.mjs';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/chat') return withSecurity(await handleChat(request, env));
    return withSecurity(await env.ASSETS.fetch(request));
  },
};

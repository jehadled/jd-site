// Cloudflare Workers: يقدّم /api/chat ويمرّر باقي الطلبات للموقع الثابت (مجلد public)
import { handleChat } from './chat-core.mjs';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/chat') return handleChat(request, env);
    return env.ASSETS.fetch(request);
  },
};

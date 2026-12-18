// Vercel (Edge Function): المسار /api/chat — الموقع الثابت من مجلد public
import { handleChat } from '../chat-core.mjs';

export const config = { runtime: 'edge' };

export default function handler(request) {
  return handleChat(request, process.env);
}

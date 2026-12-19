// Shared security headers for Cloudflare Worker responses.
export function securityHeaders(extra = {}) {
  return {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'cross-origin-resource-policy': 'same-site',
    'content-security-policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://gc.zgo.at; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://jd-led-site.ghad951357.workers.dev https://*.supabase.co https://generativelanguage.googleapis.com https://gc.zgo.at; media-src 'self' blob:;",
    ...extra,
  };
}
export function withSecurity(response, extra = {}) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(securityHeaders(extra))) headers.set(k, v);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

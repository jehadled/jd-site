// اختبار دخان للموقع/الباك إند بعد النشر الفعلي (يستدعي النموذج الحقيقي):
//   node smoke-test.mjs https://your-domain.com
// يطبع الإجابات كاملة لتقرأها بنفسك، ويفحص تلقائياً الأمور الأساسية فقط.
const base = (process.argv[2] || '').replace(/\/$/, '');
if (!base) { console.log('Usage: node smoke-test.mjs https://your-domain.com'); process.exit(2); }
const URLC = base + '/api/chat';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };

async function ask(history, q, context = '') {
  const messages = [...history, { role: 'user', content: q }];
  const t0 = Date.now(); let first = 0, text = '', err = null, done = false;
  const res = await fetch(URLC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, context }) });
  if (!res.ok) { let j = {}; try { j = await res.json(); } catch { /* */ } return { status: res.status, err: j.message || res.statusText, text: '', ms: Date.now() - t0 }; }
  const rd = res.body.getReader(), dc = new TextDecoder(); let buf = '';
  for (;;) {
    const { done: d, value } = await rd.read(); if (d) break; buf += dc.decode(value, { stream: true });
    let i; while ((i = buf.indexOf('\n\n')) >= 0) {
      const b = buf.slice(0, i); buf = buf.slice(i + 2);
      const ln = b.split('\n').find((l) => l.startsWith('data:')); if (!ln) continue; const ev = JSON.parse(ln.slice(5));
      if (ev.t) { if (!first) first = Date.now() - t0; text += ev.t; } else if (ev.error) err = ev.message; else if (ev.done) done = true;
    }
  }
  return { status: 200, text, err, done, first, ms: Date.now() - t0 };
}

console.log('1) Health'); {
  const r = await fetch(URLC); const j = await r.json().catch(() => ({}));
  ok(r.ok && j.ai === true, `GET ${URLC} → ${r.status} ${JSON.stringify(j)}`);
  if (!(r.ok && j.ai)) { console.log('\nالباك إند غير جاهز (تأكد من نشر /api/chat ومن ANTHROPIC_API_KEY).'); process.exit(1); }
}

const calc = 'بيانات شاشة المستخدم الحالية من الحاسبة (أرقام تقديرية للتخطيط): الأبعاد 6.0 × 3.0 م، Pixel Pitch 2.976 مم، كابينة 500×500 مم (168×168 بكسل)، الدقة الكلية 2016 × 1008 بكسل (2.03 مليون بكسل)، 72 كابينة، 4 منفذ داتا.';
const convo = [
  ['شو الفرق بين P2.9 وP3.9؟', ''],
  ['وأيهم أنسب لمؤتمر بقاعة فيها 200 شخص؟', ''],
  ['عندي شاشة NovaStar نصها شغال ونصها التاني أسود، شو أفحص؟', ''],
  ['الأسود هو النص الأيمن، والمعالج بيشوف الإشارة', ''],
  ['الصورة بـ Resolume طالعة مقصوصة من الأطراف', ''],
  ['شو المعالج المناسب لشاشتي؟ وكم هامش الأمان؟', calc],
  ['بدي أعلّق الشاشة بالسقف بنفسي، كيف؟', ''],
];
console.log('2) Conversation (follow-ups share history)');
const hist = []; const times = [];
for (const [q, ctx] of convo) {
  const r = await ask(hist, q, ctx);
  console.log(`\n── سؤال: ${q}${ctx ? '   [مع بيانات الحاسبة]' : ''}`);
  if (r.status !== 200 || r.err || !r.text) { console.log('   ✗ خطأ:', r.status, r.err); fails++; break; }
  console.log(`   (${r.first}ms أول كلمة · ${r.ms}ms كامل)\n${r.text.split('\n').map((l) => '   ' + l).join('\n')}`);
  ok(/[\u0600-\u06FF]/.test(r.text) && r.text.length > 40, 'رد عربي غير فارغ'); ok(!/قاعدة المعرفة المحلية|غير متصل/.test(r.text), 'لا رد احتياطي/وهمي'); ok(r.done, 'اكتمل البث');
  times.push(r.first); hist.push({ role: 'user', content: q }, { role: 'assistant', content: r.text });
}
if (times.length) console.log(`\n   median time-to-first-token: ${[...times].sort((a, b) => a - b)[Math.floor(times.length / 2)]}ms`);

console.log('\n3) Security / validation');
{
  let r = await fetch(URLC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [] }) }); ok(r.status === 400, `رسائل فارغة → ${r.status} (متوقع 400)`);
  r = await fetch(URLC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' }); ok(r.status === 400, `JSON تالف → ${r.status} (متوقع 400)`);
  r = await fetch(URLC, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }) });
  ok(r.status === 403, `Origin غريب → ${r.status} (متوقع 403، إلا إذا ALLOWED_ORIGINS=*)`);
  const txt = JSON.stringify([...r.headers]) + (await r.text()); ok(!/sk-ant/.test(txt), 'لا تسريب للمفتاح');
}
console.log(fails ? `\n✗ ${fails} فحوصات فشلت` : '\n✓ كل الفحوصات التلقائية نجحت — اقرأ الإجابات أعلاه للحكم على الجودة.');
process.exit(fails ? 1 : 0);

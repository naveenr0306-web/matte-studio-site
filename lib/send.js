// Shared helper for the form endpoints. Sends an email through Resend
// (https://resend.com). Set these in Cloudflare Pages → Settings → Variables:
//   RESEND_API_KEY  – your Resend API key
//   TO_EMAIL        – where submissions should arrive, e.g. hello@yourdomain.com
//   FROM_EMAIL      – a sender on a domain you verified in Resend, e.g. site@yourdomain.com
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v || '');

export async function handleForm({ request, env }, { subject, required, fields }) {
  let data;
  try { data = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  if (data.company_website) return json({ ok: true }); // honeypot: pretend success
  for (const k of required) if (!String(data[k] || '').trim()) return json({ ok: false, error: `Missing ${k}` }, 422);
  if (!isEmail(data.email)) return json({ ok: false, error: 'Invalid email' }, 422);
  if (!env.RESEND_API_KEY || !env.TO_EMAIL || !env.FROM_EMAIL) return json({ ok: false, error: 'Email is not configured yet' }, 503);

  const rows = fields.map(([k, label]) => `<tr><td style="padding:6px 12px 6px 0;color:#666">${label}</td><td style="padding:6px 0">${esc(data[k] || '—')}</td></tr>`).join('');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.FROM_EMAIL, to: env.TO_EMAIL, reply_to: data.email, subject, html: `<table style="font:14px system-ui">${rows}</table>` }),
  });
  if (!res.ok) return json({ ok: false, error: 'Could not send' }, 502);
  return json({ ok: true });
}

// Free reel review: multipart upload with the video attached to the email.
// Resend allows about 40 MB per email after encoding, so videos are capped at 25 MB.
const MAX_BYTES = 25 * 1024 * 1024;
function toBase64(buf) {
  const bytes = new Uint8Array(buf); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
// Reel check emails always come from the studio's main address.
const REPORT_FROM = 'Matte Studio <hello@mattestudio.co>';
const VERDICTS = ['Ready to post', 'Ready, could do better', 'Almost ready', 'Not ready yet'];
const send = (env, payload) => fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});

// Simple abuse limits, stored in the BUILD KV namespace when it exists:
// 6 reports an hour per IP, 3 a day per recipient address.
async function overLimit(env, request, email) {
  if (!env.BUILD) return false;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = new Date(), hour = now.toISOString().slice(0, 13), day = now.toISOString().slice(0, 10);
  const keys = [[`rl:ip:${ip}:${hour}`, 6, 3600], [`rl:to:${email.toLowerCase()}:${day}`, 3, 86400]];
  for (const [k, max] of keys) if ((parseInt(await env.BUILD.get(k), 10) || 0) >= max) return true;
  await Promise.all(keys.map(async ([k, , ttl]) => env.BUILD.put(k, String((parseInt(await env.BUILD.get(k), 10) || 0) + 1), { expirationTtl: ttl })));
  return false;
}

// Free reel check. The browser runs the check and builds the branded PDF; this endpoint
// emails the PDF to the visitor and sends the studio a copy with their details, the PDF and the reel.
export async function handleReview({ request, env }) {
  let fd;
  try { fd = await request.formData(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  if (fd.get('company_website')) return json({ ok: true });
  const report = fd.get('report');
  if (!report || typeof report === 'string') return handleLegacyReview(fd, env);

  const email = String(fd.get('email') || '').trim();
  const name = String(fd.get('name') || '').trim().slice(0, 80);
  const instagram = String(fd.get('instagram') || '').trim().replace(/^@/, '').slice(0, 60);
  const consent = fd.get('consent') === 'yes';
  const verdictIn = String(fd.get('verdict') || '');
  const verdict = VERDICTS.includes(verdictIn) ? verdictIn : 'Your results';
  const summary = String(fd.get('summary') || '').slice(0, 6000);
  const caption = String(fd.get('caption') || '').slice(0, 3000);
  const reel = fd.get('reel');

  if (name.length < 2) return json({ ok: false, error: 'Missing name' }, 422);
  if (!isEmail(email)) return json({ ok: false, error: 'Invalid email' }, 422);
  if (!report.size || report.size > 4 * 1024 * 1024) return json({ ok: false, error: 'Report is too large' }, 413);
  const pdfBuf = await report.arrayBuffer();
  if (new TextDecoder().decode(new Uint8Array(pdfBuf, 0, 5)) !== '%PDF-') return json({ ok: false, error: 'Not a PDF' }, 415);
  const hasReel = reel && typeof reel !== 'string' && reel.size > 0 && reel.size <= MAX_BYTES && (/^video\//.test(reel.type) || /\.(mp4|mov|m4v|webm)$/i.test(reel.name));
  if (!env.RESEND_API_KEY || !env.TO_EMAIL) return json({ ok: false, error: 'Email is not configured yet' }, 503);
  if (await overLimit(env, request, email)) return json({ ok: false, error: 'Too many reports today. Try again tomorrow' }, 429);

  const pdf = { filename: 'Matte-Studio-reel-check.pdf', content: toBase64(pdfBuf) };
  const first = esc(name.split(' ')[0]);
  const font = "font-family:Inter,Arial,sans-serif";
  const customerHtml = `<div style="${font};font-size:15px;line-height:1.6;color:#08090A;max-width:520px">
<p>Hi ${first},</p>
<p>Here’s your reel check. The verdict: <b>${esc(verdict)}</b>.</p>
<p>The PDF lists every check against Instagram’s own guidance for Reels, and what to fix first.</p>
<p>Want us to fix it with you? Just reply to this email, or book a free call at <a href="https://www.mattestudio.co" style="color:#08090A">mattestudio.co</a>.</p>
<p>Naveen<br/><span style="color:#8A8F98">Matte Studio</span></p></div>`;
  const r1 = await send(env, { from: REPORT_FROM, to: email, reply_to: 'hello@mattestudio.co', subject: `Your reel check: ${verdict}`, html: customerHtml, attachments: [pdf] });
  if (!r1.ok) { console.log('resend customer failed', r1.status, await r1.text()); return json({ ok: false, error: 'Could not send' }, 502); }

  const rows = [['Name', name], ['Email', email], ['Instagram', instagram ? '@' + instagram : '—'], ['Marketing consent', consent ? 'Yes' : 'No'], ['Verdict', verdict], ['Reel', hasReel ? `${reel.name} (${(reel.size / 1048576).toFixed(1)} MB, attached)` : 'Not attached (over 25 MB or missing)'], ['Page', String(fd.get('page') || '')]]
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#666">${k}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join('');
  const studioHtml = `<div style="font:14px/1.5 system-ui"><table>${rows}</table>${caption ? `<p style="color:#666;margin-top:16px">Caption</p><pre style="white-space:pre-wrap;font:13px system-ui">${esc(caption)}</pre>` : ''}<p style="color:#666;margin-top:16px">Checks</p><pre style="white-space:pre-wrap;font:12px ui-monospace,monospace">${esc(summary)}</pre></div>`;
  const attachments = [pdf];
  if (hasReel) attachments.push({ filename: reel.name || 'reel.mp4', content: toBase64(await reel.arrayBuffer()) });
  const r2 = await send(env, { from: REPORT_FROM, to: env.TO_EMAIL, reply_to: email, subject: `New reel check: ${name} · ${verdict}`, html: studioHtml, attachments });
  if (!r2.ok) console.log('resend studio copy failed', r2.status, await r2.text());
  return json({ ok: true });
}

// Older page versions that still post just a reel and an email.
async function handleLegacyReview(fd, env) {
  const email = String(fd.get('email') || '').trim();
  const file = fd.get('reel');
  if (!isEmail(email)) return json({ ok: false, error: 'Invalid email' }, 422);
  if (!file || typeof file === 'string' || !file.size) return json({ ok: false, error: 'Missing video' }, 422);
  if (file.size > MAX_BYTES) return json({ ok: false, error: 'Video is larger than 25 MB' }, 413);
  if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm)$/i.test(file.name)) return json({ ok: false, error: 'Not a video file' }, 415);
  if (!env.RESEND_API_KEY || !env.TO_EMAIL || !env.FROM_EMAIL) return json({ ok: false, error: 'Email is not configured yet' }, 503);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.FROM_EMAIL, to: env.TO_EMAIL, reply_to: email,
      subject: 'New free reel review request',
      html: `<p style="font:14px system-ui">Reel from <b>${esc(email)}</b> (${(file.size / 1048576).toFixed(1)} MB). The video is attached.</p>`,
      attachments: [{ filename: file.name || 'reel.mp4', content: toBase64(await file.arrayBuffer()) }],
    }),
  });
  if (!res.ok) return json({ ok: false, error: 'Could not send' }, 502);
  return json({ ok: true });
}

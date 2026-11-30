// Cloudflare Worker entry: serves the built site from ./dist and handles the two form endpoints.
import { handleForm, handleReview } from '../lib/send.js';

const forms = {
  '/api/review': {
    subject: 'New free reel review request',
    required: ['reel', 'email'],
    fields: [['reel', 'Reel link'], ['email', 'Email'], ['page', 'Page']],
  },
  '/api/contact': {
    subject: 'New call request',
    required: ['name', 'email'],
    fields: [['name', 'Name'], ['email', 'Email'], ['service', 'Interested in'], ['brand', 'Brand / website'], ['message', 'Message'], ['page', 'Page']],
  },
};

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const num = async (env, k) => parseInt((await env.BUILD.get(k)) || '0', 10) || 0;

// Shared studio record for the Frame Chase game.
async function handleScore(request, env) {
  if (!env.BUILD) return json({ best: 0 });
  let best = await num(env, 'best');
  if (request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const s = parseInt(body.score, 10) || 0;
    if (s > best && s <= 400) { best = s; await env.BUILD.put('best', String(best)); }
  }
  return json({ best });
}

// Shared stats for the Fix This Reel game: how many reels were finished, and the best final cut.
async function handleFix(request, env) {
  if (!env.BUILD) return json({ count: 0, best: 0 });
  let count = await num(env, 'fix:count');
  let best = await num(env, 'fix:best');
  if (request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const s = parseInt(body.score, 10) || 0;
    if (s > 0 && s <= 100) {
      count += 1; await env.BUILD.put('fix:count', String(count));
      if (s > best) { best = s; await env.BUILD.put('fix:best', String(best)); }
    }
  }
  return json({ count, best });
}

async function handleNotify(request, env) {
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body = {};
  try { body = await request.json(); } catch {}
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Invalid email' }, 400);
  const isNew = env.BUILD ? !(await env.BUILD.get('email:' + email)) : true;
  if (env.BUILD) await env.BUILD.put('email:' + email, JSON.stringify({ at: new Date().toISOString(), best: body.taps | 0 }));
  // Email the owner about each new signup. Saving the signup never depends on this.
  if (isNew && env.RESEND_API_KEY && env.TO_EMAIL && env.FROM_EMAIL) {
    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.FROM_EMAIL, to: env.TO_EMAIL, reply_to: email,
          subject: `New launch invite signup: ${email}`,
          html: `<div style="font:15px/1.5 system-ui"><p><b>${esc(email)}</b> signed up for the Matte Studio launch invite.</p><p style="color:#666">Frame Chase best score: ${body.taps | 0}<br/>Time: ${new Date().toUTCString()}</p></div>`,
        }),
      });
      if (!r.ok) console.log('resend failed', r.status, await r.text());
    } catch (e) { console.log('resend error', e); }
  }
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === '/soon' || pathname === '/soon.html') return Response.redirect(new URL('/', url), 301);
    if (pathname === '/api/fix') return handleFix(request, env);
    if (pathname === '/api/score') return handleScore(request, env);
    if (pathname === '/api/notify') return handleNotify(request, env);
    // Coming-soon page (isometric "under construction") at the root. Add ?preview to see the full site.
    if ((pathname === '/' || pathname === '/index.html') && !url.searchParams.has('preview')) {
      return env.ASSETS.fetch(new Request(new URL('/build', url), request));
    }
    const form = forms[pathname];
    if (form) {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      return pathname === '/api/review' ? handleReview({ request, env }) : handleForm({ request, env }, form);
    }
    return env.ASSETS.fetch(request);
  },
};

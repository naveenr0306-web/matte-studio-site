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

// Shared "build the studio" counter for the coming-soon page.
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const num = async (env, k) => parseInt((await env.BUILD.get(k)) || '0', 10) || 0;

async function handleBuild(request, env) {
  if (!env.BUILD) return json({ total: 0, crew: 0 });
  let total = await num(env, 'total');
  let crew = await num(env, 'crew');
  if (request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const n = Math.max(0, Math.min(40, parseInt(body.n, 10) || 0)); // cap per request
    if (n) { total += n; await env.BUILD.put('total', String(total)); }
    if (n && body.first) { crew += 1; await env.BUILD.put('crew', String(crew)); }
  }
  return json({ total, crew });
}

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

async function handleNotify(request, env) {
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body = {};
  try { body = await request.json(); } catch {}
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Invalid email' }, 400);
  if (env.BUILD) await env.BUILD.put('email:' + email, JSON.stringify({ at: new Date().toISOString(), taps: body.taps | 0 }));
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === '/api/build') return handleBuild(request, env);
    if (pathname === '/api/score') return handleScore(request, env);
    if (pathname === '/api/notify') return handleNotify(request, env);
    // Coming-soon page (Frame Chase) at the root; Build the studio stays at /soon. Add ?preview to see the full site.
    if ((pathname === '/' || pathname === '/index.html') && !url.searchParams.has('preview')) {
      return env.ASSETS.fetch(new Request(new URL('/game', url), request));
    }
    const form = forms[pathname];
    if (form) {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      return pathname === '/api/review' ? handleReview({ request, env }) : handleForm({ request, env }, form);
    }
    return env.ASSETS.fetch(request);
  },
};

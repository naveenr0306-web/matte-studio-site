// Free reel check. One form up front: reel + name + email. On submit the browser checks the reel,
// builds the branded PDF and posts it to /api/review, which emails it from hello@mattestudio.co.
// No results are shown on the page: the whole report goes by email.
import { LABEL, analyseReel, summarise } from './reel-check.js';

const STUDIO_COPY_MAX = 25 * 1024 * 1024; // the reel is attached to the studio copy only up to this size (Resend limit)

export function setupReelCheck({ CONFIG, setError, toast, onLayout = () => {} }) {
  const root = document.querySelector('[data-reelcheck]');
  if (!root) return;
  const form = root.querySelector('[data-step="form"]'), done = root.querySelector('[data-step="done"]');
  const input = form.querySelector('input[name="reel"]');
  const btn = form.querySelector('button[type="submit"]'), label = btn.querySelector('.btn__label');
  const status = form.querySelector('[data-rc-status]'), statusText = status.textContent;
  let busy = false;

  const show = (name) => { form.hidden = name !== 'form'; done.hidden = name !== 'done'; onLayout(); };

  const checkField = (inp) => {
    const v = inp.value.trim();
    const msg = inp.name === 'name' ? (v.length < 2 ? 'Please add your name.' : '')
      : inp.name === 'email' ? (!v ? 'Please add your email.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'That email doesn’t look right.') : '';
    setError(inp, msg); return !msg;
  };
  form.querySelectorAll('input[name="name"], input[name="email"]').forEach((inp) => inp.addEventListener('blur', () => inp.value && checkField(inp)));

  const checkReel = () => {
    const f = input.files?.[0];
    const msg = !f ? 'Please add your reel.'
      : !/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm)$/i.test(f.name) ? 'Please upload a video file (MP4 or MOV).' : '';
    setError(input, msg); return !msg;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const okReel = checkReel();
    const bad = [...form.querySelectorAll('input[name="name"], input[name="email"]')].filter((inp) => !checkField(inp));
    if (!okReel) { input.closest('.drop')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (bad.length) { bad[0].focus(); return; }
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.company_website) return;
    const file = input.files[0];
    const lead = { name: data.name.trim(), email: data.email.trim(), instagram: (data.instagram || '').trim() };

    busy = true; btn.classList.add('is-loading'); btn.disabled = true;
    const step = (m) => { label.textContent = m; status.textContent = 'Keep this tab open. It takes about 20 seconds.'; };
    let ok = false, err = '';
    try {
      step('Checking your reel');
      const res = await analyseReel(file, () => {});
      if (res.failed) { err = 'unreadable'; throw new Error('unreadable'); }
      const sum = summarise(res.R);

      step('Making your report');
      const { buildReportPdf } = await import('./reel-report.js');
      const bytes = await buildReportPdf({ sum, meta: res.meta, frames: res.frames, hints: res.hints, lead, bookingUrl: CONFIG.bookingUrl, email: CONFIG.email });
      const pdf = new Blob([bytes], { type: 'application/pdf' });

      step('Sending');
      const fd = new FormData();
      fd.append('name', lead.name); fd.append('email', lead.email); fd.append('instagram', lead.instagram);
      fd.append('consent', data.consent ? 'yes' : 'no');
      fd.append('verdict', sum.title);
      fd.append('summary', sum.rows.map((r) => `[${LABEL[r.s]}] ${r.t}${r.d ? ' — ' + r.d : ''}`).join('\n'));
      fd.append('page', location.href);
      fd.append('report', pdf, 'Matte-Studio-reel-check.pdf');
      if (file.size <= STUDIO_COPY_MAX) fd.append('reel', file, file.name);
      const r = await fetch(CONFIG.forms.review, { method: 'POST', body: fd });
      ok = r.ok;
      if (!ok) { try { err = (await r.json()).error || ''; } catch {} }
    } catch (e2) { ok = false; }
    busy = false; btn.classList.remove('is-loading'); btn.disabled = false; label.textContent = 'Email me my report'; status.textContent = statusText;

    if (err === 'unreadable') { setError(input, 'We couldn’t open that video. Try exporting it as MP4.'); return; }
    if (!ok) { toast(err ? `Couldn’t send the report: ${err}.` : `Couldn’t send the report just now. Please try again or email ${CONFIG.email}`, 6000); return; }
    done.querySelector('[data-rc-done-line]').textContent = `Your report is on its way to ${lead.email}. It comes from hello@mattestudio.co, so check your spam folder if it isn’t there in a few minutes.`;
    show('done');
  });

  done.querySelector('[data-rc-restart]').addEventListener('click', () => {
    form.reset(); input.value = ''; input.dispatchEvent(new Event('change'));
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));
    show('form');
  });

  // Warm up the PDF builder once someone starts filling the form.
  form.addEventListener('focusin', () => import('./reel-report.js').catch(() => {}), { once: true });
}

// Free reel check: upload → instant check → questions → details → branded PDF emailed by /api/review.
import { CHECKS, LABEL, analyseReel, checkCaption, summarise } from './reel-check.js';

const STUDIO_COPY_MAX = 25 * 1024 * 1024; // the reel is attached to the studio copy only up to this size (Resend limit)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function setupReelCheck({ CONFIG, setError, toast, onLayout = () => {}, isPreview = () => false }) {
  const root = document.querySelector('[data-reelcheck]');
  if (!root) return;
  const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
  const steps = Object.fromEntries(qa('[data-step]').map((el) => [el.dataset.step, el]));
  const input = q('input[name="reel"]'), form = steps.results;
  let file = null, res = null, A = {}, pdfUrl = null, runId = 0;

  const show = (name) => { for (const [k, el] of Object.entries(steps)) el.hidden = k !== name; onLayout(); };

  function render() {
    const R = res.R;
    checkCaption(q('[data-rc-caption]').value, R);
    const sum = summarise(R, A);
    q('[data-rc-title]').textContent = sum.title;
    q('[data-rc-line]').textContent = sum.line;
    q('[data-rc-verdict]').dataset.v = sum.v;
    q('[data-rc-must]').textContent = `${sum.mPass} / ${sum.must.length}`;
    q('[data-rc-rec]').textContent = `${+sum.rPts.toFixed(1)} / ${sum.rec.length}`;
    q('[data-rc-must-bar]').style.width = `${(sum.mPass / sum.must.length) * 100}%`;
    q('[data-rc-rec-bar]').style.width = `${(sum.rPts / sum.rec.length) * 100}%`;
    q('[data-rc-auto]').innerHTML = sum.rows.filter((r) => r.k === 'auto').map((r) => `
      <li><span class="rc__st rc__st--${r.s}">${LABEL[r.s]}</span><span><b>${esc(r.t)}</b>${r.d ? `<small>${esc(r.d)}</small>` : ''}</span></li>`).join('');
    return sum;
  }

  function renderQuestions() {
    q('[data-rc-questions]').innerHTML = CHECKS.filter((c) => c.k === 'ask').map((c) => `
      <div class="rc__q" data-q="${c.id}">
        <p><b>${esc(c.q)}</b>${c.g === 'must' ? '<span class="mono-tag tone-4">Must-pass</span>' : ''}</p>
        ${c.id === 'watermark' && res.hints?.watermark ? `<small class="tone-flare">${esc(res.hints.watermark)}</small>` : ''}
        <div class="choices" role="radiogroup" aria-label="${esc(c.q)}">
          <label><input type="radio" name="q-${c.id}" value="yes" /><span>Yes</span></label>
          <label><input type="radio" name="q-${c.id}" value="no" /><span>No</span></label>
        </div>
      </div>`).join('');
  }

  async function start(f) {
    const id = ++runId;
    file = f; A = {}; form.reset();
    show('checking');
    const progress = q('[data-rc-progress]');
    try {
      const out = await analyseReel(f, (m) => { if (id === runId) progress.textContent = m; });
      if (id !== runId) return;
      res = out;
      if (out.failed) { setError(input, 'We couldn’t open that video. Try exporting it as MP4.'); show('upload'); return; }
      renderQuestions(); render(); show('results');
      import('./reel-report.js').catch(() => {}); // warm up the PDF builder while they answer
    } catch (e) {
      if (id !== runId) return;
      setError(input, 'Something went wrong reading that video. Try an MP4 export.'); show('upload');
    }
  }

  function restart() {
    runId++; file = null; res = null; A = {};
    input.value = ''; input.dispatchEvent(new Event('change'));
    form.reset(); qa('.field').forEach((f) => f.classList.remove('has-error'));
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = null; }
    show('upload');
  }

  input.addEventListener('change', () => {
    const f = input.files?.[0];
    if (!f) return;
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm)$/i.test(f.name)) return; // the drop shows the error
    start(f);
  });
  form.addEventListener('change', (e) => {
    const m = e.target.name?.match(/^q-(.+)$/);
    if (m) { A[m[1]] = e.target.value; render(); }
  });
  q('[data-rc-caption]').addEventListener('input', () => res && render());
  qa('[data-rc-restart]').forEach((b) => b.addEventListener('click', restart));

  const checkField = (inp) => {
    const v = inp.value.trim();
    const msg = inp.name === 'name' ? (v.length < 2 ? 'Please add your name.' : '')
      : inp.name === 'email' ? (!v ? 'Please add your email.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'That email doesn’t look right.') : '';
    setError(inp, msg); return !msg;
  };
  qa('input[name="name"], input[name="email"]').forEach((inp) => inp.addEventListener('blur', () => inp.value && checkField(inp)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!res) return;
    const bad = qa('input[name="name"], input[name="email"]').filter((inp) => !checkField(inp));
    if (bad.length) { bad[0].focus(); return; }
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.company_website) return;
    const btn = q('button[type="submit"]');
    btn.classList.add('is-loading'); btn.disabled = true;
    const label = btn.querySelector('.btn__label'), was = label.textContent;
    let ok = false, err = '';
    try {
      label.textContent = 'Making your report';
      const sum = render();
      const { buildReportPdf } = await import('./reel-report.js');
      const lead = { name: data.name.trim(), email: data.email.trim(), instagram: (data.instagram || '').trim() };
      const bytes = await buildReportPdf({ sum, meta: res.meta, frames: res.frames, lead, bookingUrl: CONFIG.bookingUrl, email: CONFIG.email, captionGiven: !!data.caption?.trim() });
      const pdf = new Blob([bytes], { type: 'application/pdf' });
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      pdfUrl = URL.createObjectURL(pdf);

      label.textContent = 'Sending';
      const fd = new FormData();
      fd.append('name', lead.name); fd.append('email', lead.email); fd.append('instagram', lead.instagram);
      fd.append('consent', data.consent ? 'yes' : 'no'); fd.append('caption', data.caption || '');
      fd.append('verdict', sum.title);
      fd.append('summary', sum.rows.map((r) => `[${LABEL[r.s]}] ${r.t}${r.d ? ' — ' + r.d : ''}`).join('\n'));
      fd.append('page', location.href);
      fd.append('report', pdf, 'Matte-Studio-reel-check.pdf');
      if (file && file.size <= STUDIO_COPY_MAX) fd.append('reel', file, file.name);
      const r = await fetch(CONFIG.forms.review, { method: 'POST', body: fd });
      ok = r.ok;
      if (!ok) { try { err = (await r.json()).error || ''; } catch {} }
    } catch (e2) { ok = false; }
    btn.classList.remove('is-loading'); btn.disabled = false; label.textContent = was;
    if (!ok && isPreview() && pdfUrl) { ok = true; toast('Preview only: the email wasn’t actually sent.'); }
    const dl = q('[data-rc-download]');
    if (pdfUrl) { dl.href = pdfUrl; dl.hidden = false; } else dl.hidden = true;
    if (!ok) {
      if (pdfUrl) { q('[data-rc-done-line]').textContent = `We couldn’t email it just now${err ? ` (${err})` : ''}. Download it below, or write to ${CONFIG.email}.`; steps.done.querySelector('.h3').textContent = 'Your report is ready.'; show('done'); }
      else toast(`Couldn’t make the report just now. Please email ${CONFIG.email}`, 6000);
      return;
    }
    steps.done.querySelector('.h3').textContent = 'Sent. Check your inbox.';
    q('[data-rc-done-line]').textContent = `Your PDF report is on its way to ${data.email.trim()}.`;
    show('done');
  });
}

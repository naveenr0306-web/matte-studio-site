// ---------------------------------------------------------------------------
// Reel readiness check. Runs entirely in the visitor's browser.
// Benchmark: Instagram / Meta creator guidance and Adam Mosseri's statements, Dec 2026.
// g: 'must' (eligibility for recommendations) | 'rec' (performance guidance)
// k: 'auto' (measured from the file) | 'ask' (visitor answers) | 'caption'
// ---------------------------------------------------------------------------
export const BENCHMARK_DATE = 'Dec 2026';

export const SOURCES = {
  1: 'Adam Mosseri, Reels basics: hook, captions, audio, original, no watermark, 3 min or less, account status',
  2: 'Adam Mosseri, ranking explained: watermarked, low-res, muted, bordered or mostly-text reels get less reach',
  3: 'Meta for Creators, 12 Reels best practices',
  4: 'Instagram, How to make Reels guide (Sept 2026)',
  5: 'Instagram ranking signals: watch time, likes per reach, sends per reach',
  6: 'Instagram, recommendations and originality',
};

export const CHECKS = [
  { id: 'format', g: 'must', k: 'auto', t: 'MP4 or MOV file', r: 'Reels upload as MP4 or MOV.', src: 4 },
  { id: 'duration', g: 'must', k: 'auto', t: '3 minutes or less', r: 'Longer reels can’t be recommended to people who don’t follow you.', src: 1 },
  { id: 'vertical', g: 'must', k: 'auto', t: 'Vertical video', r: 'Horizontal video looks clunky in the Reels feed.', src: 3 },
  { id: 'res', g: 'must', k: 'auto', t: 'Not low resolution', r: 'Low-resolution reels get less reach. 720p minimum, 1080p ideal.', src: 2 },
  { id: 'audio', g: 'must', k: 'auto', t: 'Has sound', r: 'Reels with no sound are shown to fewer people.', src: 1 },
  { id: 'borders', g: 'must', k: 'auto', t: 'No borders or black bars', r: 'Reels with borders get less reach. Fill the whole frame.', src: 2, h: 1 },
  { id: 'original', g: 'must', k: 'ask', t: 'Original content', q: 'Did you film or make this yourself (or change it a lot)?', r: 'Reposts are swapped for the original, and accounts that mostly repost are left out of recommendations.', src: 6 },
  { id: 'watermark', g: 'must', k: 'ask', t: 'No other app’s watermark', q: 'Is it free of TikTok, CapCut or other app logos?', r: 'Reels recycled from other apps, with their watermarks, get less reach.', src: 3 },
  { id: 'text', g: 'must', k: 'ask', t: 'Not mostly text', q: 'Is it more than text on a still background?', r: 'Reels that are mostly text get less reach.', src: 2 },
  { id: 'guidelines', g: 'must', k: 'ask', t: 'No misleading or baiting content', q: 'Is it free of clickbait, exaggeration and misleading claims?', r: 'Misleading or baiting content isn’t recommended.', src: 3 },
  { id: 'account', g: 'must', k: 'ask', t: 'Account in good standing', q: 'Does Settings > Account Status show no issues?', r: 'Accounts with restrictions can’t be recommended.', src: 1 },

  { id: 'ratio', g: 'rec', k: 'auto', t: 'Full 9:16 at 1080 × 1920', r: 'Full-screen 9:16 is the native Reels size.', src: 3 },
  { id: 'sharp', g: 'rec', k: 'auto', t: 'Footage looks sharp', r: 'Blurry footage holds attention less.', src: 3, h: 1 },
  { id: 'opening', g: 'rec', k: 'auto', t: 'Opening isn’t black or still', r: 'Be engaging from the first second.', src: 4, h: 1 },
  { id: 'silence', g: 'rec', k: 'auto', t: 'No long silences', r: 'Dead air costs watch time, the strongest ranking signal.', src: 5 },
  { id: 'length', g: 'rec', k: 'auto', t: 'Length fits the format', r: '3–15s for trends and one-liners, 15–60s for most formats, 1–3 min for stories and walkthroughs.', src: 4 },
  { id: 'hook', g: 'rec', k: 'ask', t: 'Strong hook in the first 3 seconds', q: 'Does the first 3 seconds give a reason to keep watching?', r: 'A promise, question, reveal or on-screen line that stops the scroll.', src: 1 },
  { id: 'captions', g: 'rec', k: 'ask', t: 'Captions turned on', q: 'Will you turn on captions?', r: 'Captions let the reel work with the sound off.', src: 4 },
  { id: 'story', g: 'rec', k: 'ask', t: 'Clear story or payoff', q: 'Is there a clear payoff: a reveal, result, punchline or answer?', r: 'A beginning, middle and end, or a payoff people wait for.', src: 3 },
  { id: 'safe', g: 'rec', k: 'ask', t: 'Text and faces clear of Instagram’s buttons', q: 'Is key text clear of the bottom fifth and right edge?', r: 'Instagram’s caption and buttons cover the bottom and right side.', src: 3 },
  { id: 'send', g: 'rec', k: 'ask', t: 'Worth sending to a friend', q: 'Would someone send this to a friend?', r: 'Sends are one of the strongest signals for reaching new people.', src: 5 },
  { id: 'cover', g: 'rec', k: 'ask', t: 'Cover photo chosen', q: 'Have you picked a cover?', r: 'Add a cover before you share.', src: 3 },
  { id: 'distribute', g: 'rec', k: 'ask', t: 'Shared to Stories or run as a Trial Reel', q: 'Will you share it to Stories or test it as a Trial Reel?', r: 'Stories put it in front of followers; Trial Reels test it with new people first.', src: 3 },
  { id: 'hashtags', g: 'rec', k: 'caption', t: '1–2 relevant hashtags', r: '#explorepage and #reels don’t help you get featured.', src: 3 },
  { id: 'bait', g: 'rec', k: 'caption', t: 'No engagement bait in the caption', r: 'No “tag 3 friends”, “comment YES” or “like if…”.', src: 3 },
];

export const LABEL = { pass: 'Pass', fail: 'Fix', warn: 'Improve', todo: 'Not answered', wait: 'Waiting' };

// ---------- state helpers ----------
export function statusOf(c, R, A) {
  if (c.k === 'ask') {
    const a = A[c.id];
    if (a === 'yes') return { s: 'pass', d: '' };
    if (a === 'no') return { s: c.g === 'must' ? 'fail' : 'warn', d: c.g === 'must' ? 'Fix this before posting.' : 'Worth improving.' };
    return { s: 'todo', d: '' };
  }
  return R[c.id] || { s: c.k === 'caption' ? 'todo' : 'wait', d: c.k === 'caption' ? 'No caption added.' : '' };
}

export function summarise(R, A) {
  const rows = CHECKS.map((c) => ({ ...c, ...statusOf(c, R, A) }));
  const must = rows.filter((x) => x.g === 'must'), rec = rows.filter((x) => x.g === 'rec');
  const mPass = must.filter((x) => x.s === 'pass').length;
  const mFail = must.filter((x) => x.s === 'fail').length;
  const mOpen = must.length - mPass - mFail;
  const rPts = rec.reduce((a, x) => a + (x.s === 'pass' ? 1 : x.s === 'warn' ? 0.5 : 0), 0);
  let v = 'ready', title = 'Ready to post', line = 'Passes every must-pass check and most of the recommended guidance.';
  if (mFail) { v = 'blocked'; title = 'Not ready yet'; line = `${mFail} must-pass check${mFail > 1 ? 's' : ''} failed. Fix ${mFail > 1 ? 'these' : 'this'} first, or the reel won’t be shown to people who don’t follow you.`; }
  else if (mOpen) { v = 'almost'; title = 'Almost ready'; line = `${mOpen} must-pass check${mOpen > 1 ? 's' : ''} still need${mOpen > 1 ? '' : 's'} an answer.`; }
  else if (rPts / rec.length < 0.8) { v = 'ok'; title = 'Ready, could do better'; line = 'It can be recommended. The recommended fixes below will help it travel further.'; }
  return { rows, must, rec, mPass, mFail, mOpen, rPts, v, title, line };
}

// ---------- caption ----------
const GENERIC = new Set(['explorepage', 'explore', 'reels', 'reel', 'reelsinstagram', 'fyp', 'foryou', 'foryoupage', 'viral', 'trending', 'instagood', 'instareels', 'reelsvideo']);
const BAIT = /(like if|double tap if|comment (yes|below if)|type ["']?yes|tag (3|three|two|2|a friend|your (friends?|bestie))|share (this )?(if|with \d)|follow for follow|f4f|l4l)/i;
export function checkCaption(text, R) {
  const v = (text || '').trim();
  if (!v) { delete R.hashtags; delete R.bait; return; }
  const tags = (v.match(/#[\p{L}\p{N}_]+/gu) || []).map((x) => x.slice(1).toLowerCase());
  const gen = tags.filter((x) => GENERIC.has(x));
  let s = 'pass', d = `${tags.length} hashtag${tags.length === 1 ? '' : 's'}.`;
  if (!tags.length) { s = 'warn'; d = 'No hashtags. Add 1–2 relevant ones.'; }
  else if (gen.length) { s = 'warn'; d = `Remove generic tags: ${gen.map((x) => '#' + x).join(', ')}.`; }
  else if (tags.length > 3) { s = 'warn'; d = `${tags.length} hashtags. 1–2 relevant ones is enough.`; }
  R.hashtags = { s, d };
  const m = v.match(BAIT);
  R.bait = m ? { s: 'warn', d: `Reads as bait: “${m[0]}”.` } : { s: 'pass', d: 'No bait phrases found.' };
}

// ---------- video analysis ----------
export const fmtT = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${s.toFixed(1)}s`);
const once = (el, ev, ms) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('timeout')), ms);
  el.addEventListener(ev, () => { clearTimeout(t); res(); }, { once: true });
  el.addEventListener('error', () => { clearTimeout(t); rej(new Error('unreadable')); }, { once: true });
});

/** Analyse a video file. Returns { R, meta, frames } where frames are JPEG data URLs for the report. */
export async function analyseReel(file, onProgress = () => {}) {
  const R = {};
  const url = URL.createObjectURL(file);
  const vid = document.createElement('video');
  vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.src = url;
  onProgress('Reading video');
  try { await once(vid, 'loadeddata', 20000); }
  catch { URL.revokeObjectURL(url); R.format = { s: 'fail', d: 'This file couldn’t be opened. Export it as MP4 (H.264).' }; return { R, meta: { name: file.name, size: file.size }, frames: [], failed: true }; }

  const dur = vid.duration, w = vid.videoWidth, h = vid.videoHeight;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const meta = { name: file.name, size: file.size, dur, w, h };

  const okType = /mp4|quicktime/.test(file.type) || ['mp4', 'mov', 'm4v'].includes(ext);
  R.format = okType ? { s: 'pass', d: `${ext.toUpperCase()} file.` } : { s: 'fail', d: `.${ext} file. Export as MP4.` };
  if (!isFinite(dur)) R.duration = { s: 'todo', d: 'Length unreadable. Make sure it’s under 3 minutes.' };
  else if (dur > 180.5) R.duration = { s: 'fail', d: `${fmtT(dur)} long. Trim to 3:00 or less.` };
  else if (dur < 3) R.duration = { s: 'fail', d: `${fmtT(dur)} long. Reels need at least 3 seconds.` };
  else R.duration = { s: 'pass', d: `${fmtT(dur)} long.` };
  R.length = !isFinite(dur) ? { s: 'todo', d: '' } : dur > 180.5 ? { s: 'fail', d: 'Over 3 minutes.' } : { s: 'pass',
    d: dur <= 15 ? `${fmtT(dur)}: suits trends, transitions and one-liners.` : dur <= 60 ? `${fmtT(dur)}: suits tutorials and most formats.` : `${fmtT(dur)}: suits stories and walkthroughs. Make every beat earn its place.` };
  const r = w / h;
  R.vertical = r < 1 ? { s: 'pass', d: `${w} × ${h}, portrait.` } : { s: 'fail', d: `${w} × ${h} is ${r === 1 ? 'square' : 'landscape'}. Re-frame to vertical 9:16.` };
  const exact = Math.abs(r - 0.5625) < 0.02;
  R.ratio = exact && Math.min(w, h) >= 1080 ? { s: 'pass', d: `${w} × ${h}.` }
    : exact ? { s: 'warn', d: `9:16 but ${w} × ${h}. Export at 1080 × 1920.` }
    : r < 1 ? { s: 'warn', d: `Ratio ${r.toFixed(2)} (9:16 is 0.56). Instagram will crop it.` } : { s: 'fail', d: 'Not vertical.' };
  const short = Math.min(w, h);
  R.res = short >= 1080 ? { s: 'pass', d: `${short}p.` } : short >= 720 ? { s: 'warn', d: `${short}p. Fine, but export at 1080p for the best quality.` } : { s: 'fail', d: `${short}p is low resolution. Export at 1080p.` };

  const audioP = scanAudio(file, R);

  // frames
  const cw = 360, ch = Math.min(900, Math.round((cw * h) / w));
  const work = document.createElement('canvas'); work.width = cw; work.height = ch;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  const D = isFinite(dur) ? dur : 10;
  const pts = [...[0.05, 1, 2, 3].filter((t) => t < D).map((t) => ({ t, o: 1 })), ...Array.from({ length: 10 }, (_, i) => ({ t: (D * (i + 0.5)) / 10, o: 0 }))];
  const seek = (t) => new Promise((res) => { const to = setTimeout(res, 5000); vid.addEventListener('seeked', () => { clearTimeout(to); res(); }, { once: true }); vid.currentTime = t; });
  const fr = [], thumbs = [];
  for (let i = 0; i < pts.length; i++) {
    onProgress(`Checking frames ${i + 1} of ${pts.length}`);
    await seek(Math.min(pts[i].t, Math.max(0, D - 0.05)));
    ctx.drawImage(vid, 0, 0, cw, ch);
    const px = ctx.getImageData(0, 0, cw, ch).data, g = new Float32Array(cw * ch);
    let sum = 0; for (let p = 0, q = 0; q < g.length; p += 4, q++) { g[q] = 0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]; sum += g[q]; }
    const mean = sum / g.length; let v = 0; for (let q = 0; q < g.length; q += 7) v += (g[q] - mean) ** 2;
    fr.push({ t: pts[i].t, o: pts[i].o, g, mean, std: Math.sqrt(v / (g.length / 7)) });
    if (!pts[i].o && i % 2 === 1) thumbs.push({ t: pts[i].t, src: thumb(work, cw, ch) });
  }
  const ev = fr.filter((f) => !f.o), op = fr.filter((f) => f.o), valid = ev.filter((f) => f.std > 6);

  R.borders = bordersCheck(valid, cw, ch);
  const lv = valid.map((f) => lapVar(f.g, cw, ch)).sort((a, b) => a - b);
  if (!lv.length) R.sharp = { s: 'todo', d: 'Frames too dark to judge. Check by eye.' };
  else { const med = lv[Math.floor(lv.length / 2)]; R.sharp = med < 25 ? { s: 'warn', d: 'Footage looks soft. Check focus, light and export quality.' } : { s: 'pass', d: 'Footage looks sharp.' }; }
  if (op.length) {
    const first = op[0], diffs = op.slice(1).map((f) => mad(first.g, f.g));
    if (first.mean < 14 && first.std < 8) R.opening = { s: 'warn', d: 'Opens on a black frame. Start on the subject or hook line.' };
    else if (diffs.length && Math.max(...diffs) < 3) R.opening = { s: 'warn', d: 'The first seconds look almost still. Make sure speech, movement or a hook line lands straight away.' };
    else R.opening = { s: 'pass', d: 'Opens with something on screen and moving.' };
  }
  const hints = { watermark: watermarkHint(ev, cw, ch) };

  onProgress('Checking sound');
  await audioP;
  URL.revokeObjectURL(url);
  return { R, meta, frames: thumbs, hints };
}

function thumb(work, cw, ch) {
  const c = document.createElement('canvas'); c.width = 216; c.height = Math.round((216 * ch) / cw);
  c.getContext('2d').drawImage(work, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.78);
}
function mad(a, b) { let s = 0, n = 0; for (let i = 0; i < a.length; i += 5) { s += Math.abs(a[i] - b[i]); n++; } return s / n; }
function lapVar(g, w, h) {
  let s = 0, s2 = 0, n = 0;
  for (let y = 1; y < h - 1; y += 2) for (let x = 1; x < w - 1; x += 2) { const i = y * w + x; const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; n++; }
  const m = s / n; return s2 / n - m * m;
}
function bordersCheck(frames, w, h) {
  if (frames.length < 3) return { s: 'todo', d: 'Not enough clear frames to check. Look for bars by eye.' };
  const stat = (g, idx) => { let s = 0, s2 = 0; for (const i of idx) { s += g[i]; s2 += g[i] * g[i]; } const m = s / idx.length; return { m, sd: Math.sqrt(Math.max(0, s2 / idx.length - m * m)) }; };
  const row = (y) => Array.from({ length: w }, (_, x) => y * w + x), col = (x) => Array.from({ length: h }, (_, y) => y * w + x);
  const band = (f, get, max) => { let k = 0, base = null; while (k < max) { const st = stat(f.g, get(k)); if (st.sd > 5) break; if (base === null) base = st.m; else if (Math.abs(st.m - base) > 8) break; k++; } return { k, m: base }; };
  const sides = { top: [(y) => row(y), h], bottom: [(y) => row(h - 1 - y), h], left: [(x) => col(x), w], right: [(x) => col(w - 1 - x), w] };
  const found = [];
  for (const [name, [get, n]] of Object.entries(sides)) {
    const bs = frames.map((f) => band(f, get, Math.floor(n * 0.25)));
    const minK = Math.min(...bs.map((b) => b.k)), ms = bs.filter((b) => b.m !== null).map((b) => b.m);
    if (minK / n >= 0.03 && ms.length === bs.length && Math.max(...ms) - Math.min(...ms) < 12) found.push(name);
  }
  return found.length ? { s: 'fail', d: `Bars found at the ${found.join(' and ')}. Re-crop to fill the frame.` } : { s: 'pass', d: 'No bars on any edge.' };
}
function watermarkHint(frames, w, h) {
  if (frames.length < 4) return '';
  const edge = (g, i) => Math.abs(g[i + 1] - g[i]) + Math.abs(g[i + w] - g[i]) > 40;
  const region = (x0, y0, x1, y1) => {
    let stable = 0, n = 0; const need = Math.ceil(frames.length * 0.9);
    for (let y = Math.floor(y0 * h); y < Math.floor(y1 * h) - 1; y += 2) for (let x = Math.floor(x0 * w); x < Math.floor(x1 * w) - 1; x += 2) {
      const i = y * w + x; let c = 0; for (const f of frames) if (edge(f.g, i)) c++; if (c >= need) stable++; n++;
    }
    return stable / n;
  };
  let change = 0; for (let i = 1; i < frames.length; i++) change += mad(frames[i - 1].g, frames[i].g); change /= frames.length - 1;
  if (change < 8) return '';
  const centre = region(0.3, 0.35, 0.7, 0.65);
  const areas = { 'top left': [0, 0, 0.3, 0.14], 'top right': [0.7, 0, 1, 0.14], 'bottom left': [0, 0.86, 0.3, 1], 'bottom right': [0.7, 0.86, 1, 1], 'left edge': [0, 0.4, 0.25, 0.6], 'right edge': [0.75, 0.4, 1, 0.6] };
  const hits = Object.entries(areas).filter(([, b]) => { const v = region(...b); return v > 0.02 && v > centre * 3; }).map(([k]) => k);
  return hits.length ? `We spotted a fixed mark in the ${hits.join(', ')}. Your own logo is fine; another app’s isn’t.` : '';
}
async function scanAudio(file, R) {
  if (file.size > 350 * 1048576) { R.audio = { s: 'todo', d: 'File too large to check sound here. Play it and make sure it has sound.' }; R.silence = { s: 'todo', d: '' }; return; }
  try {
    const buf = await file.arrayBuffer();
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new AC(1, 44100, 44100);
    const ab = await new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
    const ch = ab.getChannelData(0), win = Math.floor(ab.sampleRate * 0.5);
    let peak = 0, silent = 0, wins = 0, run = 0, maxRun = 0;
    for (let i = 0; i + win <= ch.length; i += win) {
      let s = 0; for (let j = i; j < i + win; j += 4) { const v = ch[j]; s += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); }
      const db = 10 * Math.log10(s / (win / 4) + 1e-12); wins++;
      if (db < -50) { silent++; run++; maxRun = Math.max(maxRun, run); } else run = 0;
    }
    const peakDb = 20 * Math.log10(peak + 1e-12);
    if (peakDb < -45) { R.audio = { s: 'fail', d: 'The sound track is silent. Add music, a voiceover or original sound.' }; R.silence = { s: 'fail', d: 'The whole reel is silent.' }; return; }
    R.audio = { s: 'pass', d: 'Sound found.' };
    const pct = wins ? silent / wins : 0, gap = maxRun * 0.5;
    R.silence = pct > 0.25 || gap >= 3 ? { s: 'warn', d: `${Math.round(pct * 100)}% silent, longest gap ${gap.toFixed(1)}s. Cut or fill the dead air.` } : { s: 'pass', d: gap ? `Longest silence ${gap.toFixed(1)}s.` : 'No silent gaps.' };
  } catch {
    R.audio = { s: 'fail', d: 'No sound track found. If it does have sound, re-export as MP4 with AAC audio.' };
    R.silence = { s: 'todo', d: 'Couldn’t read the sound.' };
  }
}

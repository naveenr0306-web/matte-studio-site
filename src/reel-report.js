// Branded PDF report for the reel check (Matte Studio brand book v1.1, primary dark version).
// Ink #08090A · Paper #F7F8F8 · Steel #8A8F98 · Graphite #23252A · Ember #FF5A1F (once).
// Inter for text, Instrument Serif Italic for one accent per headline, Geist Mono for labels.
import { PDFDocument, rgb, setCharacterSpacing, PDFName, PDFString } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import logoHtml from './logo-paths.html?raw';
import markSvg from './brand/isometric-m.svg?raw';
import { SOURCES, BENCHMARK_DATE, fmtT } from './reel-check.js';

const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = { ink: hex('#08090A'), paper: hex('#F7F8F8'), steel: hex('#8A8F98'), graphite: hex('#23252A'), ember: hex('#FF5A1F'),
  // dark theme roles (site tokens): page, card, lines, meter track, secondary text
  status: { pass: hex('#3DD68C'), warn: hex('#F5C451'), fail: hex('#FF4D4D') },
  bg: hex('#08090A'), card: hex('#0F1011'), line: hex('#23252A'), track: hex('#2E3036'), soft: hex('#D0D6E0') };
const W = 595.28, H = 841.89, M = 48, CW = W - M * 2;

// Lockup laid out as the live site's header: symbol (644×460) + "wordmark" (133×18),
// placed as in the site's #lockup symbol (viewBox 0 0 172 22).
const paths = (id) => [...(logoHtml.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?<\\/symbol>`))?.[0] || '').matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
// Symbol: the isometric M supplied by the studio (same 644×460 box as the site's #mark).
const LOGO = { mark: [...markSvg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]), wordmark: paths('wordmark') };

const fontCache = {};
async function loadFont(name) {
  if (!fontCache[name]) fontCache[name] = fetch(`/fonts/${name}.ttf`).then((r) => { if (!r.ok) throw new Error('font ' + name); return r.arrayBuffer(); });
  return fontCache[name];
}

const rr = (w, h, r) => `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;

export async function buildReportPdf({ sum, meta, frames = [], lead = {}, bookingUrl = '', siteUrl = 'https://www.mattestudio.co', email = 'hello@mattestudio.co', hints = {}, date = new Date() }) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [reg, med, ser, mono] = await Promise.all(['Inter-Regular', 'Inter-Medium', 'InstrumentSerif-Italic', 'GeistMono-Regular'].map(loadFont));
  const F = {
    // Inter is embedded whole: fontkit's subsetter drops glyphs from it.
    reg: await pdf.embedFont(reg), med: await pdf.embedFont(med),
    ser: await pdf.embedFont(ser, { subset: true }), mono: await pdf.embedFont(mono, { subset: true }),
  };
  const sets = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, new Set(f.getCharacterSet())]));
  const safe = (s, f = 'reg') => [...String(s ?? '')].map((ch) => (sets[f].has(ch.codePointAt(0)) ? ch : ch === '\n' ? ' ' : '?')).join('').replace(/\?{2,}/g, '?');

  const dateStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  pdf.setTitle(`Reel check: ${meta.name || 'your reel'}`); pdf.setAuthor('Matte Studio'); pdf.setSubject('Reel readiness report'); pdf.setCreator('mattestudio.co reel check'); pdf.setProducer('Matte Studio');

  let page, y, pageNo = 0;
  const T = (yTop) => H - yTop;
  const width = (s, f, size, track = 0) => F[f].widthOfTextAtSize(s, size) + s.length * size * track;
  function text(s, x, yTop, { f = 'reg', size = 10, color = C.paper, track = 0 } = {}) {
    s = safe(s, f);
    if (track) page.pushOperators(setCharacterSpacing(size * track));
    page.drawText(s, { x, y: T(yTop), font: F[f], size, color });
    if (track) page.pushOperators(setCharacterSpacing(0));
    return width(s, f, size, track);
  }
  function wrap(s, f, size, maxW, track = 0) {
    const words = safe(s, f).split(/\s+/), lines = []; let cur = '';
    for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (width(t, f, size, track) > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function para(s, x, yTop, maxW, o = {}) {
    const { f = 'reg', size = 10, lh = 1.5 } = o; const lines = wrap(s, f, size, maxW, o.track);
    lines.forEach((ln, i) => text(ln, x, yTop + i * size * lh, o)); return lines.length * size * lh;
  }
  // Inter Medium line with one Instrument Serif Italic phrase at 1.12x, same colour.
  function headline(plain, accent, x, yTop, size, color = C.paper) {
    const a = text(plain, x, yTop, { f: 'med', size, color, track: -0.035 });
    text(accent, x + a + size * 0.22, yTop, { f: 'ser', size: size * 1.12, color, track: -0.01 });
  }
  const box = (x, yTop, w, h, r, o) => page.drawSvgPath(rr(w, h, r), { x, y: T(yTop), ...o });
  const rule = (yTop) => page.drawLine({ start: { x: M, y: T(yTop) }, end: { x: W - M, y: T(yTop) }, thickness: 0.6, color: C.line });
  function link(x, yTop, w, h, url) {
    const annot = pdf.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, T(yTop + h), x + w, T(yTop)], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) } });
    const ref = pdf.context.register(annot);
    const annots = page.node.lookup(PDFName.of('Annots'));
    if (annots) annots.push(ref); else page.node.set(PDFName.of('Annots'), pdf.context.obj([ref]));
  }
  function newPage() {
    page = pdf.addPage([W, H]); pageNo++;
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.bg });
    // logo top-left, label top-right in mono
    const s = 16 / 22; // lockup 16 pt tall
    LOGO.mark.forEach((d) => page.drawSvgPath(d, { x: M, y: T(M - 1), scale: s * (30.8 / 644), color: C.paper }));
    LOGO.wordmark.forEach((d) => page.drawSvgPath(d, { x: M + 39 * s, y: T(M - 1 + 2 * s), scale: s, color: C.paper }));
    const lab = `REEL CHECK  ·  ${dateStr.toUpperCase()}`;
    text(lab, W - M - width(safe(lab, 'mono'), 'mono', 7.5, 0.04), M + 10, { f: 'mono', size: 7.5, color: C.steel, track: 0.04 });
    // page number bottom-left with a short line; site bottom-right
    const pn = String(pageNo).padStart(2, '0');
    text(pn, M, H - 34, { f: 'mono', size: 7.5, color: C.steel });
    page.drawLine({ start: { x: M + 16, y: 36.5 }, end: { x: M + 40, y: 36.5 }, thickness: 0.6, color: C.steel });
    const site = siteUrl.replace(/^https?:\/\/(www\.)?/, '');
    text(site, W - M - width(site, 'mono', 7.5), H - 34, { f: 'mono', size: 7.5, color: C.steel });
    y = M + 56;
  }
  const need = (h) => { if (y + h > H - 64) newPage(); };

  // ================= Page 1 =================
  newPage();
  y = 112;
  headline('Your reel,', 'checked.', M, y + 34, 40);
  y += 58;
  const who = [lead.name, lead.instagram ? '@' + String(lead.instagram).replace(/^@/, '') : ''].filter(Boolean).join(' · ');
  y += para(`Checked against Instagram’s own guidance for Reels (${BENCHMARK_DATE}).${who ? ' Prepared for ' + who + '.' : ''}`, M, y, CW * 0.8, { size: 11, color: C.steel, lh: 1.5 });
  y += 18;

  // meta row
  const metaCols = [
    ['FILE', meta.name || '—'],
    ['LENGTH', isFinite(meta.dur) ? fmtT(meta.dur) : '—'],
    ['SIZE', meta.w ? `${meta.w} × ${meta.h}` : '—'],
    ['CHECKED', dateStr],
  ];
  const colW = CW / 4;
  rule(y); y += 16;
  metaCols.forEach(([k, v], i) => {
    const x = M + i * colW;
    text(k, x, y, { f: 'mono', size: 7, color: C.steel, track: 0.06 });
    let val = safe(v); while (width(val, 'med', 10) > colW - 12 && val.length > 4) val = val.slice(0, -2);
    if (val !== safe(v)) val = val.slice(0, -1) + '…';
    text(val, x, y + 15, { f: 'med', size: 10 });
  });
  y += 28; rule(y); y += 22;

  // verdict card (Ink)
  const vh = 160;
  box(M, y, CW, vh, 14, { color: C.card, borderColor: C.line, borderWidth: 0.8 });
  text('VERDICT', M + 24, y + 30, { f: 'mono', size: 7.5, color: C.steel, track: 0.06 });
  const words = sum.title.split(' '); const last = words.pop();
  headline(words.join(' '), last + '.', M + 24, y + 68, 30, C.paper);
  para(sum.line, M + 24, y + 92, CW * 0.8, { size: 10, color: C.steel, lh: 1.5 });
  // meters
  const meter = (label, val, max, fill, x, yy, w) => {
    text(label, x, yy, { f: 'mono', size: 7.5, color: C.steel, track: 0.04 });
    const v = `${+val.toFixed(1)} / ${max}`;
    text(v, x + w - width(v, 'med', 10), yy + 1, { f: 'med', size: 10, color: C.paper });
    box(x, yy + 9, w, 5, 2.5, { color: C.track });
    if (val > 0) box(x, yy + 9, Math.max(5, (w * val) / max), 5, 2.5, { color: fill });
  };
  const mw = (CW - 48 - 24) / 2;
  meter('MUST-PASS', sum.mPass, sum.must.length, C.ember, M + 24, y + 128, mw);
  meter('RECOMMENDED', sum.rPts, sum.rec.length, C.paper, M + 48 + mw, y + 128, mw);
  y += vh + 24;

  // frames
  if (frames.length) {
    text('FRAMES FROM YOUR REEL', M, y, { f: 'mono', size: 7.5, color: C.steel, track: 0.06 });
    y += 12;
    const n = Math.min(5, frames.length), gap = 10, fw = (CW - gap * (n - 1)) / n;
    const imgs = await Promise.all(frames.slice(0, n).map((f) => pdf.embedJpg(f.src)));
    const ratio = imgs[0].height / imgs[0].width;
    const fh = Math.min(132, fw * ratio), iw = fh / ratio;
    imgs.forEach((img, i) => {
      const x = M + i * (fw + gap) + (fw - iw) / 2;
      page.drawImage(img, { x, y: T(y + fh), width: iw, height: fh });
      box(x, y, iw, fh, 0.01, { borderColor: C.line, borderWidth: 0.6 });
      text(fmtT(frames[i].t), x, y + fh + 13, { f: 'mono', size: 7, color: C.steel });
    });
    y += fh + 34;
  }

  // fix first
  const order = { fail: 0, warn: 1 };
  const fixes = sum.rows.filter((r) => r.s === 'fail' || r.s === 'warn').sort((a, b) => (a.g === b.g ? order[a.s] - order[b.s] : a.g === 'must' ? -1 : 1)).slice(0, 3);
  need(60);
  headline(fixes.length ? 'What to' : 'Nothing to', fixes.length ? 'fix first.' : 'fix.', M, y + 20, 22);
  y += 40;
  if (!fixes.length) { y += para('Every measured check passed. Tick off the checklist on page 3, then post it.', M, y, CW, { size: 10.5, color: C.steel }); }
  for (const [i, r] of fixes.entries()) {
    const body = wrap(r.d || r.r, 'reg', 10, CW - 40);
    if (y + 22 + body.length * 15 > H - 64) break;
    text(String(i + 1).padStart(2, '0'), M, y, { f: 'mono', size: 8, color: C.steel });
    text(r.t, M + 40, y, { f: 'med', size: 11.5, track: -0.01 });
    body.forEach((ln, j) => text(ln, M + 40, y + 17 + j * 15, { size: 10, color: C.steel }));
    y += 22 + body.length * 15 + 10;
  }

  // ================= Full check =================
  newPage();
  headline('What we', 'measured.', M, y + 30, 30);
  y += 52;
  y += para('Must-pass checks decide whether Instagram can show your reel to people who don’t follow you. Recommended checks decide how far it travels. These come straight from your video file.', M, y, CW * 0.85, { size: 10, color: C.steel });
  y += 14;
  const pill = (s, x, yTop) => {
    const lab = { pass: 'PASS', fail: 'FIX', warn: 'IMPROVE', todo: 'NOT CHECKED' }[s];
    const w = width(lab, 'mono', 6.5, 0.06) + 14;
    const tone = C.status[s] || C.steel; // pass green, improve yellow, fix red; not answered stays steel
    const st = { borderColor: tone, borderWidth: s === 'todo' || s === 'wait' ? 0.7 : 0.9 };
    box(x, yTop, w, 15, 7.5, st);
    text(lab, x + 7, yTop + 10.2, { f: 'mono', size: 6.5, track: 0.06, color: tone });
  };
  for (const [key, name, note] of [['must', 'MUST-PASS', 'Eligibility'], ['rec', 'RECOMMENDED', 'Performance']]) {
    need(40);
    y += 10;
    text(name, M, y, { f: 'mono', size: 8, color: C.paper, track: 0.06 });
    text(note, M + width(name, 'mono', 8, 0.06) + 10, y, { size: 9, color: C.steel });
    y += 10;
    for (const r of sum.rows.filter((x) => x.g === key)) {
      let detail = r.d || '';
      const tx = M + 82, tw = 150, dx = M + 244, dw = CW - 244;
      const tLines = wrap(r.t, 'med', 10, tw);
      const dLines = detail ? wrap(detail, 'reg', 9, dw) : [];
      const ruleLines = r.s === 'pass' ? [] : wrap(r.r, 'reg', 8, dw);
      const hgt = Math.max(tLines.length * 13, dLines.length * 12.5 + ruleLines.length * 11) + 14;
      need(hgt + 2);
      rule(y); y += 9;
      pill(r.s, M, y - 1);
      tLines.forEach((ln, j) => text(ln, tx, y + 9 + j * 13, { f: 'med', size: 10, track: -0.01 }));
      let yy = y + 9;
      dLines.forEach((ln) => { text(ln, dx, yy, { size: 9, color: C.soft }); yy += 12.5; });
      ruleLines.forEach((ln) => { text(ln, dx, yy, { size: 8, color: C.steel }); yy += 11; });
      y += hgt - 9 + 2;
    }
    y += 8;
  }


  // sources
  need(90);
  y += 14;
  text('BENCHMARK SOURCES', M, y, { f: 'mono', size: 7, color: C.steel, track: 0.06 });
  y += 12;
  Object.entries(SOURCES).forEach(([k, v]) => { need(12); text(`${k}  ${v}`, M, y, { size: 7.5, color: C.steel }); y += 11; });
  y += 4;
  para('Borders, sharpness and the opening are estimated from frames sampled across the video. Instagram doesn’t publish exact thresholds, and no checklist can promise reach.', M, y, CW, { size: 7.5, color: C.steel, lh: 1.45 });


  // ================= Self-check list (own page) =================
  newPage();
  headline('Check these', 'yourself.', M, y + 30, 30);
  y += 48;
  y += para('These can’t be seen in a video file, but Instagram weighs them too. Tick each one before you post.', M, y, CW * 0.85, { size: 10, color: C.steel });
  y += 6;
  for (const [key, name] of [['must', 'MUST-PASS'], ['rec', 'RECOMMENDED']]) {
    need(36);
    y += 10;
    text(name, M, y, { f: 'mono', size: 8, color: C.paper, track: 0.06 });
    y += 10;
    for (const r of sum.self.filter((x) => x.g === key)) {
      const tx = M + 24, tw = 176, dx = M + 206, dw = CW - 206;
      const tLines = wrap(r.t, 'med', 10, tw);
      const extra = hints[r.id] ? wrap(hints[r.id], 'reg', 8.5, dw) : [];
      const rLines = wrap(r.r, 'reg', 8.5, dw);
      const hgt = Math.max(tLines.length * 13, (rLines.length + extra.length) * 11) + 11;
      need(hgt + 2);
      rule(y); y += 9;
      box(M, y, 11, 11, 2.5, { borderColor: C.steel, borderWidth: 0.8 });
      tLines.forEach((ln, j) => text(ln, tx, y + 9 + j * 13, { f: 'med', size: 10, track: -0.01 }));
      let yy = y + 9;
      extra.forEach((ln) => { text(ln, dx, yy, { size: 8.5, color: C.soft }); yy += 11; });
      rLines.forEach((ln) => { text(ln, dx, yy, { size: 8.5, color: C.steel }); yy += 11; });
      y += hgt - 9 + 2;
    }
    y += 6;
  }

  // CTA card
  need(104);
  y += 4;
  box(M, y, CW, 100, 14, { color: C.card, borderColor: C.line, borderWidth: 0.8 });
  headline('Want us to fix it?', 'Book a free call.', M + 24, y + 36, 22, C.paper);
  para('Matte Studio plans, makes and posts content for brands, with AI and our team. Send us the reel and we’ll show you what we’d change.', M + 24, y + 55, CW * 0.7, { size: 9.5, color: C.steel });
  const cta = bookingUrl || siteUrl;
  const ctaLabel = (bookingUrl ? bookingUrl : siteUrl).replace(/^https?:\/\//, '') + '   ·   ' + email;
  text(ctaLabel, M + 24, y + 87, { f: 'mono', size: 8, color: C.paper });
  link(M + 24, y + 77, width(ctaLabel, 'mono', 8), 14, cta);
  y += 112;

  return pdf.save();
}

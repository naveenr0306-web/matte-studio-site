import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './build.css';
import { gsap } from 'gsap';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) { try { const v = localStorage.getItem('matte-build-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('matte-build-' + k, JSON.stringify(v)); } catch {} },
};

// ---------------------------------------------------------------------------
// The site plan. Each website section is a building. Units are grid cells;
// a floor is FH tall. `built` is how many floors are done.
// ---------------------------------------------------------------------------
const FH = 0.42;
const BASE = { w: 12, d: 7, h: 0.35 };
const SECTIONS = [
  { id: 'hero', name: 'Hero', desc: 'The first five seconds. The line that says what we do.', x: 8.2, y: 0.8, w: 3, d: 3, floors: 24, built: 15, split: 13 },
  { id: 'services', name: 'Services', desc: 'Complete Content, AI Editing & Design, and the AI Content System.', x: 4.6, y: 0.6, w: 2.7, d: 2.2, floors: 9, built: 9 },
  { id: 'work', name: 'Work', desc: 'Reels and carousels that moved numbers for real brands.', x: 0.6, y: 0.6, w: 3.3, d: 3, floors: 12, built: 6, split: 6 },
  { id: 'pricing', name: 'Pricing', desc: 'Three clear plans. Numbers coming soon.', x: 4.6, y: 3.8, w: 2.7, d: 2.4, floors: 6, built: 1 },
  { id: 'contact', name: 'Contact', desc: 'Book a free call, or send a reel for a free review.', x: 8.2, y: 4.6, w: 3, d: 1.6, floors: 4, built: 4 },
];
// remember a visitor's own progress
const DEFAULTS = Object.fromEntries(SECTIONS.map((s) => [s.id, s.built]));
const saved = store.get('built', null);
if (saved) SECTIONS.forEach((s) => { if (saved[s.id] != null) s.built = Math.min(s.floors, Math.max(0, saved[s.id] | 0)); });
const save = () => store.set('built', Object.fromEntries(SECTIONS.map((x) => [x.id, Math.round(x.built)])));

// view state (tweened by GSAP, then rendered)
const V = { yaw: 0, explode: 0, grow: reduced ? 1 : 0, scan: 0 };
let sel = 0, flipped = false, wire = false;

// ---------------------------------------------------------------------------
// Projection. Rotate the plan around its centre by `yaw` (radians), then
// project to a 30° isometric view.
// ---------------------------------------------------------------------------
const svg = $('scene');
const world = $('world');
const chipsG = $('chips');
let S = 30, OX = 0, OY = 0;
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

function layout() {
  // measure the card, not the svg: some mobile browsers report the svg's
  // size late or as 0 on first paint
  const c = $('card').getBoundingClientRect();
  const r = { width: c.width || window.innerWidth, height: c.height || window.innerHeight };
  const mobile = r.width < 760;
  S = Math.min(r.width / (mobile ? 14.5 : 30), r.height / (mobile ? 20 : 23));
  OX = r.width * (mobile ? 0.46 : 0.57);
  OY = r.height * (mobile ? 0.62 : 0.56);
}

function proj(x, y, z) {
  const cx = BASE.w / 2, cy = BASE.d / 2;
  const a = V.yaw;
  const dx = x - cx, dy = y - cy;
  const rx = dx * Math.cos(a) - dy * Math.sin(a);
  const ry = dx * Math.sin(a) + dy * Math.cos(a);
  return [OX + (rx - ry) * C30 * S, OY + (rx + ry) * S30 * S - z * S];
}
const P = (pts) => pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');

// a box's three visible faces, plus helpers for lines on its sides
function boxFaces(x, y, z, w, d, h) {
  const c = [
    [x, y], [x + w, y], [x + w, y + d], [x, y + d],
  ];
  // with rotation, pick the faces whose outward normal points at the viewer
  const a = V.yaw;
  const view = (nx, ny) => { // rotated normal dotted with view dir (1,1)
    const rx = nx * Math.cos(a) - ny * Math.sin(a);
    const ry = nx * Math.sin(a) + ny * Math.cos(a);
    return rx + ry > 0.0001;
  };
  const sides = [
    { i: [1, 2], n: [1, 0] }, { i: [2, 3], n: [0, 1] }, { i: [3, 0], n: [-1, 0] }, { i: [0, 1], n: [0, -1] },
  ].filter((s) => view(s.n[0], s.n[1]));
  return {
    top: c.map(([px, py]) => proj(px, py, z + h)),
    sides: sides.map((s) => {
      const [p, q] = [c[s.i[0]], c[s.i[1]]];
      return { p, q, poly: [proj(p[0], p[1], z), proj(q[0], q[1], z), proj(q[0], q[1], z + h), proj(p[0], p[1], z + h)] };
    }),
  };
}

// depth for painter's sort: distance along the view direction
function depth(x, y) {
  const cx = BASE.w / 2, cy = BASE.d / 2, a = V.yaw;
  const dx = x - cx, dy = y - cy;
  return (dx * Math.cos(a) - dy * Math.sin(a)) + (dx * Math.sin(a) + dy * Math.cos(a));
}

// ---------------------------------------------------------------------------
function render() {
  world.textContent = '';
  world.classList.toggle('wire', wire);

  // base slab
  const b = boxFaces(0, 0, -BASE.h, BASE.w, BASE.d, BASE.h);
  b.sides.forEach((s) => el('polygon', { points: P(s.poly), class: 'base' }, world));
  el('polygon', { points: P(b.top), class: 'base', fill: '#0E0F11' }, world);

  const order = SECTIONS.map((s, i) => ({ s, i })).sort((A, B) => depth(A.s.x + A.s.w / 2, A.s.y + A.s.d / 2) - depth(B.s.x + B.s.w / 2, B.s.y + B.s.d / 2));
  order.forEach(({ s, i }) => drawBlock(s, i));

  // number chips on the ground, in front of each block (kept, not rebuilt, so focus survives)
  SECTIONS.forEach((s, i) => {
    const f = s.built * V.grow;
    const zTop = f * FH + (s.split && f > s.split ? 0.18 : 0) + V.explode * Math.max(0, Math.ceil(f) - 1) * 0.32 * (i === sel ? 1 : 0.35);
    const [cx, cy] = proj(s.x + s.w / 2, s.y + s.d / 2, zTop);
    const g = chipEls[i];
    g.setAttribute('class', 'chip' + (i === sel ? ' sel' : ''));
    g.firstChild.setAttribute('x', cx - 14); g.firstChild.setAttribute('y', cy - 14);
    g.lastChild.setAttribute('x', cx); g.lastChild.setAttribute('y', cy + 4);
  });
}

const chipEls = SECTIONS.map((s, i) => {
  const g = el('g', { class: 'chip', tabindex: 0, role: 'button', 'aria-label': `Section ${i + 1}: ${s.name}`, 'data-i': i }, chipsG);
  el('rect', { width: 28, height: 28, rx: 6 }, g);
  const t = el('text', { 'text-anchor': 'middle' }, g);
  t.textContent = i + 1;
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i); } });
  return g;
});

function drawBlock(s, i) {
  const g = el('g', { class: 'blk' + (i === sel ? ' sel' : ''), 'data-i': i }, world);
  const gap = 0.05;
  const shown = s.built * V.grow;                         // floors standing right now
  const lift = (f) => f * FH + (s.split && f >= s.split ? 0.18 : 0) + V.explode * f * 0.32 * (i === sel ? 1 : 0.35);

  // ghost outline of the unbuilt floors
  if (s.built < s.floors) {
    const z0 = lift(s.built), z1 = lift(s.floors);
    const gb = boxFaces(s.x, s.y, z0, s.w, s.d, z1 - z0);
    gb.sides.forEach((f) => el('polygon', { points: P(f.poly), class: 'ghost' }, g));
    el('polygon', { points: P(gb.top), class: 'ghost' }, g);
  }

  // solid volumes: one, or two if the block has a split (a podium and a tower)
  const parts = s.split && shown > s.split ? [[0, s.split], [s.split, shown]] : [[0, shown]];
  parts.forEach(([f0, f1]) => {
    if (f1 - f0 <= 0.01) return;
    if (V.explode > 0.01) {
      // exploded: every floor is its own slab
      for (let f = Math.floor(f0); f < f1; f++) {
        const h = Math.min(1, f1 - f) * FH - gap;
        slab(g, s, lift(f), h, i);
      }
    } else {
      const z0 = lift(f0), z1 = lift(f0) + (f1 - f0) * FH;
      slab(g, s, z0, z1 - z0, i, f1 - f0);
    }
  });

  // the selected block gets corner brackets and, if unfinished, a scan line
  if (i === sel) {
    const top = lift(s.split && shown > s.split ? s.split : 0) + (shown - (s.split && shown > s.split ? s.split : 0)) * FH;
    const zTop = V.explode > 0.01 ? lift(Math.max(0, Math.ceil(shown) - 1)) + FH : top;
    const [lx, ly] = proj(s.x, s.y + s.d, zTop + 0.25);
    const [rx, ry] = proj(s.x + s.w, s.y, zTop + 0.25);
    const [tx, ty] = proj(s.x, s.y, zTop + 0.35);
    el('path', { class: 'bracket', d: `M${lx - 6} ${ly + 8}V${ly}H${lx}` }, g);
    el('path', { class: 'bracket', d: `M${rx + 6} ${ry + 8}V${ry}H${rx}` }, g);
    el('path', { class: 'bracket', d: `M${tx - 5} ${ty + 3}L${tx} ${ty - 2}L${tx + 5} ${ty + 3}` }, g);

    if (s.built < s.floors && V.explode < 0.01) {
      const zs = (lift(0) + (zTop - lift(0)) * V.scan);
      const f = boxFaces(s.x, s.y, zs, s.w, s.d, 0);
      f.sides.forEach((sd) => el('line', { class: 'scan', x1: sd.poly[0][0], y1: sd.poly[0][1], x2: sd.poly[1][0], y2: sd.poly[1][1] }, g));
      const right = f.sides.reduce((m, sd) => (sd.poly[1][0] > m[0] ? sd.poly[1] : m), [-1e9, 0]);
      const t = el('text', { class: 'scanTag', x: right[0] + 14, y: right[1] + 4 }, g);
      t.textContent = `FLOOR ${Math.max(1, Math.round(V.scan * shown))}`;
    }
  }
}

function slab(g, s, z, h, i, floors = 1) {
  const f = boxFaces(s.x, s.y, z, s.w, s.d, h);
  f.sides.forEach((sd) => {
    el('polygon', { points: P(sd.poly), class: 'face' }, g);
    // floor lines on the sides
    const n = Math.round(floors);
    if (n > 1) {
      for (let k = 1; k < n; k++) {
        const zz = z + (h * k) / n;
        const a = proj(sd.p[0], sd.p[1], zz), b = proj(sd.q[0], sd.q[1], zz);
        el('line', { class: 'hatch', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, g);
      }
    }
  });
  el('polygon', { points: P(f.top), class: 'face top' }, g);
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
const pct = (s) => Math.round((s.built / s.floors) * 100);
function hud() {
  const s = SECTIONS[sel];
  $('pIdx').textContent = String(sel + 1).padStart(2, '0');
  $('pName').textContent = s.name;
  $('pDesc').textContent = s.desc;
  $('pStatus').textContent = s.built >= s.floors ? 'Built' : s.built / s.floors < 0.25 ? 'Planned' : 'In progress';
  $('pBar').style.width = pct(s) + '%';
  $('pFloors').textContent = `${s.built} / ${s.floors} floors`;
  $('addFloor').disabled = s.built >= s.floors;
  $('addFloor').textContent = s.built >= s.floors ? 'Done ✓' : '+ Lay a floor';
  $('removeFloor').disabled = s.built <= 0;
  $('doneBtn').hidden = !SECTIONS.every((x) => x.built >= x.floors);
  const all = SECTIONS.reduce((a, x) => a + x.built, 0) / SECTIONS.reduce((a, x) => a + x.floors, 0);
  $('metaBuilt').textContent = Math.round(all * 100) + '% built';
  $('metaSections').textContent = `${SECTIONS.length} sections · ${SECTIONS.filter((x) => x.built >= x.floors).length} done`;
  $('metaLeft').textContent = `${s.name}: ${pct(s)}% built`;
}

function select(i) {
  if (i === sel || busy) return;
  sel = i;
  hud();
  scanLoop();
  render();
}

function scanLoop() {
  gsap.killTweensOf(V, 'scan');
  V.scan = 0;
  if (reduced) { V.scan = 0.6; return; }
  gsap.to(V, { scan: 1, duration: 2.6, ease: 'sine.inOut', repeat: -1, yoyo: true, onUpdate: render });
}

// add or remove a floor on the selected building
let busy = false;
function changeFloor(dir) {
  const s = SECTIONS[sel];
  const target = s.built + dir;
  if (busy || target < 0 || target > s.floors) return;
  const wasDone = SECTIONS.every((x) => x.built >= x.floors);
  busy = true;
  gsap.to(s, { built: target, duration: reduced ? 0 : 0.45, ease: 'power3.out', onUpdate: render, onComplete: () => {
    s.built = target; busy = false; save(); render(); hud();
    if (dir > 0 && s.built >= s.floors) toast(`${s.name} is <em>built.</em>`);
    if (dir > 0 && !wasDone && SECTIONS.every((x) => x.built >= x.floors)) setTimeout(openDone, 700);
  } });
}
$('addFloor').addEventListener('click', () => changeFloor(1));
$('removeFloor').addEventListener('click', () => changeFloor(-1));

// reset everything back to the starting state
$('reset').addEventListener('click', () => {
  store.set('built', null);
  const r = $('reset'); r.classList.remove('spin'); void r.offsetWidth; r.classList.add('spin');
  SECTIONS.forEach((s) => gsap.to(s, { built: DEFAULTS[s.id], duration: reduced ? 0 : 0.8, ease: 'power3.inOut', onUpdate: render }));
  if (V.explode) document.querySelector('.tool[data-view=explode]').click();
  if (wire) document.querySelector('.tool[data-view=solid]').click();
  turns = 0;
  gsap.to(V, { yaw: 0, duration: reduced ? 0 : 0.9, ease: 'power3.inOut', onUpdate: render });
  $('compass').querySelector('span').style.transform = '';
  $('compass').querySelector('i').style.transform = '';
  setTimeout(() => { SECTIONS.forEach((s) => (s.built = DEFAULTS[s.id])); render(); hud(); }, reduced ? 0 : 850);
  sel = -1; select(0);
  toast('Build <em>reset.</em>');
});

// ---------------------------------------------------------------------------
// The finished UI: a wireframe of the whole website, shown when every
// section is built.
// ---------------------------------------------------------------------------
function wireframe() {
  const r = (x, y, w, h, c = 'bx', rx = 4) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
  const l = (x1, y1, x2, c = 'ln') => `<path class="${c}" d="M${x1} ${y1}H${x2}"/>`;
  const tag = (y, n, name) => `<text class="tag" x="18" y="${y}">${n}</text><text class="tag" x="18" y="${y + 12}">${name.toUpperCase()}</text>`;
  const sec = (i, body) => `<g class="sec" style="animation-delay:${0.15 + i * 0.18}s">${body}</g>`;
  const X = 90, W = 490;
  let y = 0;
  const out = [];
  // browser chrome
  out.push(`<rect x="0" y="0" width="600" height="28" fill="#121316"/><circle cx="16" cy="14" r="4" fill="#2E3036"/><circle cx="30" cy="14" r="4" fill="#2E3036"/><circle cx="44" cy="14" r="4" fill="#2E3036"/>${r(200, 7, 200, 14, 'bx', 7)}<text class="tag" x="300" y="17" text-anchor="middle">mattestudio.co</text>`);
  // nav
  y = 44;
  out.push(sec(0, `${l(X, y + 8, X + 60)}${l(X + 250, y + 8, X + 280, 'lt')}${l(X + 296, y + 8, X + 326, 'lt')}${l(X + 342, y + 8, X + 372, 'lt')}${r(X + 400, y, 90, 18, 'bx', 9)}`));
  // 01 hero
  y = 84;
  out.push(sec(0, `${tag(y + 10, '01', 'Hero')}${l(X, y + 14, X + 230)}${l(X, y + 34, X + 200)}<path class="em" d="M${X} ${y + 56}h150"/>${l(X, y + 82, X + 240, 'lt')}${l(X, y + 94, X + 210, 'lt')}<rect class="emf" x="${X}" y="${y + 112}" width="96" height="24" rx="12"/>${r(X + 106, y + 112, 96, 24, 'bx', 12)}${r(X + 320, y, 120, 170, 'bx', 14)}${l(X + 336, y + 140, X + 410, 'lt')}${l(X + 336, y + 150, X + 390, 'lt')}<path class="lt" d="M${X + 320} ${y + 165}h120"/>`));
  // 02 services
  y = 290;
  let cards = '';
  for (let k = 0; k < 3; k++) { const cx = X + k * 166; cards += `${r(cx, y + 24, 156, 92)}${l(cx + 14, y + 44, cx + 40, 'em')}${l(cx + 14, y + 66, cx + 120)}${l(cx + 14, y + 82, cx + 130, 'lt')}${l(cx + 14, y + 94, cx + 100, 'lt')}`; }
  out.push(sec(1, `${tag(y + 10, '02', 'Services')}${l(X, y + 6, X + 180)}${cards}`));
  // 03 work
  y = 430;
  let tiles = '';
  for (let k = 0; k < 4; k++) { const cx = X + k * 124; tiles += `${r(cx, y + 24, 114, 150, 'bx', 10)}<path class="lt" d="M${cx + 10} ${y + 164}h94"/><path class="${k === 1 ? 'em' : 'lt'}" d="M${cx + 10} ${y + 164}h${k === 1 ? 60 : 40}"/>`; }
  out.push(sec(2, `${tag(y + 10, '03', 'Work')}${l(X, y + 6, X + 160)}${tiles}`));
  // 04 pricing
  y = 630;
  let plans = '';
  for (let k = 0; k < 3; k++) { const cx = X + k * 166; plans += `${r(cx, y + 24, 156, 120, 'bx', 10)}${k === 1 ? `<rect x="${cx}" y="${y + 24}" width="156" height="120" rx="10" fill="none" stroke="#FF5A1F" stroke-width="1.4"/>` : ''}${l(cx + 14, y + 44, cx + 60, 'lt')}${l(cx + 14, y + 66, cx + 90)}${l(cx + 14, y + 86, cx + 130, 'lt')}${l(cx + 14, y + 98, cx + 110, 'lt')}${r(cx + 14, y + 114, 128, 20, k === 1 ? 'emf' : 'bx', 10)}`; }
  out.push(sec(3, `${tag(y + 10, '04', 'Pricing')}${l(X, y + 6, X + 140)}${plans}`));
  // 05 contact / footer
  y = 800;
  out.push(sec(4, `${tag(y + 10, '05', 'Contact')}${l(X, y + 14, X + 220)}<path class="em" d="M${X} ${y + 34}h120"/>${r(X, y + 54, 230, 28, 'bx', 8)}<rect class="emf" x="${X + 240}" y="${y + 54}" width="90" height="28" rx="8"/><path class="lt" d="M${X} ${y + 104}H${X + W}"/>${l(X, y + 122, X + 60, 'lt')}${l(X + 400, y + 122, X + W, 'lt')}`));
  return `<svg class="wf" viewBox="0 0 600 940" role="img" aria-label="Wireframe of the finished Matte Studio website: hero, services, work, pricing and contact">${out.join('')}</svg>`;
}

function openDone() {
  $('wireframe').innerHTML = wireframe();
  $('done').hidden = false;
  $('doneClose').focus();
}
const closeDone = () => { $('done').hidden = true; };
$('doneBtn').addEventListener('click', openDone);
$('doneClose').addEventListener('click', closeDone);
$('doneBack').addEventListener('click', closeDone);
$('done').addEventListener('click', (e) => { if (e.target === $('done')) closeDone(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('done').hidden) closeDone(); });
$('doneInvite').addEventListener('click', () => { closeDone(); $('pop').hidden = true; $('inviteBtn').click(); });

// view tools
document.querySelectorAll('.tool').forEach((b) => b.addEventListener('click', () => {
  const v = b.dataset.view;
  if (v === 'explode') {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on); b.classList.toggle('is-on', on);
    gsap.to(V, { explode: on ? 1 : 0, duration: reduced ? 0 : 0.9, ease: 'power3.inOut', onUpdate: render });
    return;
  }
  wire = v === 'wire';
  document.querySelectorAll('.tool[data-view=solid], .tool[data-view=wire]').forEach((t) => {
    const on = t.dataset.view === v; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on);
  });
  render();
}));

// compass: turn the plan 90°
let turns = 0;
$('compass').addEventListener('click', () => {
  turns += 1;
  gsap.to(V, { yaw: (turns * Math.PI) / 2, duration: reduced ? 0 : 1.1, ease: 'power3.inOut', onUpdate: render });
  $('compass').querySelector('span').style.transform = `rotate(${-turns * 90}deg)`;
  $('compass').querySelector('i').style.transform = `rotate(${-turns * 90}deg)`;
});

// drag to rotate freely
let drag = null;
svg.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest('[data-i]');
  drag = { x: e.clientX, yaw: V.yaw, moved: false, pick: hit ? +hit.dataset.i : null };
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 4) { drag.moved = true; svg.classList.add('dragging'); }
  if (drag.moved) { gsap.killTweensOf(V, 'yaw'); V.yaw = drag.yaw + dx * 0.006; render(); }
});
const endDrag = () => {
  if (!drag) return;
  if (drag.moved) {
    // settle on the nearest quarter turn so the plan always lands square
    turns = Math.round(V.yaw / (Math.PI / 2));
    gsap.to(V, { yaw: (turns * Math.PI) / 2, duration: 0.6, ease: 'power3.out', onUpdate: render });
    $('compass').querySelector('span').style.transform = `rotate(${-turns * 90}deg)`;
    $('compass').querySelector('i').style.transform = `rotate(${-turns * 90}deg)`;
  } else if (drag.pick != null) select(drag.pick);
  svg.classList.remove('dragging');
  drag = null;
};
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);

// keyboard: arrows switch sections
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') select((sel + 1) % SECTIONS.length);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') select((sel + SECTIONS.length - 1) % SECTIONS.length);
});

// invite popover
const pop = $('pop');
$('inviteBtn').addEventListener('click', () => {
  pop.hidden = !pop.hidden;
  if (!pop.hidden) { $('ok').hidden = true; $('notify').hidden = false; $('msg').textContent = ''; if (matchMedia('(hover: hover)').matches) $('email').focus(); }
});
document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('#inviteBtn')) pop.hidden = true; });
$('okClose').addEventListener('click', () => { pop.hidden = true; });
$('notify').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('email').value.trim();
  const msg = $('msg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'That email doesn’t look right.'; return; }
  const btn = e.target.querySelector('button');
  btn.disabled = true; msg.textContent = 'Saving…';
  try {
    const res = await fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, source: 'build' }) });
    if (!res.ok) throw 0;
    msg.textContent = '';
    e.target.reset();
    e.target.hidden = true;
    $('ok').hidden = false;
    $('okSub').textContent = `We'll email ${email} once, on opening day.`;
    $('okClose').focus();
    toast('You\'re on the list. <em>Thank you.</em>');
  } catch {
    msg.textContent = 'Something went wrong. Email hello@mattestudio.co instead.';
  }
  btn.disabled = false;
});

let toastTimer;
function toast(html) {
  const t = $('toast');
  t.innerHTML = html; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------------------------------------------------------------------------
layout();
hud();
render();
const relayout = () => { layout(); render(); };
window.addEventListener('resize', relayout);
window.addEventListener('orientationchange', () => setTimeout(relayout, 300));
window.addEventListener('load', relayout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
if ('ResizeObserver' in window) new ResizeObserver(relayout).observe($('card'));
requestAnimationFrame(relayout);
function intro() {
  if (!reduced) {
    gsap.to(V, { grow: 1, duration: 1.8, ease: 'power3.out', delay: 0.1, onUpdate: render, onComplete: scanLoop });
    gsap.from('.hud, .panel', { opacity: 0, y: 12, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.3 });
  } else scanLoop();
}
// wait for the logo loading screen to finish so the build-up is seen
if (window.__mloaderDone || !document.getElementById('mloader')) intro();
else window.addEventListener('mloader:done', intro, { once: true });

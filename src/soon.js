import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './soon.css';
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);

// Each step unlocks once the shared tap total reaches its threshold.
// The last threshold is 100%.
const STEPS = [
  { at: 0, name: 'The backdrop', tasks: ['Unrolling the backdrop', 'Taping the sweep down', 'Smoothing the paper'] },
  { at: 60, name: 'The key light', tasks: ['Raising the light stand', 'Fitting the softbox', 'Aiming the key light'] },
  { at: 180, name: 'The fill light', tasks: ['Gelling the fill light', 'Balancing the shadows', 'Warming it up'] },
  { at: 360, name: 'The hot seat', tasks: ['Setting the stool', 'Marking the spot', 'Checking the height'] },
  { at: 600, name: 'A little life', tasks: ['Watering the plant', 'Turning the best leaf to camera', 'Dusting the pot'] },
  { at: 900, name: 'The boom mic', tasks: ['Extending the boom', 'Checking levels', 'Hiding the cable'] },
  { at: 1300, name: 'The camera', tasks: ['Levelling the tripod', 'Pulling focus', 'Formatting the cards'] },
  { at: 1800, name: 'The teleprompter', tasks: ['Loading the script', 'Cutting the filler words', 'Testing the scroll speed'] },
  { at: 2400, name: 'The neon sign', tasks: ['Wiring the neon', 'Hanging the sign', 'Hitting the switch'] },
  { at: 3200, name: 'On air', tasks: ['Final checks', 'Quiet on set', 'Rolling…'] },
];
const GOAL = 4000;

const RANKS = [
  [0, 'Visitor'], [10, 'Runner'], [40, 'Grip'], [100, 'Gaffer'],
  [250, 'Producer'], [500, 'Director'], [1000, 'Studio legend'],
];

const store = {
  get(k, d) { try { const v = localStorage.getItem('matte-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('matte-' + k, JSON.stringify(v)); } catch {} },
};

let serverTotal = 0;   // last total from the server
let serverCrew = 0;
let pending = 0;       // taps not yet sent
let inFlight = 0;      // taps being sent right now
let mine = store.get('mine', 0);
let joined = store.get('joined', false);
let lastStep = -1;
let taskIdx = 0;

const total = () => serverTotal + pending + inFlight;

function stepFor(n) { let s = 0; STEPS.forEach((st, i) => { if (n >= st.at) s = i; }); return s; }
function fmt(n) { return n.toLocaleString('en-IN'); }

function render() {
  const t = total();
  const pct = Math.min(100, Math.floor((t / GOAL) * 100));
  $('pct').textContent = pct;
  $('bar').setAttribute('aria-valuenow', pct);
  $('barFill').style.width = Math.min(100, (t / GOAL) * 100) + '%';
  $('total').textContent = fmt(t);
  $('crew').textContent = fmt(Math.max(serverCrew, joined ? 1 : 0));

  const s = stepFor(t);
  document.querySelectorAll('.piece').forEach((p) => {
    const on = t >= STEPS[+p.dataset.step].at;
    if (on && !p.classList.contains('on')) {
      p.classList.add('on');
      if (lastStep !== -1) { p.classList.add('pop'); setTimeout(() => p.classList.remove('pop'), 800); }
    }
  });
  if (lastStep !== -1 && s > lastStep) toast(`<em>${STEPS[s].name}</em> is going in. Keep tapping.`);
  if (lastStep !== -1 && t >= GOAL && !render.opened) { render.opened = true; toast('The studio is <em>built</em>. Thank you, crew.'); }
  lastStep = s;
  $('now').textContent = t >= GOAL ? 'Opening day' : STEPS[s].name;

  $('mine').textContent = fmt(mine);
  let r = 0; RANKS.forEach((rk, i) => { if (mine >= rk[0]) r = i; });
  $('rank').textContent = RANKS[r][1];
  const next = RANKS[r + 1];
  if (next) {
    $('nextLabel').textContent = `${next[0] - mine} taps to ${next[1]}`;
    $('rankFill').style.width = ((mine - RANKS[r][0]) / (next[0] - RANKS[r][0])) * 100 + '%';
  } else {
    $('nextLabel').textContent = 'Top rank. Legend.';
    $('rankFill').style.width = '100%';
  }
}

let toastTimer;
function toast(html) {
  const el = $('toast');
  el.innerHTML = html;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

function floatAt(btn, x, y, text) {
  const f = document.createElement('span');
  f.className = 'float';
  f.textContent = text;
  const r = btn.getBoundingClientRect();
  f.style.left = (x ?? r.width / 2) - 10 + 'px';
  f.style.top = (y ?? r.height / 2) - 14 + 'px';
  btn.appendChild(f);
  setTimeout(() => f.remove(), 800);
}

function add(n) {
  const before = mine;
  pending += n;
  mine += n;
  store.set('mine', mine);
  let r0 = 0, r1 = 0;
  RANKS.forEach((rk, i) => { if (before >= rk[0]) r0 = i; if (mine >= rk[0]) r1 = i; });
  if (r1 > r0) toast(`Promoted to <em>${RANKS[r1][1]}</em>.`);
  render();
}

// Tapping
const tap = $('tap');
tap.addEventListener('click', (e) => {
  const r = tap.getBoundingClientRect();
  const x = e.clientX ? e.clientX - r.left : null;
  const y = e.clientY ? e.clientY - r.top : null;
  add(1);
  floatAt(tap, x, y, '+1');
  if (navigator.vibrate) try { navigator.vibrate(8); } catch {}
  if (mine % 4 === 0) {
    const s = STEPS[stepFor(total())];
    taskIdx = (taskIdx + 1) % s.tasks.length;
    $('task').textContent = s.tasks[taskIdx];
  }
});

// Golden gaffer tape: appears at random spots for a few seconds.
const golden = $('golden');
function spawnGolden() {
  if (document.hidden) return schedule();
  golden.style.left = 8 + Math.random() * 60 + '%';
  golden.style.top = 10 + Math.random() * 65 + '%';
  golden.hidden = false;
  setTimeout(() => { golden.hidden = true; schedule(); }, 3500);
}
function schedule() { setTimeout(spawnGolden, 9000 + Math.random() * 14000); }
golden.addEventListener('click', () => {
  golden.hidden = true;
  add(10);
  toast('Golden gaffer tape. <em>+10</em>');
});
schedule();

// Sync with the shared counter
async function sync() {
  if (inFlight) return;
  const n = pending;
  inFlight = n; pending = 0;
  try {
    const res = await fetch('/api/build', {
      method: n ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: n ? JSON.stringify({ n, first: !joined }) : undefined,
    });
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    if (n && !joined) { joined = true; store.set('joined', true); }
    serverTotal = Math.max(serverTotal, d.total || 0);
    serverCrew = d.crew || serverCrew;
    inFlight = 0;
  } catch {
    pending += n; inFlight = 0;
  }
  render();
}
setInterval(() => { if (pending) sync(); }, 1500);
setInterval(() => { if (!document.hidden) sync(); }, 12000);
window.addEventListener('pagehide', () => {
  if (pending && navigator.sendBeacon) {
    navigator.sendBeacon('/api/build', new Blob([JSON.stringify({ n: pending, first: !joined })], { type: 'application/json' }));
    pending = 0;
  }
});

// Launch invite
$('notify').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('email').value.trim();
  const msg = $('msg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'That email doesn’t look right.'; return; }
  const btn = e.target.querySelector('button');
  btn.disabled = true; msg.textContent = 'Saving…';
  try {
    const res = await fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, taps: mine }) });
    if (!res.ok) throw 0;
    msg.textContent = 'You’re on the list. See you on opening day.';
    e.target.reset();
  } catch {
    msg.textContent = `Something went wrong. Email us at ${CONFIG.email} instead.`;
  }
  btn.disabled = false;
});

$('yr').textContent = new Date().getFullYear();
if (CONFIG.social.instagram) $('ig').href = CONFIG.social.instagram;
else $('ig').parentElement.remove();

render();
sync();

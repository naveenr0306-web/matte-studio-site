import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './coming-soon.css';
import './game.css';
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('matte-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('matte-' + k, JSON.stringify(v)); } catch {} },
};

// Board
const N = 20;                    // cells per side
const cv = $('cv');
const ctx = cv.getContext('2d');
const dpr = Math.min(2, window.devicePixelRatio || 1);
const SIZE = 600;
cv.width = SIZE * dpr; cv.height = SIZE * dpr;
ctx.scale(dpr, dpr);
const C = SIZE / N;

const COL = { ink: '#08090A', grid: '#16171a', thirds: '#1d1e22', line: '#FF5A1F', head: '#FF8A4C', shot: '#F7F8F8', gold: '#FF8A4C', dim: '#62666D' };

let snake, dir, queue, shot, viral, score, best = store.get('best', 0), record = 0;
let tickMs, timer = null, state = 'idle', lastFrame = 0, flash = 0;

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

function freeCell() {
  for (let i = 0; i < 500; i++) {
    const c = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)];
    if (!snake.some((s) => s[0] === c[0] && s[1] === c[1]) && !(shot && shot[0] === c[0] && shot[1] === c[1])) return c;
  }
  return [0, 0];
}

function reset() {
  snake = [[6, 10], [5, 10], [4, 10]];
  dir = 'right'; queue = [];
  shot = null; shot = freeCell();
  viral = null; score = 0; tickMs = 135; flash = 0;
  hud();
}

function hud() {
  $('score').textContent = score;
  $('best').textContent = best;
  $('record').textContent = Math.max(record, best);
}

function step() {
  if (queue.length) dir = queue.shift();
  const [dx, dy] = DIRS[dir];
  const head = [snake[0][0] + dx, snake[0][1] + dy];
  const hitWall = head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N;
  const hitSelf = snake.slice(0, -1).some((s) => s[0] === head[0] && s[1] === head[1]);
  if (hitWall || hitSelf) return over();
  snake.unshift(head);

  let grew = false;
  if (head[0] === shot[0] && head[1] === shot[1]) {
    score += 1; grew = true; flash = 1;
    shot = freeCell();
    tickMs = Math.max(62, tickMs - 3);
    if (!viral && Math.random() < 0.22) viral = { c: freeCell(), born: performance.now(), life: 6000 };
    milestone();
  }
  if (viral && head[0] === viral.c[0] && head[1] === viral.c[1]) {
    score += 5; grew = true; flash = 1; viral = null;
    snake.push(snake[snake.length - 1], snake[snake.length - 1]); // viral grows you more
    toast('Viral shot. <em>+5</em>');
  }
  if (!grew) snake.pop();
  hud();
  timer = setTimeout(step, tickMs);
}

function milestone() {
  const m = { 10: 'Ten shots. <em>Nice coverage.</em>', 25: 'Twenty-five. <em>That\'s a full shoot day.</em>', 50: 'Fifty shots. <em>Hire this person.</em>', 100: 'A hundred. <em>Legend.</em>' }[score];
  if (m) toast(m);
}

function verdict(s) {
  if (s >= 50) return 'Director material.';
  if (s >= 25) return 'Shoot-day ready.';
  if (s >= 10) return 'Solid take.';
  if (s >= 3) return 'Warming up.';
  return 'Happens to everyone.';
}

function over() {
  state = 'over';
  clearTimeout(timer);
  $('rec').hidden = true;
  const newBest = score > best;
  if (newBest) { best = score; store.set('best', best); }
  submit(score);
  hud();
  showOverlay(
    newBest && score > 0 ? 'New personal best' : 'Cut!',
    `You framed ${score} shot${score === 1 ? '' : 's'}.<br/><em>${verdict(score)}</em>`,
    score > 0 && score >= record ? 'That\'s the studio record. For now.' : `Studio record: ${Math.max(record, best)}. Go again?`,
    'Roll again',
  );
}

function showOverlay(eyebrow, title, sub, btn) {
  $('ovEyebrow').textContent = eyebrow;
  $('ovTitle').innerHTML = title;
  $('ovSub').textContent = sub;
  $('start').textContent = btn;
  $('overlay').hidden = false;
  $('start').focus({ preventScroll: true });
}

function start() {
  reset();
  state = 'play';
  $('overlay').hidden = true;
  $('rec').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(step, tickMs);
}

function pause() {
  if (state === 'play') {
    state = 'paused'; clearTimeout(timer); $('rec').hidden = true;
    showOverlay('Paused', 'Hold the take.', 'Press space or tap below to keep rolling.', 'Keep rolling');
  } else if (state === 'paused') {
    state = 'play'; $('overlay').hidden = true; $('rec').hidden = false;
    timer = setTimeout(step, tickMs);
  }
}

$('start').addEventListener('click', () => (state === 'paused' ? pause() : start()));

function turn(d) {
  if (state !== 'play') return;
  const last = queue.length ? queue[queue.length - 1] : dir;
  if (d === last || d === OPP[last] || queue.length > 2) return;
  queue.push(d);
}

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (KEYS[e.key]) { e.preventDefault(); if (state === 'idle' || state === 'over') start(); turn(KEYS[e.key]); }
  else if (e.key === ' ') { e.preventDefault(); if (state === 'idle' || state === 'over') start(); else pause(); }
});

document.querySelectorAll('.pad button').forEach((b) => b.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (state === 'idle' || state === 'over') return;
  turn(b.dataset.dir);
}));

// Swipe on the board
let sx = 0, sy = 0;
const board = $('board');
board.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
board.addEventListener('touchmove', (e) => {
  const t = e.touches[0];
  const dx = t.clientX - sx, dy = t.clientY - sy;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  sx = t.clientX; sy = t.clientY;
}, { passive: true });

// Drawing
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function drawBoard() {
  ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = COL.grid;
  for (let x = 1; x < N; x++) for (let y = 1; y < N; y++) ctx.fillRect(x * C - 1, y * C - 1, 2, 2);
  ctx.strokeStyle = COL.thirds; ctx.lineWidth = 1;
  ctx.beginPath();
  [1, 2].forEach((k) => { const p = Math.round((SIZE * k) / 3) + 0.5; ctx.moveTo(p, 0); ctx.lineTo(p, SIZE); ctx.moveTo(0, p); ctx.lineTo(SIZE, p); });
  ctx.stroke();
}

function drawFrame(cx, cy, s, color, alpha = 1) {
  // a viewfinder: four corner brackets and a centre dot
  const h = s / 2, k = s * 0.32;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx2, sy2]) => {
    const x = cx + sx2 * h, y = cy + sy2 * h;
    ctx.moveTo(x, y - sy2 * k); ctx.lineTo(x, y); ctx.lineTo(x - sx2 * k, y);
  });
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawSnake() {
  if (!snake) return;
  const pts = snake.map(([x, y]) => [x * C + C / 2, y * C + C / 2]);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.shadowColor = COL.line; ctx.shadowBlur = 14 + flash * 18;
  ctx.strokeStyle = COL.line; ctx.lineWidth = C * 0.42;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
  const [hx, hy] = pts[0];
  ctx.fillStyle = COL.head;
  ctx.beginPath(); ctx.arc(hx, hy, C * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COL.ink;
  ctx.beginPath(); ctx.arc(hx, hy, C * 0.1, 0, Math.PI * 2); ctx.fill();
}

function frame(t) {
  const dt = t - lastFrame; lastFrame = t;
  flash = Math.max(0, flash - dt / 300);
  drawBoard();
  if (shot) {
    const pulse = 1 + Math.sin(t / 260) * 0.06;
    drawFrame(shot[0] * C + C / 2, shot[1] * C + C / 2, C * 0.78 * pulse, COL.shot);
  }
  if (viral && state !== 'idle') {
    const age = (state === 'play' ? t : viral.born) - viral.born;
    if (state === 'play' && age > viral.life) viral = null;
    else {
      const left = 1 - age / viral.life;
      const cx = viral.c[0] * C + C / 2, cy = viral.c[1] * C + C / 2;
      ctx.save(); ctx.shadowColor = COL.gold; ctx.shadowBlur = 20;
      drawFrame(cx, cy, C * 0.95, COL.gold, 0.4 + left * 0.6);
      ctx.restore();
      ctx.strokeStyle = COL.gold; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(cx, cy, C * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  drawSnake();
  requestAnimationFrame(frame);
}
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };

// Studio record (shared across visitors)
async function loadRecord() {
  try { const r = await fetch('/api/score'); if (r.ok) { record = (await r.json()).best || 0; hud(); } } catch {}
}
async function submit(s) {
  if (!s) return;
  try {
    const r = await fetch('/api/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ score: s }) });
    if (r.ok) { const d = await r.json(); if (d.best > record) record = d.best; hud(); }
  } catch {}
}

let toastTimer;
function toast(html) {
  const el = $('toast');
  el.innerHTML = html; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// Launch invite
$('notify').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('email').value.trim();
  const msg = $('msg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'That email doesn’t look right.'; return; }
  const btn = e.target.querySelector('button');
  btn.disabled = true; msg.textContent = 'Saving…';
  try {
    const res = await fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, taps: best }) });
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

reset();
snake = [[6, 10], [5, 10], [4, 10]];
requestAnimationFrame(frame);
loadRecord();

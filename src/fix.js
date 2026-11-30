import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './coming-soon.css';
import './fix.css';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------------------
// Content. Each reel has its own hook and caption choices; the middle three
// calls (text, pace, sound) are shared. v is the quality of a choice, 0–1.
// ---------------------------------------------------------------------------
const REELS = [
  {
    client: 'A café launching its cold brew',
    handle: 'brewandco.cafe',
    bg: 'linear-gradient(160deg,#3b2618 0%,#1a120c 55%,#0b0806 100%)',
    img: './media/vertical-a.jpg',
    start: { hook: 'Hey guys! So today we wanted to talk about something new…', cap: 'New drink alert!! We have been working on this for months and finally it is here, come try it, open 8 to 10 every day, see you soon ☕☕☕' },
    hook: [
      { t: 'Open on the pour: ice cracking as the brew hits the glass, then the line "18 hours for this one sip."', hook: '18 hours for <mark>this one sip.</mark>', v: 1, why: 'A sound and a number in the first second. Viewers decide in about 1.5 seconds, and something cracking on screen buys you the next five.' },
      { t: 'Start with the owner saying: "Hi, I\'m Priya, I run Brew & Co."', hook: 'Hi, I\'m Priya, I run Brew & Co.', v: 0.35, why: 'Friendly, but nobody scrolling knows Priya yet. Introductions are for after you\'ve earned the attention.' },
      { t: 'Open with the café logo animating in for three seconds.', hook: 'BREW & CO.', v: 0.05, why: 'A logo sting reads as an ad, and ads get swiped. Brand comes later, if at all.' },
    ],
    end: [
      { t: 'End with: "Comment BREW and we\'ll send you a free-cup code."', cap: 'Cold brew, 18 hours slow. Comment BREW and we\'ll DM you a free-cup code ☕', v: 1, why: 'One clear ask with a reason to act. Comments also push the reel to more people.' },
      { t: 'End with: "Link in bio!!"', cap: 'New cold brew!! Link in bio!!', v: 0.4, why: 'Not wrong, just weak. "Link in bio" gives no reason to tap and most people won\'t.' },
      { t: 'End with the full story of how the recipe was developed.', cap: 'It all started in 2019 when our founder visited a small roastery in Coorg and…', v: 0.15, why: 'A great story belongs in a carousel. In the last seconds of a reel, people leave.' },
    ],
  },
  {
    client: 'A fitness coach fixing squat form',
    handle: 'coach.arjun',
    bg: 'linear-gradient(160deg,#1d2733 0%,#10161d 55%,#07090c 100%)',
    img: './media/vertical-b.jpg',
    start: { hook: 'Welcome back to my channel, today\'s video is about squats', cap: 'Squats are one of the most important exercises and in this video I talk about form and some tips, hope it helps, let me know what you think and follow for more' },
    hook: [
      { t: 'Open mid-rep with a red X over the knees caving in: "You\'re doing this. It\'s why your knees hurt."', hook: 'You\'re doing this. <mark>It\'s why your knees hurt.</mark>', v: 1, why: 'It names a pain the viewer already has and shows it at once. "Is that me?" is one of the strongest hooks there is.' },
      { t: 'Start with: "Squats are the king of all exercises."', hook: 'Squats are the king of all exercises.', v: 0.3, why: 'True and familiar, so the brain skips it. A hook has to say something the viewer hasn\'t heard 100 times.' },
      { t: 'Start with a five-second slow-motion gym intro.', hook: '', v: 0.1, why: 'Looks nice, says nothing. Five seconds without a reason to stay is where most viewers go.' },
    ],
    end: [
      { t: 'End with: "Save this for leg day, and send it to the friend who squats like this."', cap: 'Knees caving? Fix it in 3 cues. Save this for leg day and send it to your gym buddy 🏋️', v: 1, why: 'Saves and shares are the signals that matter most. Naming who to send it to gets far more of them.' },
      { t: 'End with: "Follow for more tips."', cap: 'Follow for more squat tips!', v: 0.4, why: 'Fine, but it\'s the default ask, and viewers tune it out.' },
      { t: 'End with three minutes of extra cues "for the advanced folks".', cap: 'BONUS: for advanced lifters, also consider hip hinge timing, bracing, bar path, foot pressure…', v: 0.15, why: 'You lose the casual viewers you just won. Save the deep cues for a second reel.' },
    ],
  },
  {
    client: 'A founder launching a budgeting app',
    handle: 'pennywise.app',
    bg: 'linear-gradient(160deg,#20202a 0%,#121218 55%,#08080b 100%)',
    img: './media/square.jpg',
    start: { hook: 'Introducing PennyWise, the all-in-one financial management platform', cap: 'We are excited to announce the launch of PennyWise, an AI-powered personal finance solution that helps you take control of your money. Download now!' },
    hook: [
      { t: 'Open on a phone screen: "I spent ₹4,812 on food delivery last month. I had no idea."', hook: 'I spent ₹4,812 on delivery last month. <mark>I had no idea.</mark>', v: 1, why: 'A specific, slightly embarrassing number. People stay to see if it\'s them too. The app shows up as the answer, not the pitch.' },
      { t: 'Start with: "Meet PennyWise, the AI budgeting app."', hook: 'Meet PennyWise, the AI budgeting app.', v: 0.3, why: 'Clear, but it\'s a product announcement. Nobody woke up wanting a budgeting app; they want to stop wasting money.' },
      { t: 'Start with an animated walkthrough of the app\'s dashboard.', hook: '', v: 0.1, why: 'Feature tours lose people fast. Show the result first, the interface later.' },
    ],
    end: [
      { t: 'End with: "Comment LEAKS and I\'ll send you the 3 categories where everyone overspends."', cap: 'Where is your money actually going? Comment LEAKS and I\'ll send the 3 categories everyone overspends on 💸', v: 1, why: 'A useful freebie for a one-word comment. You start a conversation instead of asking for a download.' },
      { t: 'End with: "Download now, link in bio."', cap: 'PennyWise is live! Download now, link in bio.', v: 0.4, why: 'Asking for a download from a cold viewer is a big jump. Some will, most won\'t.' },
      { t: 'End with the list of every feature.', cap: 'Features: AI categories, bill reminders, multi-account sync, export to CSV, dark mode, family sharing…', v: 0.15, why: 'A feature list in the caption reads as a spec sheet. Nobody reads past the second item.' },
    ],
  },
];

const SHARED = {
  text: [
    { t: 'Big, bold on-screen text with the key word highlighted.', style: 'mark', v: 1, why: 'Most people watch on mute. Big text with one highlighted word lets them follow without sound.' },
    { t: 'Small subtitles at the bottom.', style: 'small', v: 0.5, why: 'Better than nothing, but small subtitles get lost behind the caption and buttons.' },
    { t: 'No text. Let the visuals speak.', style: 'none', v: 0.1, why: 'On mute, a talking reel with no text is just someone moving their mouth.' },
  ],
  pace: [
    { t: 'A cut every 1–2 seconds. Trim every pause and "um".', cut: 0.9, drift: 4, v: 1, why: 'Every cut is a small reset of attention. Removing dead air alone can lift retention more than any effect.' },
    { t: 'One cut every 4–5 seconds.', cut: 2.6, drift: 8, v: 0.55, why: 'Calm, but long gaps between cuts give the thumb time to wander.' },
    { t: 'One long take, no cuts.', cut: 0, drift: 16, v: 0.1, why: 'Works for a few rare formats. For most talking reels, one take means a slow leak of viewers.' },
  ],
  sound: [
    { t: 'A trending sound, kept low under the voice.', music: '♫ Trending sound · low under voice', v: 1, why: 'A trending sound helps with reach, and keeping it low means the voice still carries the reel.' },
    { t: 'Just the voice, room echo and all.', music: '♫ Original audio', v: 0.45, why: 'Honest, but echo makes people work to listen. A cheap mic or a quieter room fixes most of it.' },
    { t: 'Loud music over the talking.', music: '♫ Loud track over voice', v: 0.15, why: 'If they can\'t hear the words, they leave. Music should sit under the voice, not on top of it.' },
  ],
};

const STEPS = [
  { key: 'hook', name: 'The hook', q: 'How should the first 2 seconds open?' },
  { key: 'text', name: 'On-screen text', q: 'What text goes on screen?' },
  { key: 'pace', name: 'The pace', q: 'How should it be cut?' },
  { key: 'sound', name: 'The sound', q: 'What do we hear?' },
  { key: 'end', name: 'The ending', q: 'How does it end, and what does the caption ask?' },
];

const START_Q = { hook: 0.15, text: 0.3, pace: 0.3, sound: 0.35, end: 0.3 };
const LEN = 30;

// ---------------------------------------------------------------------------
// Retention model: a simple, explainable curve. The hook sets how many stay
// past 3 seconds; text, pace and sound set how fast the rest leak away; the
// ending slows the drop in the last few seconds.
// ---------------------------------------------------------------------------
function curve(q) {
  const a = 0.28 + 0.52 * q.hook;
  const k = Math.max(0.007, 0.084 - 0.026 * q.text - 0.032 * q.pace - 0.02 * q.sound);
  const kEnd = k * (2.6 - 2.2 * q.end) + 0.02 * (1 - q.end);
  const pts = [];
  for (let t = 0; t <= LEN; t += 0.5) {
    let r;
    if (t <= 3) r = 1 - (1 - a) * Math.pow(t / 3, 0.6);
    else if (t <= 20) r = a * Math.exp(-k * (t - 3));
    else r = a * Math.exp(-k * 17) * Math.exp(-kEnd * (t - 20));
    pts.push([t, r]);
  }
  return pts;
}
const avgOf = (pts) => Math.round((pts.reduce((s, p) => s + p[1], 0) / pts.length) * 100);
function pathOf(pts, area) {
  const W = 320, H = 120;
  const d = pts.map(([t, r], i) => `${i ? 'L' : 'M'}${((t / LEN) * W).toFixed(1)} ${(H - r * H).toFixed(1)}`).join(' ');
  return area ? `${d} L${W} ${H} L0 ${H} Z` : d;
}

// ---------------------------------------------------------------------------
let reel, reelIdx = -1, q, stepI, picks, shown = 0;

function pickReel() {
  let i;
  do { i = Math.floor(Math.random() * REELS.length); } while (REELS.length > 1 && i === reelIdx);
  reelIdx = i;
  return REELS[i];
}

function start() {
  reel = pickReel();
  q = { ...START_Q };
  stepI = 0;
  picks = [];
  $('client').textContent = reel.client;
  $('reelHandle').textContent = '@' + reel.handle;
  const bg = $('reelBg');
  bg.style.backgroundImage = `linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,.1) 40%,rgba(0,0,0,.75)), url(${reel.img}), ${reel.bg}`;
  bg.style.filter = 'brightness(.55) saturate(.6)';
  setHook(reel.start.hook, 'plain');
  $('reelCap').textContent = reel.start.cap;
  $('reelMusic').textContent = '♫ Original audio · mic echo';
  setPace(0, 12);
  $('cGhost').setAttribute('d', pathOf(curve(START_Q)));
  $('result').hidden = true;
  $('step').hidden = false;
  draw();
  showStep();
}

let hookText = '', hookStyle = 'plain';
function setHook(text, style) {
  hookText = text; hookStyle = style || hookStyle;
  const el = $('reelHook');
  el.classList.add('off');
  setTimeout(() => {
    const plain = hookText.replace(/<\/?mark>/g, '');
    el.className = 'reel__hook' + (hookStyle === 'small' ? ' small' : '');
    if (!hookText || hookStyle === 'none') { el.innerHTML = ''; return; }
    el.innerHTML = hookStyle === 'mark' ? hookText : esc(plain);
  }, 200);
}
function setPace(cut, drift) {
  const c = $('reelCut'), b = $('reelBg');
  c.classList.toggle('flash', cut > 0);
  c.style.setProperty('--cut', cut + 's');
  b.classList.add('moving');
  b.style.setProperty('--speed', drift + 's');
}

function draw() {
  const pts = curve(q);
  $('cLine').setAttribute('d', pathOf(pts));
  $('cArea').setAttribute('d', pathOf(pts, true));
  countTo(avgOf(pts));
  $('dur').textContent = LEN + 's';
}

function countTo(target) {
  const el = $('avg');
  const from = shown;
  const t0 = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / 600);
    shown = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
    el.textContent = shown;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function optionsFor(step) {
  const list = step.key === 'hook' || step.key === 'end' ? reel[step.key] : SHARED[step.key];
  // shuffle so the best answer isn't always first
  return list.map((o) => o).sort(() => Math.random() - 0.5);
}

function showStep() {
  const step = STEPS[stepI];
  $('stepN').textContent = stepI + 1;
  $('stepName').textContent = step.name;
  $('stepQ').textContent = step.q;
  $('dots').innerHTML = STEPS.map((_, i) => `<i class="${i < stepI ? 'done' : i === stepI ? 'now' : ''}"></i>`).join('');
  $('why').hidden = true;
  const opts = optionsFor(step);
  const box = $('opts');
  box.innerHTML = '';
  opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt';
    b.innerHTML = `<span class="opt__k">${'ABC'[i]}</span><span class="opt__t">${esc(o.t)}</span>`;
    b.addEventListener('click', () => choose(step, o, b, opts));
    box.appendChild(b);
  });
  box.querySelector('button').focus({ preventScroll: true });
}

function choose(step, o, btn, opts) {
  const mean = (pts) => pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const before = mean(curve(q));
  q[step.key] = o.v;
  const delta = Math.round((mean(curve(q)) / before - 1) * 100); // % change in watch time
  picks.push({ step: step.name, v: o.v, delta });

  // update the reel
  if (step.key === 'hook') setHook(o.hook, hookStyle);
  if (step.key === 'text') setHook(hookText, o.style);
  if (step.key === 'pace') setPace(o.cut, o.drift);
  if (step.key === 'sound') $('reelMusic').textContent = o.music;
  if (step.key === 'end') $('reelCap').textContent = o.cap;
  const lift = Object.values(q).reduce((s, v) => s + v, 0) / 5;
  $('reelBg').style.filter = `brightness(${0.55 + lift * 0.45}) saturate(${0.6 + lift * 0.6})`;

  // mark the options
  const best = Math.max(...opts.map((x) => x.v));
  [...$('opts').children].forEach((b, i) => {
    b.disabled = true;
    if (opts[i] === o) b.classList.add('picked');
    else if (opts[i].v === best) b.classList.add('best');
  });
  const tag = document.createElement('span');
  tag.className = 'opt__d ' + (delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat');
  tag.textContent = (delta > 0 ? '+' : '') + delta + '% watch time';
  btn.appendChild(tag);

  const verdict = o.v === best ? '<b>Good call.</b> ' : o.v >= 0.4 ? '<b>Okay, not the strongest.</b> ' : '<b>That one costs you.</b> ';
  $('whyText').innerHTML = verdict + esc(o.why);
  $('next').textContent = stepI === STEPS.length - 1 ? 'See the final cut' : 'Next call';
  $('why').hidden = false;
  $('next').focus({ preventScroll: true });
  draw();
}

$('next').addEventListener('click', () => {
  stepI += 1;
  if (stepI < STEPS.length) showStep();
  else finish();
});
$('again').addEventListener('click', () => { start(); $('phone').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });

function grade(p) {
  if (p >= 62) return ['Viral-ready', 'This cut would hold its own against the best reels in the niche.'];
  if (p >= 48) return ['Strong cut', 'Most reels never get this far. One or two calls away from great.'];
  if (p >= 35) return ['Getting there', 'Better than the original. The hook and the pace are where the biggest gains are.'];
  return ['Back to the edit', 'Viewers are leaving early. Start with the hook; it\'s worth the most.'];
}

function finish() {
  const startAvg = avgOf(curve(START_Q));
  const final = avgOf(curve(q));
  const [g, sub] = grade(final);
  $('step').hidden = true;
  $('final').textContent = final;
  $('grade').textContent = g;
  $('resultSub').textContent = `${sub} You took it from ${startAvg}% to ${final}% average watch time.`;
  $('resultList').innerHTML = picks.map((p) => `<li><span>${esc(p.step)}</span><span class="${p.delta > 0 ? 'up' : p.delta < 0 ? 'down' : 'flat'}">${p.delta > 0 ? '+' : ''}${p.delta}%</span></li>`).join('');
  $('result').hidden = false;
  $('again').focus({ preventScroll: true });
  submit(final);
  if (final >= 62) toast('That\'s a <em>viral-ready</em> cut.');
}

// Shared stats
let record = 0;
async function stats(method, body) {
  try {
    const r = await fetch('/api/fix', { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) return;
    const d = await r.json();
    record = d.best || 0;
    $('fixed').textContent = (d.count || 0).toLocaleString('en-IN');
    $('record').textContent = record;
  } catch {}
}
const submit = (score) => stats('POST', { score });

let toastTimer;
function toast(html) {
  const el = $('toast');
  el.innerHTML = html; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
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
    const res = await fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, taps: Number($('final').textContent) || 0, source: 'fix' }) });
    if (!res.ok) throw 0;
    msg.textContent = 'You’re on the list. See you on opening day.';
    e.target.reset();
  } catch {
    msg.textContent = 'Something went wrong. Email us at hello@mattestudio.co instead.';
  }
  btn.disabled = false;
});

$('yr').textContent = new Date().getFullYear();
start();
stats('GET');

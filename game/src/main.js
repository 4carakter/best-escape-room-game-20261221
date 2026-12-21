// Kamar 13 — browser shell: renders the room, binds clicks/keys to the pure
// logic in logic.js, synthesizes ambience with WebAudio. No network, no assets.
import {
  createState, begin, examine, tryDrawerCode, selectItem, useItemOn,
  movePainting, trySafeCode, useHint, stars, score, fmtTime, ITEMS, MAX_HINTS,
} from './logic.js';

const $ = (id) => document.getElementById(id);
const room = $('room'), messageEl = $('message'), inventoryEl = $('inventory');
const hoverLabel = $('hoverLabel'), stage = $('stage');

let s = createState();
let startedAt = null;
let elapsedOffset = 0;

// x, y, w, h in the 1280x560 room; label shown on hover/focus.
const HOTSPOTS = [
  ['rug', 380, 460, 520, 88, 'Worn carpet'],
  ['bed', 0, 418, 282, 122, 'Narrow bed'],
  ['lamp', 556, 0, 168, 112, 'Hanging lamp'],
  ['window', 30, 46, 194, 274, 'Rainy window'],
  ['wardrobe', 238, 60, 168, 378, 'Locked wardrobe'],
  ['clock', 462, 82, 132, 132, 'Stopped clock'],
  ['newspaper', 438, 288, 128, 56, 'Old newspaper'],
  ['drawer', 444, 348, 214, 82, 'Desk drawer · keypad'],
  ['mirror', 674, 84, 132, 292, 'Tall mirror'],
  ['painting', 814, 76, 180, 206, 'Painting — lady in green'],
  ['safe', 830, 96, 148, 166, 'Wall safe · letter dials'],
  ['door', 1028, 54, 204, 402, 'Chained door · 13'],
];
const hotspotEls = {};
{
  const g = $('hotspots');
  const NS = 'http://www.w3.org/2000/svg';
  for (const [target, x, y, w, h, label] of HOTSPOTS) {
    const el = document.createElementNS(NS, 'g');
    el.setAttribute('class', 'hotspot');
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', label);
    el.dataset.target = target;
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', x); rect.setAttribute('y', y);
    rect.setAttribute('width', w); rect.setAttribute('height', h);
    rect.setAttribute('rx', 10);
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('class', 'dot');
    dot.setAttribute('cx', x + w / 2); dot.setAttribute('cy', y + 14); dot.setAttribute('r', 5);
    el.append(rect, dot);
    el.addEventListener('click', () => onTarget(target));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTarget(target); }
    });
    const show = () => {
      const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      hoverLabel.textContent = labelFor(target, label);
      hoverLabel.style.left = `${r.left - sr.left + r.width / 2}px`;
      hoverLabel.style.top = `${r.top - sr.top + 6}px`;
      hoverLabel.hidden = false;
    };
    el.addEventListener('mouseenter', show);
    el.addEventListener('focus', show);
    el.addEventListener('mouseleave', () => { hoverLabel.hidden = true; });
    el.addEventListener('blur', () => { hoverLabel.hidden = true; });
    g.append(el);
    hotspotEls[target] = el;
  }
}
function labelFor(target, fallback) {
  if (target === 'wardrobe' && s.wardrobeOpen) return 'Wardrobe (open)';
  if (target === 'drawer' && s.drawerOpen) return 'Desk drawer (open)';
  if (target === 'painting' && s.paintingMoved) return 'Painting (swung aside)';
  if (target === 'safe' && s.safeOpen) return 'Wall safe (open)';
  if (target === 'door' && s.doorOpen) return 'Open door';
  if (s.selected) return `${ITEMS[s.selected].name} → ${fallback}`;
  return fallback;
}

function say(text) { messageEl.textContent = text; }

function render() {
  room.classList.toggle('drawer-open', s.drawerOpen);
  room.classList.toggle('wardrobe-open', s.wardrobeOpen);
  room.classList.toggle('mirror-revealed', s.mirrorRevealed);
  room.classList.toggle('painting-moved', s.paintingMoved);
  room.classList.toggle('safe-open', s.safeOpen);
  room.classList.toggle('door-open', s.doorOpen);
  hotspotEls.safe.style.display = s.paintingMoved ? '' : 'none';
  $('hintCount').textContent = String(MAX_HINTS - s.hintsUsed);
  inventoryEl.replaceChildren();
  if (s.inventory.length === 0) {
    const span = document.createElement('span');
    span.className = 'inv-empty';
    span.textContent = 'Empty pockets. The room is keeping everything — for now.';
    inventoryEl.append(span);
  }
  for (const item of s.inventory) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'inv-item' + (s.selected === item ? ' selected' : '');
    b.dataset.item = item;
    b.setAttribute('aria-pressed', String(s.selected === item));
    b.innerHTML = `<span class="icon">${ITEMS[item].icon}</span><span class="name">${ITEMS[item].name}</span>`;
    b.addEventListener('click', () => {
      const r = selectItem(s, item);
      say(r.message);
      render();
    });
    inventoryEl.append(b);
  }
}

function onTarget(target) {
  if (!s.started || s.escaped) return;
  closePanels();
  if (s.selected) {
    const item = s.selected;
    const r = useItemOn(s, item, target);
    say(r.message);
    if (r.ok) { chime(); s.selected = null; }
    else buzz();
    render();
    if (s.escaped) setTimeout(showEnding, 1100);
    return;
  }
  if (target === 'drawer' && !s.drawerOpen) { openKeypad(); say(examine(s, 'drawer').message); return; }
  if (target === 'safe' && !s.safeOpen) { openSafe(); say(examine(s, 'safe').message); return; }
  if (target === 'painting' && s.mirrorRevealed && !s.paintingMoved) {
    const r = movePainting(s); say(r.message); if (r.ok) creak(); render(); return;
  }
  say(examine(s, target).message);
  render();
}

// ---- keypad panel ----
let keypadEntry = '';
function openKeypad() {
  keypadEntry = '';
  drawKeypad();
  $('keypadPanel').hidden = false;
}
function drawKeypad() {
  $('keypadDisplay').textContent = [0, 1, 2].map((i) => keypadEntry[i] ?? '_').join(' ');
}
function keypadPress(k) {
  if (k === 'C') keypadEntry = '';
  else if (k === '⌫') keypadEntry = keypadEntry.slice(0, -1);
  else if (keypadEntry.length < 3) keypadEntry += k;
  drawKeypad();
  if (keypadEntry.length === 3) {
    const r = tryDrawerCode(s, keypadEntry);
    say(r.message);
    if (r.ok) { chime(); closePanels(); } else { buzz(); keypadEntry = ''; drawKeypad(); }
    render();
  }
}
{
  const grid = $('keypadGrid');
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = k; b.dataset.key = k;
    b.addEventListener('click', () => keypadPress(k));
    grid.append(b);
  }
}

// ---- safe dials ----
let dials = ['A', 'A', 'A', 'A'];
let dialFocus = 0;
function openSafe() { drawDials(); $('safePanel').hidden = false; }
function drawDials() {
  const row = $('dialRow');
  row.replaceChildren();
  dials.forEach((letter, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'dial';
    const up = document.createElement('button');
    up.type = 'button'; up.textContent = '▲'; up.dataset.dial = i; up.dataset.dir = '1';
    up.setAttribute('aria-label', `Dial ${i + 1} next letter`);
    const face = document.createElement('div');
    face.className = 'letter'; face.textContent = letter;
    const down = document.createElement('button');
    down.type = 'button'; down.textContent = '▼'; down.dataset.dial = i; down.dataset.dir = '-1';
    down.setAttribute('aria-label', `Dial ${i + 1} previous letter`);
    const turn = (dir) => {
      dials[i] = String.fromCharCode(65 + ((dials[i].charCodeAt(0) - 65 + dir + 26) % 26));
      dialFocus = i;
      tick(0.02);
      drawDials();
    };
    up.addEventListener('click', () => turn(1));
    down.addEventListener('click', () => turn(-1));
    wrap.append(up, face, down);
    row.append(wrap);
  });
}
$('safeTry').addEventListener('click', () => {
  const r = trySafeCode(s, dials.join(''));
  say(r.message);
  if (r.ok) { chime(); closePanels(); } else buzz();
  render();
});

function closePanels() {
  $('keypadPanel').hidden = true;
  $('safePanel').hidden = true;
}
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closePanels));

document.addEventListener('keydown', (e) => {
  if (!$('keypadPanel').hidden && /^[0-9]$/.test(e.key)) keypadPress(e.key);
  else if (!$('keypadPanel').hidden && e.key === 'Backspace') keypadPress('⌫');
  else if (!$('safePanel').hidden && /^[a-zA-Z]$/.test(e.key)) {
    dials[dialFocus] = e.key.toUpperCase();
    dialFocus = (dialFocus + 1) % 4;
    drawDials();
  } else if (!$('safePanel').hidden && e.key === 'Enter') $('safeTry').click();
  else if (e.key === 'Escape') closePanels();
});

// ---- timer, hints, flow ----
setInterval(() => {
  if (s.started && !s.escaped && startedAt !== null) {
    s.elapsedSec = elapsedOffset + (Date.now() - startedAt) / 1000;
  }
  $('timer').textContent = fmtTime(s.elapsedSec);
}, 200);

$('hintBtn').addEventListener('click', () => {
  if (!s.started) return;
  const r = useHint(s);
  say(r.message);
  render();
});
$('beginBtn').addEventListener('click', () => {
  $('intro').hidden = true;
  startAudio();
  startedAt = Date.now();
  say(begin(s).message);
  render();
});
function reset() {
  s = createState();
  dials = ['A', 'A', 'A', 'A'];
  elapsedOffset = 0;
  startedAt = null;
  closePanels();
  $('ending').hidden = true;
  $('intro').hidden = false;
  say('Room 13. The door is chained. Begin when ready.');
  render();
}
$('restartBtn').addEventListener('click', reset);
$('againBtn').addEventListener('click', reset);

function showEnding() {
  const n = stars(s);
  $('stars').textContent = '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  $('endStats').textContent =
    `Out in ${fmtTime(s.elapsedSec)} · ${s.hintsUsed} hint${s.hintsUsed === 1 ? '' : 's'} used · score ${score(s)}`;
  $('ending').hidden = false;
}

// ---- WebAudio ambience: rain + a clock that should not tick ----
let audio = null, muted = false;
function startAudio() {
  if (audio) { audio.ctx.resume(); return; }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3; }
    const rain = ctx.createBufferSource();
    rain.buffer = buf; rain.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const rainGain = ctx.createGain(); rainGain.gain.value = 0.05;
    rain.connect(lp).connect(rainGain).connect(master);
    rain.start();
    audio = { ctx, master };
    setInterval(() => { if (s.started && !s.escaped) tick(0.012); }, 1000);
  } catch { audio = null; }
}
function tone(freq, dur, gain, type = 'sine', when = 0) {
  if (!audio) return;
  const { ctx, master } = audio;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  const t = ctx.currentTime + when;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}
function tick(gain) { tone(1900, 0.05, gain, 'square'); }
function chime() { tone(660, 0.35, 0.05); tone(880, 0.45, 0.05, 'sine', 0.12); }
function buzz() { tone(140, 0.25, 0.05, 'sawtooth'); }
function creak() { tone(90, 0.6, 0.04, 'sawtooth'); tone(70, 0.7, 0.03, 'sawtooth', 0.15); }
$('muteBtn').addEventListener('click', () => {
  muted = !muted;
  $('muteBtn').textContent = muted ? '🔇' : '🔊';
  if (audio) audio.master.gain.value = muted ? 0 : 1;
});

// ---- screenshot scenes: ?shot=start|keypad|safe|end play the real rules ----
function shotSetup(name) {
  $('intro').hidden = true;
  begin(s);
  startedAt = Date.now();
  if (name === 'start') { elapsedOffset = 8; say('The door clicks shut behind you. Somewhere in this room is the way out — before 03:13.'); }
  if (name === 'keypad') {
    elapsedOffset = 47;
    examine(s, 'clock'); examine(s, 'newspaper');
    openKeypad(); keypadEntry = '31'; drawKeypad();
    say('A yellowed newspaper, dated the 13th — the 13 circled in pencil. The clock stopped at 3:13.');
  }
  if (name === 'safe' || name === 'end') {
    tryDrawerCode(s, '313');
    useItemOn(s, 'small-key', 'wardrobe');
    useItemOn(s, 'uv-torch', 'mirror');
    movePainting(s);
    if (name === 'safe') {
      elapsedOffset = 132;
      dials = ['R', 'A', 'N', 'I'];
      openSafe();
      say('Behind the lady: a wall safe with four letter dials. The photograph said RANI.');
    } else {
      elapsedOffset = 154;
      trySafeCode(s, 'RANI');
      useItemOn(s, 'master-key', 'door');
      s.elapsedSec = 154;
      say('The master key turns like it was oiled yesterday. Chain, padlock, door — open.');
      showEnding();
    }
  }
  render();
}
// Portrait phones: letterbox the whole room (meet) so every object stays
// reachable; landscape/desktop fills the frame (slice).
function fitRoom() {
  const r = stage.getBoundingClientRect();
  room.setAttribute('preserveAspectRatio', r.width / Math.max(1, r.height) < 1.15 ? 'xMidYMid meet' : 'xMidYMid slice');
}
window.addEventListener('resize', fitRoom);
fitRoom();

const shot = new URLSearchParams(location.search).get('shot');
render();
if (shot) shotSetup(shot);
window.__kamar13 = { get state() { return s; } };

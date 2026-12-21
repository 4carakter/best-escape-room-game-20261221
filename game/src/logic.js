// Kamar 13 — pure puzzle logic. No DOM, no network: the same module drives
// the browser game (main.js) and the Node unit tests (test/logic.test.mjs).
//
// The chain, in order:
//   1. Desk drawer, 3-digit keypad. The wall clock stopped at 3:13 and the
//      old newspaper is dated the 13th — the code is the stopped time, 313.
//   2. Inside: a small brass key and a family photograph signed "RANI".
//   3. The small key opens the wardrobe; inside hangs a UV torch.
//   4. UV light on the mirror reveals writing and an arrow to the painting.
//   5. Behind the painting: a safe with four letter dials — RANI, the name
//      on the photograph. Inside: the master key and the last guest's note.
//   6. The master key opens the chained door. Out before 03:13.

export const DRAWER_CODE = '313';
export const SAFE_CODE = 'RANI';
export const MAX_HINTS = 3;

export const ITEMS = {
  'small-key': { name: 'Small brass key', icon: '🗝', blurb: 'A small brass key, warm from the drawer. Its bow is stamped with a tiny wardrobe.' },
  photo: { name: 'Family photograph', icon: '🖼', blurb: 'A sepia family portrait. On the back, in faded ink: "For RANI — the house keeps what the house is owed."' },
  'uv-torch': { name: 'UV torch', icon: '🔦', blurb: 'A violet torch. Hotel staff use these to find what guests leave behind — and what they write.' },
  'master-key': { name: 'Master key', icon: '🔑', blurb: 'Heavy iron, stamped 13. It fits the chained door.' },
  note: { name: "Last guest's note", icon: '✉', blurb: '"If you are reading this, the room let you get this far. Do not thank it. Just leave. — the guest before you"' },
};

export function createState() {
  return {
    started: false,
    escaped: false,
    elapsedSec: 0,
    hintsUsed: 0,
    drawerOpen: false,
    wardrobeOpen: false,
    mirrorRevealed: false,
    paintingMoved: false,
    safeOpen: false,
    doorOpen: false,
    inventory: [],
    selected: null,
    seen: {}, // clue flags: clock, newspaper, photoBack, mirrorText
    wrongTries: 0,
  };
}

const has = (s, item) => s.inventory.includes(item);
function give(s, item) { if (!has(s, item)) s.inventory.push(item); }
function take(s, item) {
  s.inventory = s.inventory.filter((i) => i !== item);
  if (s.selected === item) s.selected = null;
}
const ok = (message) => ({ ok: true, message });
const no = (message) => ({ ok: false, message });

export function begin(s) {
  s.started = true;
  return ok('The door clicks shut behind you. Somewhere in this room is the way out — before 03:13.');
}

export function examine(s, what) {
  switch (what) {
    case 'clock':
      s.seen.clock = true;
      return ok('The wall clock stopped at 3:13. Its second hand trembles, but never falls.');
    case 'newspaper':
      s.seen.newspaper = true;
      return ok('A yellowed newspaper, dated the 13th: "…guest vanishes from the Hotel Melati. Room 13 struck from the floor plan…" The 13 is circled in pencil.');
    case 'window':
      return ok('Rain stitches the glass. Three floors down, the street is empty. The window is painted shut.');
    case 'bed':
      return ok('A narrow bed, sheets turned down for a guest who never checked in. Nothing under the pillow but lavender.');
    case 'lamp':
      return ok('The hanging lamp sways a little, though the air is still.');
    case 'rug':
      return ok('A worn carpet, its pattern of jasmine flowers faded to ghosts. No trapdoor — you checked twice.');
    case 'door':
      if (s.doorOpen) return ok('The door stands open. The corridor beyond smells of rain and jasmine.');
      return ok('A heavy teak door, chained and padlocked. Stamped on the padlock: 13. It wants the master key.');
    case 'drawer':
      return ok(s.drawerOpen
        ? 'The desk drawer hangs open, empty now.'
        : 'The desk drawer is locked. A brass keypad guards it: three digits.');
    case 'wardrobe':
      return ok(s.wardrobeOpen
        ? 'The wardrobe stands open: mothballs, a hanger, and nothing else.'
        : 'A tall wardrobe, locked. The keyhole is small and brass.');
    case 'mirror':
      return ok(s.mirrorRevealed
        ? 'Under violet light the mirror blooms with writing: "LOOK BEHIND THE LADY" — and an arrow, pointing at the painting.'
        : 'A tall mirror, foxed at the edges. Your reflection looks tired. Something faint ghosts the glass, but ordinary light shows nothing.');
    case 'painting':
      if (s.paintingMoved) return ok('The painting of the lady in green hangs crooked, swung aside on its hinge.');
      return ok(s.mirrorRevealed
        ? 'The lady in green. The mirror\'s arrow pointed here. The frame is hinged — it wants to swing.'
        : 'A painting of a lady in a green kebaya, smiling at something over your shoulder. It will not budge. Yet.');
    case 'safe':
      return ok(s.safeOpen
        ? 'The safe stands open and empty.'
        : 'A wall safe with four letter dials. It wants a name — four letters, someone the house remembers.');
    default:
      return no('Nothing there.');
  }
}

export function tryDrawerCode(s, code) {
  if (s.drawerOpen) return no('The drawer is already open.');
  if (String(code) !== DRAWER_CODE) {
    s.wrongTries += 1;
    return no('The keypad buzzes, red. Wrong code. The room seems to enjoy that.');
  }
  s.drawerOpen = true;
  give(s, 'small-key');
  give(s, 'photo');
  s.seen.photoBack = true;
  return ok('Click. The drawer slides open: a small brass key, and a family photograph. On its back, faded ink: "For RANI — the house keeps what the house is owed."');
}

export function selectItem(s, item) {
  if (!has(s, item)) return no('You do not have that.');
  s.selected = s.selected === item ? null : item;
  return ok(s.selected ? `${ITEMS[item].name} — ${ITEMS[item].blurb}` : 'Put away.');
}

export function useItemOn(s, item, target) {
  if (!has(s, item)) return no('You do not have that.');
  if (item === 'small-key' && target === 'wardrobe') {
    if (s.wardrobeOpen) return no('The wardrobe is already open.');
    s.wardrobeOpen = true;
    take(s, 'small-key');
    give(s, 'uv-torch');
    return ok('The small key turns. Inside the wardrobe, among mothballs, hangs a UV torch. You take it.');
  }
  if (item === 'uv-torch' && target === 'mirror') {
    if (s.mirrorRevealed) return ok('The writing glows again: "LOOK BEHIND THE LADY", arrow to the painting.');
    s.mirrorRevealed = true;
    return ok('Violet light wakes the glass. Writing blooms across the mirror: "LOOK BEHIND THE LADY" — with an arrow pointing at the painting.');
  }
  if (item === 'uv-torch') {
    return no('The violet beam slides over it. Nothing hidden here — try the glass that watches the room.');
  }
  if (item === 'master-key' && target === 'door') {
    s.doorOpen = true;
    s.escaped = true;
    take(s, 'master-key');
    return ok('The master key turns like it was oiled yesterday. Chain, padlock, door — open. You step into the corridor and do not look back.');
  }
  if (item === 'photo') return ok(ITEMS.photo.blurb);
  if (item === 'note') return ok(ITEMS.note.blurb);
  return no('That does not work here.');
}

export function movePainting(s) {
  if (s.paintingMoved) return no('The painting already hangs aside.');
  if (!s.mirrorRevealed) return no('It will not budge. Something must tell you it can move, first.');
  s.paintingMoved = true;
  return ok('The painting swings aside on a hidden hinge. Behind it: a wall safe with four letter dials.');
}

export function trySafeCode(s, code) {
  if (!s.paintingMoved) return no('There is no safe in sight. Yet.');
  if (s.safeOpen) return no('The safe is already open.');
  if (String(code).toUpperCase() !== SAFE_CODE) {
    s.wrongTries += 1;
    return no('The dials spin and settle. The safe stays shut. It wants a name the house remembers.');
  }
  s.safeOpen = true;
  give(s, 'master-key');
  give(s, 'note');
  return ok('RANI. The safe sighs open: the heavy master key, and a note in a stranger\'s hand. You take both.');
}

const HINTS = [
  (s) => !s.drawerOpen
    ? 'The drawer wants three digits. The clock stopped at a time; the newspaper circles a date. The room is number 13 — say the stopped time without its colon.'
    : !s.wardrobeOpen
      ? 'The small brass key is stamped with a tiny wardrobe. Select it, then click the wardrobe.'
      : !s.mirrorRevealed
        ? 'Select the UV torch and shine it on the mirror. Some writing only shows in violet light.'
        : !s.paintingMoved
          ? 'The mirror said: LOOK BEHIND THE LADY. Click the painting.'
          : !s.safeOpen
            ? 'Four letter dials, a name the house remembers — the name written on the back of the photograph.'
            : 'Select the master key and use it on the chained door. Then leave. Do not thank the room.',
];

export function useHint(s) {
  if (s.hintsUsed >= MAX_HINTS) return no('No hints left. The room is done helping.');
  s.hintsUsed += 1;
  return { ok: true, message: `Hint ${s.hintsUsed}/${MAX_HINTS}: ${HINTS[0](s)}` };
}

export function stars(s) {
  let n = s.elapsedSec <= 180 ? 3 : s.elapsedSec <= 360 ? 2 : 1;
  n -= s.hintsUsed >= 2 ? 1 : 0;
  return Math.max(1, Math.min(3, n));
}

export function score(s) {
  const base = 1000;
  const timePenalty = Math.min(600, Math.floor(s.elapsedSec) * 2);
  const hintPenalty = s.hintsUsed * 100;
  const wrongPenalty = Math.min(100, s.wrongTries * 10);
  return Math.max(100, base - timePenalty - hintPenalty - wrongPenalty);
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const r = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

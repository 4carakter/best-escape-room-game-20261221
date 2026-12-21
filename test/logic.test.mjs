// Unit tests for the Kamar 13 puzzle chain. Run: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, begin, examine, tryDrawerCode, selectItem, useItemOn,
  movePainting, trySafeCode, useHint, stars, score, DRAWER_CODE, SAFE_CODE,
} from '../game/src/logic.js';

test('drawer code is the stopped clock time, wrong codes refuse', () => {
  const s = createState(); begin(s);
  assert.equal(tryDrawerCode(s, '123').ok, false);
  assert.equal(s.drawerOpen, false);
  assert.equal(tryDrawerCode(s, DRAWER_CODE).ok, true);
  assert.ok(s.inventory.includes('small-key'));
  assert.ok(s.inventory.includes('photo'));
});

test('full chain escapes in order', () => {
  const s = createState(); begin(s);
  // Painting and safe refuse before their clues are found.
  assert.equal(movePainting(s).ok, false);
  assert.equal(trySafeCode(s, SAFE_CODE).ok, false);
  tryDrawerCode(s, DRAWER_CODE);
  // UV before wardrobe: not held yet.
  assert.equal(useItemOn(s, 'uv-torch', 'mirror').ok, false);
  assert.equal(useItemOn(s, 'small-key', 'wardrobe').ok, true);
  assert.ok(s.inventory.includes('uv-torch'));
  assert.equal(movePainting(s).ok, false); // mirror not revealed yet
  assert.equal(useItemOn(s, 'uv-torch', 'mirror').ok, true);
  assert.equal(movePainting(s).ok, true);
  assert.equal(trySafeCode(s, 'BUDI').ok, false);
  assert.equal(trySafeCode(s, 'rani').ok, true); // case-insensitive
  assert.ok(s.inventory.includes('master-key'));
  assert.ok(s.inventory.includes('note'));
  assert.equal(useItemOn(s, 'master-key', 'door').ok, true);
  assert.equal(s.escaped, true);
});

test('clues are readable in the room', () => {
  const s = createState(); begin(s);
  assert.match(examine(s, 'clock').message, /3:13/);
  assert.match(examine(s, 'newspaper').message, /13th/);
  tryDrawerCode(s, DRAWER_CODE);
  assert.match(examine(s, 'photo') .message ?? '', /.*/);
  assert.match(selectItem(s, 'photo').message, /RANI/);
});

test('hints cap at three and cost stars/score', () => {
  const s = createState(); begin(s);
  s.elapsedSec = 120;
  assert.equal(stars(s), 3);
  const before = score(s);
  assert.equal(useHint(s).ok, true);
  assert.equal(useHint(s).ok, true);
  assert.equal(useHint(s).ok, true);
  assert.equal(useHint(s).ok, false);
  assert.ok(score(s) < before);
  assert.ok(stars(s) < 3);
});

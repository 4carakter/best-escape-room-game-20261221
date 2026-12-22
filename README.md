# Kamar 13 — an escape room

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/4carakter/best-escape-room-game-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/4carakter/best-escape-room-game-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

Entry for the make.fun bounty **Make the best escape room game**:
<https://make.fun/bounty/best-escape-room-game-20261221-1600>

The clerk swore the old Hotel Melati has no thirteenth room — then the door
clicked shut behind you, chained from the outside. One room, one frame,
five chained puzzles, and a clock that stopped at **03:13**. Find the master
key and get out. Do not thank the room.

![Room 13](screenshots/1-room.jpg)

## How to play

- **Click / tap** objects to examine them — the stopped clock, the circled
  newspaper, the mirror, the painting of the lady in green.
- **Inventory:** click an item to select it, then click where to use it
  (a key on a lock, a torch on glass…).
- **Keyboard:** Tab + Enter to reach and use objects; number keys on the
  drawer keypad; letter keys on the safe dials; Esc closes a panel.
- **Hint** button: 3 hints, each one costs score (and two or more cost a star).
- Timer runs from the moment the door shuts; finishing fast with no hints
  earns ★★★. Rain and a ticking clock are synthesized with WebAudio —
  mute button top-right.

## The chain (spoiler-light)

1. A desk drawer guarded by a **3-digit keypad**. The clue is hidden in
   plain sight: a clock stopped at a time, a newspaper dated the 13th.
2. Inside: a small brass key and a family photograph with a name on the back.
3. The small key opens the **wardrobe**; something violet hangs inside.
4. Violet light on the **mirror** reveals writing and an arrow.
5. Behind the **painting**: a wall safe with **four letter dials** — a name
   the house remembers. Inside, the master key… and the last guest's note.

## Run it

Static files, no build, no network:

```sh
node serve.ts          # then open http://localhost:8080
# or open game/index.html in a desktop browser
```

Hand-in program (copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` via the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Unit tests for the puzzle logic (drawer code, safe code, item order):

```sh
node --test 'test/*.test.mjs'
```

Screenshot scenes (`shots.json`) play the real rules forward:
`game/index.html?shot=start|keypad|safe|end`.

## Layout

- `game/index.html` — the room (hand-drawn inline SVG, one frame)
- `game/src/logic.js` — pure puzzle logic, shared by game and tests
- `game/src/main.js` — browser shell: hotspots, keypad/dials, inventory, audio
- `game/src/style.css` — hotel-noir styling and room-state animation
- `main.ts` / `serve.ts` — hand-in program and local static server (Node 22)
- `vendor/makefun-game.ts` — copied from the bounty kit, unchanged
- `screenshots/` — real renders of the game at 1280×720

Original idea, art, text and sounds. MIT licensed.

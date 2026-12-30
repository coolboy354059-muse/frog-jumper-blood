# Frog Jumper — Blood Edition (Experimental) 🐸

An **experimental** edition of Frog Jumper written entirely in
[Blood](https://github.com/anomalyco/blood) — a new programming language
designed for AI coding agents — and compiled to WebAssembly.

This is a **tech experiment, not the real game.** The real Frog Jumper is
here: https://coolboy354059.github.io/frog-jumper-2d/index-game.html

## What it is

The Blood edition now mirrors the real game's front end: it boots to the
same **home screen** — a dark teal panel card with the frog-face logo and
a big white FROG JUMPER title, floating over a dimmed level scene, with
the same two-column pill-button grid (lime primary, pale blue modes, dark
ghost extras) and the little icon bar along the bottom. Every offline
mode is playable:

- **Adventure** — 3 hand-built levels (pits, staircases, patrolling
  slimes, coins, a finish flag). Winning a level unlocks the next one;
  pick your level on the level-select screen.
- **Boss Fight** — one arena against a giant crowned slime boss with an
  HP bar. It hops at you and spits blobs; you have 3 hearts. Stomp it
  5 times to win.
- **Math Quiz** — an equation appears (addition / multiplication) with
  three answer platforms. Hop on the right one to score; a wrong hop
  costs a heart. First to 10 correct wins.
- **Robot Race** — race a robot frog across Adventure Level 1. First to
  the flag wins.
- **Infinite Explore** — an endless, procedurally generated course.
  Score is distance + coins; fall (or touch a slime's side) and the run
  is over.
- **Multiplayer, Frog Name, Level Creator, Coin Shop, Achievements** —
  shown on the menu just like the real game, but decorative here:
  Multiplayer needs the real game's live room server, which a standalone
  wasm experiment can't phone home to, and the rest are account/server
  features. A note under the button grid says so.

Everything is drawn by Blood itself into a 640×360 software framebuffer —
the frog, the menus, even the 5×7 pixel font is rendered rect by rect.
The host page (`index.html` + `game.js`) is glue only: keyboard + mouse
in, framebuffer out. No WebGL, no canvas drawing calls.

## Controls

| Where | Keys / input | Action |
| --- | --- | --- |
| Menus | ↑ / ↓ / ← / → + Enter, or mouse click | Choose a mode / level |
| In game | A / D or ← / → | Move |
| In game | Space, W, or ↑ | Jump |
| In game | Esc, or the on-screen MENU pill | Back to the home screen |
| Anywhere | R | Full reset |

## Play it

Serve the folder over HTTP (WebAssembly won't load from `file://`):

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Build it

Requires the Blood toolchain (v0.0.26):

```sh
blood check
blood test    # 24 tests: physics, menus, modes, win/lose conditions
blood build --target wasm32-unknown-unknown --emit cdylib -o game.wasm
node smoke.mjs  # boots the wasm in Node and dumps frames
```

## Layout

- `src/main.blood` — the whole game: menus, all modes, physics, renderer, tests
- `package.blood` — package manifest
- `index.html`, `game.js` — browser host page (glue only)
- `game.wasm` — the compiled game

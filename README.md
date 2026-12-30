# Frog Jumper — Blood Edition (Experimental) 🐸

An **experimental** 2D side-view slice of Frog Jumper, written entirely in
[Blood](https://github.com/anomalyco/blood) — a new programming language
designed for AI coding agents — and compiled to WebAssembly.

This is a **tech experiment, not the real game.** The real Frog Jumper is
here: https://coolboy354059.github.io/frog-jumper-2d/index-game.html

## What it is

- One hand-built level: ground, a pit, 11 floating platforms
- A green frog hero drawn from filled rectangles (body, belly, eyes, smile)
- Run, jump, and side-scrolling camera that follows the frog
- 8 gold coins to collect
- 2 purple slimes patrolling platforms — stomp them for a bounce, but don't
  touch their sides or you're back at the start
- A finish flag at the far right — reach it to win and see your time + coins

Blood paints every pixel itself into a 640×360 software framebuffer;
the host page (`index.html` + `game.js`) is glue only — keyboard in,
framebuffer out. No WebGL, no canvas drawing calls.

## Controls

| Keys | Action |
| --- | --- |
| A / D or ← / → | Move |
| Space, W, or ↑ | Jump |
| R | Restart |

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
blood test    # 8 tests: physics, coins, slimes, win condition
blood build --target wasm32-unknown-unknown --emit cdylib -o game.wasm
```

## Layout

- `src/main.blood` — the whole game: physics, renderer, level, tests
- `package.blood` — package manifest
- `index.html`, `game.js` — browser host page (glue only)
- `game.wasm` — the compiled game

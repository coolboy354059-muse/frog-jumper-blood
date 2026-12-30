// Frog Jumper — Blood Edition (experimental). JS host glue only.
// All game logic and rendering live in the Blood-compiled game.wasm;
// this file feeds it keyboard + mouse input and blits its framebuffer.
'use strict';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const coinsEl = document.getElementById('coins');
const coinsLabelEl = document.getElementById('coins-label');
const timeEl = document.getElementById('time');
const stateEl = document.getElementById('state');
const winEl = document.getElementById('win');

// Key bitmask shared with Blood:
// 1=left, 2=right, 4=up, 8=down, 16=jump, 32=enter, 64=esc.
const KEYMAP = {
  KeyA: 1,
  ArrowLeft: 1,
  KeyD: 2,
  ArrowRight: 2,
  ArrowUp: 20, // up (4) + jump (16)
  ArrowDown: 8,
  KeyS: 8,
  Space: 16,
  KeyW: 16,
  Enter: 32,
  Escape: 64,
};
let keys = 0;
let restartRequested = false;
addEventListener('keydown', (ev) => {
  const bit = KEYMAP[ev.code];
  if (bit) { keys |= bit; ev.preventDefault(); }
  if (ev.code === 'KeyR') restartRequested = true;
});
addEventListener('keyup', (ev) => {
  const bit = KEYMAP[ev.code];
  if (bit) { keys &= ~bit; ev.preventDefault(); }
});

// Pointer: Blood draws the menus, so clicks have to reach it. Coordinates
// are converted into the canvas's 640x360 space; 10000 = "no pointer yet".
let mouseX = 10000;
let mouseY = 10000;
let mouseDown = 0;
function pointerPos(ev) {
  const r = canvas.getBoundingClientRect();
  mouseX = Math.round((ev.clientX - r.left) * (canvas.width / r.width));
  mouseY = Math.round((ev.clientY - r.top) * (canvas.height / r.height));
}
canvas.addEventListener('pointermove', pointerPos);
canvas.addEventListener('pointerdown', (ev) => {
  pointerPos(ev);
  mouseDown = 1;
  canvas.focus();
});
addEventListener('pointerup', () => { mouseDown = 0; });
canvas.addEventListener('pointerleave', () => { mouseDown = 0; });

function fmtTime(ms) {
  const t = Math.floor(ms / 100);
  const s = Math.floor(t / 10);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '.' + (t % 10);
}

const MODE_NAMES = ['MENU', 'LEVELS', 'ADVENTURE', 'BOSS FIGHT', 'MATH', 'ROBOT RACE', 'INFINITE'];
const SCORE_LABELS = ['COINS', 'COINS', 'COINS', 'STOMPS', 'CORRECT', 'COINS', 'SCORE'];

async function main() {
  const resp = await fetch('game.wasm');
  const { instance } = await WebAssembly.instantiateStreaming(resp, {});
  const e = instance.exports;
  if (e.__wasm_call_ctors) e.__wasm_call_ctors();

  const W = e.game_width();
  const H = e.game_height();
  canvas.width = W;
  canvas.height = H;
  const img = ctx.createImageData(W, H);

  // The framebuffer lives in wasm memory, allocated by the runtime's
  // exported scratch allocator; Blood renders into it every update.
  const fbPtr = e.blood_alloc(W * H * 4, 16) >>> 0;
  let handle = e.game_init(fbPtr);
  let last = performance.now();

  function frame(now) {
    let dt = now - last;
    last = now;
    if (dt > 50) dt = 50;
    if (dt < 0) dt = 0;

    if (restartRequested) {
      restartRequested = false;
      e.game_drop(handle);
      handle = e.game_init(fbPtr);
    }

    e.game_update(handle, Math.round(dt), keys, mouseX, mouseY, mouseDown);

    // Re-view memory every frame: Blood may grow it, detaching old buffers.
    const view = new Uint8Array(e.memory.buffer, fbPtr, W * H * 4);
    img.data.set(view);
    ctx.putImageData(img, 0, 0);

    const mode = e.game_mode(handle);
    const score = e.game_score(handle);
    const total = e.game_coins_total(handle);
    const timeMs = e.game_time_ms(handle);
    const state = e.game_state(handle);
    coinsLabelEl.textContent = SCORE_LABELS[mode] || 'COINS';
    coinsEl.textContent = total > 0 ? score + ' / ' + total : String(score);
    timeEl.textContent = fmtTime(timeMs);
    stateEl.textContent = state === 1 ? '🏆 finished' : state === 2 ? '💀 game over'
      : mode === 0 ? '🏠 menu' : '▶ playing';
    winEl.style.display = 'none'; // results are drawn on the canvas itself
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main().catch((err) => {
  stateEl.textContent = '⚠ failed to load game.wasm: ' + err.message;
  console.error(err);
});

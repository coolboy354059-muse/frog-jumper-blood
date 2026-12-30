// Frog Jumper — Blood Edition (experimental). JS host glue only.
// All game logic and rendering live in the Blood-compiled game.wasm;
// this file feeds it keyboard input and blits its RGBA framebuffer.
'use strict';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const coinsEl = document.getElementById('coins');
const timeEl = document.getElementById('time');
const stateEl = document.getElementById('state');
const winEl = document.getElementById('win');

// Key bitmask shared with Blood: 1=left, 2=right, 16=jump.
const KEYMAP = {
  KeyA: 1,
  ArrowLeft: 1,
  KeyD: 2,
  ArrowRight: 2,
  Space: 16,
  KeyW: 16,
  ArrowUp: 16,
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

function fmtTime(ms) {
  const t = Math.floor(ms / 100);
  const s = Math.floor(t / 10);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '.' + (t % 10);
}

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
  const total = e.game_coins_total(handle);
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
      winEl.style.display = 'none';
    }

    e.game_update(handle, Math.round(dt), keys);

    // Re-view memory every frame: Blood may grow it, detaching old buffers.
    const view = new Uint8Array(e.memory.buffer, fbPtr, W * H * 4);
    img.data.set(view);
    ctx.putImageData(img, 0, 0);

    const score = e.game_score(handle);
    const timeMs = e.game_time_ms(handle);
    const won = e.game_state(handle) === 1;
    coinsEl.textContent = score + ' / ' + total;
    timeEl.textContent = fmtTime(timeMs);
    stateEl.textContent = won ? '🏆 finished' : '▶ playing';
    if (won) {
      winEl.style.display = 'block';
      winEl.textContent = '🎉 YOU WIN! Time ' + fmtTime(timeMs) +
        ' — coins ' + score + ' / ' + total + '. Press R to play again.';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main().catch((err) => {
  stateEl.textContent = '⚠ failed to load game.wasm: ' + err.message;
  console.error(err);
});

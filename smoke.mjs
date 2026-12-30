// Node smoke test + frame dumps for Frog Jumper — Blood Edition.
// Drives the real wasm: menu -> boss fight (frame dump), then a fresh
// handle through menu -> level select -> adventure gameplay.
import fs from 'node:fs';
const bytes = fs.readFileSync(new URL('./game.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(bytes, {});
const e = instance.exports;
if (e.__wasm_call_ctors) e.__wasm_call_ctors();
const W = e.game_width(), H = e.game_height();
console.log('size:', W, 'x', H);
const fbPtr = e.blood_alloc(W * H * 4, 16) >>> 0;
const fbBytes = () => new Uint8Array(e.memory.buffer).slice(fbPtr, fbPtr + W * H * 4);
const upd = (h, keys) => {
  const rc = e.game_update(h, 16, keys, 10000, 10000, 0);
  if (rc !== 1) { console.log('FAIL: update rc', rc); process.exit(1); }
};

function analyze(name, frame) {
  const colors = new Set();
  for (let i = 0; i < frame.length; i += 4) {
    colors.add((frame[i] << 16) | (frame[i + 1] << 8) | frame[i + 2]);
    if (frame[i + 3] !== 255) { console.log('FAIL: alpha != 255 in', name); process.exit(1); }
  }
  console.log(name + ': distinct colors =', colors.size);
  if (colors.size < 10) { console.log('FAIL: frame looks blank:', name); process.exit(1); }
  return colors.size;
}
function diffCount(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

// --- Phase A: home screen ---
let h = e.game_init(fbPtr);
console.log('handle ok:', h !== 0n, '| mode at start (0=menu):', e.game_mode(h));
const t0 = performance.now();
for (let i = 0; i < 60; i++) upd(h, 0);
const msPerFrame = (performance.now() - t0) / 60;
console.log('avg update+render: ' + msPerFrame.toFixed(2) + ' ms/frame');
const menuFrame = fbBytes();
fs.writeFileSync(new URL('./frame-menu.raw', import.meta.url), menuFrame);
analyze('frame-menu', menuFrame);

// --- Phase B: menu -> Boss Fight, dump the boss arena ---
upd(h, 8); upd(h, 0);           // focus Boss Fight
upd(h, 32); upd(h, 0);          // enter
console.log('mode after menu nav (3=boss):', e.game_mode(h));
if (e.game_mode(h) !== 3) { console.log('FAIL: boss mode not entered'); process.exit(1); }
for (let i = 0; i < 40; i++) upd(h, 2);   // hop right toward the boss
for (let i = 0; i < 110; i++) upd(h, 0);  // let it hop + spit
const bossFrame = fbBytes();
fs.writeFileSync(new URL('./frame-modes.raw', import.meta.url), bossFrame);
analyze('frame-modes (boss)', bossFrame);
console.log('menu vs boss frame diff bytes:', diffCount(menuFrame, bossFrame));
e.game_drop(h);

// --- Phase C: fresh handle -> Adventure level 1 gameplay ---
h = e.game_init(fbPtr);
upd(h, 32); upd(h, 0);          // Adventure -> level select
console.log('mode at level select (1):', e.game_mode(h));
upd(h, 32); upd(h, 0);          // -> level 1
console.log('mode in adventure (2):', e.game_mode(h));
if (e.game_mode(h) !== 2) { console.log('FAIL: adventure not entered'); process.exit(1); }
let frameA = null;
for (let i = 0; i < 60; i++) { upd(h, i >= 10 ? 2 : 0); if (i === 5) frameA = fbBytes(); }
for (let i = 0; i < 108; i++) upd(h, 2);
for (let i = 0; i < 6; i++) upd(h, 0);
const playFrame = fbBytes();
analyze('gameplay frame', playFrame);
console.log('gameplay frame5 vs later diff bytes:', diffCount(frameA, playFrame));
console.log('score:', e.game_score(h), '/', e.game_coins_total(h), 'time_ms:', e.game_time_ms(h), 'state:', e.game_state(h));
e.game_drop(h);
console.log('SMOKE OK');

// Lantern Tide — browser shell: canvas, keyboard/mouse/touch input and
// the animation loop. All rules live in lake-state.js, all painting in
// draw-lake.js; this file only wires them to the player.
import { createGame, update, press, release, buy, startDay, W, H } from './lake-state.js';
import { drawGame } from './draw-lake.js';
import { playSound } from './sound.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const state = createGame(Number(params.get('seed')) || 20261213);

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

// Shop rows in the side panel are clickable; their geometry mirrors
// drawPanel in draw-lake.js (log of up to 7 rows, then the shop).
function shopRowAt(x, y) {
  if (x < 964) return -1;
  const logRows = Math.max(1, Math.min(7, state.log.length));
  const shopY = 136 + logRows * 31 + 8 + 72;
  for (let i = 0; i < 3; i++) {
    const top = shopY + 14 + i * 74;
    if (y >= top && y <= top + 64) return i;
  }
  return -1;
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const { x, y } = canvasPos(event);
  const row = shopRowAt(x, y);
  if (row >= 0 && state.mode !== 'menu') { buy(state, row); return; }
  press(state);
});
addEventListener('pointerup', () => release(state));
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'arrowup' || key === 'enter') { event.preventDefault(); press(state); }
  else if (key === '1' || key === '2' || key === '3') buy(state, Number(key) - 1);
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'h') state.help = !state.help;
  else if (key === 'm') state.muted = !state.muted;
  else if (key === 'r') startDay(state);
});
addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'Enter') release(state);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt);
  for (const kind of state.events.splice(0)) playSound(kind, state.muted);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

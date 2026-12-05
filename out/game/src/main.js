// Bootstrap: canvas, fixed-step update, URL parameters (seed and screenshot
// mode), and the render loop. The only file that touches the DOM.

import { createInput } from './input.js';
import { createGame, updateGame, drawGame, setupScreenshotState, watchEnter, startRun } from './game.js';
import { hashSeed } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

// URL: ?seed=<text|number>&shot=<title|explore|scan|log>
const params = new URLSearchParams(location.search);
const seedText = params.get('seed') ?? 'stardrift';
const seed = /^\d+$/.test(seedText) ? Number(seedText) >>> 0 : hashSeed(seedText);

const game = createGame(seed);
watchEnter(game, input);
// Debug handle for headless capture and console inspection.
window.__sd = game;

const shotMode = params.get('shot');
if (shotMode === 'title') {
  game.state = 'title';
} else if (['explore', 'scan', 'log'].includes(shotMode)) {
  setupScreenshotState(game, shotMode);
} else {
  // Plain load: sit on the title screen until Enter starts the run.
  game.state = 'title';
}

let viewW = 0;
let viewH = 0;
function resize() {
  viewW = canvas.width = window.innerWidth;
  viewH = canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

// Fixed-step simulation for stable physics at any frame rate.
const STEP = 1 / 120;
let accumulator = 0;
let last = performance.now();

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  // Screenshot modes freeze the simulation: the scripted moment holds still
  // so a capture always lands on the same frame.
  if (!game.frozen) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      updateGame(game, input, STEP, viewW, viewH);
      accumulator -= STEP;
    }
  }
  drawGame(ctx, game, input, viewW, viewH);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

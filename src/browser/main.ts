import { drawFrame } from '../game/render/frame.ts';
import { buildShot, SHOT_IDS, type ShotId } from '../game/shots.ts';
import { createGame, updateAttract, updateGame, type Game } from '../game/state.ts';

declare global {
  interface Window {
    __HARBOUR_READY?: boolean;
    __SHOT?: (id: ShotId) => string;
    __HARBOUR_STATE?: () => Record<string, unknown>;
    __HARBOUR_START?: () => void;
  }
}

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('missing #game canvas');
}
const context = canvas.getContext('2d', { alpha: false });
if (context === null) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = context;

let game: Game = buildShot('cover');
let held = false;
let accumulator = 0;
let last = performance.now();

function startRun(): void {
  const seed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  game = createGame(seed);
  game.mode = 'run';
  held = false;
}

function press(): void {
  if (game.mode === 'attract' || game.phase === 'gameover' || game.phase === 'victory') {
    startRun();
    return;
  }
  held = true;
}

function release(): void {
  if (game.mode === 'run' && held) held = false;
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
    event.preventDefault();
    if (event.repeat) return;
    press();
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
    event.preventDefault();
    release();
  }
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  press();
});

canvas.addEventListener('pointerup', (event) => {
  event.preventDefault();
  release();
});

canvas.addEventListener('pointercancel', () => {
  release();
});

window.addEventListener('blur', () => {
  release();
});

function frame(now: number): void {
  const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  accumulator += elapsed;
  const step = 1 / 60;
  let guard = 0;
  while (accumulator >= step && guard < 8) {
    if (game.mode === 'attract') {
      updateAttract(game, step);
    } else {
      updateGame(game, step, held);
      if (game.phase === 'gameover' || game.phase === 'victory') held = false;
    }
    accumulator -= step;
    guard += 1;
  }
  drawFrame(ctx, game);
  requestAnimationFrame(frame);
}

window.__SHOT = (id: ShotId): string => {
  if (!SHOT_IDS.includes(id)) throw new Error(`unknown shot ${id}`);
  game = buildShot(id);
  held = false;
  drawFrame(ctx, game);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1] ?? '';
};

window.__HARBOUR_STATE = () => ({
  phase: game.phase,
  mode: game.mode,
  wave: game.wave,
  castsLeft: game.castsLeft,
  score: game.score,
  tension: game.tension,
  lives: game.lives,
  chain: game.chain,
  codex: game.codexCount,
  catchesBanked: game.catchesBanked,
  perfects: game.perfects,
  snaps: game.snaps,
  lastRelease: game.lastRelease,
  lastBank: game.lastBank,
  bossState: game.boss?.state ?? null,
  bossHp: game.boss?.hp ?? null,
  held
});

window.__HARBOUR_START = startRun;
window.__HARBOUR_READY = true;
requestAnimationFrame(frame);

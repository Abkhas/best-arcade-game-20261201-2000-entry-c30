import { CANVAS_H, CANVAS_W, COLORS } from '../config.ts';
import { hash } from '../rng.ts';
import type { Game } from '../state.ts';
import { clamp, diamond, glow, roundRect, text } from './draw.ts';

export const ROD_TIP = { x: 452, y: 436 };
export const PLAYER = { x: 322, y: 546 };
export const CATCH_POINT = { x: 796, y: 522 };
export const BOSS_MOUTH = { x: 806, y: 444 };

export function lineEnd(g: Game): { x: number; y: number } {
  if (g.phase === 'gameover' || g.phase === 'victory') return { x: 505, y: 690 };
  if (g.bossActive && g.boss !== null) return BOSS_MOUTH;
  if (g.phase === 'hooked' && g.catch !== null) {
    return { x: CATCH_POINT.x + Math.sin(g.time * 5.7) * 7, y: CATCH_POINT.y + Math.cos(g.time * 4.3) * 5 };
  }
  return { x: 505, y: 610 };
}

export function drawSky(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  const grad = ctx.createLinearGradient(0, 0, 0, 430);
  grad.addColorStop(0, '#02060d');
  grad.addColorStop(0.34, '#071725');
  grad.addColorStop(0.7, '#123647');
  grad.addColorStop(1, '#3f7c78');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, 440);

  for (let i = 0; i < 128; i += 1) {
    const x = hash(i * 5.13 + 1.7) * CANVAS_W;
    const y = hash(i * 7.31 + 4.1) * 340;
    const size = 0.4 + hash(i * 2.9) * 1.6;
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7));
    ctx.globalAlpha = twinkle * (0.35 + hash(i) * 0.65);
    ctx.fillStyle = i % 11 === 0 ? COLORS.gold : '#d9f1e8';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  glow(ctx, 1002, 146, 216, 'rgba(255,226,160,0.24)', 'rgba(255,226,160,0)');
  glow(ctx, 1002, 146, 102, 'rgba(255,238,188,0.3)', 'rgba(255,238,188,0)');
  ctx.save();
  ctx.beginPath();
  ctx.arc(1002, 146, 47, 0, Math.PI * 2);
  ctx.clip();
  const moon = ctx.createRadialGradient(985, 128, 6, 1002, 146, 58);
  moon.addColorStop(0, '#fff5cf');
  moon.addColorStop(0.62, '#ffe8b1');
  moon.addColorStop(1, '#e7c17f');
  ctx.fillStyle = moon;
  ctx.fillRect(950, 94, 104, 104);
  ctx.fillStyle = 'rgba(186,152,97,0.18)';
  ctx.beginPath();
  ctx.ellipse(987, 133, 24, 17, -0.4, 0, Math.PI * 2);
  ctx.ellipse(1014, 158, 18, 21, 0.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 17; i += 1) {
    const cx = 960 + hash(i * 4.7 + 2.2) * 84;
    const cy = 102 + hash(i * 6.1 + 5.4) * 88;
    const cr = 1.2 + hash(i * 2.3 + 1.1) * 4.4;
    ctx.fillStyle = 'rgba(183,147,94,0.24)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,249,222,0.2)';
    ctx.beginPath();
    ctx.arc(cx - 0.7, cy - 0.7, cr * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(9,29,39,0.22)';
  ctx.beginPath();
  ctx.ellipse(980, 170, 72, 13, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,242,204,0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(1002, 146, 61, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,210,0.12)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(1002, 146, 78, -0.9, 1.1);
  ctx.stroke();

  cloud(ctx, 120, 96, 1.5, 0.36, '#102b3a');
  cloud(ctx, 390, 138, 1.15, 0.42, '#183b4a');
  cloud(ctx, 760, 74, 1.3, 0.3, '#0d2735');
  cloud(ctx, 1090, 210, 1.6, 0.34, '#163845');
  cloud(ctx, 250, 238, 1.9, 0.2, '#2a5a63');

  drawGulls(ctx, g);
  drawBeam(ctx, g);
  drawLighthouse(ctx, g);
  drawDistantHarbour(ctx, g);
}

function drawGulls(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(211,235,224,0.5)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i += 1) {
    const x = 486 + hash(i * 4.3 + 3) * 390 + Math.sin(g.time * 0.22 + i) * 14;
    const y = 200 + hash(i * 7.7 + 1) * 120;
    const span = 4 + hash(i * 2.1) * 5;
    const flap = Math.sin(g.time * 2.1 + i * 1.4) * 2;
    ctx.beginPath();
    ctx.moveTo(x - span, y + flap);
    ctx.quadraticCurveTo(x - span * 0.4, y - 3, x, y);
    ctx.quadraticCurveTo(x + span * 0.4, y - 3, x + span, y + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function cloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
  color: string
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 118 * scale, 20 * scale, -0.03, 0, Math.PI * 2);
  ctx.ellipse(x + 64 * scale, y - 12 * scale, 68 * scale, 18 * scale, 0.04, 0, Math.PI * 2);
  ctx.ellipse(x - 80 * scale, y + 6 * scale, 54 * scale, 13 * scale, -0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.45;
  ctx.fillStyle = 'rgba(120,190,190,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - 10 * scale, y - 12 * scale, 96 * scale, 4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBeam(ctx: CanvasRenderingContext2D, g: Game): void {
  const angle = -0.62 + Math.sin(g.time * 0.14) * 0.5;
  ctx.save();
  ctx.translate(1150, 266);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, 0, 620, 0);
  grad.addColorStop(0, 'rgba(255,235,178,0.2)');
  grad.addColorStop(1, 'rgba(255,235,178,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(620, -86);
  ctx.lineTo(620, 86);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLighthouse(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  const baseY = 410;
  ctx.fillStyle = '#0a1a20';
  ctx.beginPath();
  ctx.moveTo(1116, baseY);
  ctx.lineTo(1184, baseY);
  ctx.lineTo(1171, 268);
  ctx.lineTo(1129, 268);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(200,225,213,0.36)';
  ctx.fillRect(1138, 300, 24, 15);
  ctx.fillRect(1135, 340, 30, 13);
  ctx.fillRect(1131, 380, 39, 12);
  ctx.fillStyle = '#10262c';
  ctx.fillRect(1122, 258, 56, 12);
  ctx.fillStyle = '#e8c984';
  ctx.fillRect(1143, 240, 14, 18);
  glow(ctx, 1150, 249, 32, 'rgba(255,226,152,0.85)', 'rgba(255,226,152,0)');
  ctx.fillStyle = 'rgba(255,243,199,0.9)';
  ctx.beginPath();
  ctx.arc(1150, 249, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1a20';
  ctx.beginPath();
  ctx.moveTo(1142, 240);
  ctx.lineTo(1158, 240);
  ctx.lineTo(1153, 229);
  ctx.lineTo(1147, 229);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120,205,196,0.55)';
  ctx.beginPath();
  ctx.ellipse(1150, 414, 70, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  void g;
}

function drawDistantHarbour(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  ctx.fillStyle = '#07141b';
  ctx.beginPath();
  ctx.moveTo(0, 402);
  ctx.lineTo(0, 366);
  ctx.lineTo(74, 366);
  ctx.lineTo(74, 350);
  ctx.lineTo(146, 350);
  ctx.lineTo(146, 372);
  ctx.lineTo(228, 372);
  ctx.lineTo(228, 338);
  ctx.lineTo(298, 338);
  ctx.lineTo(298, 362);
  ctx.lineTo(356, 362);
  ctx.lineTo(356, 386);
  ctx.lineTo(470, 386);
  ctx.lineTo(470, 354);
  ctx.lineTo(548, 354);
  ctx.lineTo(548, 378);
  ctx.lineTo(676, 378);
  ctx.lineTo(676, 360);
  ctx.lineTo(752, 360);
  ctx.lineTo(752, 382);
  ctx.lineTo(860, 382);
  ctx.lineTo(860, 352);
  ctx.lineTo(948, 352);
  ctx.lineTo(948, 380);
  ctx.lineTo(1058, 380);
  ctx.lineTo(1058, 396);
  ctx.lineTo(1280, 396);
  ctx.lineTo(1280, 414);
  ctx.lineTo(0, 418);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0c2028';
  for (let i = 0; i < 14; i += 1) {
    const x = 18 + i * 92;
    const h = 14 + hash(i * 3.4) * 26;
    ctx.fillRect(x, 380 - h, 44, h);
    if (i % 4 === 1) {
      ctx.beginPath();
      ctx.moveTo(x - 3, 380 - h);
      ctx.lineTo(x + 22, 380 - h - 14);
      ctx.lineTo(x + 47, 380 - h);
      ctx.closePath();
      ctx.fill();
    } else if (i % 4 === 3) {
      ctx.fillRect(x + 7 + (i % 3) * 8, 380 - h - 7, 9, 7);
      ctx.fillRect(x + 4, 380 - h - 19, 5, 12);
    } else {
      ctx.fillRect(x + 7 + (i % 3) * 8, 380 - h - 7, 9, 7);
    }
    ctx.fillStyle = 'rgba(255,194,108,0.34)';
    ctx.fillRect(x + 9, 372, 2, 2);
    ctx.fillRect(x + 24, 368 - (i % 2) * 5, 2, 2);
    ctx.fillStyle = '#0c2028';
  }
  drawClockTower(ctx, g);

  for (let i = 0; i < 46; i += 1) {
    const x = hash(i * 2.17 + 5) * 1080;
    const y = 365 + hash(i * 4.31) * 22;
    const flicker = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(g.time * 0.9 + i));
    ctx.globalAlpha = flicker * 0.55;
    ctx.fillStyle = i % 7 === 0 ? COLORS.teal : i % 5 === 0 ? COLORS.gold : '#9cb7ac';
    ctx.fillRect(x, y, 2 + (i % 3), 2);
  }
  ctx.globalAlpha = 1;

  drawCrane(ctx, 620, 382, 126, 0.9);
  drawCrane(ctx, 724, 390, 96, 0.75);
  drawCrane(ctx, 858, 388, 150, 0.7);
  drawFreighter(ctx, g);

  ctx.fillStyle = '#081820';
  for (let i = 0; i < 5; i += 1) {
    const x = 970 + i * 42;
    ctx.fillRect(x, 358 - (i % 3) * 10, 38, 44 + (i % 3) * 10);
  }
  ctx.fillStyle = 'rgba(244,181,93,0.55)';
  for (let i = 0; i < 8; i += 1) {
    ctx.fillRect(976 + (i % 4) * 42, 374 + Math.floor(i / 4) * 14, 5, 4);
  }

  const bx = 690;
  ctx.fillStyle = '#0d2830';
  ctx.beginPath();
  ctx.moveTo(bx - 8, 430);
  ctx.lineTo(bx + 8, 430);
  ctx.lineTo(bx + 4, 414);
  ctx.lineTo(bx - 4, 414);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(g.time * 2.2));
  glow(ctx, bx, 410, 18, 'rgba(255,120,90,0.6)', 'rgba(255,120,90,0)');
  ctx.fillStyle = '#ff9a6e';
  ctx.beginPath();
  ctx.arc(bx, 410, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const haze = ctx.createLinearGradient(0, 348, 0, 404);
  haze.addColorStop(0, 'rgba(108,187,178,0)');
  haze.addColorStop(0.75, 'rgba(108,187,178,0.075)');
  haze.addColorStop(1, 'rgba(108,187,178,0.16)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 348, 1080, 56);
  ctx.restore();
}

function drawClockTower(ctx: CanvasRenderingContext2D, g: Game): void {
  const x = 486;
  ctx.save();
  ctx.fillStyle = '#081820';
  ctx.fillRect(x, 304, 38, 78);
  ctx.fillRect(x + 5, 290, 28, 16);
  ctx.beginPath();
  ctx.moveTo(x - 5, 290);
  ctx.lineTo(x + 19, 268);
  ctx.lineTo(x + 43, 290);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + 17, 258, 4, 12);
  ctx.fillStyle = '#f4cf89';
  ctx.beginPath();
  ctx.arc(x + 19, 322, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#211b15';
  ctx.beginPath();
  ctx.moveTo(x + 19, 322);
  ctx.lineTo(x + 19, 315);
  ctx.moveTo(x + 19, 322);
  ctx.lineTo(x + 24, 325);
  ctx.strokeStyle = '#211b15';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const blink = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(g.time * 1.2 + 2));
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffae72';
  ctx.fillRect(x + 18, 258, 3, 3);
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#ffd58c';
  ctx.fillRect(x + 7, 345, 2, 3);
  ctx.fillRect(x + 30, 345, 2, 3);
  ctx.restore();
}

function drawDinghy(ctx: CanvasRenderingContext2D, g: Game): void {
  const bob = Math.sin(g.time * 0.9 + 1.4) * 2.2;
  const x = 46;
  const y = 494 + bob;
  ctx.save();
  ctx.strokeStyle = 'rgba(214,188,132,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 7);
  ctx.quadraticCurveTo(x - 26, y + 30, x - 44, y + 72);
  ctx.stroke();
  ctx.fillStyle = '#071014';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 60, y + 18, x + 126, y + 2);
  ctx.lineTo(x + 108, y + 24);
  ctx.quadraticCurveTo(x + 58, y + 36, x + 16, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(198,144,83,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2);
  ctx.quadraticCurveTo(x + 60, y + 20, x + 124, y + 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(118,86,53,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 5);
  ctx.lineTo(x + 34, y + 26);
  ctx.moveTo(x + 88, y + 9);
  ctx.lineTo(x + 100, y + 28);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(210,177,115,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 56, y + 10);
  ctx.lineTo(x + 138, y + 56);
  ctx.stroke();
  const glowY = y - 13;
  glow(ctx, x + 106, glowY, 28, 'rgba(255,205,118,0.4)', 'rgba(255,205,118,0)');
  ctx.fillStyle = '#ffd58b';
  ctx.beginPath();
  ctx.arc(x + 106, glowY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,224,164,0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + 106, glowY, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(198,144,83,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 106, glowY + 5);
  ctx.lineTo(x + 106, y + 2);
  ctx.stroke();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffd58b';
  for (let i = 0; i < 9; i += 1) {
    ctx.fillRect(x + 98 - i * 1.5, y + 38 + i * 6, 16 - i, 1.4);
  }
  ctx.restore();
}

function drawBuoy(ctx: CanvasRenderingContext2D, g: Game): void {
  const x = 470;
  const y = 478 + Math.sin(g.time * 1.1 + 0.6) * 3;
  ctx.save();
  ctx.fillStyle = '#08161b';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 2);
  ctx.lineTo(x + 9, y - 2);
  ctx.lineTo(x + 6, y + 19);
  ctx.lineTo(x - 6, y + 19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(158,74,48,0.55)';
  ctx.fillRect(x - 7, y + 5, 14, 3);
  ctx.strokeStyle = 'rgba(160,190,170,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 19);
  ctx.lineTo(x - 2, y + 29);
  ctx.moveTo(x + 4, y + 19);
  ctx.lineTo(x + 4, y + 27);
  ctx.stroke();
  const blink = 0.55 + 0.45 * Math.sin(g.time * 2.3 + 1.1);
  glow(ctx, x, y - 12, 22, 'rgba(118,255,190,0.3)', 'rgba(118,255,190,0)');
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#96ffd2';
  ctx.beginPath();
  ctx.arc(x, y - 12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#8bf0c8';
  for (let i = 0; i < 7; i += 1) {
    ctx.fillRect(x - 7 + i * 2, y + 32 + i * 6, 11 - i, 1.2);
  }
  ctx.restore();
}

function drawFreighter(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  ctx.fillStyle = '#061319';
  ctx.beginPath();
  ctx.moveTo(892, 382);
  ctx.lineTo(1042, 382);
  ctx.lineTo(1028, 398);
  ctx.lineTo(908, 398);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(918, 362, 30, 20);
  ctx.fillRect(958, 350, 4, 32);
  ctx.fillRect(998, 368, 24, 14);
  ctx.fillRect(1002, 340, 3, 28);
  ctx.strokeStyle = 'rgba(19,49,57,0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(960, 351);
  ctx.lineTo(1003, 341);
  ctx.stroke();
  const blink = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(g.time * 1.6));
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ff8a63';
  ctx.fillRect(1001, 337, 3, 3);
  ctx.fillStyle = '#8de8bc';
  ctx.fillRect(989, 359, 2, 2);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffcf7a';
  ctx.fillRect(924, 368, 3, 3);
  ctx.fillRect(934, 368, 3, 3);
  ctx.restore();
}

function drawCrane(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#0a1a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - height);
  ctx.lineTo(x + 62, baseY - height);
  ctx.lineTo(x + 62, baseY - height + 7);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, baseY - height + 8);
  ctx.lineTo(x + 55, baseY - height + 1);
  ctx.moveTo(x + 62, baseY - height);
  ctx.lineTo(x + 62, baseY - height + 44);
  ctx.stroke();
  ctx.fillStyle = '#0a1a21';
  ctx.fillRect(x + 58, baseY - height + 44, 8, 7);
  ctx.restore();
}

export function drawWater(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  const grad = ctx.createLinearGradient(0, 386, 0, CANVAS_H);
  grad.addColorStop(0, '#174b55');
  grad.addColorStop(0.18, '#0a303c');
  grad.addColorStop(0.55, '#061b26');
  grad.addColorStop(1, '#02080d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 386, CANVAS_W, CANVAS_H - 386);

  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#77c4b5';
  ctx.fillRect(0, 386, CANVAS_W, 1);
  ctx.globalAlpha = 1;

  for (let i = 0; i < 170; i += 1) {
    const row = i / 170;
    const y = 394 + Math.pow(row, 1.4) * 392;
    const x = hash(i * 3.7) * CANVAS_W + Math.sin(t * (0.5 + row) + i) * (8 + row * 30);
    const len = 10 + hash(i * 9.1) * (30 + row * 150);
    ctx.globalAlpha = 0.035 + row * 0.13 * hash(i * 1.7);
    ctx.strokeStyle = i % 9 === 0 ? '#8fe0cf' : '#2d7a83';
    ctx.lineWidth = 0.6 + row * 1.7;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.quadraticCurveTo(x, y - 2 - row * 4, x + len / 2, y + Math.sin(i + t) * 1.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawReflection(ctx, 1002, 392, 360, 'rgba(240,225,174,', 0.19, t, 1);
  drawReflection(ctx, 1150, 394, 300, 'rgba(255,204,120,', 0.12, t, 2);
  drawReflection(ctx, 150, 398, 300, 'rgba(255,183,92,', 0.22, t, 3);
  if (g.bossActive) {
    drawReflection(ctx, 940, 398, 280, 'rgba(105,222,191,', 0.16, t, 4);
  }

  for (let i = 0; i < 9; i += 1) {
    const y = 455 + i * 43;
    const off = Math.sin(t * 0.5 + i) * 40;
    ctx.globalAlpha = 0.1 + i * 0.017;
    ctx.fillStyle = '#021018';
    ctx.beginPath();
    ctx.ellipse(240 + off, y, 300 + i * 45, 10 + i * 2, -0.02, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawDinghy(ctx, g);
  drawBuoy(ctx, g);

  for (let i = 0; i < 3; i += 1) {
    const x = [64, 246, 414][i] ?? 64;
    const y = [706, 674, 646][i] ?? 700;
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = COLORS.foam;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x, y, 38 + Math.sin(t * 1.2 + i) * 4, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.ellipse(x + 30, y + 10, 48, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const fg = ctx.createLinearGradient(0, 640, 0, 800);
  fg.addColorStop(0, 'rgba(1,6,10,0)');
  fg.addColorStop(1, 'rgba(1,5,8,0.74)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 640, CANVAS_W, 160);
}

function drawReflection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  colorPrefix: string,
  alpha: number,
  t: number,
  seed: number
): void {
  ctx.save();
  for (let i = 0; i < 34; i += 1) {
    const row = i / 34;
    const yy = y + row * height;
    const w = 3 + hash(i * 3.1 + seed) * 22 * (0.3 + row);
    const xx = x + Math.sin(t * (0.8 + row) + i * 0.7 + seed) * (4 + row * 15) + (hash(i * 7.7) - 0.5) * 34;
    ctx.globalAlpha = alpha * (0.18 + hash(i + seed) * 0.75) * (1 - row * 0.5);
    ctx.fillStyle = `${colorPrefix}${(0.4 + hash(i * 2.3) * 0.6).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(xx, yy, w, 1.4 + row * 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDock(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  ctx.save();
  const deck = ctx.createLinearGradient(0, 540, 0, 800);
  deck.addColorStop(0, '#3f2518');
  deck.addColorStop(0.4, '#2a170f');
  deck.addColorStop(1, '#120a07');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(0, 574);
  ctx.lineTo(530, 552);
  ctx.lineTo(690, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(126,76,43,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i += 1) {
    const topX = i * 31;
    const bottomX = i * 42;
    ctx.beginPath();
    ctx.moveTo(topX, 574 - i * 1.2);
    ctx.lineTo(bottomX, 800);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i += 1) {
    const y = 590 + i * 24;
    ctx.globalAlpha = 0.6 - i * 0.035;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(530 - i * 7, y - 10 + i * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = 'rgba(255,197,110,0.1)';
  for (let i = 0; i < 46; i += 1) {
    const x = hash(i * 2.9) * 520;
    const y = 585 + hash(i * 5.1) * 190;
    ctx.fillRect(x, y, 10 + hash(i) * 30, 1);
  }

  drawPost(ctx, 64, 620, 178);
  drawPost(ctx, 246, 600, 152);
  drawPost(ctx, 414, 582, 122);

  drawBarrel(ctx, 36, 662);
  drawRopeCoil(ctx, 194, 672);

  ctx.fillStyle = 'rgba(3,10,14,0.68)';
  ctx.beginPath();
  ctx.moveTo(0, 574);
  ctx.lineTo(530, 552);
  ctx.lineTo(560, 568);
  ctx.lineTo(0, 596);
  ctx.closePath();
  ctx.fill();

  drawLanternPost(ctx, 148, 500, t);
  ctx.restore();
}

function drawPost(ctx: CanvasRenderingContext2D, x: number, y: number, bottom: number): void {
  ctx.save();
  const grad = ctx.createLinearGradient(x - 10, 0, x + 14, 0);
  grad.addColorStop(0, '#1b0f0a');
  grad.addColorStop(0.45, '#5b3420');
  grad.addColorStop(0.72, '#8d532f');
  grad.addColorStop(1, '#24130b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 11, y);
  ctx.lineTo(x + 11, y);
  ctx.lineTo(x + 15, bottom);
  ctx.lineTo(x - 15, bottom);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d1009';
  ctx.beginPath();
  ctx.ellipse(x, y, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(225,169,102,0.52)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x, y + 16 + i * 11, 13, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,234,210,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 8);
  ctx.quadraticCurveTo(x + 40, y + 28, x + 18, bottom + 12);
  ctx.stroke();
  ctx.restore();
}

function drawBarrel(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  const grad = ctx.createLinearGradient(x, 0, x + 46, 0);
  grad.addColorStop(0, '#2c1a10');
  grad.addColorStop(0.5, '#6f4326');
  grad.addColorStop(1, '#23120b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x + 23, y + 6, 23, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.bezierCurveTo(x - 5, y + 26, x - 4, y + 42, x + 4, y + 56);
  ctx.lineTo(x + 42, y + 56);
  ctx.bezierCurveTo(x + 50, y + 40, x + 50, y + 24, x + 46, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#160c08';
  ctx.beginPath();
  ctx.ellipse(x + 23, y + 6, 23, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(185,133,63,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x + 23, y + 20, 23, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + 23, y + 45, 24, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRopeCoil(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(205,160,99,0.55)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, 20 + i * 4, 7 + i * 1.4, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(205,160,99,0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 3);
  ctx.quadraticCurveTo(x + 42, y + 18, x + 32, y + 38);
  ctx.stroke();
  ctx.restore();
}

function drawLanternPost(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  t: number
): void {
  ctx.save();
  ctx.strokeStyle = '#17100c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, 640);
  ctx.lineTo(x, top + 24);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 28, top + 24);
  ctx.lineTo(x + 30, top + 24);
  ctx.stroke();
  ctx.strokeStyle = '#2b1c12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 20, top + 24);
  ctx.lineTo(x - 20, top + 40);
  ctx.stroke();

  const lx = x - 20;
  const ly = top + 58;
  const flicker = 0.88 + Math.sin(t * 8.7) * 0.04 + Math.sin(t * 13.1) * 0.03;
  glow(ctx, lx, ly, 150 * flicker, 'rgba(255,178,84,0.25)', 'rgba(255,178,84,0)');
  glow(ctx, lx, ly, 58 * flicker, 'rgba(255,206,118,0.55)', 'rgba(255,206,118,0)');

  ctx.fillStyle = '#1b120c';
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly - 20);
  ctx.lineTo(lx + 14, ly - 20);
  ctx.lineTo(lx + 11, ly + 21);
  ctx.lineTo(lx - 11, ly + 21);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffcf7b';
  ctx.fillRect(lx - 9, ly - 15, 18, 29);
  ctx.fillStyle = '#fff1c2';
  ctx.beginPath();
  ctx.ellipse(lx, ly - 1, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#100b08';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 15);
  ctx.lineTo(lx, ly + 14);
  ctx.moveTo(lx - 9, ly - 3);
  ctx.lineTo(lx + 9, ly - 3);
  ctx.stroke();
  ctx.fillStyle = '#17100c';
  ctx.beginPath();
  ctx.moveTo(lx - 16, ly - 20);
  ctx.lineTo(lx + 16, ly - 20);
  ctx.lineTo(lx + 8, ly - 28);
  ctx.lineTo(lx - 8, ly - 28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPlayer(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  const x = PLAYER.x;
  const y = 556;
  ctx.save();
  ctx.fillStyle = 'rgba(2,8,11,0.5)';
  ctx.beginPath();
  ctx.ellipse(x + 12, 630, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0b1619';
  ctx.beginPath();
  ctx.moveTo(x - 26, 520);
  ctx.quadraticCurveTo(x - 34, 566, x - 30, 618);
  ctx.lineTo(x - 10, 618);
  ctx.lineTo(x - 5, 574);
  ctx.lineTo(x + 2, 574);
  ctx.lineTo(x + 7, 618);
  ctx.lineTo(x + 28, 618);
  ctx.quadraticCurveTo(x + 32, 562, x + 23, 518);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#101f22';
  ctx.beginPath();
  ctx.ellipse(x, 504, 17, 21, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1518';
  ctx.beginPath();
  ctx.ellipse(x - 2, 488, 26, 6, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 1, 482, 16, 11, 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(120,210,195,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 14, 524);
  ctx.quadraticCurveTo(x + 23, 550, x + 20, 592);
  ctx.stroke();

  ctx.strokeStyle = '#121d1d';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 18, 534);
  ctx.lineTo(x + 48, 540);
  ctx.stroke();
  ctx.fillStyle = '#1a2523';
  ctx.beginPath();
  ctx.arc(x + 50, 542, 6, 0, Math.PI * 2);
  ctx.fill();

  const tipX = ROD_TIP.x;
  const tipY = ROD_TIP.y;
  ctx.strokeStyle = '#6e5235';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 50, 542);
  ctx.quadraticCurveTo(x + 84, 498, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246,231,200,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 51, 540);
  ctx.quadraticCurveTo(x + 86, 496, tipX, tipY);
  ctx.stroke();

  ctx.fillStyle = '#b9853f';
  ctx.beginPath();
  ctx.arc(x + 56, 541, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd677';
  ctx.beginPath();
  ctx.arc(x + 56, 541, 2.4, 0, Math.PI * 2);
  ctx.fill();
  const reelGlint = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(t * 6));
  ctx.globalAlpha = reelGlint;
  ctx.strokeStyle = '#fff1b8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + 56, 541, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawLine(ctx: CanvasRenderingContext2D, g: Game): void {
  const end = lineEnd(g);
  const sx = ROD_TIP.x;
  const sy = ROD_TIP.y;
  const taut = g.phase === 'hooked' ? clamp(g.tension, 0, 1.1) : 0.35;
  const sag = g.phase === 'gameover' || g.phase === 'victory' ? 150 : (1 - taut) * 54 + 6;
  const mx = (sx + end.x) / 2;
  const my = Math.max(sy, end.y) + sag;
  const tremor = g.phase === 'hooked' ? Math.sin(g.time * 37) * taut * 2.2 : 0;

  ctx.save();
  ctx.lineCap = 'round';
  if (g.phase === 'hooked' && taut > 0.7) {
    ctx.globalAlpha = 0.12 + (taut - 0.7) * 0.4;
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx + tremor, my, end.x, end.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx + tremor, my + 3, end.x, end.y);
  ctx.stroke();

  const lineGrad = ctx.createLinearGradient(sx, sy, end.x, end.y);
  lineGrad.addColorStop(0, '#f6e7c8');
  lineGrad.addColorStop(0.6, '#f3d9a4');
  lineGrad.addColorStop(1, '#fff3c9');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = g.phase === 'hooked' ? 1.8 : 1.4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx + tremor, my, end.x, end.y);
  ctx.stroke();

  if (g.phase === 'hooked') {
    for (let i = 1; i < 8; i += 1) {
      const u = i / 8;
      const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * (mx + tremor) + u * u * end.x;
      const y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * end.y;
      diamond(ctx, x, y, 1.3 + taut * 1.2, '#ffe6a7', 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(g.time * 6 + i)));
    }
  }

  if (g.phase === 'gameover' || g.phase === 'victory') {
    ctx.strokeStyle = 'rgba(246,231,200,0.65)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.quadraticCurveTo(end.x + 8 + i * 4, end.y + 14 + i * 3, end.x + 2 + i * 7, end.y + 24 + i * 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawMist(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  ctx.save();
  for (let i = 0; i < 4; i += 1) {
    const y = 400 + i * 44;
    const x = ((t * (9 + i * 4) + i * 300) % 1600) - 160;
    const grad = ctx.createLinearGradient(x - 220, 0, x + 300, 0);
    grad.addColorStop(0, 'rgba(190,235,225,0)');
    grad.addColorStop(0.5, `rgba(190,235,225,${0.035 + i * 0.006})`);
    grad.addColorStop(1, 'rgba(190,235,225,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, 300, 14 + i * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHarbourSign(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  roundRect(ctx, 1080, 736, 168, 30, 3);
  ctx.fillStyle = 'rgba(6,16,20,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(185,133,63,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'IRON PIER · BERTH 07', 1090, 756, '8px Consolas, monospace', '#c9b394', { alpha: 0.8 });
  text(ctx, 'NIGHT HAUL', 1222, 756, '8px Consolas, monospace', '#ffc857', {
    align: 'right',
    alpha: 0.9
  });
  ctx.restore();
}

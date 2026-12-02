import { COLORS, SNAP_AT } from '../config.ts';
import { hash } from '../rng.ts';
import type { Catch, Game } from '../state.ts';
import { clamp, diamond, glow } from './draw.ts';
import { CATCH_POINT } from './scene.ts';

function splash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  time: number,
  power: number
): void {
  ctx.save();
  for (let i = 0; i < 3; i += 1) {
    ctx.globalAlpha = (0.52 - i * 0.13) * power;
    ctx.strokeStyle = i === 0 ? COLORS.foam : '#75c4bb';
    ctx.lineWidth = 1.5 + i;
    ctx.beginPath();
    ctx.ellipse(x, y + i * 5, width * (0.6 + i * 0.24), 7 + i * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i += 1) {
    const a = hash(i * 3.3 + 1) * Math.PI * 2;
    const r = width * (0.18 + hash(i * 7.1) * 0.5);
    const lift = 12 + hash(i * 2.7) * 44 * power;
    const px = x + Math.cos(a) * r;
    const py = y - Math.abs(Math.sin(a)) * lift - 2;
    ctx.globalAlpha = 0.28 + hash(i) * 0.4;
    ctx.fillStyle = i % 4 === 0 ? COLORS.gold : COLORS.foam;
    ctx.beginPath();
    ctx.arc(px, py + Math.sin(time * 5 + i) * 2, 1 + hash(i * 9.1) * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCatch(ctx: CanvasRenderingContext2D, g: Game): void {
  const caught = g.catch;
  if (caught === null || g.bossActive) return;
  const t = g.time;
  const bob = Math.sin(t * 2.7 + caught.wobble) * 7;
  const x = CATCH_POINT.x + Math.sin(t * 1.9 + caught.wobble) * 4;
  const y = CATCH_POINT.y + bob;
  const angle = Math.sin(t * 5.4 + caught.wobble) * (0.18 + g.tension * 0.1);
  const power = g.phase === 'hooked' ? clamp(g.tension * 1.2, 0.25, 1) : 0.35;

  splash(ctx, x + 2, y + 38, 64, t, power);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const species = caught.species;
  if (species === null) {
    ctx.restore();
    return;
  }
  const shape = species.shape;
  if (shape < 0.3) {
    drawRay(ctx, caught, shape, t);
  } else if (shape > 0.82) {
    drawRound(ctx, caught, shape, t);
  } else {
    drawFish(ctx, caught, shape, t, g.tension);
  }
  ctx.restore();

  if (g.tension > 0.72) {
    const heat = (g.tension - 0.72) / (SNAP_AT - 0.72);
    ctx.save();
    ctx.globalAlpha = 0.18 + heat * 0.4;
    ctx.strokeStyle = g.tension > 0.94 ? COLORS.red : COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 34 + heat * 12, -2.6, 0.2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFish(
  ctx: CanvasRenderingContext2D,
  caught: Catch,
  shape: number,
  t: number,
  tension: number
): void {
  const species = caught.species;
  if (species === null) return;
  const long = shape < 0.36;
  const bw = long ? 102 : 74 + shape * 38;
  const bh = long ? 23 : 29 + (1 - shape) * 18;
  const wag = Math.sin(t * 7.4 + caught.wobble) * (5 + tension * 5);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;

  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(bw * 0.4, 0);
  ctx.quadraticCurveTo(bw * 0.74, -bh * 1.1 + wag, bw * 0.92, -bh * 0.85 + wag);
  ctx.quadraticCurveTo(bw * 0.72, 0, bw * 0.92, bh * 0.85 + wag);
  ctx.quadraticCurveTo(bw * 0.74, bh * 1.1 + wag, bw * 0.4, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.52, 1);
  ctx.quadraticCurveTo(-bw * 0.12, -bh, bw * 0.26, -bh * 0.62);
  ctx.quadraticCurveTo(bw * 0.46, -bh * 0.28, bw * 0.46, 0);
  ctx.quadraticCurveTo(bw * 0.46, bh * 0.28, bw * 0.26, bh * 0.62);
  ctx.quadraticCurveTo(-bw * 0.12, bh, -bw * 0.52, 1);
  ctx.closePath();
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(0, -bh, 0, bh);
  bodyGrad.addColorStop(0, 'rgba(255,255,230,0.16)');
  bodyGrad.addColorStop(0.45, 'rgba(0,0,0,0.04)');
  bodyGrad.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-bw * 0.52, 1);
  ctx.quadraticCurveTo(-bw * 0.12, -bh, bw * 0.26, -bh * 0.62);
  ctx.quadraticCurveTo(bw * 0.46, -bh * 0.28, bw * 0.46, 0);
  ctx.quadraticCurveTo(bw * 0.46, bh * 0.28, bw * 0.26, bh * 0.62);
  ctx.quadraticCurveTo(-bw * 0.12, bh, -bw * 0.52, 1);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = species.belly;
  ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.ellipse(-bw * 0.02, bh * 0.55, bw * 0.4, bh * 0.42, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = species.fin;
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i += 1) {
    const px = -bw * 0.2 + i * bw * 0.08;
    ctx.beginPath();
    ctx.arc(px, -bh * 0.1 + i * 1.4, bh * 0.35, -0.7, 0.7);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#071014';
  for (let i = 0; i < 7; i += 1) {
    const px = -bw * 0.28 + hash(i * 4.2 + caught.wobble) * bw * 0.62;
    const py = -bh * 0.45 + hash(i * 8.1) * bh * 0.9;
    ctx.beginPath();
    ctx.arc(px, py, 2 + hash(i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.1, -bh * 0.78);
  ctx.lineTo(bw * 0.05, -bh * 1.62);
  ctx.lineTo(bw * 0.23, -bh * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-bw * 0.16, bh * 0.55);
  ctx.lineTo(bw * 0.02, bh * 1.3);
  ctx.lineTo(bw * 0.18, bh * 0.62);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(-bw * 0.1, 0, bw * 0.15, bh * 0.55, -0.2, 0, Math.PI * 2);
  ctx.fill();

  const mouthX = -bw * 0.5;
  ctx.fillStyle = '#1a0c0c';
  ctx.beginPath();
  ctx.moveTo(mouthX, -3);
  ctx.lineTo(mouthX + 22, -7);
  ctx.lineTo(mouthX + 23, 7);
  ctx.lineTo(mouthX, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0e3c7';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(mouthX + 2 + i * 4, -4);
    ctx.lineTo(mouthX + 4.5 + i * 4, 1);
    ctx.lineTo(mouthX + 7 + i * 4, -4);
    ctx.fill();
  }
  ctx.fillStyle = '#b9853f';
  ctx.beginPath();
  ctx.arc(mouthX + 8, 4, 2.2, 0, Math.PI * 2);
  ctx.fill();

  const eyeX = -bw * 0.3;
  const eyeY = -bh * 0.3;
  glow(ctx, eyeX, eyeY, 11, 'rgba(255,232,160,0.4)', 'rgba(255,232,160,0)');
  ctx.fillStyle = '#f7eccd';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8a33e';
  ctx.beginPath();
  ctx.arc(eyeX + 0.8, eyeY, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0c0c';
  ctx.beginPath();
  ctx.ellipse(eyeX + 1.4, eyeY, 1.8, 3.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(eyeX - 1.2, eyeY - 2.4, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  ctx.fillStyle = '#e7d7ae';
  ctx.strokeStyle = '#5d4428';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.52, 0);
  ctx.quadraticCurveTo(-bw * 0.64, 12, -bw * 0.58, 38);
  ctx.quadraticCurveTo(-bw * 0.45, 22, -bw * 0.48, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawRay(
  ctx: CanvasRenderingContext2D,
  caught: Catch,
  shape: number,
  t: number
): void {
  const species = caught.species;
  if (species === null) return;
  const span = 64 + (1 - shape) * 34;
  const flap = Math.sin(t * 5.6 + caught.wobble) * 10;
  ctx.save();
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(-52, 2);
  ctx.quadraticCurveTo(-20, -22, 6, -46 - flap);
  ctx.quadraticCurveTo(34, -12, 58, -4);
  ctx.quadraticCurveTo(32, 12, 6, 46 + flap);
  ctx.quadraticCurveTo(-22, 24, -52, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = species.fin;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(-6, -40 - flap);
  ctx.quadraticCurveTo(2, 0, -8, 38 + flap);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(12,26,30,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(54, 0);
  ctx.quadraticCurveTo(88, -6 + Math.sin(t * 4) * 8, 114, 8);
  ctx.stroke();
  ctx.fillStyle = '#f7eccd';
  ctx.beginPath();
  ctx.arc(-29, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a0d0d';
  ctx.beginPath();
  ctx.arc(-30, -8, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c0e0c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-45, 4, 8, -0.8, 0.8);
  ctx.stroke();
  ctx.restore();
  void span;
}

function drawRound(
  ctx: CanvasRenderingContext2D,
  caught: Catch,
  shape: number,
  t: number
): void {
  const species = caught.species;
  if (species === null) return;
  const r = 34 + shape * 9;
  ctx.save();
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.86, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = species.fin;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.8;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(2, 2, r * (0.28 + i * 0.16), r * (0.24 + i * 0.14), 0.3, 0.2, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, -r * 0.2);
  ctx.lineTo(-r * 1.35, -r * 0.72);
  ctx.lineTo(-r * 1.1, 0);
  ctx.lineTo(-r * 1.35, r * 0.72);
  ctx.lineTo(-r * 0.8, r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7eccd';
  ctx.beginPath();
  ctx.arc(-r * 0.62, -r * 0.18, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0c0c';
  ctx.beginPath();
  ctx.arc(-r * 0.64, -r * 0.18, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1510';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-r * 0.55, r * 0.22, 9, -0.7 + Math.sin(t * 3) * 0.08, 0.7);
  ctx.stroke();
  ctx.restore();
}

export function drawLeviathan(ctx: CanvasRenderingContext2D, g: Game): void {
  const boss = g.boss;
  if (boss === null) return;
  const t = g.time;
  const vulnerable = boss.state === 'VULNERABLE';
  const strike = boss.state === 'STRIKE';
  const defeated = boss.state === 'DEFEATED';
  const emerge = boss.state === 'EMERGE';
  let ox = Math.sin(t * 1.4) * 7;
  let oy = Math.sin(t * 1.9) * 6;
  if (strike) {
    ox -= 18;
    oy += 10;
  }
  if (emerge) oy += 88;
  if (defeated) oy += 130;
  if (vulnerable) ox += Math.sin(t * 24) * 2.4;
  const jaw = defeated ? 0.1 : vulnerable ? 1 : strike ? 0.7 : 0.36;

  ctx.save();
  ctx.globalAlpha = defeated ? 0.6 : 1;

  drawBossBody(ctx, ox, oy, t, vulnerable);

  ctx.translate(925 + ox, 400 + oy);

  glow(
    ctx,
    6,
    8,
    vulnerable ? 260 : 168,
    vulnerable ? 'rgba(112,235,202,0.2)' : 'rgba(80,190,170,0.1)',
    'rgba(80,190,170,0)'
  );

  drawBossHead(ctx, t, jaw, vulnerable, defeated);
  drawLure(ctx, t, vulnerable);

  ctx.restore();

  splash(ctx, 952 + ox, 512 + oy, 150, t, vulnerable ? 1 : 0.7);
  if (g.tension > 0.9) {
    ctx.save();
    ctx.globalAlpha = (g.tension - 0.9) * 5;
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(925 + ox, 400 + oy, 154, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBossBody(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  t: number,
  vulnerable: boolean
): void {
  ctx.save();
  ctx.translate(ox, oy);
  const coilGrad = ctx.createLinearGradient(980, 470, 1180, 800);
  coilGrad.addColorStop(0, '#2c5f57');
  coilGrad.addColorStop(0.45, '#173d3b');
  coilGrad.addColorStop(1, '#081c20');
  ctx.strokeStyle = coilGrad;
  ctx.lineCap = 'round';
  ctx.lineWidth = 66;
  ctx.beginPath();
  ctx.moveTo(1150, 790);
  ctx.bezierCurveTo(1132, 646, 1146, 552, 1042, 492);
  ctx.stroke();
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.moveTo(1206, 760);
  ctx.bezierCurveTo(1194, 648, 1132, 582, 1082, 538);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(112,200,172,0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i += 1) {
    const u = i / 18;
    const x = 1150 - u * 110 + Math.sin(t * 0.6 + i) * 3;
    const y = 790 - u * 300;
    ctx.beginPath();
    ctx.arc(x, y, 28 - u * 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.strokeStyle = '#0b2426';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i += 1) {
    const u = i / 7;
    const x = 1104 + Math.sin(i * 2.1) * 6;
    const y = 542 - u * 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 22, y - 28 - i * 2);
    ctx.stroke();
  }
  if (vulnerable) {
    ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 8);
    ctx.strokeStyle = COLORS.teal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1150, 790);
    ctx.bezierCurveTo(1132, 646, 1146, 552, 1042, 492);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBossHead(
  ctx: CanvasRenderingContext2D,
  t: number,
  jaw: number,
  vulnerable: boolean,
  defeated: boolean
): void {
  const jawAngle = jaw * 0.34;
  ctx.save();
  ctx.translate(0, 0);

  ctx.fillStyle = '#173a39';
  ctx.beginPath();
  ctx.moveTo(92, 52);
  ctx.quadraticCurveTo(130, 82, 118, 148);
  ctx.lineTo(76, 144);
  ctx.quadraticCurveTo(80, 88, 62, 60);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(26, 62);
  ctx.rotate(jawAngle);
  const lowerGrad = ctx.createLinearGradient(0, 0, 0, 56);
  lowerGrad.addColorStop(0, '#1f4a44');
  lowerGrad.addColorStop(1, '#0d2528');
  ctx.fillStyle = lowerGrad;
  ctx.beginPath();
  ctx.moveTo(58, -10);
  ctx.quadraticCurveTo(-2, 8, -86, -4);
  ctx.quadraticCurveTo(-120, -2, -128, 4);
  ctx.quadraticCurveTo(-96, 50, -44, 54);
  ctx.quadraticCurveTo(18, 54, 62, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,225,200,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 6);
  ctx.quadraticCurveTo(-18, 24, -106, 10);
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    const px = -102 + i * 17;
    const size = 10 + Math.sin(i * 1.7) * 3;
    ctx.fillStyle = '#efe2c2';
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px + 6, -size);
    ctx.lineTo(px + 11, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(70,34,20,0.4)';
    ctx.beginPath();
    ctx.moveTo(px + 3, 1);
    ctx.lineTo(px + 6, -size * 0.55);
    ctx.lineTo(px + 9, 1);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#2a0d13';
  ctx.beginPath();
  ctx.moveTo(-122, 4);
  ctx.quadraticCurveTo(-40, -20, 40, 6);
  ctx.quadraticCurveTo(66, 22, 48, 56);
  ctx.quadraticCurveTo(-30, 40, -104, 26);
  ctx.quadraticCurveTo(-126, 16, -122, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5a1d23';
  ctx.beginPath();
  ctx.ellipse(-52, 22, 44, 15, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d302e';
  ctx.beginPath();
  ctx.ellipse(-62, 18, 22, 7, -0.2, 0, Math.PI * 2);
  ctx.fill();

  const headGrad = ctx.createLinearGradient(-110, -70, 90, 70);
  headGrad.addColorStop(0, '#3d7668');
  headGrad.addColorStop(0.45, '#204b46');
  headGrad.addColorStop(1, '#0d292c');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-124, 4);
  ctx.quadraticCurveTo(-120, -46, -70, -72);
  ctx.quadraticCurveTo(-18, -96, 34, -84);
  ctx.quadraticCurveTo(92, -70, 104, -16);
  ctx.quadraticCurveTo(110, 26, 66, 50);
  ctx.quadraticCurveTo(20, 60, -44, 44);
  ctx.quadraticCurveTo(-104, 34, -124, 4);
  ctx.closePath();
  ctx.fill();

  const topLight = ctx.createLinearGradient(0, -90, 0, 30);
  topLight.addColorStop(0, 'rgba(170,235,210,0.25)');
  topLight.addColorStop(0.6, 'rgba(0,0,0,0.02)');
  topLight.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = topLight;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-124, 4);
  ctx.quadraticCurveTo(-120, -46, -70, -72);
  ctx.quadraticCurveTo(-18, -96, 34, -84);
  ctx.quadraticCurveTo(92, -70, 104, -16);
  ctx.quadraticCurveTo(110, 26, 66, 50);
  ctx.quadraticCurveTo(20, 60, -44, 44);
  ctx.quadraticCurveTo(-104, 34, -124, 4);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(139,211,186,0.26)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i += 1) {
    const x = -104 + (i % 9) * 24 + (i % 2) * 6;
    const y = -64 + Math.floor(i / 9) * 24;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0.1, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7c6248';
  for (let i = 0; i < 13; i += 1) {
    ctx.beginPath();
    ctx.arc(
      -96 + hash(i * 4.2) * 170,
      -58 + hash(i * 8.9) * 92,
      2 + hash(i * 2.2) * 5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#0a2022';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-80, -42);
  ctx.quadraticCurveTo(-48, -74, -6, -64);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150,230,205,0.36)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-76, -48);
  ctx.quadraticCurveTo(-46, -76, -8, -68);
  ctx.stroke();

  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = '#173f3f';
    ctx.beginPath();
    ctx.moveTo(10 + i * 12, -92 + i * 3);
    ctx.lineTo(18 + i * 12, -116 - Math.sin(i) * 8);
    ctx.lineTo(28 + i * 12, -88 + i * 3);
    ctx.closePath();
    ctx.fill();
  }

  glow(ctx, -48, -30, 44, 'rgba(255,200,87,0.4)', 'rgba(255,200,87,0)');
  ctx.fillStyle = '#120e09';
  ctx.beginPath();
  ctx.ellipse(-48, -30, 25, 22, 0.12, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(-52, -34, 2, -48, -30, 18);
  iris.addColorStop(0, '#fff2b8');
  iris.addColorStop(0.48, '#ffc857');
  iris.addColorStop(1, '#b27016');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(-48, -30, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0b09';
  ctx.beginPath();
  ctx.ellipse(-48, -30, 5.2, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,240,0.95)';
  ctx.beginPath();
  ctx.arc(-54, -38, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,160,120,0.45)';
  ctx.beginPath();
  ctx.arc(-60, -22, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d6aa5a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-86 - i * 2, -62 + i * 9);
    ctx.lineTo(-118 - i * 7, -56 + i * 10);
    ctx.stroke();
  }

  for (let i = 0; i < 11; i += 1) {
    const px = -114 + i * 16;
    const size = 11 + Math.sin(i * 2.3) * 4;
    ctx.fillStyle = i % 4 === 0 ? '#d8c49a' : '#f2e4c4';
    ctx.beginPath();
    ctx.moveTo(px, 2);
    ctx.lineTo(px + 5, size);
    ctx.lineTo(px + 11, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(80,34,18,0.32)';
    ctx.beginPath();
    ctx.moveTo(px + 3, 1);
    ctx.lineTo(px + 5, size * 0.55);
    ctx.lineTo(px + 8, 1);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(120,200,180,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(38, -72);
  ctx.quadraticCurveTo(58, -40, 74, -8);
  ctx.stroke();

  if (vulnerable) {
    ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t * 9);
    ctx.strokeStyle = COLORS.teal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4, -18, 132, -2.4, 1.7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (defeated) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#071014';
    ctx.beginPath();
    ctx.ellipse(-48, -30, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLure(
  ctx: CanvasRenderingContext2D,
  t: number,
  vulnerable: boolean
): void {
  const sway = Math.sin(t * 1.7) * 7;
  const lx = 88 + sway;
  const ly = -108 + Math.cos(t * 1.3) * 4;
  ctx.strokeStyle = '#2a5a54';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(44, -78);
  ctx.quadraticCurveTo(78, -106, lx - 8, ly + 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(168,228,204,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, -80);
  ctx.quadraticCurveTo(78, -103, lx - 8, ly + 6);
  ctx.stroke();
  const pulse = vulnerable ? 1 + Math.sin(t * 8) * 0.2 : 0.8;
  glow(
    ctx,
    lx,
    ly,
    82 * pulse,
    vulnerable ? 'rgba(120,255,214,0.6)' : 'rgba(255,200,87,0.34)',
    'rgba(120,255,214,0)'
  );
  ctx.fillStyle = '#0d2a2c';
  ctx.beginPath();
  ctx.moveTo(lx - 17, ly + 2);
  ctx.quadraticCurveTo(lx - 14, ly - 12, lx - 2, ly - 16);
  ctx.quadraticCurveTo(lx + 12, ly - 18, lx + 17, ly - 7);
  ctx.quadraticCurveTo(lx + 22, ly + 6, lx + 8, ly + 14);
  ctx.quadraticCurveTo(lx - 6, ly + 19, lx - 17, ly + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#081c1e';
  ctx.beginPath();
  ctx.moveTo(lx - 4, ly + 13);
  ctx.lineTo(lx + 3, ly + 22);
  ctx.lineTo(lx + 7, ly + 13);
  ctx.closePath();
  ctx.fill();
  const core = ctx.createRadialGradient(lx - 2, ly - 3, 1, lx, ly, 14);
  core.addColorStop(0, vulnerable ? '#eafff8' : '#fff8dc');
  core.addColorStop(0.42, vulnerable ? '#68efd8' : '#ffd98a');
  core.addColorStop(1, vulnerable ? '#177a70' : '#a96412');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 11, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,235,0.92)';
  ctx.beginPath();
  ctx.arc(lx - 3, ly - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,180,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx + 4, ly + 15);
  ctx.quadraticCurveTo(lx + 12, ly + 28, lx + 7, ly + 34);
  ctx.stroke();
  ctx.fillStyle = vulnerable ? '#b8ffe9' : '#ffdf9a';
  ctx.beginPath();
  ctx.arc(lx + 7, ly + 35, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const a = t * 1.2 + i * 1.6;
    diamond(ctx, lx + Math.cos(a) * 28, ly + Math.sin(a) * 21, 2, '#d8fff2', 0.4);
  }
}

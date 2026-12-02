import { hash } from '../rng.ts';

export interface TextOpts {
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  stroke?: string;
  strokeWidth?: number;
  alpha?: number;
  shadow?: string;
  shadowBlur?: number;
  shadowX?: number;
  shadowY?: number;
}

export function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  font: string,
  fill: string | CanvasGradient,
  opts: TextOpts = {}
): void {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.shadow !== undefined) {
    ctx.shadowColor = opts.shadow;
    ctx.shadowBlur = opts.shadowBlur ?? 8;
    ctx.shadowOffsetX = opts.shadowX ?? 0;
    ctx.shadowOffsetY = opts.shadowY ?? 3;
  }
  if (opts.stroke !== undefined && (opts.strokeWidth ?? 0) > 0) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = opts.strokeWidth ?? 2;
    ctx.strokeText(value, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
  ctx.restore();
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  inner: string,
  outer = 'rgba(0,0,0,0)'
): void {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.42, inner);
  grad.addColorStop(1, outer);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { fill?: string; border?: string; glowColor?: string; alpha?: number } = {}
): void {
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 0.86;
  roundRect(ctx, x, y, w, h, 6);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, opts.fill ?? 'rgba(5,16,22,0.94)');
  grad.addColorStop(1, 'rgba(3,9,13,0.9)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = opts.border ?? '#8a6130';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,87,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
  if (opts.glowColor !== undefined) {
    ctx.shadowColor = opts.glowColor;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = opts.glowColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  ctx.restore();
}

export function rule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color = '#b9853f',
  alpha = 0.7
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(x1, y, x2, y);
  grad.addColorStop(0, 'rgba(185,133,63,0)');
  grad.addColorStop(0.15, color);
  grad.addColorStop(0.85, color);
  grad.addColorStop(1, 'rgba(185,133,63,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x1, y, x2 - x1, 1);
  ctx.restore();
}

export function diamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 1
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.7, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.7, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

let grainPattern: CanvasPattern | null = null;

export function drawGrain(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.055): void {
  if (grainPattern === null) {
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const tctx = tile.getContext('2d');
    if (tctx === null) return;
    const img = tctx.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = Math.floor(hash(i * 0.37) * 255);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 16 + Math.floor(hash(i * 1.11) * 26);
    }
    tctx.putImageData(img, 0, 0);
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern !== null) grainPattern = pattern;
  }
  if (grainPattern === null) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function vignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strength = 0.72
): void {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.46, h * 0.2, w * 0.5, h * 0.5, h * 0.82);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.66, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

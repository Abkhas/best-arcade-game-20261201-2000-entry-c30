import type { Game } from '../state.ts';
import { diamond, glow } from './draw.ts';

export function drawParticles(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  for (const p of g.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.kind === 'glint') {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, p.size * 4, `${p.color}44`, 'rgba(0,0,0,0)');
      diamond(ctx, p.x, p.y, p.size * 1.4, '#fff6d6', alpha);
      diamond(ctx, p.x, p.y, p.size * 2.8, p.color, alpha * 0.35);
    } else if (p.kind === 'ember') {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, p.size * 3, 'rgba(255,170,70,0.3)', 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'scale') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 1.4, p.size * 0.8, p.x * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.5;
      ctx.fillStyle = '#fff0c8';
      ctx.fillRect(p.x - p.size * 0.3, p.y - p.size * 0.2, p.size * 0.6, 1);
    } else if (p.kind === 'foam') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.size * 0.4);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

export function drawCastRipples(ctx: CanvasRenderingContext2D, g: Game, x: number, y: number): void {
  if (g.phase !== 'casting') return;
  ctx.save();
  for (let i = 0; i < 3; i += 1) {
    const cycle = (g.time * 0.32 + i / 3) % 1;
    const r = 8 + cycle * 52;
    ctx.globalAlpha = (1 - cycle) * 0.38;
    ctx.strokeStyle = '#8fd8cf';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#effffa';
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 3.4, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

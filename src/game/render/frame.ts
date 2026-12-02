import { CANVAS_H, CANVAS_W } from '../config.ts';
import type { Game } from '../state.ts';
import { drawCatch, drawLeviathan } from './creature.ts';
import { drawGrain, vignette } from './draw.ts';
import { drawCastRipples, drawParticles } from './fx.ts';
import {
  drawDanger,
  drawFlash,
  drawGameOver,
  drawHud,
  drawHudFrame,
  drawTitle,
  drawVictory
} from './hud.ts';
import {
  drawDock,
  drawHarbourSign,
  drawLine,
  drawMist,
  drawPlayer,
  drawSky,
  drawWater,
  lineEnd
} from './scene.ts';

export function drawFrame(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const shakeX = g.shake > 0 ? Math.sin(g.time * 71) * g.shake * 7 : 0;
  const shakeY = g.shake > 0 ? Math.cos(g.time * 53) * g.shake * 5 : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSky(ctx, g);
  drawWater(ctx, g);
  drawDock(ctx, g);
  drawPlayer(ctx, g);
  if (g.bossActive) drawLeviathan(ctx, g);
  drawCatch(ctx, g);
  drawLine(ctx, g);
  drawMist(ctx, g);
  const end = lineEnd(g);
  drawCastRipples(ctx, g, end.x, end.y);
  drawParticles(ctx, g);
  ctx.restore();

  drawGrain(ctx, CANVAS_W, CANVAS_H, 0.05);
  vignette(ctx, CANVAS_W, CANVAS_H, 0.55);

  if (g.mode === 'attract' && g.phase !== 'gameover') {
    drawTitle(ctx, g);
  }

  drawHarbourSign(ctx);
  drawHud(ctx, g);
  drawDanger(ctx, g);

  if (g.phase === 'gameover') drawGameOver(ctx, g);
  if (g.phase === 'victory') drawVictory(ctx, g);

  drawFlash(ctx, g);
  drawHudFrame(ctx);
  ctx.restore();
}

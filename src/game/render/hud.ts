import {
  COLORS,
  DISPLAY_FONT,
  GOLD_END,
  GOLD_START,
  MONO_FONT,
  SNAP_AT,
  SPECIES_TOTAL,
  TOTAL_WAVES,
  UI_FONT
} from '../config.ts';
import { formatClock, formatNumber } from '../economy.ts';
import { chainPips, codexRows, type Game } from '../state.ts';
import { clamp, diamond, glow, panel, roundRect, rule, text } from './draw.ts';

function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}

function lanternIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  on: boolean,
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (on) {
    glow(ctx, 0, 2, 30, 'rgba(255,197,96,0.4)', 'rgba(255,197,96,0)');
  }
  ctx.strokeStyle = on ? '#d9ad63' : '#4f3a28';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, -14);
  ctx.stroke();
  ctx.fillStyle = on ? '#1c130d' : '#171310';
  roundRect(ctx, -9, -14, 18, 24, 2);
  ctx.fill();
  ctx.strokeStyle = on ? '#b9853f' : '#4b3a29';
  ctx.stroke();
  if (on) {
    ctx.fillStyle = '#ffd47e';
    ctx.fillRect(-6, -11, 12, 18);
    ctx.fillStyle = '#fff4c8';
    ctx.beginPath();
    ctx.ellipse(0, -3, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,210,130,0.16)';
    ctx.fillRect(-6, -11, 12, 18);
  }
  ctx.fillStyle = on ? '#2a1d12' : '#171310';
  roundRect(ctx, -11, -18, 22, 5, 1);
  ctx.fill();
  ctx.restore();
}

function drawRiskLine(
  ctx: CanvasRenderingContext2D,
  g: Game,
  centerX: number,
  y: number
): void {
  const caught = g.catch;
  if (caught === null) {
    text(ctx, 'THE LINE IS IN THE WATER', centerX, y, `bold 21px ${DISPLAY_FONT}`, COLORS.cream, {
      align: 'center',
      alpha: 0.8,
      shadow: 'rgba(0,0,0,0.8)',
      shadowBlur: 8
    });
    text(ctx, 'HOLD TO REEL — RELEASE IN THE GOLD', centerX, y + 17, `9px ${MONO_FONT}`, COLORS.creamDim, {
      align: 'center',
      alpha: 0.8
    });
    return;
  }
  const chain = Math.max(1, g.chain);
  const risk = caught.value * chain;
  const pieces: Array<{ value: string; color: string; font: string }> = [
    { value: 'REEL ', color: COLORS.cream, font: `bold 22px ${DISPLAY_FONT}` },
    { value: `x${chain}`, color: COLORS.gold, font: `bold 30px ${DISPLAY_FONT}` },
    { value: ' — ', color: COLORS.creamDim, font: `bold 22px ${DISPLAY_FONT}` },
    { value: formatNumber(risk), color: COLORS.gold, font: `bold 28px ${DISPLAY_FONT}` },
    { value: ' AT RISK', color: COLORS.red, font: `bold 18px ${DISPLAY_FONT}` }
  ];
  let width = 0;
  for (const piece of pieces) {
    ctx.font = piece.font;
    width += ctx.measureText(piece.value).width;
  }
  let x = centerX - width / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.92)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 2;
  for (const piece of pieces) {
    text(ctx, piece.value, x, y, piece.font, piece.color);
    ctx.font = piece.font;
    x += ctx.measureText(piece.value).width;
  }
  ctx.restore();

  const sub = caught.isBoss
    ? `${formatNumber(caught.value)} HIT VALUE × CHAIN ${chain} · GOLD ONLY`
    : `CAST VALUE ${formatNumber(caught.value)} × CHAIN ${chain} · PERFECT BANKS IT`;
  text(ctx, sub, centerX, y + 17, `9px ${MONO_FONT}`, COLORS.creamDim, {
    align: 'center',
    alpha: 0.9
  });
}

function drawGauge(ctx: CanvasRenderingContext2D, g: Game): void {
  const x = 496;
  const y = 694;
  const w = 570;
  const h = 17;
  ctx.save();
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fillStyle = 'rgba(3,10,13,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(185,133,63,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const track = ctx.createLinearGradient(x, 0, x + w, 0);
  track.addColorStop(0, '#1c6265');
  track.addColorStop(0.45, '#2c8d7d');
  track.addColorStop(0.62, '#b98a3e');
  track.addColorStop(GOLD_START, '#ffc857');
  track.addColorStop(GOLD_END, '#ffd978');
  track.addColorStop(0.98, '#d46845');
  track.addColorStop(1, '#ff5a4f');
  ctx.fillStyle = track;
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();

  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#021014';
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.globalAlpha = 1;

  const goldX = x + GOLD_START * w;
  const goldW = (GOLD_END - GOLD_START) * w;
  ctx.fillStyle = 'rgba(255,222,144,0.88)';
  ctx.fillRect(goldX, y - 1, goldW, h + 2);
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#fff0b8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(goldX, y - 1, goldW, h + 2);
  ctx.globalAlpha = 1;
  text(ctx, 'GOLD', goldX + goldW / 2, y + 12, `bold 8px ${MONO_FONT}`, '#3b2a0c', {
    align: 'center'
  });

  for (let i = 1; i < 10; i += 1) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#021014';
    ctx.fillRect(x + (w * i) / 10, y, 1, h);
  }
  ctx.globalAlpha = 1;

  const tension = clamp(g.tension, 0, 1.08);
  const markerX = x + clamp(tension, 0, 1) * w;
  const markerColor = tension >= SNAP_AT ? COLORS.red : tension >= GOLD_START ? COLORS.gold : COLORS.teal;
  if (g.phase === 'hooked') {
    glow(ctx, markerX, y + h / 2, 24, `${markerColor}66`, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = '#f8ecd0';
  ctx.beginPath();
  ctx.moveTo(markerX, y - 8);
  ctx.lineTo(markerX - 7, y - 18);
  ctx.lineTo(markerX + 7, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = markerColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = markerColor;
  ctx.fillRect(markerX - 2, y, 4, h);

  text(ctx, 'SLACK', x, y - 8, `8px ${MONO_FONT}`, COLORS.creamDim, { alpha: 0.7 });
  text(ctx, 'SNAP', x + w, y - 8, `8px ${MONO_FONT}`, COLORS.creamDim, {
    align: 'right',
    alpha: 0.7
  });
  text(
    ctx,
    `TENSION ${g.tension.toFixed(2)}`,
    x + w / 2,
    y - 8,
    `bold 9px ${MONO_FONT}`,
    COLORS.cream,
    { align: 'center', alpha: 0.95 }
  );
  text(
    ctx,
    'GOLD 0.80 – 0.94 · SNAP AT 1.00',
    x + w / 2,
    y + 28,
    `8px ${MONO_FONT}`,
    COLORS.creamDim,
    { align: 'center', alpha: 0.72 }
  );
  ctx.restore();
}

function drawCodex(ctx: CanvasRenderingContext2D, g: Game): void {
  const x = 1082;
  const y = 112;
  const w = 168;
  const h = 524;
  panel(ctx, x, y, w, h, {
    fill: 'rgba(4,14,19,0.94)',
    border: '#7b572d',
    alpha: 0.94
  });
  text(ctx, 'CATCH CODEX', x + 12, y + 20, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    alpha: 0.95
  });
  text(ctx, 'NIGHT HAUL · 64 SPECIES', x + 12, y + 33, `7px ${MONO_FONT}`, COLORS.creamDim, {
    alpha: 0.62
  });
  text(ctx, `${g.codexCount}`, x + 11, y + 68, `bold 31px ${DISPLAY_FONT}`, COLORS.gold, {
    shadow: 'rgba(255,200,87,0.2)',
    shadowBlur: 8
  });
  text(ctx, `/ ${SPECIES_TOTAL}`, x + 58, y + 68, `12px ${MONO_FONT}`, COLORS.creamDim, {
    alpha: 0.9
  });
  text(ctx, `${SPECIES_TOTAL - g.codexCount} LEFT`, x + w - 12, y + 66, `8px ${MONO_FONT}`, COLORS.red, {
    align: 'right',
    alpha: 0.8
  });
  rule(ctx, x + 12, y + 78, x + w - 12, COLORS.brass, 0.65);

  const rows = codexRows(g, 12);
  for (let i = 0; i < 12; i += 1) {
    const row = rows[i];
    const yy = y + 100 + i * 30;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,220,160,0.035)';
      ctx.fillRect(x + 8, yy - 10, w - 16, 27);
    }
    if (row === undefined) {
      text(ctx, `${pad2(i + 1)}  ——————`, x + 12, yy + 5, `7px ${MONO_FONT}`, COLORS.creamDim, {
        alpha: 0.25
      });
      continue;
    }
    text(ctx, pad2(row.id + 1), x + 12, yy + 5, `7px ${MONO_FONT}`, COLORS.teal, {
      alpha: 0.55
    });
    text(
      ctx,
      row.name.toUpperCase(),
      x + 31,
      yy + 5,
      `8.5px ${UI_FONT}`,
      i === 0 ? COLORS.cream : '#d9c8a9',
      { alpha: i === 0 ? 1 : 0.82 }
    );
    text(ctx, `${row.count}`, x + w - 13, yy + 5, `bold 10px ${MONO_FONT}`, COLORS.gold, {
      align: 'right',
      alpha: 0.95
    });
    if (i === 0) {
      diamond(ctx, x + w - 13, yy - 6, 2.5, COLORS.teal, 0.9);
    }
  }

  rule(ctx, x + 12, y + h - 40, x + w - 12, COLORS.brass, 0.5);
  text(
    ctx,
    `${formatNumber(g.catchesBanked)} BANKED`,
    x + 12,
    y + h - 22,
    `bold 8px ${MONO_FONT}`,
    COLORS.cream,
    { alpha: 0.85 }
  );
  text(ctx, 'PERFECT ONLY', x + w - 12, y + h - 22, `7px ${MONO_FONT}`, COLORS.creamDim, {
    align: 'right',
    alpha: 0.55
  });
  text(ctx, '64', x + 12, y + h - 6, `bold 12px ${MONO_FONT}`, COLORS.gold, { alpha: 0.8 });
  text(
    ctx,
    'SPECIES IN THE DARK',
    x + 34,
    y + h - 6,
    `7px ${MONO_FONT}`,
    COLORS.creamDim,
    { alpha: 0.6 }
  );
}

function drawBossPlate(ctx: CanvasRenderingContext2D, g: Game): void {
  const boss = g.boss;
  if (boss === null || !g.bossActive) return;
  const x = 466;
  const y = 108;
  const w = 348;
  const h = 62;
  const open = boss.state === 'VULNERABLE';
  panel(ctx, x, y, w, h, {
    fill: open ? 'rgba(30,18,8,0.94)' : 'rgba(17,8,11,0.94)',
    border: open ? COLORS.gold : '#6e322c',
    glowColor: open ? 'rgba(255,200,87,0.6)' : undefined,
    alpha: 0.95
  });
  text(ctx, 'THE LEVIATHAN', x + w / 2, y + 24, `bold 20px ${DISPLAY_FONT}`, open ? COLORS.gold : '#f0c3a5', {
    align: 'center',
    shadow: 'rgba(0,0,0,0.8)',
    shadowBlur: 5
  });
  text(
    ctx,
    open ? 'VULNERABLE — RELEASE IN THE GOLD' : `${boss.state} — WAIT FOR THE GOLD`,
    x + w / 2,
    y + 39,
    `bold 8px ${MONO_FONT}`,
    open ? '#fff1b8' : COLORS.creamDim,
    { align: 'center', alpha: 0.95 }
  );
  const pipY = y + 52;
  for (let i = 0; i < boss.maxHp; i += 1) {
    const px = x + w / 2 - (boss.maxHp - 1) * 13 + i * 26;
    ctx.beginPath();
    ctx.arc(px, pipY, 5.5, 0, Math.PI * 2);
    if (i < boss.hp) {
      ctx.fillStyle = open ? COLORS.gold : COLORS.red;
      ctx.fill();
      ctx.strokeStyle = '#ffe8ad';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fill();
      ctx.strokeStyle = '#6f4e35';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  text(ctx, `HP ${boss.hp} / ${boss.maxHp}`, x + w - 12, y + 55, `7px ${MONO_FONT}`, COLORS.creamDim, {
    align: 'right',
    alpha: 0.6
  });
}

function drawMessage(ctx: CanvasRenderingContext2D, g: Game): void {
  if (g.messageT <= 0 || g.mode === 'attract') return;
  if (g.phase === 'gameover' || g.phase === 'victory') return;
  const alpha = clamp(g.messageT * 2, 0, 1);
  const y = g.bossActive ? 206 : 190;
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(420, 0, 860, 0);
  grad.addColorStop(0, 'rgba(3,10,13,0)');
  grad.addColorStop(0.2, 'rgba(3,10,13,0.66)');
  grad.addColorStop(0.8, 'rgba(3,10,13,0.66)');
  grad.addColorStop(1, 'rgba(3,10,13,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(400, y - 20, 480, 44);
  ctx.restore();
  text(ctx, g.message, 640, y, `bold 22px ${DISPLAY_FONT}`, COLORS.cream, {
    align: 'center',
    alpha,
    shadow: 'rgba(0,0,0,0.9)',
    shadowBlur: 10,
    stroke: 'rgba(7,16,20,0.8)',
    strokeWidth: 3
  });
  text(ctx, g.messageSub, 640, y + 15, `8px ${MONO_FONT}`, COLORS.gold, {
    align: 'center',
    alpha: alpha * 0.9
  });
}

function drawTopHud(ctx: CanvasRenderingContext2D, g: Game): void {
  text(ctx, 'LEDGER · LIVE', 34, 27, `bold 9px ${MONO_FONT}`, COLORS.gold, { alpha: 0.8 });
  const score = formatNumber(g.score);
  text(ctx, score, 32, 66, `bold 40px ${DISPLAY_FONT}`, COLORS.cream, {
    shadow: 'rgba(255,190,90,0.22)',
    shadowBlur: 14,
    shadowY: 2,
    stroke: 'rgba(3,8,11,0.65)',
    strokeWidth: 4
  });
  const scoreWidth = ctx.measureText(score).width;
  text(ctx, 'PTS', 32 + scoreWidth + 10, 66, `9px ${MONO_FONT}`, COLORS.gold, { alpha: 0.75 });
  text(
    ctx,
    `BEST ${formatNumber(Math.max(g.bestScore, g.score))}`,
    34,
    88,
    `9px ${MONO_FONT}`,
    COLORS.creamDim,
    { alpha: 0.7 }
  );
  rule(ctx, 34, 97, 386, COLORS.brass, 0.35);

  text(ctx, 'WAVE', 640, 25, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    align: 'center',
    alpha: 0.8
  });
  ctx.save();
  ctx.font = `bold 35px ${DISPLAY_FONT}`;
  const waveW = ctx.measureText(`${g.wave}`).width;
  ctx.font = `13px ${MONO_FONT}`;
  const totalW = ctx.measureText(` / ${TOTAL_WAVES}`).width;
  const startX = 640 - (waveW + totalW) / 2;
  text(ctx, `${g.wave}`, startX, 66, `bold 35px ${DISPLAY_FONT}`, COLORS.cream, {
    shadow: 'rgba(0,0,0,0.75)',
    shadowBlur: 6
  });
  text(ctx, ` / ${TOTAL_WAVES}`, startX + waveW + 4, 64, `13px ${MONO_FONT}`, COLORS.creamDim, {
    alpha: 0.8
  });
  ctx.restore();

  const barX = 422;
  const barY = 75;
  const barW = 436;
  for (let i = 0; i < TOTAL_WAVES; i += 1) {
    const x = barX + (i / TOTAL_WAVES) * barW;
    const done = i < g.wave;
    const current = i === g.wave - 1;
    ctx.globalAlpha = done ? (current ? 1 : 0.55) : 0.18;
    ctx.fillStyle = current ? '#fff1b8' : done ? COLORS.gold : '#6a7e78';
    ctx.fillRect(x, barY + (current ? -3 : 0), 1, current ? 9 : 4);
  }
  ctx.globalAlpha = 1;
  text(
    ctx,
    `TIDE ${formatClock(g.runTime)}  ·  ${g.castsLeft} CASTS LEFT  ·  ${g.bossesLanded} LEVIATHANS`,
    640,
    97,
    `8px ${MONO_FONT}`,
    COLORS.creamDim,
    { align: 'center', alpha: 0.72 }
  );

  text(ctx, 'LIVES', 1250, 26, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    align: 'right',
    alpha: 0.8
  });
  for (let i = 0; i < 3; i += 1) {
    lanternIcon(ctx, 1188 + i * 30, 46, i < g.lives, 0.86);
  }
  text(ctx, `${g.codexCount} / ${SPECIES_TOTAL} SPECIES`, 1250, 88, `bold 9px ${MONO_FONT}`, COLORS.cream, {
    align: 'right',
    alpha: 0.8
  });
}

function drawChain(ctx: CanvasRenderingContext2D, g: Game): void {
  text(ctx, 'CHAIN', 38, 652, `bold 9px ${MONO_FONT}`, COLORS.gold, { alpha: 0.8 });
  text(ctx, `x${g.chain}`, 36, 694, `bold 46px ${DISPLAY_FONT}`, COLORS.gold, {
    shadow: 'rgba(255,190,80,0.3)',
    shadowBlur: 12,
    stroke: 'rgba(4,10,12,0.7)',
    strokeWidth: 4
  });
  ctx.save();
  ctx.font = `10px ${MONO_FONT}`;
  const pips = chainPips(g.chain);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(pips, 38, 710);
  ctx.restore();
  text(ctx, 'PERFECT SAVES THE CHAIN', 38, 725, `7px ${MONO_FONT}`, COLORS.creamDim, {
    alpha: 0.6
  });

  roundRect(ctx, 30, 744, 444, 30, 4);
  ctx.fillStyle = 'rgba(3,10,13,0.76)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(185,133,63,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'HOLD SPACE / MOUSE TO REEL', 42, 763, `bold 9px ${MONO_FONT}`, COLORS.cream, {
    alpha: 0.9
  });
  text(ctx, '·  RELEASE AT THE GOLD', 246, 763, `9px ${MONO_FONT}`, COLORS.gold, {
    alpha: 0.9
  });
}

export function drawHud(ctx: CanvasRenderingContext2D, g: Game): void {
  drawTopHud(ctx, g);
  drawCodex(ctx, g);
  if (g.bossActive) drawBossPlate(ctx, g);
  drawChain(ctx, g);
  if (g.phase !== 'gameover' && g.phase !== 'victory') {
    drawRiskLine(ctx, g, 640, 622);
    drawGauge(ctx, g);
    drawMessage(ctx, g);
  }
  if (g.phase === 'hooked') {
    const label = g.catch?.isBoss ? 'LEVIATHAN ON THE LINE' : (g.catch?.name.toUpperCase() ?? '');
    text(ctx, label, 640, 676, `bold 10px ${MONO_FONT}`, COLORS.cream, {
      align: 'center',
      alpha: 0.75
    });
  }
}

export function drawTitle(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  ctx.save();
  const shade = ctx.createLinearGradient(0, 60, 620, 60);
  shade.addColorStop(0, 'rgba(2,7,10,0.84)');
  shade.addColorStop(0.62, 'rgba(2,7,10,0.5)');
  shade.addColorStop(1, 'rgba(2,7,10,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 56, 640, 430);

  text(ctx, 'A NIGHT HAUL ON THE IRON PIER', 54, 122, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    alpha: 0.9
  });
  rule(ctx, 54, 131, 318, COLORS.brass, 0.75);

  text(ctx, 'HARBOUR', 48, 212, `bold 78px ${DISPLAY_FONT}`, COLORS.cream, {
    shadow: 'rgba(0,0,0,0.75)',
    shadowBlur: 18,
    shadowY: 5,
    stroke: 'rgba(4,10,13,0.85)',
    strokeWidth: 6
  });

  const gold = ctx.createLinearGradient(0, 240, 0, 330);
  gold.addColorStop(0, '#fff0b8');
  gold.addColorStop(0.45, '#ffcf6f');
  gold.addColorStop(1, '#d8912e');
  text(ctx, 'REEL', 44, 318, `bold 116px ${DISPLAY_FONT}`, gold, {
    shadow: 'rgba(255,177,60,0.3)',
    shadowBlur: 22,
    shadowY: 4,
    stroke: 'rgba(30,15,5,0.92)',
    strokeWidth: 7
  });

  text(ctx, 'HOLD THE LINE. FIGHT THE DARK. LET GO AT THE GOLD.', 52, 346, `bold 11px ${UI_FONT}`, COLORS.cream, {
    alpha: 0.9
  });
  text(ctx, 'RELEASE x4 PAYS 2,400  ·  SNAP TAKES THE LOT', 52, 365, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    alpha: 0.95
  });

  const scaleY = 394;
  const blocks: Array<{ n: string; label: string; color: string }> = [
    { n: '300', label: 'WAVES', color: COLORS.cream },
    { n: '64', label: 'SPECIES', color: COLORS.teal },
    { n: '15', label: 'LEVIATHANS', color: COLORS.red }
  ];
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (block === undefined) continue;
    const x = 52 + i * 138;
    text(ctx, block.n, x, scaleY + 30, `bold 31px ${DISPLAY_FONT}`, block.color, {
      shadow: 'rgba(0,0,0,0.6)',
      shadowBlur: 6
    });
    ctx.font = `bold 31px ${DISPLAY_FONT}`;
    const nw = ctx.measureText(block.n).width;
    text(ctx, block.label, x + nw + 6, scaleY + 28, `7px ${MONO_FONT}`, COLORS.creamDim, {
      alpha: 0.75
    });
    if (i < blocks.length - 1) {
      ctx.fillStyle = 'rgba(185,133,63,0.3)';
      ctx.fillRect(x + 120, scaleY + 10, 1, 18);
    }
  }

  roundRect(ctx, 48, 448, 268, 29, 3);
  ctx.fillStyle = 'rgba(3,9,12,0.66)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'PRESS SPACE TO REEL', 62, 468, `bold 13px ${MONO_FONT}`, COLORS.gold, {
    shadow: 'rgba(0,0,0,0.8)',
    shadowBlur: 8
  });
  const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 4.2));
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(286, 458);
  ctx.lineTo(298, 463);
  ctx.lineTo(286, 468);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  text(
    ctx,
    'THE LEVIATHAN IS OUT THERE',
    54,
    490,
    `8px ${MONO_FONT}`,
    COLORS.creamDim,
    { alpha: 0.65 }
  );
  ctx.restore();
}

function stat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  value: string,
  label: string,
  color: string = COLORS.cream
): void {
  text(ctx, value, x, y, `bold 27px ${DISPLAY_FONT}`, color, {
    shadow: 'rgba(0,0,0,0.6)',
    shadowBlur: 5
  });
  text(ctx, label, x, y + 15, `7px ${MONO_FONT}`, COLORS.creamDim, {
    alpha: 0.7
  });
}

export function drawGameOver(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 80, 0, 760);
  grad.addColorStop(0, 'rgba(2,6,9,0.42)');
  grad.addColorStop(0.4, 'rgba(2,6,9,0.82)');
  grad.addColorStop(1, 'rgba(2,6,9,0.9)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.restore();

  const x = 286;
  const y = 138;
  const w = 708;
  const h = 524;
  panel(ctx, x, y, w, h, {
    fill: 'rgba(6,14,18,0.97)',
    border: '#a77037',
    glowColor: 'rgba(255,90,79,0.18)',
    alpha: 0.98
  });

  ctx.strokeStyle = 'rgba(185,133,63,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 10.5, y + 10.5, w - 21, h - 21);

  text(ctx, 'GAME OVER', x + w / 2, y + 32, `bold 12px ${MONO_FONT}`, '#ff9d86', {
    align: 'center',
    alpha: 0.95
  });
  text(ctx, 'THE LEDGER CLOSES', x + w / 2, y + 50, `8px ${MONO_FONT}`, COLORS.creamDim, {
    align: 'center',
    alpha: 0.8
  });
  text(ctx, 'THE LINE SNAPPED', x + w / 2, y + 88, `bold 43px ${DISPLAY_FONT}`, '#ffd8c2', {
    align: 'center',
    shadow: 'rgba(255,90,79,0.25)',
    shadowBlur: 14,
    stroke: 'rgba(42,10,10,0.75)',
    strokeWidth: 4
  });
  text(ctx, g.gameOverReason, x + w / 2, y + 110, `9px ${MONO_FONT}`, COLORS.creamDim, {
    align: 'center',
    alpha: 0.85
  });

  rule(ctx, x + 62, y + 126, x + w - 62, COLORS.brass, 0.8);
  text(ctx, 'FINAL LEDGER', x + w / 2, y + 150, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    align: 'center',
    alpha: 0.8
  });
  const score = formatNumber(g.score);
  text(ctx, score, x + w / 2, y + 210, `bold 66px ${DISPLAY_FONT}`, COLORS.gold, {
    align: 'center',
    shadow: 'rgba(255,185,70,0.32)',
    shadowBlur: 22,
    stroke: 'rgba(30,18,5,0.75)',
    strokeWidth: 5
  });
  ctx.font = `bold 66px ${DISPLAY_FONT}`;
  const sw = ctx.measureText(score).width;
  text(ctx, 'PTS', x + w / 2 + sw / 2 + 10, y + 210, `11px ${MONO_FONT}`, COLORS.creamDim, {
    alpha: 0.8
  });

  rule(ctx, x + 62, y + 232, x + w - 62, COLORS.brass, 0.55);

  const col1 = x + 76;
  const col2 = x + 388;
  stat(ctx, col1, y + 279, `${g.wave} / ${TOTAL_WAVES}`, 'WAVES REACHED', COLORS.cream);
  stat(ctx, col2, y + 279, formatNumber(g.catchesBanked), 'CATCHES BANKED', COLORS.cream);
  stat(ctx, col1, y + 337, formatNumber(g.perfects), 'PERFECT RELEASES', COLORS.gold);
  stat(ctx, col2, y + 337, `${g.codexCount} / ${SPECIES_TOTAL}`, 'SPECIES LOGGED', COLORS.teal);
  stat(ctx, col1, y + 395, `x${g.bestChain}`, 'BEST CHAIN', COLORS.gold);
  stat(ctx, col2, y + 395, `${g.bossesLanded} / 15`, 'LEVIATHANS LANDED', '#ffb7a0');

  rule(ctx, x + 62, y + 424, x + w - 62, COLORS.brass, 0.45);
  text(
    ctx,
    `${formatNumber(g.escapes)} ESCAPES  ·  ${g.snaps} SNAPPED LINES  ·  ${formatClock(g.runTime)} ON THE TIDE`,
    x + w / 2,
    y + 448,
    `8px ${MONO_FONT}`,
    COLORS.creamDim,
    { align: 'center', alpha: 0.75 }
  );
  text(
    ctx,
    'EVERY POINT BELOW IS A LINE IN THE LEDGER',
    x + w / 2,
    y + 466,
    `7px ${MONO_FONT}`,
    COLORS.creamDim,
    { align: 'center', alpha: 0.5 }
  );

  ctx.globalAlpha = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(g.time * 3.1));
  text(ctx, 'PRESS SPACE TO CAST AGAIN', x + w / 2, y + 502, `bold 12px ${MONO_FONT}`, COLORS.gold, {
    align: 'center',
    shadow: 'rgba(0,0,0,0.7)',
    shadowBlur: 8
  });
  ctx.globalAlpha = 1;
}

export function drawVictory(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  ctx.fillStyle = 'rgba(2,7,10,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.restore();
  const x = 286;
  const y = 138;
  const w = 708;
  const h = 524;
  panel(ctx, x, y, w, h, {
    fill: 'rgba(6,16,18,0.97)',
    border: COLORS.gold,
    glowColor: 'rgba(101,224,207,0.25)',
    alpha: 0.98
  });
  text(ctx, 'ALL 300 WAVES CLEARED', x + w / 2, y + 44, `bold 9px ${MONO_FONT}`, COLORS.teal, {
    align: 'center'
  });
  text(ctx, 'HARBOUR MASTER', x + w / 2, y + 100, `bold 48px ${DISPLAY_FONT}`, COLORS.gold, {
    align: 'center',
    shadow: 'rgba(255,190,80,0.3)',
    shadowBlur: 18
  });
  rule(ctx, x + 62, y + 126, x + w - 62, COLORS.brass, 0.8);
  text(ctx, 'FINAL LEDGER', x + w / 2, y + 152, `bold 9px ${MONO_FONT}`, COLORS.gold, {
    align: 'center'
  });
  text(ctx, formatNumber(g.score), x + w / 2, y + 218, `bold 64px ${DISPLAY_FONT}`, COLORS.cream, {
    align: 'center',
    shadow: 'rgba(255,200,90,0.3)',
    shadowBlur: 20
  });
  const col1 = x + 76;
  const col2 = x + 388;
  stat(ctx, col1, y + 288, `${g.catchesBanked}`, 'CATCHES BANKED', COLORS.cream);
  stat(ctx, col2, y + 288, `${g.perfects}`, 'PERFECT RELEASES', COLORS.gold);
  stat(ctx, col1, y + 346, `${g.codexCount} / ${SPECIES_TOTAL}`, 'SPECIES LOGGED', COLORS.teal);
  stat(ctx, col2, y + 346, `x${g.bestChain}`, 'BEST CHAIN', COLORS.gold);
  stat(ctx, col1, y + 404, `${g.bossesLanded} / 15`, 'LEVIATHANS LANDED', '#ffb7a0');
  stat(ctx, col2, y + 404, formatClock(g.runTime), 'ON THE TIDE', COLORS.cream);
  text(ctx, 'PRESS SPACE TO CAST AGAIN', x + w / 2, y + 496, `bold 12px ${MONO_FONT}`, COLORS.gold, {
    align: 'center'
  });
}

export function drawHudFrame(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(185,133,63,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12.5, 12.5, 1255, 775);
  ctx.strokeStyle = 'rgba(255,226,168,0.08)';
  ctx.strokeRect(16.5, 16.5, 1247, 767);
  ctx.restore();
}

export function drawDanger(ctx: CanvasRenderingContext2D, g: Game): void {
  if (g.tension < 0.9 || g.phase !== 'hooked') return;
  const intensity = (g.tension - 0.9) / 0.1;
  ctx.save();
  const grad = ctx.createRadialGradient(640, 400, 280, 640, 400, 760);
  grad.addColorStop(0, 'rgba(255,50,40,0)');
  grad.addColorStop(1, `rgba(255,50,40,${0.25 * intensity})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  if (g.tension > 0.96) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(g.time * 30);
    ctx.fillStyle = COLORS.red;
    ctx.fillRect(0, 0, 1280, 3);
    ctx.fillRect(0, 797, 1280, 3);
  }
  ctx.restore();
}

export function drawFlash(ctx: CanvasRenderingContext2D, g: Game): void {
  if (g.flash <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(g.flash, 0, 1) * 0.32;
  ctx.fillStyle = g.flashColor;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.restore();
}

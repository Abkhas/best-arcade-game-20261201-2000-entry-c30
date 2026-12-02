import {
  BOSS_EVERY,
  CASTS_PER_WAVE,
  COLORS,
  MAX_CHAIN,
  SNAP_AT,
  SPECIES_TOTAL,
  START_LIVES,
  TOTAL_WAVES
} from './config.ts';
import { bossHit, bossIsOpen, bossRush, createBoss, tickBoss, type Boss } from './boss.ts';
import {
  clampTension,
  Ledger,
  nextChain,
  releaseKind,
  riskOf,
  snapPenalty,
  tensionStep,
  type ReleaseKind
} from './economy.ts';
import { makeRng } from './rng.ts';
import { pickSpecies, SPECIES, type Species } from './species.ts';

export type Phase = 'attract' | 'casting' | 'hooked' | 'resolving' | 'waveclear' | 'gameover' | 'victory';

export interface Catch {
  name: string;
  species: Species | null;
  value: number;
  weight: number;
  fight: number;
  wobble: number;
  isBoss: boolean;
}

export type ParticleKind = 'spray' | 'ember' | 'glint' | 'scale' | 'foam';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: ParticleKind;
  color: string;
  gravity: number;
}

export interface Game {
  mode: 'attract' | 'run';
  phase: Phase;
  wave: number;
  castsLeft: number;
  lives: number;
  score: number;
  ledger: Ledger;
  chain: number;
  bestChain: number;
  catchesBanked: number;
  perfects: number;
  escapes: number;
  snaps: number;
  codex: number[];
  codexCount: number;
  bossesLanded: number;
  bestScore: number;
  tension: number;
  held: boolean;
  catch: Catch | null;
  boss: Boss | null;
  bossActive: boolean;
  timer: number;
  time: number;
  runTime: number;
  message: string;
  messageSub: string;
  messageT: number;
  flash: number;
  flashColor: string;
  shake: number;
  particles: Particle[];
  seed: number;
  rng: () => number;
  gameOverReason: string;
  lastRelease: ReleaseKind | null;
  lastBank: number;
  waveBonus: number;
  wavePerfects: number;
  catchSerial: number;
}

export function createGame(seed: number): Game {
  const g: Game = {
    mode: 'run',
    phase: 'casting',
    wave: 1,
    castsLeft: CASTS_PER_WAVE,
    lives: START_LIVES,
    score: 0,
    ledger: new Ledger(),
    chain: 1,
    bestChain: 1,
    catchesBanked: 0,
    perfects: 0,
    escapes: 0,
    snaps: 0,
    codex: new Array<number>(SPECIES_TOTAL).fill(0),
    codexCount: 0,
    bossesLanded: 0,
    bestScore: 0,
    tension: 0.08,
    held: false,
    catch: null,
    boss: null,
    bossActive: false,
    timer: 1.35,
    time: 0,
    runTime: 0,
    message: 'THE LINE IS IN THE WATER',
    messageSub: 'HOLD TO REEL — RELEASE IN THE GOLD',
    messageT: 2,
    flash: 0,
    flashColor: COLORS.gold,
    shake: 0,
    particles: [],
    seed,
    rng: makeRng(seed),
    gameOverReason: '',
    lastRelease: null,
    lastBank: 0,
    waveBonus: 0,
    wavePerfects: 0,
    catchSerial: 0
  };
  beginWave(g, 1);
  return g;
}

export function beginWave(g: Game, wave: number): void {
  g.wave = wave;
  g.castsLeft = CASTS_PER_WAVE;
  g.wavePerfects = 0;
  g.tension = 0.08;
  g.catch = null;
  g.phase = 'casting';
  g.timer = 1.1;
  g.bossActive = wave % BOSS_EVERY === 0;
  g.boss = g.bossActive ? createBoss() : null;
  g.message = g.bossActive ? 'BOSS TIDE' : `WAVE ${wave} OF ${TOTAL_WAVES}`;
  g.messageSub = g.bossActive
    ? 'THE LEVIATHAN RISES — KEEP THE LINE ALIVE'
    : wave === 1
      ? 'HOLD TO REEL — RELEASE IN THE GOLD'
      : 'THE DARK IS FULL OF MONEY';
  g.messageT = 2.2;
}

function makeBossCatch(g: Game): Catch {
  return {
    name: 'THE LEVIATHAN',
    species: null,
    value: 25000 + g.wave * 250,
    weight: 9000 + g.wave * 10,
    fight: 1.55,
    wobble: 0.9,
    isBoss: true
  };
}

function makeCatch(g: Game): Catch {
  if (g.bossActive) return makeBossCatch(g);
  const species = pickSpecies(g.rng, g.wave);
  const scale = 1 + g.wave * 0.055;
  const roll = 0.9 + g.rng() * 0.2;
  const value = Math.max(80, Math.round((species.value * scale * roll) / 10) * 10);
  return {
    name: species.name,
    species,
    value,
    weight: Math.max(12, Math.round(value / 7)),
    fight: species.fight,
    wobble: g.rng() * Math.PI * 2,
    isBoss: false
  };
}

export function hookCatch(g: Game): void {
  g.catchSerial += 1;
  g.catch = makeCatch(g);
  g.tension = 0.1;
  g.phase = 'hooked';
  g.timer = 0;
  g.message = g.catch.isBoss ? 'THE LEVIATHAN HAS THE HOOK' : `HOOKED — ${g.catch.name.toUpperCase()}`;
  g.messageSub = g.catch.isBoss
    ? 'WAIT FOR THE GOLD — THEN LET GO'
    : `${g.catch.weight} LB OF TROUBLE ON A 40 LB LINE`;
  g.messageT = 1.4;
  burst(g, 760, 545, 10, 'spray', 90);
}

function registerCatch(g: Game, species: Species): void {
  if (g.codex[species.id] === 0) g.codexCount += 1;
  g.codex[species.id] = (g.codex[species.id] ?? 0) + 1;
}

function addLedger(g: Game, label: string, amount: number): void {
  g.ledger.add(label, amount, g.wave);
  g.score = g.ledger.total;
}

export function resolveRelease(g: Game): void {
  const kind = releaseKind(g.tension);
  g.lastRelease = kind;
  if (kind === 'snap' || g.catch === null) {
    snapLine(g);
    return;
  }

  const caught = g.catch;
  const risk = riskOf(caught.value, g.chain);

  if (caught.isBoss) {
    if (kind === 'perfect' && g.boss !== null && bossIsOpen(g.boss)) {
      if (bossHit(g.boss)) {
        addLedger(g, 'LEVIATHAN HIT', risk);
        g.lastBank = risk;
        g.perfects += 1;
        g.chain = nextChain(g.chain, 'perfect');
        g.bestChain = Math.max(g.bestChain, g.chain);
        g.wavePerfects += 1;
        g.flash = 0.85;
        g.flashColor = COLORS.gold;
        g.shake = 0.8;
        burst(g, 845, 455, 34, 'spray', 300);
        burst(g, 905, 430, 20, 'scale', 220);
        if (g.boss.hp <= 0) {
          const bonus = 18000 + g.wave * 320;
          addLedger(g, 'LEVIATHAN LANDED', bonus);
          g.bossesLanded += 1;
          g.waveBonus = bonus;
          g.phase = 'waveclear';
          g.timer = 3;
          g.message = 'THE LEVIATHAN IS LANDED';
          g.messageSub = `+${bonus} — THE WHOLE HARBOUR SAW IT`;
          g.messageT = 3;
        } else {
          g.phase = 'resolving';
          g.timer = 0.9;
          g.message = `HIT — LEVIATHAN ${g.boss.hp} OF ${g.boss.maxHp} LEFT`;
          g.messageSub = 'STAY ON IT — IT IS ANGRY NOW';
          g.messageT = 1.6;
        }
      }
    } else {
      g.chain = 1;
      g.phase = 'resolving';
      g.timer = 0.85;
      g.lastBank = 0;
      g.message = kind === 'perfect' ? 'IT SHOOK THE HOOK' : 'TOO SOON — IT SOUNDS';
      g.messageSub = 'THE GOLD OPENS WHEN IT LUNGES';
      g.messageT = 1.4;
    }
    return;
  }

  if (kind === 'perfect') {
    const amount = risk;
    addLedger(g, `PERFECT ${caught.name}`, amount);
    g.lastBank = amount;
    g.perfects += 1;
    g.catchesBanked += 1;
    g.chain = nextChain(g.chain, 'perfect');
    g.bestChain = Math.max(g.bestChain, g.chain);
    g.wavePerfects += 1;
    if (caught.species) registerCatch(g, caught.species);
    g.flash = 0.8;
    g.flashColor = COLORS.gold;
    g.shake = 0.45;
    burst(g, 800, 520, 26, 'glint', 230);
    g.message = `PERFECT — ${caught.name.toUpperCase()}`;
    g.messageSub = `+${amount} BANKED — CHAIN x${g.chain}`;
    g.messageT = 1.6;
  } else if (kind === 'good') {
    const amount = caught.value;
    addLedger(g, `LANDED ${caught.name}`, amount);
    g.lastBank = amount;
    g.catchesBanked += 1;
    g.chain = 1;
    if (caught.species) registerCatch(g, caught.species);
    g.flash = 0.25;
    g.flashColor = COLORS.teal;
    burst(g, 800, 525, 16, 'spray', 150);
    g.message = `LANDED — ${caught.name.toUpperCase()}`;
    g.messageSub = `+${amount} — CHAIN RESET TO x1`;
    g.messageT = 1.4;
  } else {
    g.chain = 1;
    g.escapes += 1;
    g.phase = 'resolving';
    g.timer = 0.8;
    g.lastBank = 0;
    burst(g, 795, 540, 12, 'foam', 130);
    g.message = 'IT SLIPPED THE HOOK';
    g.messageSub = 'TOO SLACK — NO SCORE, NO CHAIN';
    g.messageT = 1.5;
    return;
  }

  g.phase = 'resolving';
  g.timer = 0.95;
}

export function snapLine(g: Game): void {
  g.snaps += 1;
  g.lives = Math.max(0, g.lives - 1);
  g.chain = 1;
  g.tension = SNAP_AT + 0.05;
  g.shake = 1.2;
  g.flash = 1;
  g.flashColor = COLORS.red;
  const penalty = snapPenalty(g.score, g.wave);
  if (penalty > 0) addLedger(g, 'SNAP TAX', -penalty);
  g.lastBank = 0;
  burst(g, 790, 520, 38, 'scale', 340);
  burst(g, 790, 540, 24, 'spray', 260);
  g.message = 'THE LINE SNAPPED';
  g.messageSub = penalty > 0 ? `-${penalty} LEDGER — THE DARK KEEPS THE CATCH` : 'THE DARK KEEPS THE CATCH';
  g.messageT = 2;
  g.catch = null;
  g.lastRelease = 'snap';
  if (g.lives <= 0) {
    g.phase = 'gameover';
    g.timer = 0;
    g.bestScore = Math.max(g.bestScore, g.score);
    g.gameOverReason = `THE LINE SNAPPED AT WAVE ${g.wave}`;
    g.message = 'THE HARBOUR KEEPS ITS OWN';
    g.messageSub = 'PRESS SPACE TO CAST AGAIN';
    g.messageT = 99;
  } else {
    g.phase = 'resolving';
    g.timer = 1.5;
    if (g.boss !== null) {
      g.boss.state = 'CIRCLE';
      g.boss.timer = 1.2;
    }
  }
}

function finishResolve(g: Game): void {
  g.catch = null;
  if (g.bossActive) {
    if (g.phase === 'waveclear') return;
    g.phase = 'casting';
    g.timer = 0.75;
    g.message = 'CAST AGAIN';
    g.messageSub = 'THE LEVIATHAN IS STILL CIRCLING';
    g.messageT = 1.1;
    return;
  }
  g.castsLeft -= 1;
  if (g.castsLeft <= 0) {
    completeWave(g);
  } else {
    g.phase = 'casting';
    g.timer = 0.62;
    g.message = 'CAST THE LINE';
    g.messageSub = `${g.castsLeft} CASTS LEFT IN THIS WAVE`;
    g.messageT = 0.9;
  }
}

function completeWave(g: Game): void {
  const bonus = 400 + g.wave * 35 + g.wavePerfects * 150;
  addLedger(g, 'WAVE CLEARED', bonus);
  g.waveBonus = bonus;
  g.phase = 'waveclear';
  g.timer = 2.1;
  g.message = `WAVE ${g.wave} CLEARED`;
  g.messageSub = `+${bonus} — ${g.wavePerfects} PERFECT RELEASES`;
  g.messageT = 2.1;
  g.flash = 0.3;
  g.flashColor = COLORS.teal;
}

function nextWave(g: Game): void {
  if (g.wave >= TOTAL_WAVES) {
    g.phase = 'victory';
    g.bestScore = Math.max(g.bestScore, g.score);
    g.message = 'THE HARBOUR IS YOURS';
    g.messageSub = 'ALL 300 WAVES CLEARED';
    g.messageT = 99;
    return;
  }
  beginWave(g, g.wave + 1);
}

function updateEffects(g: Game, dt: number): void {
  g.messageT = Math.max(0, g.messageT - dt);
  g.flash = Math.max(0, g.flash - dt * 2.1);
  g.shake = Math.max(0, g.shake - dt * 2.4);
  const next: Particle[] = [];
  for (const p of g.particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.vx *= 0.992;
    next.push(p);
  }
  g.particles = next;
}

export function burst(
  g: Game,
  x: number,
  y: number,
  count: number,
  kind: ParticleKind,
  speed: number
): void {
  for (let i = 0; i < count; i += 1) {
    const angle = g.rng() * Math.PI * 2;
    const power = speed * (0.3 + g.rng() * 0.8);
    const life = 0.5 + g.rng() * 1.1;
    const color =
      kind === 'glint'
        ? COLORS.gold
        : kind === 'ember'
          ? COLORS.goldDeep
          : kind === 'scale'
            ? g.catch?.species?.fin ?? COLORS.teal
            : kind === 'foam'
              ? COLORS.foam
              : COLORS.teal;
    g.particles.push({
      x: x + (g.rng() - 0.5) * 36,
      y: y + (g.rng() - 0.5) * 24,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power - speed * 0.25,
      life,
      maxLife: life,
      size: 1.5 + g.rng() * 4.2,
      kind,
      color,
      gravity: kind === 'ember' ? -30 : 420
    });
  }
  if (g.particles.length > 420) g.particles.splice(0, g.particles.length - 420);
}

export function updateGame(g: Game, dt: number, held: boolean): void {
  g.time += dt;
  if (g.mode === 'attract') {
    updateEffects(g, dt);
    return;
  }
  if (g.phase === 'gameover' || g.phase === 'victory') {
    updateEffects(g, dt);
    return;
  }

  g.runTime += dt;
  const wasHeld = g.held;
  g.held = held;
  updateEffects(g, dt);

  if (g.phase === 'casting') {
    g.tension = Math.max(0.02, g.tension - dt * 0.8);
    if (g.boss !== null) {
      const events = tickBoss(g.boss, dt);
      for (const ev of events) {
        if (ev === 'lunge') {
          burst(g, 930, 420, 18, 'spray', 220);
          g.message = 'IT LUNGES';
          g.messageSub = 'EASE OFF — DO NOT LET IT SNAP';
          g.messageT = 0.9;
        }
      }
    }
    g.timer -= dt;
    if (g.timer <= 0) hookCatch(g);
    return;
  }

  if (g.phase === 'hooked' && g.catch !== null) {
    if (g.boss !== null) {
      const events = tickBoss(g.boss, dt);
      for (const ev of events) {
        if (ev === 'lunge') {
          g.tension = clampTension(g.tension + 0.07);
          g.shake = Math.max(g.shake, 0.5);
          burst(g, 920, 430, 22, 'spray', 240);
          g.message = 'IT LUNGES';
          g.messageSub = 'HOLD YOUR NERVE — GOLD COMES NEXT';
          g.messageT = 1;
        } else if (ev === 'vulnerable') {
          g.message = 'GOLD OPEN';
          g.messageSub = 'RELEASE — NOW';
          g.messageT = 1.2;
        }
      }
    }

    const struggle =
      0.3 +
      0.28 * Math.sin(g.time * 4.6 + g.catch.wobble) +
      0.16 * Math.sin(g.time * 9.1 + g.catch.wobble * 0.5);
    const rush = g.boss === null ? 0 : bossRush(g.boss) * 0.18;
    g.tension = clampTension(
      tensionStep(g.tension, held, g.catch.fight, dt, Math.max(0, struggle) + rush)
    );

    if (g.rng() < dt * 3.2) {
      burst(g, 790 + (g.rng() - 0.5) * 40, 525, 1, 'glint', 60);
    }

    if (g.tension >= SNAP_AT) {
      snapLine(g);
      return;
    }

    if (wasHeld && !held) {
      resolveRelease(g);
    }
    return;
  }

  if (g.phase === 'resolving') {
    g.timer -= dt;
    g.tension = Math.max(0, g.tension - dt * 0.7);
    if (g.timer <= 0) finishResolve(g);
    return;
  }

  if (g.phase === 'waveclear') {
    g.timer -= dt;
    g.tension = Math.max(0, g.tension - dt * 1.4);
    if (g.timer <= 0) nextWave(g);
  }
}

/** Attract mode: the harbour keeps fishing whether or not anyone is watching. */
export function updateAttract(g: Game, dt: number): void {
  g.time += dt;
  g.runTime += dt;
  g.tension = 0.76 + Math.sin(g.time * 0.8) * 0.1;
  g.shake = Math.max(0, 0.12 + Math.sin(g.time * 3.1) * 0.06);
  if (g.rng() < dt * 5) burst(g, 790, 525, 1, 'glint', 55);
  if (g.rng() < dt * 1.6) burst(g, 920, 430, 1, 'spray', 80);
  updateEffects(g, dt);
}

export function catchRisk(g: Game): number {
  if (g.catch === null) return 0;
  return riskOf(g.catch.value, g.chain);
}

export function chainPips(chain: number): string {
  const filled = Math.min(MAX_CHAIN, Math.max(0, chain));
  return '●'.repeat(filled) + '○'.repeat(MAX_CHAIN - filled);
}

export function codexRows(g: Game, limit: number): Array<{ name: string; count: number; id: number }> {
  const rows: Array<{ name: string; count: number; id: number }> = [];
  for (let i = 0; i < g.codex.length; i += 1) {
    const count = g.codex[i] ?? 0;
    if (count > 0) rows.push({ name: SPECIES[i]?.name ?? 'UNKNOWN', count, id: i });
  }
  rows.sort((a, b) => b.count - a.count || a.id - b.id);
  return rows.slice(0, limit);
}

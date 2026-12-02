import { createBoss } from './boss.ts';
import { Ledger } from './economy.ts';
import { speciesById } from './species.ts';
import { burst, createGame, updateGame, type Game } from './state.ts';

export type ShotId = 'cover' | 'fight' | 'boss' | 'gameover';
export const SHOT_IDS: readonly ShotId[] = ['cover', 'fight', 'boss', 'gameover'];

function seedLedger(g: Game, total: number): void {
  g.ledger = new Ledger();
  g.ledger.add('NIGHT HAUL', total, g.wave);
  g.score = total;
}

function seedCodex(g: Game, count: number): void {
  for (let i = 0; i < count; i += 1) {
    g.codex[i] = 2 + ((i * 11 + 7) % 37);
  }
  g.codexCount = count;
}

function seedParticles(g: Game, frames: number): void {
  burst(g, 905, 430, 26, 'spray', 260);
  burst(g, 790, 530, 22, 'glint', 170);
  burst(g, 780, 545, 14, 'foam', 130);
  const mode = g.mode;
  g.mode = 'attract';
  for (let i = 0; i < frames; i += 1) updateGame(g, 1 / 60, false);
  g.mode = mode;
  g.messageT = 99;
}

function base(seed: number): Game {
  const g = createGame(seed);
  g.mode = 'run';
  g.bestScore = 3912440;
  g.bestChain = 7;
  g.catchesBanked = 864;
  g.perfects = 291;
  g.escapes = 61;
  g.snaps = 2;
  g.bossesLanded = 6;
  g.runTime = 227;
  g.time = 41.25;
  return g;
}

export function buildShot(id: ShotId): Game {
  if (id === 'cover') {
    const g = base(20261203);
    g.mode = 'attract';
    g.phase = 'hooked';
    g.wave = 137;
    g.castsLeft = 4;
    g.lives = 3;
    g.chain = 4;
    g.tension = 0.868;
    g.held = true;
    g.catch = {
      name: 'Gutter Pike',
      species: speciesById(3),
      value: 600,
      weight: 480,
      fight: 1.2,
      wobble: 1.1,
      isBoss: false
    };
    seedLedger(g, 1284560);
    seedCodex(g, 41);
    g.message = 'GOLD BAND — LET GO';
    g.messageSub = 'x4 PAYS 2,400 — x5 PAYS 3,000';
    g.messageT = 99;
    seedParticles(g, 22);
    return g;
  }

  if (id === 'fight') {
    const g = base(20261204);
    g.phase = 'hooked';
    g.wave = 137;
    g.castsLeft = 3;
    g.lives = 3;
    g.chain = 4;
    g.tension = 0.874;
    g.held = true;
    g.catch = {
      name: 'Gutter Pike',
      species: speciesById(3),
      value: 600,
      weight: 480,
      fight: 1.2,
      wobble: 1.1,
      isBoss: false
    };
    seedLedger(g, 1284560);
    seedCodex(g, 41);
    g.message = 'RELEASE — NOW';
    g.messageSub = '4 OF 6 CASTS LEFT ON THIS WAVE';
    g.messageT = 99;
    seedParticles(g, 30);
    return g;
  }

  if (id === 'boss') {
    const g = base(20261205);
    g.phase = 'hooked';
    g.wave = 140;
    g.castsLeft = 4;
    g.lives = 2;
    g.chain = 7;
    g.tension = 0.861;
    g.held = true;
    g.bossActive = true;
    g.boss = createBoss(3);
    g.boss.state = 'VULNERABLE';
    g.boss.timer = 1.65;
    g.boss.hp = 2;
    g.boss.hits = 1;
    g.boss.cycles = 5;
    g.boss.age = 11.4;
    g.catch = {
      name: 'THE LEVIATHAN',
      species: null,
      value: 60000,
      weight: 10400,
      fight: 1.55,
      wobble: 0.9,
      isBoss: true
    };
    seedLedger(g, 2418900);
    seedCodex(g, 45);
    g.message = 'GOLD OPEN — RELEASE';
    g.messageSub = 'THE LEVIATHAN IS EXPOSED';
    g.messageT = 99;
    seedParticles(g, 26);
    return g;
  }

  const g = base(20261206);
  g.phase = 'gameover';
  g.wave = 188;
  g.castsLeft = 2;
  g.lives = 0;
  g.chain = 1;
  g.tension = 0;
  g.held = false;
  g.catch = null;
  g.boss = null;
  g.bossActive = false;
  g.catchesBanked = 1248;
  g.perfects = 412;
  g.escapes = 88;
  g.snaps = 3;
  g.codexCount = 52;
  g.chain = 1;
  g.bestChain = 9;
  g.bossesLanded = 9;
  g.runTime = 583;
  g.time = 97.5;
  seedLedger(g, 3912440);
  seedCodex(g, 52);
  g.gameOverReason = 'THE LINE SNAPPED AT WAVE 188';
  g.message = 'THE HARBOUR KEEPS ITS OWN';
  g.messageSub = 'PRESS SPACE TO CAST AGAIN';
  g.messageT = 99;
  burst(g, 790, 535, 18, 'scale', 180);
  burst(g, 150, 600, 12, 'ember', 45);
  for (let i = 0; i < 20; i += 1) updateGame(g, 1 / 60, false);
  g.messageT = 99;
  return g;
}

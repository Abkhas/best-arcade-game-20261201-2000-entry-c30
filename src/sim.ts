import { createBoss, bossHit, tickBoss } from './game/boss.ts';
import { BOSS_EVERY, GOLD_END, GOLD_START, SNAP_AT, SPECIES_TOTAL, TOTAL_WAVES } from './game/config.ts';
import { Ledger, releaseKind, riskOf, snapPenalty, tensionStep } from './game/economy.ts';
import { SPECIES } from './game/species.ts';
import { createGame, hookCatch, updateGame, type Game } from './game/state.ts';

let passed = 0;
function check(name: string, condition: boolean, detail = ''): void {
  if (!condition) {
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok ${passed} ${name}`);
}

function finite(g: Game): boolean {
  const values = [
    g.score,
    g.tension,
    g.wave,
    g.lives,
    g.chain,
    g.time,
    g.runTime,
    g.ledger.total,
    g.catch?.value ?? 0,
    g.boss?.hp ?? 0
  ];
  return values.every((value) => Number.isFinite(value));
}

// 1. Ledger: every point is an auditable line, and the total is their sum.
const ledger = new Ledger();
ledger.add('LANDED Gutter Pike', 600, 1);
ledger.add('PERFECT Gutter Pike', 2400, 1);
ledger.add('SNAP TAX', -310, 1);
ledger.add('WAVE CLEARED', 435, 1);
const lineSum = ledger.entries.reduce((sum, entry) => sum + entry.amount, 0);
check('ledger total equals the sum of its lines', ledger.total === lineSum && ledger.total === 3125);
check('ledger rounds every line to whole points', ledger.entries.every((entry) => Number.isInteger(entry.amount)));

// 2. Reel economy: holding loads the line, slack unloads it, and the release bands are exact.
const loaded = tensionStep(0.5, true, 1.2, 1 / 60);
const slack = tensionStep(0.5, false, 1.2, 1 / 60);
check('holding the line raises tension', loaded > 0.5, `${loaded}`);
check('letting it go slack lowers tension', slack < 0.5, `${slack}`);
check(
  'release bands: gold 0.80-0.94, good above 0.45, snap at 1.00',
  releaseKind(0.7999) === 'good' &&
    releaseKind(GOLD_START) === 'perfect' &&
    releaseKind(GOLD_END) === 'perfect' &&
    releaseKind(0.9401) === 'good' &&
    releaseKind(0.44) === 'escape' &&
    releaseKind(SNAP_AT) === 'snap'
);
check('risk is catch value times the live chain', riskOf(600, 4) === 2400 && riskOf(60000, 7) === 420000);
check('snap tax is capped by the ledger and the wave', snapPenalty(1284560, 137) === 1670 && snapPenalty(400, 1) === 310);

// 3. A perfect release banks the risk, moves the ledger, and extends the chain.
const pike: Game = createGame(7);
pike.chain = 4;
pike.tension = 0.86;
hookCatch(pike);
pike.tension = 0.86;
pike.catch!.value = 600;
pike.catch!.fight = 1.2;
const before = pike.score;
updateGame(pike, 1 / 60, true);
updateGame(pike, 1 / 60, false);
check('perfect release resolves and banks chain x value', pike.phase === 'resolving' && pike.score - before === 2400);
check('perfect release increments the chain and the perfect count', pike.chain === 5 && pike.perfects === 1);
check('banked score is exactly the ledger total', pike.score === pike.ledger.total);

// 4. A snap takes a life, resets the chain, and charges the ledger.
const snapped: Game = createGame(9);
snapped.chain = 5;
snapped.tension = 0.995;
hookCatch(snapped);
snapped.tension = 1.01;
snapped.ledger.add('NIGHT HAUL', 5000, 1);
snapped.score = snapped.ledger.total;
const beforeSnap = snapped.score;
updateGame(snapped, 1 / 60, true);
check('snap at tension 1.00 costs one of three lives', snapped.lives === 2 && snapped.snaps === 1);
check('snap resets the chain to x1', snapped.chain === 1);
check('snap tax lands in the ledger', snapped.score === beforeSnap - snapPenalty(beforeSnap, snapped.wave));
check('snap clears the hooked catch', snapped.catch === null && snapped.phase === 'resolving');

// 5. Boss state machine: EMERGE -> CIRCLE -> STRIKE -> VULNERABLE -> hit -> STRUCK -> DEFEATED.
const boss = createBoss(3);
const states: string[] = [boss.state];
const events: string[] = [];
for (let i = 0; i < 4; i += 1) {
  boss.timer = 0;
  events.push(...tickBoss(boss, 1 / 60));
  states.push(boss.state);
}
check(
  'boss cycles rise, circle, strike, expose',
  states.join('>') === 'EMERGE>CIRCLE>STRIKE>VULNERABLE>CIRCLE',
  states.join('>')
);
check('boss emits lunge then vulnerable', events.includes('lunge') && events.includes('vulnerable'));
boss.state = 'VULNERABLE';
boss.timer = 2;
const hitState: string = bossHit(boss) ? boss.state : 'MISSED';
check('boss only takes a hit while vulnerable', hitState === 'STRUCK' && boss.hp === 2);
boss.timer = 0;
tickBoss(boss, 1 / 60);
const circledState: string = boss.state;
check('struck boss returns to circling', circledState === 'CIRCLE');
boss.state = 'VULNERABLE';
boss.hp = 1;
bossHit(boss);
boss.timer = 0;
const finalEvents = tickBoss(boss, 1 / 60);
const finalState: string = boss.state;
check('last hit defeats the Leviathan', finalState === 'DEFEATED' && finalEvents.includes('defeated'));

// 6. The roster is exactly 64 countable species with unique names.
check('codex is exactly 64 species with unique names', SPECIES.length === SPECIES_TOTAL && new Set(SPECIES.map((s) => s.name)).size === SPECIES_TOTAL);
check('the run is 300 waves with a boss every 20', TOTAL_WAVES === 300 && Math.floor(TOTAL_WAVES / BOSS_EVERY) === 15);

// 7. 600 deterministic frames of live play stay finite and keep score === ledger.total.
const run: Game = createGame(20261203);
let frames = 0;
let sawBank = false;
for (let i = 0; i < 600; i += 1) {
  const target = 0.9;
  const hold = run.phase === 'hooked' ? run.tension < target : true;
  const scoreBefore = run.score;
  updateGame(run, 1 / 60, hold);
  frames += 1;
  if (run.score > scoreBefore) sawBank = true;
  if (!finite(run) || run.score !== run.ledger.total) {
    console.error(`FAIL frame ${i}: non-finite or score/ledger drift`, {
      score: run.score,
      total: run.ledger.total,
      tension: run.tension
    });
    process.exit(1);
  }
  if (run.wave < 1 || run.wave > TOTAL_WAVES || run.lives < 0 || run.chain < 1) {
    console.error(`FAIL frame ${i}: out-of-range state`, { wave: run.wave, lives: run.lives, chain: run.chain });
    process.exit(1);
  }
}
check('600 frames run finite with score === ledger.total', frames === 600 && finite(run));
check('the 600-frame bot actually banks catches', sawBank && run.ledger.entries.some((entry) => entry.amount > 0) && run.catchesBanked + run.perfects > 0);

console.log(`\nSIM PASS — ${passed} assertions, 600 frames, ${run.ledger.entries.length} ledger lines, score ${run.score}`);

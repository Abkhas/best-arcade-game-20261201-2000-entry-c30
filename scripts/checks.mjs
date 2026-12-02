import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DOSSIER_SHA = '763a13c41a147e1cba94750523000c9a19c062aee8934f4c519e070bc3153b2b';
const results = [];
let current = '';

function ok(condition, detail) {
  if (!condition) throw new Error(detail);
}

async function check(name, fn) {
  current = name;
  try {
    const detail = await fn();
    results.push(true);
    console.log(`PASS ${results.length}/8 ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (error) {
    results.push(false);
    console.log(`FAIL ${results.length}/8 ${name} — ${error.message}`);
  }
}

async function load(relative) {
  return import(pathToFileURL(join(ROOT, relative)).href);
}

const config = await load('src/game/config.ts');
const economy = await load('src/game/economy.ts');
const boss = await load('src/game/boss.ts');
const species = await load('src/game/species.ts');
const shots = await load('src/game/shots.ts');
const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));

const REQUIRED_FILES = [
  'main.ts',
  'src/index.html',
  'src/sim.ts',
  'src/browser/main.ts',
  'src/game/config.ts',
  'src/game/rng.ts',
  'src/game/species.ts',
  'src/game/economy.ts',
  'src/game/boss.ts',
  'src/game/state.ts',
  'src/game/shots.ts',
  'src/game/render/draw.ts',
  'src/game/render/scene.ts',
  'src/game/render/creature.ts',
  'src/game/render/hud.ts',
  'src/game/render/fx.ts',
  'src/game/render/frame.ts',
  'dist/index.html',
  'game/index.html',
  'screenshots/shot-cover.jpg',
  'screenshots/shot-fight.jpg',
  'screenshots/shot-boss.jpg',
  'screenshots/shot-gameover.jpg'
];

await check('split source and built game exist', () => {
  const missing = REQUIRED_FILES.filter((file) => !existsSync(join(ROOT, file)));
  ok(missing.length === 0, `missing ${missing.join(', ')}`);
  return `${REQUIRED_FILES.length} files`;
});

await check('wave, codex, life and reel constants agree', () => {
  ok(config.CANVAS_W === 1280 && config.CANVAS_H === 800, 'canvas must be 1280x800');
  ok(config.TOTAL_WAVES === 300, 'wave count');
  ok(config.SPECIES_TOTAL === 64, 'species count');
  ok(config.START_LIVES === 3, 'lives');
  ok(config.CASTS_PER_WAVE === 6, 'casts');
  ok(config.BOSS_EVERY === 20, 'boss cadence');
  ok(config.TOTAL_WAVES / config.BOSS_EVERY === 15, 'Leviathan count');
  ok(config.MAX_CHAIN === 9, 'chain cap');
  return `300 waves / 64 species / 15 Leviathans`;
});

await check('the 64-entry codex is complete and unique', () => {
  ok(species.SPECIES.length === 64, `found ${species.SPECIES.length}`);
  const names = new Set();
  for (let i = 0; i < species.SPECIES.length; i += 1) {
    const entry = species.SPECIES[i];
    ok(entry.id === i, `id ${entry.id} at index ${i}`);
    ok(entry.name.length > 0 && !names.has(entry.name), `duplicate or blank name ${entry.name}`);
    ok(Number.isFinite(entry.value) && entry.value > 0, `bad value for ${entry.name}`);
    ok(Number.isFinite(entry.fight) && entry.fight > 0, `bad fight for ${entry.name}`);
    names.add(entry.name);
  }
  ok(names.size === 64, `unique names ${names.size}`);
  return `${names.size} unique species`;
});

await check('reel arithmetic is exact and monotone', () => {
  ok(economy.releaseKind(0.44) === 'escape', 'below good must escape');
  ok(economy.releaseKind(0.45) === 'good', 'good band start');
  ok(economy.releaseKind(0.79) === 'good', 'above good but below gold');
  ok(economy.releaseKind(0.8) === 'perfect', 'gold start must pay');
  ok(economy.releaseKind(0.94) === 'perfect', 'gold end must pay');
  ok(economy.releaseKind(0.9401) === 'good', 'above gold must be good');
  ok(economy.releaseKind(1) === 'snap', 'snap at 1.0');
  ok(economy.riskOf(600, 4) === 2400, 'cover arithmetic');
  ok(economy.riskOf(60000, 7) === 420000, 'boss arithmetic');
  ok(economy.riskOf(810, 9) === 7290, 'chain cap arithmetic');
  ok(economy.nextChain(4, 'perfect') === 5, 'perfect grows chain');
  ok(economy.nextChain(9, 'perfect') === 9, 'chain cap');
  ok(economy.nextChain(7, 'good') === 1, 'non-perfect resets chain');
  ok(economy.snapPenalty(1_000_000, 188) === 2180, 'snap tax');
  ok(economy.snapPenalty(100, 188) === 100, 'snap cannot tax past zero');
  const raised = economy.tensionStep(0.5, true, 1, 1 / 60);
  const rested = economy.tensionStep(0.5, false, 1, 1 / 60);
  ok(raised > 0.5 && rested < 0.5, 'hold raises, release eases');
  return 'gold 0.80–0.94, snap 1.00';
});

await check('Leviathan follows one legal state machine', () => {
  const legal = {
    EMERGE: ['CIRCLE'],
    CIRCLE: ['STRIKE'],
    STRIKE: ['VULNERABLE'],
    VULNERABLE: ['CIRCLE'],
    STRUCK: ['CIRCLE', 'DEFEATED'],
    DEFEATED: []
  };
  const natural = boss.createBoss(3);
  const naturalStates = [natural.state];
  const naturalEvents = [];
  for (let i = 0; i < 42; i += 1) {
    naturalEvents.push(...boss.tickBoss(natural, 0.2));
    if (naturalStates[naturalStates.length - 1] !== natural.state) naturalStates.push(natural.state);
  }
  ok(
    naturalStates.slice(0, 6).join('>') === 'EMERGE>CIRCLE>STRIKE>VULNERABLE>CIRCLE>STRIKE',
    naturalStates.join('>')
  );
  ok(naturalEvents.includes('lunge') && naturalEvents.includes('vulnerable') && naturalEvents.includes('settle'), 'natural events');
  ok(!boss.bossIsOpen(null) && boss.bossRush(null) === 0, 'null boss');

  const b = boss.createBoss(3);
  const seen = [b.state];
  const events = [];
  let guard = 0;
  while (b.state !== 'DEFEATED' && guard < 400) {
    guard += 1;
    const before = b.state;
    if (before === 'VULNERABLE') {
      ok(boss.bossIsOpen(b), 'open state must accept a hit');
      ok(boss.bossHit(b), 'vulnerable hit');
      ok(!boss.bossHit(b), 'second hit in STRUCK must fail');
      if (seen[seen.length - 1] !== b.state) seen.push(b.state);
    }
    if (before === 'CIRCLE' || before === 'STRIKE') ok(!boss.bossHit(b), `hit in ${before}`);
    events.push(...boss.tickBoss(b, 0.2));
    if (b.state !== seen[seen.length - 1]) {
      ok(legal[before].includes(b.state), `illegal ${before} -> ${b.state}`);
      seen.push(b.state);
    }
  }
  ok(b.state === 'DEFEATED', `boss stuck in ${b.state}`);
  ok(b.hp === 0, `hp ${b.hp}`);
  ok(events.includes('defeated'), 'no defeat event');
  return 'EMERGE > CIRCLE > STRIKE > VULNERABLE > STRUCK > DEFEATED';
});

await check('every shot keeps score equal to its ledger', () => {
  const built = shots.SHOT_IDS.map((id) => shots.buildShot(id));
  for (const game of built) {
    const sum = game.ledger.entries.reduce((total, entry) => total + entry.amount, 0);
    ok(game.score === sum, `${game.phase} score ${game.score} != ledger ${sum}`);
    for (const entry of game.ledger.entries) ok(Number.isInteger(entry.amount), 'fractional ledger line');
  }
  const cover = shots.buildShot('cover');
  ok(cover.catch !== null && economy.riskOf(cover.catch.value, cover.chain) === 2400, 'cover risk');
  const bossShot = shots.buildShot('boss');
  ok(bossShot.boss?.state === 'VULNERABLE' && bossShot.boss.hp === 2, 'boss frame must be open');
  ok(economy.riskOf(bossShot.catch?.value ?? 0, bossShot.chain) === 420000, 'boss risk');
  ok(shots.buildShot('gameover').phase === 'gameover', 'game over frame');
  return '4 shots, ledger exact';
});

await check('artifact harness reproduces the four live-canvas shots', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'harbour-check-'));
  try {
    const output = join(temp, 'output');
    const run = spawnSync(process.execPath, [join(ROOT, 'main.ts')], {
      cwd: ROOT,
      encoding: 'utf8',
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: output }
    });
    ok(run.status === 0, `main.ts exited ${run.status}: ${run.stderr}`);
    const dossierRaw = await readFile(join(output, 'dossier.json'));
    const dossier = JSON.parse(dossierRaw.toString('utf8'));
    ok(createHash('sha256').update(dossierRaw).digest('hex') === DOSSIER_SHA, 'dossier sha256');
    ok(dossier.game === 'HARBOUR REEL' && dossier.verb === 'REEL', 'identity');
    ok(dossier.waves === 300 && dossier.species === 64, 'scale');
    ok(dossier.canvas[0] === 1280 && dossier.canvas[1] === 800, 'canvas');
    ok(Array.isArray(dossier.shots) && dossier.shots.length === 4, 'shot count');
    ok(dossier.shots.map((shot) => shot.id).join(',') === shots.SHOT_IDS.join(','), 'shot order');
    ok(dossier.images.includes('live Chromium canvas'), 'must name the live canvas source');
    ok(existsSync(join(output, 'game/index.html')), 'output has no game/index.html');
    for (const shot of dossier.shots) {
      const path = join(output, 'screenshots', shot.file);
      const bytes = await readFile(path);
      const source = await readFile(join(ROOT, 'screenshots', shot.file));
      ok(bytes.equals(source), `${shot.id} copy differs from committed shot`);
      ok(shot.width === 1280 && shot.height === 800, `${shot.id} size`);
      ok(bytes.length <= 256 * 1024, `${shot.id} exceeds 256 KiB`);
      ok(shot.bytes === bytes.length, `${shot.id} byte count`);
      const hash = createHash('sha256').update(bytes).digest('hex');
      ok(hash === shot.sha256, `${shot.id} sha256`);
    }
    return `${dossierRaw.length} byte dossier, 4 hashes verified`;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

await check('bundle is standalone and free of runtime packages', async () => {
  ok(pkg.dependencies === undefined || Object.keys(pkg.dependencies).length === 0, 'runtime dependencies');
  const html = await readFile(join(ROOT, 'game/index.html'), 'utf8');
  ok(html.length > 50_000, `bundle too small: ${html.length}`);
  ok(/<canvas\b/.test(html), 'no canvas');
  ok(!/<script[^>]+\bsrc=/i.test(html), 'external script tag');
  ok(!/https?:\/\//.test(html), 'remote URL in bundle');
  ok(html.includes('HARBOUR') && html.includes('LEVIATHAN'), 'bundle identity');
  const mainSource = await readFile(join(ROOT, 'main.ts'), 'utf8');
  ok(!/\bspawn(Sync)?\b|remote-debugging|puppeteer|playwright|\bCDP\b/.test(mainSource), 'main.ts launches a browser');
  return `${html.length} bytes, no remote code, Node-only harness`;
});

const failed = results.filter((result) => !result).length;
if (failed > 0) {
  console.error(`${8 - failed}/8 PASS`);
  process.exit(1);
}
console.log('8/8 PASS');

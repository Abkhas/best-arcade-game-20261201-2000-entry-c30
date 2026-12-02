import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NODE = process.execPath;
const IS_WIN = process.platform === 'win32';
const SHOTS = ['cover', 'fight', 'boss', 'gameover'];
const DOSSIER_SHA = '763a13c41a147e1cba94750523000c9a19c062aee8934f4c519e070bc3153b2b';

function announce(label, command) {
  console.log(`\n── ${label} ──`);
  console.log(`$ ${command}`);
}

function runNpm(label, script) {
  const command = `npm run ${script}`;
  announce(label, command);
  const result = IS_WIN
    ? spawnSync(command, { cwd: ROOT, encoding: 'utf8', shell: true })
    : spawnSync('npm', ['run', script], { cwd: ROOT, encoding: 'utf8' });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${label} exited ${result.status}`);
  return result.stdout ?? '';
}

function runHarness(label, outputDir) {
  const relative = outputDir.startsWith(ROOT) ? outputDir.slice(ROOT.length + 1) : outputDir;
  announce(label, `MAKEFUN_OUTPUT_DIR=${relative} ${NODE} main.ts`);
  const result = spawnSync(NODE, ['main.ts'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outputDir }
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${label} exited ${result.status}`);
  return result.stdout ?? '';
}

async function sha256(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

async function unixMode(path) {
  if (IS_WIN) {
    const result = spawnSync('stat', ['-c', '%a', path], { encoding: 'utf8' });
    if (result.status === 0) return result.stdout.trim();
  }
  return ((await stat(path)).mode & 0o777).toString(8).padStart(3, '0');
}

function must(condition, message) {
  if (!condition) throw new Error(message);
}

async function readArtifacts(dir) {
  const dossierRaw = await readFile(join(dir, 'dossier.json'));
  const dossier = JSON.parse(dossierRaw.toString('utf8'));
  must(dossier.canvas[0] === 1280 && dossier.canvas[1] === 800, 'canvas');
  must(dossier.shots.length === 4, 'four shots');
  const images = new Map();
  for (let i = 0; i < SHOTS.length; i += 1) {
    const shot = dossier.shots[i];
    must(shot !== undefined && shot.id === SHOTS[i], `shot ${SHOTS[i]} missing`);
    must(shot.file === `shot-${SHOTS[i]}.jpg`, `shot ${SHOTS[i]} file name`);
    const path = join(dir, 'screenshots', shot.file);
    const bytes = await readFile(path);
    must(bytes.length <= 256 * 1024, `${shot.file} over 256 KiB`);
    must(shot.bytes === bytes.length, `${shot.file} byte count`);
    must(shot.width === 1280 && shot.height === 800, `${shot.file} dimensions`);
    must((await sha256(path)) === shot.sha256, `${shot.file} sha256`);
    images.set(shot.file, bytes);
  }
  return { dossierRaw, dossier, images };
}

async function verifyArtifacts(label, dir) {
  must(existsSync(join(dir, 'game/index.html')), `${label}: output has no game/index.html`);
  const artifact = await readArtifacts(dir);
  const dossierSha = await sha256(join(dir, 'dossier.json'));
  must(dossierSha === DOSSIER_SHA, `${label}: dossier SHA-256 is ${dossierSha}`);
  must((await unixMode(join(dir, 'dossier.json'))) === '644', `${label}: dossier mode is not 0644`);
  for (const id of SHOTS) {
    must(
      (await unixMode(join(dir, 'screenshots', `shot-${id}.jpg`))) === '644',
      `${label}: shot-${id}.jpg mode is not 0644`
    );
  }
  const files = await readdir(join(dir, 'screenshots'));
  must(
    files.filter((file) => file.endsWith('.jpg')).sort().join(',') === SHOTS.map((id) => `shot-${id}.jpg`).sort().join(','),
    `${label}: screenshots directory does not contain exactly four shots`
  );
  return artifact;
}

async function main() {
  console.log(`HARBOUR REEL verification\nroot ${ROOT}\nnode ${process.version}`);

  runNpm('build', 'build');
  runNpm('typecheck', 'tsc');
  runNpm('headless simulation', 'sim');

  const checksOut = runNpm('eight-check gate', 'checks');
  must(checksOut.includes('8/8 PASS'), 'checks did not print 8/8 PASS');
  const playtestOut = runNpm('real-browser playtest', 'playtest');
  must(playtestOut.includes('9/9 PASS'), 'playtest did not print 9/9 PASS');

  const distBytes = await readFile(join(ROOT, 'dist/index.html'));
  const gameBytes = await readFile(join(ROOT, 'game/index.html'));
  must(distBytes.equals(gameBytes), 'game/index.html is not the current dist/index.html');
  console.log('\nPASS game/index.html matches the rebuilt dist/index.html');

  const outDir = join(ROOT, 'out');
  const sourceShots = new Map();
  for (const id of SHOTS) {
    sourceShots.set(`shot-${id}.jpg`, await readFile(join(ROOT, 'screenshots', `shot-${id}.jpg`)));
  }

  await rm(outDir, { recursive: true, force: true });
  runHarness('artifact harness — run 1', outDir);
  const first = await verifyArtifacts('run 1', outDir);
  for (const [file, source] of sourceShots) {
    must(first.images.get(file).equals(source), `run 1: ${file} differs from committed screenshot`);
  }
  const firstDossier = first.dossierRaw;
  const firstSha = await sha256(join(outDir, 'dossier.json'));

  await rm(outDir, { recursive: true, force: true });
  runHarness('artifact harness — run 2', outDir);
  const second = await verifyArtifacts('run 2', outDir);
  const secondSha = await sha256(join(outDir, 'dossier.json'));

  must(firstDossier.equals(second.dossierRaw), 'dossier is not byte-identical across runs');
  must(firstSha === secondSha, 'dossier SHA-256 differs across runs');
  for (const [file, source] of sourceShots) {
    must(second.images.get(file).equals(source), `run 2: ${file} differs from committed screenshot`);
    must(second.images.get(file).equals(first.images.get(file)), `${file} differs across runs`);
  }
  console.log(`\nPASS deterministic dossier ${firstSha}`);
  console.log('PASS all four committed screenshots copied byte-identically across runs');
  console.log('PASS output layout: game/index.html, screenshots/ (4 shots), dossier.json');
  console.log('PASS dossier and shot modes 0644');

  const scratch = await mkdtemp(join(tmpdir(), 'harbour-grader-'));
  const cloneDir = join(scratch, 'repo');
  try {
    announce('grader copy test — clone', `git clone ${ROOT} ${cloneDir}`);
    const clone = spawnSync('git', ['clone', '--quiet', '--no-hardlinks', ROOT, cloneDir], {
      encoding: 'utf8'
    });
    if (clone.stderr) process.stderr.write(clone.stderr);
    must(clone.status === 0, 'git clone failed');
    must(existsSync(join(cloneDir, 'main.ts')), 'clone has no main.ts');
    must(existsSync(join(cloneDir, 'game/index.html')), 'clone has no game/index.html');
    for (const id of SHOTS) {
      must(existsSync(join(cloneDir, 'screenshots', `shot-${id}.jpg`)), `clone has no shot-${id}.jpg`);
    }

    await rm(join(cloneDir, 'out'), { recursive: true, force: true });
    const graderOut = join(cloneDir, 'out');
    announce(
      'grader copy test — run from cwd=/',
      `MAKEFUN_OUTPUT_DIR=${graderOut} ${NODE} ${join(cloneDir, 'main.ts')}`
    );
    const grader = spawnSync(NODE, [join(cloneDir, 'main.ts')], {
      cwd: '/',
      encoding: 'utf8',
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: graderOut }
    });
    if (grader.stdout) process.stdout.write(grader.stdout);
    if (grader.stderr) process.stderr.write(grader.stderr);
    must(grader.status === 0, `grader copy exited ${grader.status}`);
    const graderArtifact = await verifyArtifacts('grader copy', graderOut);
    const graderSha = await sha256(join(graderOut, 'dossier.json'));
    must(graderSha === firstSha, 'grader copy dossier SHA-256 differs');
    for (const [file, source] of sourceShots) {
      must(graderArtifact.images.get(file).equals(source), `grader copy: ${file} differs`);
    }
    must(
      (await readFile(join(graderOut, 'game/index.html'))).equals(gameBytes),
      'grader copy: game/index.html differs'
    );
    console.log('PASS grader clone ran from cwd=/ with exit 0, no browser');
    console.log(`PASS grader dossier SHA-256 ${graderSha}`);
  } finally {
    await rm(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  console.log('\nVERIFY PASS — build, types, sim, 8/8 checks, 9/9 playtest, deterministic Node-only artifact, grader copy');
}

main().catch((error) => {
  console.error(`\nVERIFY FAIL — ${error.message}`);
  process.exit(1);
});

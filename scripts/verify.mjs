import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NODE = process.execPath;
const IS_WIN = process.platform === 'win32';
const SHOTS = ['cover', 'fight', 'boss', 'gameover'];

function announce(label, command) {
  console.log(`\n── ${label} ──`);
  console.log(`$ ${command}`);
}

function runNode(label, args, options = {}) {
  announce(label, `${NODE} ${args.join(' ')}`);
  const result = spawnSync(NODE, args, {
    cwd: ROOT,
    encoding: 'utf8',
    ...options
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${label} exited ${result.status}`);
  return result.stdout ?? '';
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

function runCapture(label, outputDir) {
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

async function verifyArtifacts(label, dir) {
  const dossierRaw = await readFile(join(dir, 'dossier.json'));
  const dossier = JSON.parse(dossierRaw.toString('utf8'));
  must(dossier.canvas[0] === 1280 && dossier.canvas[1] === 800, `${label}: canvas`);
  must(dossier.shots.length === 4, `${label}: four shots`);
  for (let i = 0; i < SHOTS.length; i += 1) {
    const shot = dossier.shots[i];
    must(shot !== undefined && shot.id === SHOTS[i], `${label}: shot ${SHOTS[i]} missing`);
    const path = join(dir, shot.file);
    const bytes = await readFile(path);
    must(bytes.length <= 256 * 1024, `${label}: ${shot.file} over 256 KiB`);
    must(shot.bytes === bytes.length, `${label}: ${shot.file} byte count`);
    must(shot.width === 1280 && shot.height === 800, `${label}: ${shot.file} dimensions`);
    must((await sha256(path)) === shot.sha256, `${label}: ${shot.file} sha256`);
  }
  must((await unixMode(join(dir, 'dossier.json'))) === '644', `${label}: dossier mode is not 0644`);
  return { dossierRaw, dossier };
}

async function main() {
  console.log(`HARBOUR REEL verification\nroot ${ROOT}\nnode ${process.version}`);

  runNpm('build', 'build');
  runNpm('typecheck', 'tsc');
  runNpm('headless simulation', 'sim');

  const checksOut = runNpm('eight-check gate', 'checks');
  must(checksOut.includes('8/8 PASS'), 'checks did not print 8/8 PASS');

  const outDir = join(ROOT, 'out');
  const doubleDir = join(ROOT, 'out-double');
  await rm(outDir, { recursive: true, force: true });
  await rm(doubleDir, { recursive: true, force: true });

  runCapture('live canvas capture — primary', outDir);
  runCapture('live canvas capture — repeat', doubleDir);

  const first = await verifyArtifacts('primary', outDir);
  const second = await verifyArtifacts('repeat', doubleDir);
  const firstSha = await sha256(join(outDir, 'dossier.json'));
  const secondSha = await sha256(join(doubleDir, 'dossier.json'));
  must(first.dossierRaw.equals(second.dossierRaw), 'dossier is not byte-identical across runs');
  must(firstSha === secondSha, 'dossier SHA-256 differs across runs');
  for (const id of SHOTS) {
    const a = await readFile(join(outDir, `shot-${id}.jpg`));
    const b = await readFile(join(doubleDir, `shot-${id}.jpg`));
    must(a.equals(b), `shot-${id}.jpg differs across runs`);
  }
  console.log(`\nPASS deterministic dossier ${firstSha}`);
  console.log('PASS all four screenshot bytes and hashes match across runs');
  console.log('PASS dossier mode 0644');
  await rm(doubleDir, { recursive: true, force: true });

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
    must(existsSync(join(cloneDir, 'dist/index.html')), 'clone has no built dist/index.html');

    await rm(join(cloneDir, 'out'), { recursive: true, force: true });
    announce('grader copy test — run from cwd=/', `MAKEFUN_OUTPUT_DIR=${join(cloneDir, 'out')} ${NODE} ${join(cloneDir, 'main.ts')}`);
    await rm(join(cloneDir, 'out'), { recursive: true, force: true });
    const grader = spawnSync(NODE, [join(cloneDir, 'main.ts')], {
      cwd: '/',
      encoding: 'utf8',
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: join(cloneDir, 'out') }
    });
    if (grader.stdout) process.stdout.write(grader.stdout);
    if (grader.stderr) process.stderr.write(grader.stderr);
    must(grader.status === 0, `grader copy exited ${grader.status}`);
    await verifyArtifacts('grader copy', join(cloneDir, 'out'));
    const graderSha = await sha256(join(cloneDir, 'out/dossier.json'));
    must(graderSha === firstSha, 'grader copy dossier SHA-256 differs');
    for (const id of SHOTS) {
      const a = await readFile(join(outDir, `shot-${id}.jpg`));
      const b = await readFile(join(cloneDir, 'out', `shot-${id}.jpg`));
      must(a.equals(b), `grader copy shot-${id}.jpg differs`);
    }
    console.log(`\nPASS grader clone ran from cwd=/ with exit 0`);
    console.log(`PASS grader dossier SHA-256 ${graderSha}`);
  } finally {
    await rm(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  console.log('\nVERIFY PASS — build, types, sim, 8/8 checks, deterministic dossier, grader copy');
}

main().catch((error) => {
  console.error(`\nVERIFY FAIL — ${error.message}`);
  process.exit(1);
});

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SHOTS = ['cover', 'fight', 'boss', 'gameover'] as const;
type ShotId = (typeof SHOTS)[number];
const WIDTH = 1280;
const HEIGHT = 800;
const LIMIT = 256 * 1024;

function jpegSize(buffer: Buffer): { width: number; height: number } {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) throw new Error('not a JPEG');
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1] ?? 0;
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error('no JPEG frame header');
}

async function copyChecked(source: string, target: string): Promise<void> {
  if (!existsSync(source)) throw new Error(`missing committed artifact: ${source}`);
  await copyFile(source, target);
}

async function capture(): Promise<void> {
  const outputDir = (() => {
    const configured = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
    return isAbsolute(configured) ? configured : resolve(ROOT, configured);
  })();
  await mkdir(outputDir, { recursive: true });

  const gameSource = join(ROOT, 'game/index.html');
  const gameDir = join(outputDir, 'game');
  await mkdir(gameDir, { recursive: true });
  await copyChecked(gameSource, join(gameDir, 'index.html'));

  const screenshotsDir = join(outputDir, 'screenshots');
  await mkdir(screenshotsDir, { recursive: true });

  const shots: Array<{ id: ShotId; file: string; width: number; height: number; bytes: number; sha256: string }> = [];
  for (const id of SHOTS) {
    const file = `shot-${id}.jpg`;
    const source = join(ROOT, 'screenshots', file);
    const buffer = await readFile(source);
    const size = jpegSize(buffer);
    if (size.width !== WIDTH || size.height !== HEIGHT) {
      throw new Error(`${file} is ${size.width}x${size.height}, expected ${WIDTH}x${HEIGHT}`);
    }
    if (buffer.length > LIMIT) {
      throw new Error(`${file} is ${buffer.length} bytes, over the ${LIMIT} byte limit`);
    }
    const target = join(screenshotsDir, file);
    await copyChecked(source, target);
    await chmod(target, 0o644);
    shots.push({
      id,
      file,
      width: size.width,
      height: size.height,
      bytes: buffer.length,
      sha256: createHash('sha256').update(buffer).digest('hex')
    });
    console.log(`copied ${id} ${size.width}x${size.height} ${buffer.length} bytes`);
  }

  const dossier = {
    game: 'HARBOUR REEL',
    version: '1.0.0',
    release: '2026-12-02',
    bounty: 'best-arcade-game-20261201-2000',
    slot: 'v31',
    verb: 'REEL',
    payoff: 'REEL x4 — 2,400 AT RISK',
    boss: 'THE LEVIATHAN',
    waves: 300,
    species: 64,
    lives: 3,
    castsPerWave: 6,
    bossEveryWaves: 20,
    goldBand: [0.8, 0.94],
    snapAt: 1,
    scoring: 'catch value × live chain; every point is a ledger line',
    canvas: [WIDTH, HEIGHT],
    images: 'live Chromium canvas toDataURL(image/jpeg, 0.92)',
    deterministic: true,
    shots
  };
  const dossierPath = join(outputDir, 'dossier.json');
  await writeFile(dossierPath, `${JSON.stringify(dossier, null, 2)}\n`);
  await chmod(dossierPath, 0o644);
  const digest = createHash('sha256').update(await readFile(dossierPath)).digest('hex');
  console.log(`dossier ${dossierPath} sha256 ${digest}`);
}

await capture();

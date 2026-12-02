import { spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = dirname(import.meta.filename);
const SHOTS = ['cover', 'fight', 'boss', 'gameover'] as const;
type ShotId = (typeof SHOTS)[number];
const WIDTH = 1280;
const HEIGHT = 800;
const LIMIT = 256 * 1024;

function chromePath(): string {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter((entry): entry is string => typeof entry === 'string');
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('no Chrome/Edge executable found; set CHROME_PATH');
}

async function waitFor<T>(fn: () => Promise<T | null> | T | null, timeoutMs: number, label: string): Promise<T> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const value = await fn();
      if (value !== null) return value;
    } catch {
      // The debugging port is not up yet.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 120));
  }
  throw new Error(`timed out waiting for ${label}`);
}

async function startBrowser(profile: string, url: string): Promise<{ child: ChildProcess; ws: string }> {
  const child = spawn(
    chromePath(),
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1280,800',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--allow-file-access-from-files',
      url
    ],
    { stdio: 'ignore', windowsHide: true }
  );

  const portFile = join(profile, 'DevToolsActivePort');
  const port = await waitFor(async () => {
    if (!existsSync(portFile)) return null;
    const content = await readFile(portFile, 'utf8');
    const value = Number(content.split(/\r?\n/)[0]);
    return Number.isInteger(value) && value > 0 ? value : null;
  }, 20000, 'DevToolsActivePort');

  const target = await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    const pages = (await response.json()) as Array<{ type: string; url: string; webSocketDebuggerUrl?: string }>;
    return pages.find((page) => page.type === 'page' && page.webSocketDebuggerUrl !== undefined) ?? null;
  }, 20000, 'page target');

  if (target.webSocketDebuggerUrl === undefined) throw new Error('page target has no websocket URL');
  return { child, ws: target.webSocketDebuggerUrl };
}

class Cdp {
  private socket: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();

  constructor(url: string) {
    this.socket = new WebSocket(url);
  }

  async open(): Promise<void> {
    await new Promise<void>((resolveOpen, rejectOpen) => {
      const timer = setTimeout(() => rejectOpen(new Error('CDP socket timeout')), 10000);
      this.socket.addEventListener('open', () => {
        clearTimeout(timer);
        resolveOpen();
      });
      this.socket.addEventListener('error', () => {
        clearTimeout(timer);
        rejectOpen(new Error('CDP socket error'));
      });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data)) as {
        id?: number;
        result?: unknown;
        error?: { message: string };
      };
      if (message.id === undefined) return;
      const slot = this.pending.get(message.id);
      if (slot === undefined) return;
      this.pending.delete(message.id);
      if (message.error !== undefined) slot.reject(new Error(message.error.message));
      else slot.resolve(message.result);
    });
  }

  send<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = this.nextId;
    this.nextId += 1;
    return new Promise<T>((resolveSend, rejectSend) => {
      this.pending.set(id, { resolve: (value) => resolveSend(value as T), reject: rejectSend });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  close(): void {
    this.socket.close();
  }
}

async function evaluate<T>(cdp: Cdp, expression: string): Promise<T> {
  const result = await cdp.send<{
    result?: { value?: T; description?: string };
    exceptionDetails?: { text: string; exception?: { description?: string } };
  }>('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails !== undefined) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  }
  return result.result?.value as T;
}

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

async function capture(): Promise<void> {
  const outputDir = (() => {
    const configured = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
    return isAbsolute(configured) ? configured : resolve(ROOT, configured);
  })();
  await mkdir(outputDir, { recursive: true });

  const profile = await mkdtemp(join(tmpdir(), 'harbour-reel-'));
  const url = pathToFileURL(join(ROOT, 'dist/index.html')).href;
  const { child, ws } = await startBrowser(profile, url);
  const cdp = new Cdp(ws);
  const shots: Array<{ id: ShotId; file: string; width: number; height: number; bytes: number; sha256: string }> = [];

  try {
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await waitFor(
      async () => ((await evaluate<boolean>(cdp, 'window.__HARBOUR_READY === true')) ? true : null),
      30000,
      'HARBOUR READY'
    );
    await waitFor(
      async () => {
        const ready = await evaluate<boolean>(
          cdp,
          'document.fonts.status === "loaded" && typeof window.__SHOT === "function"'
        );
        return ready ? true : null;
      },
      20000,
      'fonts and shot hook'
    );

    for (const id of SHOTS) {
      const base64 = await evaluate<string>(cdp, `window.__SHOT(${JSON.stringify(id)})`);
      if (typeof base64 !== 'string' || base64.length < 4000) {
        throw new Error(`empty capture for ${id}`);
      }
      const buffer = Buffer.from(base64, 'base64');
      const size = jpegSize(buffer);
      if (size.width !== WIDTH || size.height !== HEIGHT) {
        throw new Error(`${id} is ${size.width}x${size.height}, expected ${WIDTH}x${HEIGHT}`);
      }
      if (buffer.length > LIMIT) {
        throw new Error(`${id} is ${buffer.length} bytes, over the ${LIMIT} byte limit`);
      }
      const file = `shot-${id}.jpg`;
      const path = join(outputDir, file);
      await writeFile(path, buffer);
      await chmod(path, 0o644);
      shots.push({
        id,
        file,
        width: size.width,
        height: size.height,
        bytes: buffer.length,
        sha256: createHash('sha256').update(buffer).digest('hex')
      });
      console.log(`captured ${id} ${size.width}x${size.height} ${buffer.length} bytes`);
    }
  } finally {
    try {
      await cdp.send('Browser.close');
    } catch {
      // Browser.close can close the socket before it replies.
    }
    cdp.close();
    await new Promise((resolveWait) => setTimeout(resolveWait, 350));
    if (child.exitCode === null) child.kill();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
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

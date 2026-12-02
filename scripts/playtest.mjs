import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const failures = [];

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`PASS ${label}`);
  } else {
    failures.push(label);
    console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter((entry) => typeof entry === 'string');
  for (const candidate of candidates) if (existsSync(candidate)) return candidate;
  throw new Error('no Chrome/Edge executable found; set CHROME_PATH');
}

const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

async function waitFor(fn, timeoutMs, label) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const value = await fn();
      if (value !== null) return value;
    } catch {
      // The page or debugging port is not up yet.
    }
    await sleep(40);
  }
  throw new Error(`timed out waiting for ${label}`);
}

async function startBrowser(profile) {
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
      pathToFileURL(join(ROOT, 'game/index.html')).href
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
    const pages = await response.json();
    return pages.find((page) => page.type === 'page' && page.webSocketDebuggerUrl) ?? null;
  }, 20000, 'page target');
  return { child, ws: target.webSocketDebuggerUrl };
}

class Cdp {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
  }

  async open() {
    await new Promise((resolveOpen, rejectOpen) => {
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
      const message = JSON.parse(String(event.data));
      if (message.id === undefined) {
        if (message.method === 'Runtime.exceptionThrown') {
          const text =
            message.params?.exceptionDetails?.exception?.description ??
            message.params?.exceptionDetails?.text ??
            'runtime exception';
          this.events.push(text);
        }
        return;
      }
      const slot = this.pending.get(message.id);
      if (slot === undefined) return;
      this.pending.delete(message.id);
      if (message.error !== undefined) slot.reject(new Error(message.error.message));
      else slot.resolve(message.result);
    });
  }

  send(method, params = {}) {
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolveSend, rejectSend) => {
      this.pending.set(id, { resolve: resolveSend, reject: rejectSend });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.socket.close();
  }
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (result.exceptionDetails !== undefined) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  }
  return result.result?.value;
}

const keys = {
  down: { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 },
  up: { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 }
};

async function main() {
  const profile = await mkdtemp(join(tmpdir(), 'harbour-playtest-'));
  const { child, ws } = await startBrowser(profile);
  const cdp = new Cdp(ws);
  try {
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await waitFor(
      async () => ((await evaluate(cdp, 'window.__HARBOUR_READY === true')) ? true : null),
      20000,
      'HARBOUR READY'
    );
    const state = () => evaluate(cdp, 'window.__HARBOUR_STATE()');
    const key = (type) => cdp.send('Input.dispatchKeyEvent', type);

    // Restart from the attract screen with a real Space press.
    await key(keys.down);
    await key(keys.up);
    const run = await waitFor(async () => {
      const s = await state();
      return s.mode === 'run' ? s : null;
    }, 2000, 'run start');
    check('Space starts a run at wave 1 with 3 lives', run.wave === 1 && run.lives === 3 && run.score === 0);

    await waitFor(async () => {
      const s = await state();
      return s.phase === 'hooked' ? s : null;
    }, 5000, 'first hook');

    const beforePull = await state();
    await key(keys.down);
    await sleep(360);
    const pulling = await state();
    check(
      'Holding Space raises tension',
      pulling.held === true && pulling.tension > beforePull.tension + 0.08,
      `${beforePull.tension.toFixed(3)} -> ${pulling.tension.toFixed(3)}`
    );

    let releasedAt = null;
    const releaseDeadline = Date.now() + 6000;
    while (Date.now() < releaseDeadline) {
      const s = await state();
      if (s.tension >= 0.82) {
        releasedAt = s.tension;
        await key(keys.up);
        break;
      }
      if (s.phase !== 'hooked') break;
      await sleep(12);
    }
    check('Release lands inside the gold band', releasedAt !== null && releasedAt <= 0.96, `${releasedAt}`);
    await sleep(240);
    const banked = await state();
    check(
      'Gold release banks score and extends the chain',
      banked.lastRelease === 'perfect' &&
        banked.lastBank > 0 &&
        banked.score > 0 &&
        banked.chain === 2 &&
        banked.perfects === 1,
      `release=${banked.lastRelease} bank=${banked.lastBank} chain=${banked.chain}`
    );

    await waitFor(async () => {
      const s = await state();
      return s.phase === 'hooked' ? s : null;
    }, 6000, 'second hook');
    const beforeSnap = await state();
    await key(keys.down);
    await waitFor(async () => {
      const s = await state();
      return s.snaps > 0 ? s : null;
    }, 5000, 'snap');
    await key(keys.up);
    const snapped = await state();
    check(
      'Overholding snaps the line and costs a life',
      snapped.snaps === 1 &&
        snapped.lives === beforeSnap.lives - 1 &&
        snapped.lastRelease === 'snap' &&
        snapped.score < beforeSnap.score,
      `lives ${beforeSnap.lives} -> ${snapped.lives}, score ${beforeSnap.score} -> ${snapped.score}`
    );

    // Build the live boss frame, then hit it with a real gold release.
    await evaluate(cdp, 'window.__SHOT("boss")');
    await sleep(60);
    await key(keys.down);
    await sleep(55);
    await key(keys.up);
    const hit = await waitFor(async () => {
      const s = await state();
      return s.lastRelease === 'perfect' || s.phase === 'resolving' ? s : null;
    }, 2000, 'leviathan hit');
    check(
      'A gold release while the Leviathan is open lands a boss hit',
      hit.bossHp === 1 && hit.bossState !== 'VULNERABLE' && hit.score > 2418900,
      `hp=${hit.bossHp} state=${hit.bossState} score=${hit.score}`
    );

    await sleep(900);
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 640,
      y: 400,
      button: 'left',
      clickCount: 1
    });
    await sleep(90);
    const pointerHeld = await state();
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 640,
      y: 400,
      button: 'left',
      clickCount: 1
    });
    await sleep(90);
    const pointerReleased = await state();
    check(
      'Pointer hold and release drive the same reel verb',
      pointerHeld.held === true && pointerReleased.held === false
    );

    await evaluate(cdp, 'window.__SHOT("gameover")');
    await sleep(60);
    await key(keys.down);
    await key(keys.up);
    const restarted = await waitFor(async () => {
      const s = await state();
      return s.mode === 'run' && s.phase !== 'gameover' ? s : null;
    }, 2000, 'restart');
    check(
      'Space restarts from game over with a fresh ledger',
      restarted.wave === 1 && restarted.lives === 3 && restarted.score === 0 && restarted.snaps === 0
    );

    check('No runtime exceptions during playtest', cdp.events.length === 0, cdp.events.join(' | '));
  } finally {
    try {
      await cdp.send('Browser.close');
    } catch {
      // Browser.close can close the socket before it replies.
    }
    cdp.close();
    await sleep(350);
    if (child.exitCode === null) child.kill();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  if (failures.length > 0) {
    console.error(`playtest ${failures.length} FAILED`);
    process.exit(1);
  }
  console.log('playtest 9/9 PASS');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

# HARBOUR REEL

A night-harbour arcade game. Hold the line, fight the dark, let go at the gold.

**REEL** is the only verb. Hold to raise tension, read the creature's fight, and release inside the gold band to bank `catch value × live chain`. Let tension reach 1.00 and the line snaps: one life, the hooked catch, and a capped tax of points. Every score movement is a ledger line.

- 300 waves, 64-species catch codex, three lives, six casts per wave.
- A Leviathan every 20 waves: 15 bosses, each with a rise → circle → strike → expose state machine. Strike it in the gold to take a bar.
- Risk is printed before commitment. `REEL x7 — 420,000 AT RISK` is both the payout and the loss.

## Play

Open `game/index.html` (the standalone build), or serve the repository root.

- Hold `Space`, `ArrowUp`, `W`, or the pointer to reel.
- Release in the gold band (`0.80–0.94`) for a perfect bank; a good release above `0.45` still pays.
- `Space` casts again after a game over.

## Layout

| Path | Job |
| --- | --- |
| `src/game/core/` | constants, RNG, economy, state, boss state machine |
| `src/game/world/` | 64 species and deterministic shot configurations |
| `src/game/render/` | scene, creatures, HUD, effects, frame composition |
| `src/browser/main.ts` | canvas boot, input, animation loop, debug hooks |
| `src/sim.ts` | headless logic and 600-frame simulation |
| `main.ts` | Node-only artifact harness: copies game and shots, validates them, writes the dossier |
| `game/index.html` | committed standalone game copied into every output |
| `screenshots/` | four committed, reviewed shots copied into every output |
| `scripts/checks.mjs` | eight static and logic gates |
| `scripts/playtest.mjs` | real Chrome input playtest |
| `scripts/verify.mjs` | full build, artifact, determinism, and grader-copy verification |

## Commands

```sh
npm run build      # bundle into dist/index.html
npm run tsc        # typecheck
npm run sim        # headless assertions
npm run checks     # 8/8 gate
npm run playtest   # real browser input test
MAKEFUN_OUTPUT_DIR=out node main.ts
npm run verify
```

The four shots (`cover`, `fight`, `boss`, `gameover`) are committed in `screenshots/` and were captured from the live 1280×800 canvas as JPEG (`toDataURL('image/jpeg', 0.92)`). At run time `main.ts` only copies the committed game and shots into the output and writes `dossier.json`; it never launches a browser. `out/` is generated build output and is ignored by git.

## Anchor

The repository already contained the make.fun anchor commit `cad8071` (`makefun anchor: drand round 34474729`). The `makefun` CLI was not available in this environment, so `makefun init` could not be re-run; the anchor line is recorded in git history rather than fabricated.

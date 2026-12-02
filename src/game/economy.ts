import { GOLD_END, GOLD_START, GOOD_START, MAX_CHAIN, SNAP_AT } from './config.ts';

export type ReleaseKind = 'perfect' | 'good' | 'escape' | 'snap';

export interface LedgerEntry {
  label: string;
  amount: number;
  wave: number;
}

/** Every score movement is an auditable line. score === ledger.total, always. */
export class Ledger {
  entries: LedgerEntry[] = [];

  add(label: string, amount: number, wave: number): number {
    const rounded = Math.round(amount);
    this.entries.push({ label, amount: rounded, wave });
    return rounded;
  }

  get total(): number {
    return this.entries.reduce((sum, entry) => sum + entry.amount, 0);
  }
}

/**
 * The physical verb in one function: holding loads the line, letting go unloads it.
 * Fight strength and the creature's struggle pulses make every haul different.
 */
export function tensionStep(
  tension: number,
  held: boolean,
  fight: number,
  dt: number,
  struggle = 0
): number {
  if (held) {
    const pull = 0.27 + fight * 0.18;
    return tension + pull * (1 + struggle) * dt;
  }
  return tension - 0.17 * dt;
}

export function releaseKind(tension: number): ReleaseKind {
  if (tension >= SNAP_AT) return 'snap';
  if (tension >= GOLD_START && tension <= GOLD_END) return 'perfect';
  if (tension >= GOOD_START) return 'good';
  return 'escape';
}

export function nextChain(chain: number, kind: ReleaseKind): number {
  if (kind === 'perfect') return Math.min(MAX_CHAIN, chain + 1);
  return 1;
}

export function riskOf(value: number, chain: number): number {
  return Math.max(0, Math.round(value * Math.max(1, chain)));
}

export function snapPenalty(score: number, wave: number): number {
  return Math.min(Math.max(0, score), 300 + wave * 10);
}

export function clampTension(tension: number): number {
  return Math.max(0, tension);
}

export function formatNumber(value: number): string {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const m = Math.floor(whole / 60)
    .toString()
    .padStart(2, '0');
  const s = (whole % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

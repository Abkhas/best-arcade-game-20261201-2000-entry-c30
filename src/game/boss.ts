export type BossState =
  | 'EMERGE'
  | 'CIRCLE'
  | 'STRIKE'
  | 'VULNERABLE'
  | 'STRUCK'
  | 'DEFEATED';

export type BossEvent = 'lunge' | 'vulnerable' | 'settle' | 'defeated';

export interface Boss {
  state: BossState;
  timer: number;
  hp: number;
  maxHp: number;
  hits: number;
  cycles: number;
  age: number;
}

const DURATION: Record<BossState, number> = {
  EMERGE: 1.6,
  CIRCLE: 1.15,
  STRIKE: 0.95,
  VULNERABLE: 2.4,
  STRUCK: 0.85,
  DEFEATED: 2.5
};

export function createBoss(maxHp = 3): Boss {
  return { state: 'EMERGE', timer: DURATION.EMERGE, hp: maxHp, maxHp, hits: 0, cycles: 0, age: 0 };
}

/**
 * The Leviathan's loop: rise, circle, lunge, expose the gold, recoil when hit.
 * No score or rendering lives in here; this is a pure state machine.
 */
export function tickBoss(boss: Boss, dt: number): BossEvent[] {
  const events: BossEvent[] = [];
  if (boss.state === 'DEFEATED') {
    boss.age += dt;
    return events;
  }

  boss.age += dt;
  boss.timer -= dt;
  if (boss.timer > 0) return events;

  const enter = (state: BossState): void => {
    boss.state = state;
    boss.timer = DURATION[state];
    if (state === 'STRIKE') events.push('lunge');
    if (state === 'VULNERABLE') {
      boss.cycles += 1;
      events.push('vulnerable');
    }
  };

  switch (boss.state) {
    case 'EMERGE':
      enter('CIRCLE');
      break;
    case 'CIRCLE':
      enter('STRIKE');
      break;
    case 'STRIKE':
      enter('VULNERABLE');
      break;
    case 'VULNERABLE':
      enter('CIRCLE');
      events.push('settle');
      break;
    case 'STRUCK':
      if (boss.hp <= 0) {
        enter('DEFEATED');
        events.push('defeated');
      } else {
        enter('CIRCLE');
      }
      break;
    default:
      break;
  }
  return events;
}

export function bossHit(boss: Boss): boolean {
  if (boss.state !== 'VULNERABLE') return false;
  boss.hp = Math.max(0, boss.hp - 1);
  boss.hits += 1;
  boss.state = 'STRUCK';
  boss.timer = DURATION.STRUCK;
  return true;
}

export function bossIsOpen(boss: Boss | null): boolean {
  return boss !== null && boss.state === 'VULNERABLE';
}

export function bossRush(boss: Boss | null): number {
  if (boss === null) return 0;
  if (boss.state === 'STRIKE') return 1;
  if (boss.state === 'EMERGE') return 0.45;
  return 0;
}

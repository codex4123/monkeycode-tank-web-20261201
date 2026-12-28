import { GAME_CONFIG } from './config';
import type { Effect } from './types';
import { nextId } from './rules';

export function createHitFlash(x: number, y: number, now: number): Effect {
  return {
    id: nextId('flash'),
    kind: 'hitFlash',
    x,
    y,
    startedAt: now,
    durationMs: GAME_CONFIG.hitFlashMs,
  };
}

export function createExplosion(x: number, y: number, now: number): Effect {
  return {
    id: nextId('boom'),
    kind: 'explosion',
    x,
    y,
    startedAt: now,
    durationMs: GAME_CONFIG.explosionMs,
  };
}

export function isEffectActive(effect: Effect, now: number): boolean {
  return now - effect.startedAt < effect.durationMs;
}

export function pruneEffects(effects: Effect[], now: number): Effect[] {
  return effects.filter((e) => isEffectActive(e, now));
}

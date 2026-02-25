/**
 * Lifetime Component
 * 
 * Stores lifetime data for temporary entities.
 * When lifetime expires, the entity is destroyed.
 */

import { defineComponent, Types } from 'bitecs';

export const Lifetime = defineComponent({
  // Time remaining before destruction
  remaining: Types.f32,
  
  // Total lifetime (for progress calculations)
  total: Types.f32,
  
  // Whether to fade out before destruction
  fadeOut: Types.ui8,
  fadeOutTime: Types.f32,
});

/**
 * Helper functions for Lifetime component
 */
export function setLifetime(eid: number, duration: number, fadeOut: boolean = false, fadeOutTime: number = 0.5) {
  Lifetime.remaining[eid] = duration;
  Lifetime.total[eid] = duration;
  Lifetime.fadeOut[eid] = fadeOut ? 1 : 0;
  Lifetime.fadeOutTime[eid] = fadeOutTime;
}

export function getLifetimeProgress(eid: number): number {
  const total = Lifetime.total[eid];
  if (total <= 0) return 1;
  return 1 - (Lifetime.remaining[eid] / total);
}

export function isExpired(eid: number): boolean {
  return Lifetime.remaining[eid] <= 0;
}

export function shouldFadeOut(eid: number): boolean {
  if (Lifetime.fadeOut[eid] === 0) return false;
  return Lifetime.remaining[eid] <= Lifetime.fadeOutTime[eid];
}

export function getFadeAlpha(eid: number): number {
  if (!shouldFadeOut(eid)) return 1;
  return Lifetime.remaining[eid] / Lifetime.fadeOutTime[eid];
}

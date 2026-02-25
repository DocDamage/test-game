/**
 * Health Component
 * 
 * Stores health-related data for damageable entities.
 * Includes HP, max HP, regeneration, and invulnerability.
 */

import { defineComponent, Types } from 'bitecs';

export const Health = defineComponent({
  current: Types.f32,
  max: Types.f32,
  
  // Regeneration per second
  regeneration: Types.f32,
  
  // Invulnerability
  invulnerable: Types.ui8,
  invulnerableTime: Types.f32, // Remaining invulnerability time
  
  // Damage flash effect
  damageFlashTime: Types.f32,
  
  // Death flag
  dead: Types.ui8,
});

/**
 * Helper functions for Health component
 */
export function setHealth(eid: number, max: number, current?: number) {
  Health.max[eid] = max;
  Health.current[eid] = current ?? max;
  Health.regeneration[eid] = 0;
  Health.invulnerable[eid] = 0;
  Health.invulnerableTime[eid] = 0;
  Health.damageFlashTime[eid] = 0;
  Health.dead[eid] = 0;
}

export function getCurrentHealth(eid: number): number {
  return Health.current[eid];
}

export function getMaxHealth(eid: number): number {
  return Health.max[eid];
}

export function getHealthPercent(eid: number): number {
  const max = Health.max[eid];
  if (max <= 0) return 0;
  return Health.current[eid] / max;
}

export function isDead(eid: number): boolean {
  return Health.dead[eid] === 1;
}

export function isInvulnerable(eid: number): boolean {
  return Health.invulnerable[eid] === 1;
}

export function setInvulnerable(eid: number, duration: number) {
  Health.invulnerable[eid] = 1;
  Health.invulnerableTime[eid] = duration;
}

export function takeDamage(eid: number, amount: number): boolean {
  // Can't damage if invulnerable or already dead
  if (isInvulnerable(eid) || isDead(eid)) {
    return false;
  }
  
  Health.current[eid] -= amount;
  Health.damageFlashTime[eid] = 0.2; // Flash for 0.2 seconds
  
  // Check for death
  if (Health.current[eid] <= 0) {
    Health.current[eid] = 0;
    Health.dead[eid] = 1;
    return true;
  }
  
  return true;
}

export function heal(eid: number, amount: number): boolean {
  if (isDead(eid)) return false;
  
  const max = Health.max[eid];
  const current = Health.current[eid];
  
  if (current >= max) return false;
  
  Health.current[eid] = Math.min(max, current + amount);
  return true;
}

export function revive(eid: number, healthPercent: number = 1.0) {
  Health.dead[eid] = 0;
  Health.current[eid] = Health.max[eid] * healthPercent;
  Health.invulnerable[eid] = 0;
  Health.invulnerableTime[eid] = 0;
}

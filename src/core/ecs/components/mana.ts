/**
 * Mana Component
 * 
 * Stores MP (magic points) for spellcasting entities.
 * Includes regeneration over time.
 */

import { defineComponent, Types } from 'bitecs';

export const Mana = defineComponent({
  current: Types.f32,
  max: Types.f32,
  
  // Regeneration per second (MP regenerates over time)
  regeneration: Types.f32,
  
  // Cooldown for regeneration (e.g., after casting)
  regenCooldown: Types.f32,
});

/**
 * Helper functions for Mana component
 */
export function setMana(eid: number, max: number, regen: number = 1.0, current?: number) {
  Mana.max[eid] = max;
  Mana.current[eid] = current ?? max;
  Mana.regeneration[eid] = regen;
  Mana.regenCooldown[eid] = 0;
}

export function getCurrentMana(eid: number): number {
  return Mana.current[eid];
}

export function getMaxMana(eid: number): number {
  return Mana.max[eid];
}

export function getManaPercent(eid: number): number {
  const max = Mana.max[eid];
  if (max <= 0) return 0;
  return Mana.current[eid] / max;
}

export function hasEnoughMana(eid: number, cost: number): boolean {
  return Mana.current[eid] >= cost;
}

export function consumeMana(eid: number, amount: number): boolean {
  if (!hasEnoughMana(eid, amount)) {
    return false;
  }
  
  Mana.current[eid] -= amount;
  // Brief pause in regeneration after using mana
  Mana.regenCooldown[eid] = 0.5;
  return true;
}

export function restoreMana(eid: number, amount: number): boolean {
  const max = Mana.max[eid];
  const current = Mana.current[eid];
  
  if (current >= max) return false;
  
  Mana.current[eid] = Math.min(max, current + amount);
  return true;
}

export function setManaRegenCooldown(eid: number, cooldown: number) {
  Mana.regenCooldown[eid] = cooldown;
}

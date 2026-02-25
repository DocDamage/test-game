/**
 * Hitbox Component
 * 
 * Stores hitbox data for attacks (player and enemy).
 * Used by the combat system to detect hits and apply damage.
 */

import { defineComponent, Types } from 'bitecs';

export const Hitbox = defineComponent({
  // Whether hitbox is currently active
  active: Types.ui8,
  
  // Damage dealt on hit
  damage: Types.f32,
  
  // Knockback force
  knockback: Types.f32,
  knockbackDirectionX: Types.f32,
  knockbackDirectionY: Types.f32,
  
  // Element type (0 = physical)
  elementType: Types.ui8,
  elementalDamage: Types.f32,
  
  // Hitbox dimensions
  width: Types.f32,
  height: Types.f32,
  offsetX: Types.f32,
  offsetY: Types.f32,
  
  // Lifetime
  lifetime: Types.f32,
  
  // Owner entity
  owner: Types.eid,
  
  // Hit tracking
  hitCount: Types.ui8,
  maxHits: Types.ui8,
  hitEntities: Types.eid, // First hit entity (for simple tracking)
  
  // Flags
  piercing: Types.ui8, // Goes through enemies
  friendly: Types.ui8, // Player attack vs enemy attack
});

// Element types
export const enum ElementType {
  Physical = 0,
  Fire = 1,
  Ice = 2,
  Lightning = 3,
  Water = 4,
  Wind = 5,
  Earth = 6,
  Light = 7,
  Dark = 8,
  Time = 9,
  Gravity = 10,
}

/**
 * Helper functions for Hitbox component
 */
export function setHitbox(
  eid: number,
  owner: number,
  damage: number,
  width: number,
  height: number,
  offsetX: number = 0,
  offsetY: number = 0,
  knockback: number = 100,
  element: ElementType = ElementType.Physical,
  elementalDamage: number = 0
) {
  Hitbox.active[eid] = 1;
  Hitbox.damage[eid] = damage;
  Hitbox.knockback[eid] = knockback;
  Hitbox.knockbackDirectionX[eid] = 0;
  Hitbox.knockbackDirectionY[eid] = 0;
  Hitbox.elementType[eid] = element;
  Hitbox.elementalDamage[eid] = elementalDamage;
  Hitbox.width[eid] = width;
  Hitbox.height[eid] = height;
  Hitbox.offsetX[eid] = offsetX;
  Hitbox.offsetY[eid] = offsetY;
  Hitbox.lifetime[eid] = 0;
  Hitbox.owner[eid] = owner;
  Hitbox.hitCount[eid] = 0;
  Hitbox.maxHits[eid] = 1;
  Hitbox.hitEntities[eid] = 0;
  Hitbox.piercing[eid] = 0;
  Hitbox.friendly[eid] = 0;
}

export function setKnockbackDirection(eid: number, x: number, y: number) {
  const magnitude = Math.sqrt(x * x + y * y);
  if (magnitude > 0) {
    Hitbox.knockbackDirectionX[eid] = x / magnitude;
    Hitbox.knockbackDirectionY[eid] = y / magnitude;
  }
}

export function setLifetime(eid: number, duration: number) {
  Hitbox.lifetime[eid] = duration;
}

export function setPiercing(eid: number, maxHits: number = -1) {
  Hitbox.piercing[eid] = 1;
  Hitbox.maxHits[eid] = maxHits; // -1 = infinite
}

export function setFriendly(eid: number, isFriendly: boolean = true) {
  Hitbox.friendly[eid] = isFriendly ? 1 : 0;
}

export function canHit(eid: number): boolean {
  if (Hitbox.active[eid] === 0) return false;
  if (Hitbox.maxHits[eid] > 0 && Hitbox.hitCount[eid] >= Hitbox.maxHits[eid]) {
    return false;
  }
  return true;
}

export function recordHit(eid: number, targetEid: number) {
  Hitbox.hitCount[eid]++;
  Hitbox.hitEntities[eid] = targetEid;
  
  // Deactivate if not piercing and hit limit reached
  if (Hitbox.piercing[eid] === 0 || 
      (Hitbox.maxHits[eid] > 0 && Hitbox.hitCount[eid] >= Hitbox.maxHits[eid])) {
    Hitbox.active[eid] = 0;
  }
}

export function isActive(eid: number): boolean {
  return Hitbox.active[eid] === 1;
}

export function deactivate(eid: number) {
  Hitbox.active[eid] = 0;
}

/**
 * Combat Component
 * 
 * Stores combat state for entities that can attack.
 * Handles attack cooldowns, combos, and facing direction.
 */

import { defineComponent, Types } from 'bitecs';
import { Direction } from './animation';

export const Combat = defineComponent({
  // Attack state
  isAttacking: Types.ui8,
  attackCooldown: Types.f32,
  attackTimer: Types.f32,
  
  // Attack type: 0 = melee, 1 = ranged, 2 = magic
  attackType: Types.ui8,
  
  // Combo system
  comboCount: Types.ui8,
  comboTimer: Types.f32,
  maxCombo: Types.ui8,
  
  // Facing direction
  facing: Types.ui8,
  
  // Attack data (set when attacking)
  attackDamage: Types.f32,
  attackRange: Types.f32,
  attackKnockback: Types.f32,
  
  // Target (for AI)
  target: Types.eid,
});

// Attack type enum
export const enum AttackType {
  Melee = 0,
  Ranged = 1,
  Magic = 2,
}

// Default attack timings
export const ATTACK_DEFAULTS = {
  cooldown: 0.5,
  duration: 0.3,
  comboWindow: 0.4,
  maxCombo: 3,
};

/**
 * Helper functions for Combat component
 */
export function setCombat(eid: number) {
  Combat.isAttacking[eid] = 0;
  Combat.attackCooldown[eid] = 0;
  Combat.attackTimer[eid] = 0;
  Combat.attackType[eid] = AttackType.Melee;
  Combat.comboCount[eid] = 0;
  Combat.comboTimer[eid] = 0;
  Combat.maxCombo[eid] = ATTACK_DEFAULTS.maxCombo;
  Combat.facing[eid] = Direction.Down;
  Combat.attackDamage[eid] = 10;
  Combat.attackRange[eid] = 32;
  Combat.attackKnockback[eid] = 100;
  Combat.target[eid] = 0;
}

export function canAttack(eid: number): boolean {
  return Combat.attackCooldown[eid] <= 0 && Combat.isAttacking[eid] === 0;
}

export function startAttack(
  eid: number,
  damage: number,
  range: number,
  knockback: number = 100,
  type: AttackType = AttackType.Melee
) {
  Combat.isAttacking[eid] = 1;
  Combat.attackTimer[eid] = ATTACK_DEFAULTS.duration;
  Combat.attackType[eid] = type;
  Combat.attackDamage[eid] = damage;
  Combat.attackRange[eid] = range;
  Combat.attackKnockback[eid] = knockback;
  
  // Increment combo if within window
  if (Combat.comboTimer[eid] > 0) {
    Combat.comboCount[eid] = (Combat.comboCount[eid] + 1) % Combat.maxCombo[eid];
  } else {
    Combat.comboCount[eid] = 0;
  }
  Combat.comboTimer[eid] = ATTACK_DEFAULTS.comboWindow;
}

export function endAttack(eid: number) {
  Combat.isAttacking[eid] = 0;
  Combat.attackCooldown[eid] = ATTACK_DEFAULTS.cooldown;
}

export function setFacing(eid: number, direction: Direction) {
  Combat.facing[eid] = direction;
}

export function getFacing(eid: number): Direction {
  return Combat.facing[eid] as Direction;
}

export function getComboCount(eid: number): number {
  return Combat.comboCount[eid];
}

export function isAttacking(eid: number): boolean {
  return Combat.isAttacking[eid] === 1;
}

export function getAttackDirection(eid: number): { x: number; y: number } {
  const facing = Combat.facing[eid];
  switch (facing) {
    case Direction.Up:
      return { x: 0, y: -1 };
    case Direction.Down:
      return { x: 0, y: 1 };
    case Direction.Left:
      return { x: -1, y: 0 };
    case Direction.Right:
      return { x: 1, y: 0 };
    default:
      return { x: 0, y: 1 };
  }
}

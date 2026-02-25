/**
 * Spell Casting System
 * 
 * Handles spell casting, projectile creation, and spell effects.
 * Supports 10 elemental schools with different spell types.
 */

import { addEntity, addComponent } from 'bitecs';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Sprite } from '../../core/ecs/components/sprite';
import { Combat } from '../../core/ecs/components/combat';
import { Mana } from '../../core/ecs/components/mana';


import { Hitbox, ElementType, setHitbox, setLifetime } from '../../core/ecs/components/hitbox';
import { Collider } from '../../core/ecs/components/collider';
import { Lifetime } from '../../core/ecs/components/lifetime';


// Spell types
export enum SpellType {
  Projectile = 0,
  Area = 1,
  Self = 2,
  Targeted = 3,
}

// Spell effect types
export enum SpellEffectType {
  Damage = 0,
  Heal = 1,
  Buff = 2,
  Debuff = 3,
  Knockback = 4,
  Pull = 5,
  Stun = 6,
  Freeze = 7,
  Burn = 8,
  Poison = 9,
  Shield = 10,
  Haste = 11,
  Slow = 12,
  Teleport = 13,
}

// Spell effect definition
export interface SpellEffect {
  type: SpellEffectType;
  value: number;
  duration?: number;
}

// Spell definition
export interface SpellDef {
  id: string;
  name: string;
  description: string;
  element: ElementType;
  tier: 1 | 2 | 3;
  mpCost: number;
  cooldown: number;
  castTime: number;
  damage?: number;
  range: number;
  speed?: number;
  areaOfEffect?: number;
  duration?: number;
  effects: SpellEffect[];
}

// Spell cooldowns per entity
const spellCooldowns: Map<number, Map<string, number>> = new Map();

// Spell progress tracking (uses per spell per entity)
const spellProgress: Map<string, Map<number, { uses: number; level: number }>> = new Map();



/**
 * Calculate spell level based on uses
 */
function getSpellLevel(spellId: string, caster: number): number {
  const progress = spellProgress.get(spellId);
  if (!progress) return 1;
  const data = progress.get(caster);
  return data?.level || 1;
}

/**
 * Increment spell uses and check for level up
 */
function incrementSpellUses(spellId: string, caster: number): void {
  if (!spellProgress.has(spellId)) {
    spellProgress.set(spellId, new Map());
  }
  
  const progress = spellProgress.get(spellId)!;
  const current = progress.get(caster) || { uses: 0, level: 1 };
  
  current.uses++;
  
  // Level up formula: 10 * current_level uses to level up
  const requiredUses = 10 * current.level;
  if (current.uses >= requiredUses && current.level < 5) {
    current.level++;
    console.log(`Spell ${spellId} leveled up to ${current.level}!`);
  }
  
  progress.set(caster, current);
}

/**
 * Calculate scaled spell values based on level
 */
function scaleSpellValues(def: SpellDef, level: number): SpellDef {
  const scale = 1 + (level - 1) * 0.15; // 15% increase per level
  const costScale = 1 - (level - 1) * 0.08; // 8% cost reduction per level
  const cooldownScale = 1 - (level - 1) * 0.05; // 5% cooldown reduction per level
  
  return {
    ...def,
    damage: def.damage ? def.damage * scale : undefined,
    mpCost: Math.floor(def.mpCost * costScale),
    cooldown: def.cooldown * cooldownScale,
  };
}

/**
 * Check if spell can be cast
 */
export function canCastSpell(caster: number, spellDef: SpellDef): boolean {
  // Check mana
  if (Mana.current[caster] < spellDef.mpCost) {
    return false;
  }
  
  // Check cooldown
  const cooldowns = spellCooldowns.get(caster);
  if (cooldowns) {
    const remaining = cooldowns.get(spellDef.id);
    if (remaining && remaining > 0) {
      return false;
    }
  }
  
  return true;
}

/**
 * Cast a spell
 */
export function castSpell(
  world: any,
  caster: number,
  spellDef: SpellDef
): boolean {
  if (!canCastSpell(caster, spellDef)) {
    return false;
  }
  
  // Get spell level and scale values
  const level = getSpellLevel(spellDef.id, caster);
  const scaledDef = scaleSpellValues(spellDef, level);
  
  // Deduct mana
  Mana.current[caster] -= scaledDef.mpCost;
  Mana.regenCooldown[caster] = 1.0; // Brief regen pause
  
  // Set cooldown
  if (!spellCooldowns.has(caster)) {
    spellCooldowns.set(caster, new Map());
  }
  spellCooldowns.get(caster)!.set(spellDef.id, scaledDef.cooldown);
  
  // Increment uses
  incrementSpellUses(spellDef.id, caster);
  
  // Create spell based on type
  switch (spellDef.element) {
    case ElementType.Fire:
    case ElementType.Ice:
    case ElementType.Lightning:
    case ElementType.Wind:
    case ElementType.Water:
    case ElementType.Light:
    case ElementType.Dark:
      // Create projectile for these elements
      createProjectile(world, caster, scaledDef, level);
      break;
      
    case ElementType.Earth:
    case ElementType.Time:
    case ElementType.Gravity:
      // Create area effect for these elements
      createAreaEffect(world, caster, scaledDef, level);
      break;
      
    default:
      createProjectile(world, caster, scaledDef, level);
  }
  
  return true;
}

/**
 * Create a projectile spell entity
 */
export function createProjectile(
  world: any,
  caster: number,
  spellDef: SpellDef,
  level: number
): number {
  const eid = addEntity(world);
  
  // Add components
  addComponent(world, Position, eid);
  addComponent(world, Velocity, eid);
  addComponent(world, Sprite, eid);
  addComponent(world, Hitbox, eid);
  addComponent(world, Collider, eid);
  addComponent(world, Lifetime, eid);
  
  // Get caster position and facing
  const facing = Combat.facing[caster];
  const startX = Position.x[caster];
  const startY = Position.y[caster];
  
  // Calculate velocity based on facing
  let vx = 0, vy = 0;
  const speed = spellDef.speed || 200;
  
  switch (facing) {
    case 0: vy = -speed; break; // Up
    case 1: vx = speed; break;  // Right
    case 2: vy = speed; break;  // Down
    case 3: vx = -speed; break; // Left
  }
  
  // Set position
  Position.x[eid] = startX + vx * 0.1;
  Position.y[eid] = startY + vy * 0.1;
  Position.z[eid] = 50;
  
  // Set velocity
  Velocity.x[eid] = vx;
  Velocity.y[eid] = vy;
  Velocity.friction[eid] = 1.0; // No friction for projectiles
  
  // Set sprite
  Sprite.textureId[eid] = getElementTexture(spellDef.element);
  Sprite.width[eid] = 16;
  Sprite.height[eid] = 16;
  Sprite.anchorX[eid] = 0.5;
  Sprite.anchorY[eid] = 0.5;
  Sprite.layer[eid] = 50;
  Sprite.visible[eid] = 1;
  
  // Set hitbox
  const damage = spellDef.damage || 10;
  setHitbox(eid, caster, damage, 12, 12, 0, 0, 50, spellDef.element);
  setLifetime(eid, spellDef.range / speed);
  Hitbox.piercing[eid] = level >= 3 ? 1 : 0; // Piercing at level 3+
  
  // Set collider
  Collider.type[eid] = 1; // Circle
  Collider.width[eid] = 8;
  Collider.height[eid] = 8;
  Collider.layer[eid] = 6; // Spell layer
  Collider.mask[eid] = (1 << 1) | (1 << 2); // Player and enemy layers
  
  // Set lifetime
  Lifetime.remaining[eid] = spellDef.range / speed;
  Lifetime.total[eid] = spellDef.range / speed;
  
  return eid;
}

/**
 * Create an area effect spell
 */
export function createAreaEffect(
  world: any,
  caster: number,
  spellDef: SpellDef,
  _level: number
): number {
  const eid = addEntity(world);
  
  // Add components
  addComponent(world, Position, eid);
  addComponent(world, Sprite, eid);
  addComponent(world, Hitbox, eid);
  addComponent(world, Collider, eid);
  addComponent(world, Lifetime, eid);
  
  // Set position at caster
  Position.x[eid] = Position.x[caster];
  Position.y[eid] = Position.y[caster];
  Position.z[eid] = 40;
  
  // Set sprite (AOE indicator)
  Sprite.textureId[eid] = getElementTexture(spellDef.element) + 10;
  Sprite.width[eid] = spellDef.areaOfEffect || 64;
  Sprite.height[eid] = spellDef.areaOfEffect || 64;
  Sprite.anchorX[eid] = 0.5;
  Sprite.anchorY[eid] = 0.5;
  Sprite.layer[eid] = 40;
  Sprite.visible[eid] = 1;
  Sprite.alpha[eid] = 0.5;
  
  // Set hitbox
  const damage = spellDef.damage || 10;
  const size = spellDef.areaOfEffect || 64;
  setHitbox(eid, caster, damage, size, size, 0, 0, 0, spellDef.element);
  setLifetime(eid, spellDef.duration || 2.0);
  Hitbox.piercing[eid] = 1; // AOE can hit multiple
  
  // Set collider
  Collider.type[eid] = 1; // Circle
  Collider.width[eid] = size / 2;
  Collider.height[eid] = size / 2;
  Collider.layer[eid] = 6; // Spell layer
  Collider.mask[eid] = (1 << 1) | (1 << 2); // Player and enemy layers
  
  // Set lifetime
  Lifetime.remaining[eid] = spellDef.duration || 2.0;
  Lifetime.total[eid] = spellDef.duration || 2.0;
  
  return eid;
}

/**
 * Get texture ID for element
 */
function getElementTexture(element: ElementType): number {
  const textures: Record<number, number> = {
    [ElementType.Fire]: 100,
    [ElementType.Ice]: 101,
    [ElementType.Lightning]: 102,
    [ElementType.Earth]: 103,
    [ElementType.Wind]: 104,
    [ElementType.Water]: 105,
    [ElementType.Light]: 106,
    [ElementType.Dark]: 107,
    [ElementType.Time]: 108,
    [ElementType.Gravity]: 109,
  };
  return textures[element] || 100;
}

/**
 * Spell casting system - updates cooldowns and casting state
 */
export function spellCastingSystem(_world: any, deltaTime: number): void {
  // Update cooldowns
  for (const [_caster, cooldowns] of spellCooldowns) {
    for (const [spellId, remaining] of cooldowns) {
      const newRemaining = remaining - deltaTime;
      if (newRemaining <= 0) {
        cooldowns.delete(spellId);
      } else {
        cooldowns.set(spellId, newRemaining);
      }
    }
  }
}

/**
 * Get remaining cooldown for a spell
 */
export function getSpellCooldown(caster: number, spellId: string): number {
  const cooldowns = spellCooldowns.get(caster);
  return cooldowns?.get(spellId) || 0;
}

/**
 * Get spell progress info
 */
export function getSpellProgress(spellId: string, _caster: number): { uses: number; level: number; nextLevel: number } {
  const progress = spellProgress.get(spellId);
  const data = progress?.get(_caster) || { uses: 0, level: 1 };
  const requiredUses = 10 * data.level;
  
  return {
    uses: data.uses,
    level: data.level,
    nextLevel: requiredUses,
  };
}

export interface SavedSpellProgress {
  uses: number;
  level: number;
}

export function getSpellProgressSnapshot(caster: number): Record<string, SavedSpellProgress> {
  const snapshot: Record<string, SavedSpellProgress> = {};

  for (const [spellId, byCaster] of spellProgress) {
    const data = byCaster.get(caster);
    if (!data) continue;

    snapshot[spellId] = {
      uses: Math.max(0, Math.floor(data.uses)),
      level: Math.max(1, Math.min(5, Math.floor(data.level))),
    };
  }

  return snapshot;
}

export function setSpellProgressSnapshot(
  caster: number,
  snapshot: Record<string, SavedSpellProgress>
): void {
  // Remove stale progress for this caster before applying new snapshot.
  for (const byCaster of spellProgress.values()) {
    byCaster.delete(caster);
  }

  for (const [spellId, data] of Object.entries(snapshot)) {
    if (!spellId) continue;
    const uses = Math.max(0, Math.floor(data?.uses ?? 0));
    const level = Math.max(1, Math.min(5, Math.floor(data?.level ?? 1)));

    if (!spellProgress.has(spellId)) {
      spellProgress.set(spellId, new Map());
    }
    spellProgress.get(spellId)!.set(caster, { uses, level });
  }
}

/**
 * Clear all spell data for an entity
 */
export function clearSpellData(caster: number): void {
  spellCooldowns.delete(caster);
  for (const progress of spellProgress.values()) {
    progress.delete(caster);
  }
}

/**
 * Clear all spell data (for scene transitions)
 */
export function clearAllSpellData(): void {
  spellCooldowns.clear();
  spellProgress.clear();
}

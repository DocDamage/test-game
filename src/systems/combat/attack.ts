/**
 * Combat System
 * 
 * Handles hitbox processing, damage calculation, and combat effects.
 * Manages hit detection, damage application, and knockback.
 */

import { defineQuery, addEntity, addComponent, removeEntity } from 'bitecs';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Health, setInvulnerable } from '../../core/ecs/components/health';
import { Stats } from '../../core/ecs/components/stats';
import { Combat } from '../../core/ecs/components/combat';
import { Hitbox, ElementType } from '../../core/ecs/components';
import { Collider } from '../../core/ecs/components/collider';
import { Sprite } from '../../core/ecs/components/sprite';
import { Player } from '../../core/ecs/components/player';

// Queries
const hitboxQuery = defineQuery([Hitbox, Position, Collider]);
const damageableQuery = defineQuery([Health, Position, Collider]);

// Track which entities have been hit by which hitboxes (to prevent multi-hits)
const hitRegistry: Map<number, Set<number>> = new Map(); // hitboxEid -> Set of hit entity IDs

/**
 * Get collision bounds for a hitbox entity
 */
function getColliderBoundsForHitbox(eid: number) {
  return {
    x: Position.x[eid] + Hitbox.offsetX[eid] - Hitbox.width[eid] / 2,
    y: Position.y[eid] + Hitbox.offsetY[eid] - Hitbox.height[eid] / 2,
    width: Hitbox.width[eid],
    height: Hitbox.height[eid],
  };
}

/**
 * Get collision bounds for a regular entity
 */
function getColliderBoundsForEntity(eid: number) {
  return {
    x: Position.x[eid] + Collider.offsetX[eid] - Collider.width[eid] / 2,
    y: Position.y[eid] + Collider.offsetY[eid] - Collider.height[eid] / 2,
    width: Collider.width[eid],
    height: Collider.height[eid],
  };
}

/**
 * Main combat system - processes hitboxes and applies damage
 */
export function combatSystem(world: any, deltaTime: number): void {
  processHitboxes(world, deltaTime);
  updateInvulnerability(world, deltaTime);
  cleanupHitboxes(world);
}

/**
 * Process all active hitboxes and check for collisions
 */
function processHitboxes(world: any, deltaTime: number): void {
  const hitboxes = hitboxQuery(world);
  const damageables = Array.from(damageableQuery(world));
  
  for (const hitboxEid of hitboxes) {
    // Skip inactive hitboxes
    if (!Hitbox.active[hitboxEid]) continue;
    
    // Update lifetime
    Hitbox.lifetime[hitboxEid] -= deltaTime;
    if (Hitbox.lifetime[hitboxEid] <= 0) {
      Hitbox.active[hitboxEid] = 0;
      continue;
    }
    
    const ownerEid = Hitbox.owner[hitboxEid];
    const hitboxRect = getColliderBoundsForHitbox(hitboxEid);
    if (!hitboxRect) continue;
    
    // Get or create hit registry for this hitbox
    if (!hitRegistry.has(hitboxEid)) {
      hitRegistry.set(hitboxEid, new Set());
    }
    const alreadyHit = hitRegistry.get(hitboxEid)!;
    
    // Check against all damageable entities
    for (const targetEid of damageables) {
      // Skip if already hit by this hitbox
      if (alreadyHit.has(targetEid)) continue;
      
      // Skip self-damage (unless configured to allow)
      if (targetEid === ownerEid) continue;
      
      // Skip dead entities
      if (Health.dead[targetEid]) continue;
      
      // Skip invulnerable entities
      if (Health.invulnerable[targetEid]) continue;
      
      // Check collision
      const targetRect = getColliderBoundsForEntity(targetEid);
      if (!targetRect) continue;
      
      if (checkRectCollision(hitboxRect, targetRect)) {
        // Calculate damage
        const damage = calculateDamage(hitboxEid, ownerEid, targetEid);
        
        // Calculate knockback direction
        const knockbackX = Position.x[targetEid] - Position.x[hitboxEid];
        const knockbackY = Position.y[targetEid] - Position.y[hitboxEid];
        const length = Math.sqrt(knockbackX * knockbackX + knockbackY * knockbackY);
        const dirX = length > 0 ? knockbackX / length : 0;
        const dirY = length > 0 ? knockbackY / length : 0;
        
        // Apply damage and effects
        applyDamage(targetEid, ownerEid, damage, Hitbox.knockback[hitboxEid], dirX, dirY);
        
        // Mark as hit
        alreadyHit.add(targetEid);
        
        // If not piercing, deactivate hitbox after first hit
        if (!Hitbox.piercing[hitboxEid]) {
          Hitbox.active[hitboxEid] = 0;
          break;
        }
      }
    }
  }
}

/**
 * Check if two rectangles collide
 */
function checkRectCollision(
  rect1: { x: number; y: number; width: number; height: number },
  rect2: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  );
}

/**
 * Calculate damage based on hitbox, attacker stats, and target stats
 */
export function calculateDamage(hitboxEid: number, attackerEid: number, targetEid: number): number {
  let baseDamage = Hitbox.damage[hitboxEid];
  const elementType = Hitbox.elementType[hitboxEid];
  
  // Apply attacker stats
  if (Stats.attack[attackerEid] !== undefined) {
    const attackStat = Stats.attack[attackerEid];
    const magicAttackStat = Stats.magicAttack[attackerEid];
    const strengthStat = Stats.strength[attackerEid];
    const intStat = Stats.intelligence[attackerEid];
    
    // Determine if physical or magical based on damage type
    const isPhysical = elementType === ElementType.Physical;
    
    if (isPhysical) {
      // Physical damage formula
      baseDamage = baseDamage * (1 + (strengthStat * 0.1)) + (attackStat * 0.5);
    } else {
      // Magical damage formula
      baseDamage = baseDamage * (1 + (intStat * 0.1)) + (magicAttackStat * 0.5);
    }
  }
  
  // Apply target defense
  if (Stats.defense[targetEid] !== undefined) {
    const isPhysical = elementType === ElementType.Physical;
    const defense = isPhysical ? Stats.defense[targetEid] : Stats.magicDefense[targetEid];
    baseDamage = Math.max(1, baseDamage - defense * 0.5);
  }
  
  // Apply element multipliers
  // This is a simplified version - could check target's element resistance
  
  // Critical hit check
  const luck = Stats.luck[attackerEid] || 0;
  const critChance = 0.05 + (luck * 0.005); // 5% base + 0.5% per luck
  if (Math.random() < critChance) {
    const critDamage = Stats.critDamage[attackerEid] || 1.5;
    baseDamage *= critDamage;
  }
  
  // Add variance (±10%)
  const variance = 0.9 + Math.random() * 0.2;
  baseDamage *= variance;
  
  return Math.floor(baseDamage);
}

/**
 * Apply damage to a target entity
 */
export function applyDamage(
  targetEid: number,
  attackerEid: number,
  damage: number,
  knockback: number,
  dirX: number,
  dirY: number
): void {
  // Apply damage to health
  Health.current[targetEid] -= damage;
  
  // Clamp to zero
  if (Health.current[targetEid] < 0) {
    Health.current[targetEid] = 0;
  }
  
  // Set damage flash
  Health.damageFlashTime[targetEid] = 0.2;
  
  // Set invulnerability
  setInvulnerable(targetEid, 0.5); // 0.5 seconds of invulnerability
  
  // Apply knockback
  if (knockback > 0 && Velocity.x[targetEid] !== undefined) {
    Velocity.x[targetEid] = dirX * knockback;
    Velocity.y[targetEid] = dirY * knockback;
  }
  
  // Check for death
  if (Health.current[targetEid] <= 0 && !Health.dead[targetEid]) {
    Health.dead[targetEid] = 1;
    handleDeath(targetEid, attackerEid);
  }
  
  // Trigger hit stun (interrupt attacks)
  if (Combat.isAttacking[targetEid]) {
    Combat.isAttacking[targetEid] = 0;
    Combat.attackTimer[targetEid] = 0;
  }
}

/**
 * Handle entity death
 */
function handleDeath(deadEid: number, killerEid: number): void {
  // Award experience to killer if applicable
  if (Player.isPlayer[killerEid]) {
    const expReward = 10; // Base exp - could come from defeated entity
    // Add to player experience (would need to import addExperience)
    console.log(`Player killed entity ${deadEid}, gained ${expReward} XP`);
  }
  
  // Could drop loot, play death animation, etc.
}

/**
 * Update invulnerability timers and visual effects
 */
function updateInvulnerability(world: any, deltaTime: number): void {
  const damageables = damageableQuery(world);
  
  for (const eid of damageables) {
    // Update invulnerability timer
    if (Health.invulnerableTime[eid] > 0) {
      Health.invulnerableTime[eid] -= deltaTime;
      if (Health.invulnerableTime[eid] <= 0) {
        Health.invulnerable[eid] = 0;
        Health.invulnerableTime[eid] = 0;
      }
    }
    
    // Update damage flash timer
    if (Health.damageFlashTime[eid] > 0) {
      Health.damageFlashTime[eid] -= deltaTime;
      
      // Update sprite tint for damage flash
      if (Sprite.tint[eid] !== undefined) {
        if (Health.damageFlashTime[eid] > 0) {
          Sprite.tint[eid] = 0xff0000; // Red flash
        } else {
          Sprite.tint[eid] = 0xffffff; // Reset to normal
        }
      }
    }
  }
}

/**
 * Clean up expired hitboxes and their registries
 */
function cleanupHitboxes(world: any): void {
  const hitboxes = hitboxQuery(world);
  
  for (const hitboxEid of hitboxes) {
    if (!Hitbox.active[hitboxEid] && Hitbox.lifetime[hitboxEid] <= 0) {
      // Clean up hit registry
      hitRegistry.delete(hitboxEid);
      
      // Remove the hitbox entity
      removeEntity(world, hitboxEid);
    }
  }
}

/**
 * Create a hitbox entity
 */
export function createHitbox(
  world: any,
  ownerEid: number,
  config: {
    x: number;
    y: number;
    width: number;
    height: number;
    damage: number;
    knockback?: number;
    damageType?: number;
    lifetime: number;
    piercing?: boolean;
    offsetX?: number;
    offsetY?: number;
  }
): number {
  const hitboxEid = addEntity(world);
  
  // Add components
  addComponent(world, Position, hitboxEid);
  addComponent(world, Hitbox, hitboxEid);
  addComponent(world, Collider, hitboxEid);
  
  // Set position
  Position.x[hitboxEid] = config.x;
  Position.y[hitboxEid] = config.y;
  Position.z[hitboxEid] = 50; // Above entities
  
  // Set hitbox properties
  Hitbox.owner[hitboxEid] = ownerEid;
  Hitbox.damage[hitboxEid] = config.damage;
  Hitbox.knockback[hitboxEid] = config.knockback || 0;
  Hitbox.elementType[hitboxEid] = config.damageType || ElementType.Physical;
  Hitbox.lifetime[hitboxEid] = config.lifetime;
  Hitbox.active[hitboxEid] = 1;
  Hitbox.piercing[hitboxEid] = config.piercing ? 1 : 0;
  
  // Set collider properties
  Collider.type[hitboxEid] = 2; // Hitbox type
  Collider.width[hitboxEid] = config.width;
  Collider.height[hitboxEid] = config.height;
  Collider.offsetX[hitboxEid] = config.offsetX || 0;
  Collider.offsetY[hitboxEid] = config.offsetY || 0;
  Collider.layer[hitboxEid] = 6; // Hitbox layer
  Collider.mask[hitboxEid] = 0b00000110; // Collides with player and enemy layers
  
  return hitboxEid;
}

/**
 * Create a melee attack hitbox in front of the attacker
 */
export function createMeleeHitbox(
  world: any,
  attackerEid: number,
  config: {
    range: number;
    width: number;
    damage: number;
    knockback?: number;
    damageType?: number;
  }
): number {
  const facing = Combat.facing[attackerEid];
  const posX = Position.x[attackerEid];
  const posY = Position.y[attackerEid];
  
  // Calculate hitbox position based on facing direction
  let hitboxX = posX;
  let hitboxY = posY;
  
  switch (facing) {
    case 0: // Up
      hitboxY -= config.range;
      break;
    case 1: // Right
      hitboxX += config.range;
      break;
    case 2: // Down
      hitboxY += config.range;
      break;
    case 3: // Left
      hitboxX -= config.range;
      break;
  }
  
  return createHitbox(world, attackerEid, {
    x: hitboxX,
    y: hitboxY,
    width: facing === 1 || facing === 3 ? config.range : config.width,
    height: facing === 0 || facing === 2 ? config.range : config.width,
    damage: config.damage,
    knockback: config.knockback,
    damageType: config.damageType,
    lifetime: 0.15, // Short lifetime for melee
  });
}

/**
 * Clear all hit registry data (for scene transitions)
 */
export function clearCombatData(): void {
  hitRegistry.clear();
}

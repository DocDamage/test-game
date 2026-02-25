/**
 * Enemy Combat AI
 * 
 * Handles enemy attack patterns, aggro management, and combat decisions.
 * Integrates with the existing enemy AI system.
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Stats } from '../../core/ecs/components/stats';
import { Health } from '../../core/ecs/components/health';
import { AI, AIState } from '../../core/ecs/components/ai';
import { Sprite } from '../../core/ecs/components/sprite';
import { createMeleeHitbox, createHitbox } from './attack';
import { playAttackSound } from '../../audio';
import { ElementType } from '../../core/ecs/components/hitbox';
import { getPlayerEntity } from '../../maps/area-manager';

// Enemy attack patterns
export enum AttackPattern {
  SimpleMelee = 0,    // Basic close-range attack
  ChargeAttack = 1,   // Wind up then charge
  RangedAttack = 2,   // Shoot projectiles
  AOEAttack = 3,      // Area of effect
  ComboAttack = 4,    // Multiple quick attacks
  LeapAttack = 5,     // Jump to player
}

// Enemy combat configuration
interface EnemyCombatConfig {
  pattern: AttackPattern;
  damage: number;
  range: number;
  attackSpeed: number;
  cooldown: number;
  windupTime?: number;
  recoveryTime?: number;
  projectileSpeed?: number;
  aoeRadius?: number;
  elementType: number;
  knockback: number;
}

// Per-entity combat state
interface EnemyCombatState {
  config: EnemyCombatConfig;
  cooldownTimer: number;
  windupTimer: number;
  recoveryTimer: number;
  attackCount: number;
  isWindingUp: boolean;
  isRecovering: boolean;
  lastAttackTime: number;
}

const combatStates = new Map<number, EnemyCombatState>();

// Default configs by enemy type
const DEFAULT_CONFIGS: Record<AttackPattern, EnemyCombatConfig> = {
  [AttackPattern.SimpleMelee]: {
    pattern: AttackPattern.SimpleMelee,
    damage: 10,
    range: 30,
    attackSpeed: 1,
    cooldown: 1.5,
    elementType: ElementType.Physical,
    knockback: 50,
  },
  [AttackPattern.ChargeAttack]: {
    pattern: AttackPattern.ChargeAttack,
    damage: 20,
    range: 40,
    attackSpeed: 1,
    cooldown: 3,
    windupTime: 0.8,
    recoveryTime: 0.5,
    elementType: ElementType.Physical,
    knockback: 100,
  },
  [AttackPattern.RangedAttack]: {
    pattern: AttackPattern.RangedAttack,
    damage: 8,
    range: 150,
    attackSpeed: 1,
    cooldown: 2,
    projectileSpeed: 200,
    elementType: ElementType.Physical,
    knockback: 20,
  },
  [AttackPattern.AOEAttack]: {
    pattern: AttackPattern.AOEAttack,
    damage: 15,
    range: 60,
    attackSpeed: 1,
    cooldown: 4,
    windupTime: 1.0,
    aoeRadius: 50,
    elementType: ElementType.Physical,
    knockback: 80,
  },
  [AttackPattern.ComboAttack]: {
    pattern: AttackPattern.ComboAttack,
    damage: 8,
    range: 35,
    attackSpeed: 1.5,
    cooldown: 2.5,
    elementType: ElementType.Physical,
    knockback: 30,
  },
  [AttackPattern.LeapAttack]: {
    pattern: AttackPattern.LeapAttack,
    damage: 25,
    range: 100,
    attackSpeed: 1,
    cooldown: 5,
    windupTime: 0.5,
    recoveryTime: 0.8,
    elementType: ElementType.Physical,
    knockback: 120,
  },
};

/**
 * Enemy combat system - processes enemy attacks
 */
export function enemyCombatSystem(world: GameWorld, deltaTime: number): void {
  const { enemyQuery } = require('../../core/ecs/world');
  const enemies = enemyQuery(world);
  const playerEid = getPlayerEntity();
  
  if (!playerEid) return;
  
  for (const eid of enemies) {
    // Skip if dead
    if (Health.dead[eid]) continue;
    
    // Get or initialize combat state
    let state = combatStates.get(eid);
    if (!state) {
      state = initializeEnemyCombat(eid);
    }
    
    // Update timers
    updateCombatTimers(state, deltaTime);
    
    // Process combat based on AI state
    const aiState = AI.state[eid];
    
    if (aiState === AIState.Attack) {
      processEnemyAttack(world, eid, playerEid, state, deltaTime);
    }
    
    // Update windup/recovery visuals
    updateCombatVisuals(eid, state);
  }
}

/**
 * Initialize enemy combat state
 */
function initializeEnemyCombat(eid: number): EnemyCombatState {
  // Determine pattern based on enemy type/stats
  const pattern = determineAttackPattern(eid);
  const config = { ...DEFAULT_CONFIGS[pattern] };
  
  // Scale stats by enemy level
  const level = Stats.level[eid] || 1;
  config.damage = Math.floor(config.damage * (1 + level * 0.1));
  
  const state: EnemyCombatState = {
    config,
    cooldownTimer: 0,
    windupTimer: 0,
    recoveryTimer: 0,
    attackCount: 0,
    isWindingUp: false,
    isRecovering: false,
    lastAttackTime: 0,
  };
  
  combatStates.set(eid, state);
  return state;
}

/**
 * Determine attack pattern based on enemy characteristics
 */
function determineAttackPattern(eid: number): AttackPattern {
  // Check enemy stats/preferences
  const attackStat = Stats.attack[eid] || 10;
  const speed = Stats.speed[eid] || 100;
  
  // Fast enemies use combo attacks
  if (speed > 120) {
    return AttackPattern.ComboAttack;
  }
  
  // High attack enemies use charge attacks
  if (attackStat > 20) {
    return AttackPattern.ChargeAttack;
  }
  
  // Default to simple melee
  return AttackPattern.SimpleMelee;
}

/**
 * Process enemy attack logic
 */
function processEnemyAttack(
  world: GameWorld,
  eid: number,
  playerEid: number,
  state: EnemyCombatState,
  _deltaTime: number
): void {
  // Don't attack if winding up or recovering
  if (state.isWindingUp || state.isRecovering) return;
  
  // Check cooldown
  if (state.cooldownTimer > 0) return;
  
  // Check if player in range
  const dist = getDistanceToPlayer(eid, playerEid);
  if (dist > state.config.range) return;
  
  // Start attack based on pattern
  switch (state.config.pattern) {
    case AttackPattern.SimpleMelee:
      performSimpleMelee(world, eid, state);
      break;
    case AttackPattern.ChargeAttack:
      performChargeAttack(world, eid, state);
      break;
    case AttackPattern.RangedAttack:
      performRangedAttack(world, eid, playerEid, state);
      break;
    case AttackPattern.AOEAttack:
      performAOEAttack(world, eid, state);
      break;
    case AttackPattern.ComboAttack:
      performComboAttack(world, eid, state);
      break;
    case AttackPattern.LeapAttack:
      performLeapAttack(world, eid, playerEid, state);
      break;
  }
}

/**
 * Perform simple melee attack
 */
function performSimpleMelee(world: GameWorld, eid: number, state: EnemyCombatState): void {
  createMeleeHitbox(world, eid, {
    range: state.config.range,
    width: 30,
    damage: state.config.damage,
    knockback: state.config.knockback,
    damageType: state.config.elementType,
  });
  
  playAttackSound('sword');
  state.cooldownTimer = state.config.cooldown;
  state.lastAttackTime = performance.now() / 1000;
}

/**
 * Perform charge attack with windup
 */
function performChargeAttack(world: GameWorld, eid: number, state: EnemyCombatState): void {
  if (state.windupTimer <= 0 && !state.isWindingUp) {
    // Start windup
    state.isWindingUp = true;
    state.windupTimer = state.config.windupTime || 0.5;
    
    // Visual indicator
    Sprite.tint[eid] = 0xff6600; // Orange tint during windup
    return;
  }
  
  if (state.isWindingUp && state.windupTimer <= 0) {
    // Execute attack
    state.isWindingUp = false;
    
    createMeleeHitbox(world, eid, {
      range: state.config.range * 1.2,
      width: 40,
      damage: state.config.damage * 1.5,
      knockback: state.config.knockback * 1.5,
      damageType: state.config.elementType,
    });
    
    playAttackSound('sword');
    state.cooldownTimer = state.config.cooldown;
    state.recoveryTimer = state.config.recoveryTime || 0.3;
    state.isRecovering = true;
    Sprite.tint[eid] = 0xffffff;
  }
}

/**
 * Perform ranged projectile attack
 */
function performRangedAttack(
  world: GameWorld,
  eid: number,
  playerEid: number,
  state: EnemyCombatState
): void {
  const px = Position.x[playerEid];
  const py = Position.y[playerEid];
  const ex = Position.x[eid];
  const ey = Position.y[eid];
  
  // Calculate direction
  const dx = px - ex;
  const dy = py - ey;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  if (dist === 0) return;
  
  const dirX = dx / dist;
  const dirY = dy / dist;
  
  const speed = state.config.projectileSpeed || 150;
  
  // Create projectile
  createHitbox(world, eid, {
    x: ex + dirX * 20,
    y: ey + dirY * 20,
    width: 12,
    height: 12,
    damage: state.config.damage,
    knockback: state.config.knockback,
    lifetime: state.config.range / speed,
    piercing: false,
  });
  
  // Store velocity on hitbox for movement (would need velocity component)
  
  playAttackSound('sword');
  state.cooldownTimer = state.config.cooldown;
}

/**
 * Perform area of effect attack
 */
function performAOEAttack(world: GameWorld, eid: number, state: EnemyCombatState): void {
  if (state.windupTimer <= 0 && !state.isWindingUp) {
    // Start windup
    state.isWindingUp = true;
    state.windupTimer = state.config.windupTime || 1.0;
    
    // Visual indicator - pulsing effect
    Sprite.tint[eid] = 0xff0000;
    return;
  }
  
  if (state.isWindingUp && state.windupTimer <= 0) {
    // Execute AOE
    state.isWindingUp = false;
    
    const radius = state.config.aoeRadius || 50;
    
    createHitbox(world, eid, {
      x: Position.x[eid],
      y: Position.y[eid],
      width: radius * 2,
      height: radius * 2,
      damage: state.config.damage,
      knockback: state.config.knockback,
      lifetime: 0.2,
      piercing: true,
    });
    
    playAttackSound('sword');
    
    // Screen shake
    window.dispatchEvent(new CustomEvent('camera:shake', {
      detail: { intensity: 0.5, duration: 0.3 }
    }));
    
    state.cooldownTimer = state.config.cooldown;
    Sprite.tint[eid] = 0xffffff;
  }
}

/**
 * Perform combo attack (multiple quick hits)
 */
function performComboAttack(world: GameWorld, eid: number, state: EnemyCombatState): void {
  const maxCombo = 3;
  const comboDelay = 0.3;
  
  if (state.attackCount < maxCombo) {
    createMeleeHitbox(world, eid, {
      range: state.config.range,
      width: 25,
      damage: state.config.damage,
      knockback: state.config.knockback,
      damageType: state.config.elementType,
    });
    
    playAttackSound('sword');
    state.attackCount++;
    state.cooldownTimer = comboDelay;
  } else {
    // Combo finished
    state.attackCount = 0;
    state.cooldownTimer = state.config.cooldown;
  }
}

/**
 * Perform leap attack
 */
function performLeapAttack(
  world: GameWorld,
  eid: number,
  playerEid: number,
  state: EnemyCombatState
): void {
  if (state.windupTimer <= 0 && !state.isWindingUp) {
    // Crouch/windup
    state.isWindingUp = true;
    state.windupTimer = state.config.windupTime || 0.5;
    return;
  }
  
  if (state.isWindingUp && state.windupTimer <= 0) {
    // Leap toward player
    state.isWindingUp = false;
    
    const px = Position.x[playerEid];
    const py = Position.y[playerEid];
    const ex = Position.x[eid];
    const ey = Position.y[eid];
    
    const dx = px - ex;
    const dy = py - ey;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    if (dist > 0) {
      // Set velocity for leap
      const leapSpeed = 300;
      Velocity.x[eid] = (dx / dist) * leapSpeed;
      Velocity.y[eid] = (dy / dist) * leapSpeed;
    }
    
    // Create hitbox at landing
    createMeleeHitbox(world, eid, {
      range: state.config.range,
      width: 50,
      damage: state.config.damage,
      knockback: state.config.knockback,
      damageType: state.config.elementType,
    });
    
    playAttackSound('sword');
    state.cooldownTimer = state.config.cooldown;
    state.recoveryTimer = state.config.recoveryTime || 0.5;
    state.isRecovering = true;
  }
}

/**
 * Update combat timers
 */
function updateCombatTimers(state: EnemyCombatState, deltaTime: number): void {
  if (state.cooldownTimer > 0) {
    state.cooldownTimer -= deltaTime;
  }
  
  if (state.windupTimer > 0) {
    state.windupTimer -= deltaTime;
  }
  
  if (state.recoveryTimer > 0) {
    state.recoveryTimer -= deltaTime;
    if (state.recoveryTimer <= 0) {
      state.isRecovering = false;
    }
  }
}

/**
 * Update combat visual effects
 */
function updateCombatVisuals(eid: number, state: EnemyCombatState): void {
  // Reset tint if not in special state
  if (!state.isWindingUp && !state.isRecovering) {
    if (Sprite.tint[eid] !== 0xffffff) {
      Sprite.tint[eid] = 0xffffff;
    }
  }
  
  // Pulsing effect during windup
  if (state.isWindingUp) {
    const pulse = Math.sin(performance.now() / 100) * 0.5 + 0.5;
    const baseColor = state.config.pattern === AttackPattern.AOEAttack ? 0xff0000 : 0xff6600;
    Sprite.tint[eid] = baseColor;
    Sprite.alpha[eid] = 0.7 + pulse * 0.3;
  } else {
    Sprite.alpha[eid] = 1;
  }
}

/**
 * Get distance to player
 */
function getDistanceToPlayer(eid: number, playerEid: number): number {
  const dx = Position.x[eid] - Position.x[playerEid];
  const dy = Position.y[eid] - Position.y[playerEid];
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Set enemy combat config (for bosses/special enemies)
 */
export function setEnemyCombatConfig(eid: number, config: Partial<EnemyCombatConfig>): void {
  const state = combatStates.get(eid);
  if (state) {
    state.config = { ...state.config, ...config };
  }
}

/**
 * Clear enemy combat state (on death/despawn)
 */
export function clearEnemyCombat(eid: number): void {
  combatStates.delete(eid);
}

/**
 * Check if enemy is in attack cooldown
 */
export function isEnemyOnCooldown(eid: number): boolean {
  const state = combatStates.get(eid);
  return state ? state.cooldownTimer > 0 : false;
}

/**
 * Check if enemy is winding up an attack
 */
export function isEnemyWindingUp(eid: number): boolean {
  const state = combatStates.get(eid);
  return state ? state.isWindingUp : false;
}

/**
 * Player Combat Controller
 * 
 * Handles player attack input, weapon combos, and combat state management.
 * Integrates with the combat system for hitbox creation.
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Velocity } from '../../core/ecs/components/velocity';
import { Combat } from '../../core/ecs/components/combat';
import { Health } from '../../core/ecs/components/health';
import { Player, PlayerState } from '../../core/ecs/components/player';
import { EquipmentSlot, getEquippedItem } from '../../core/ecs/components/equipment';
import { Input } from '../../core/ecs/components/input';
import { ElementType } from '../../core/ecs/components/hitbox';
import { createMeleeHitbox, createHitbox } from './attack';
import { playAttackSound } from '../../audio';
import { Weapon } from '../../data/items';

// Combo system
interface ComboState {
  step: number;
  timer: number;
  lastAttackTime: number;
}

const comboData = new Map<number, ComboState>();
const COMBO_WINDOW = 0.8; // seconds to continue combo
const COMBO_RESET_TIME = 1.5; // seconds before combo fully resets

// Attack configuration
interface AttackConfig {
  damage: number;
  range: number;
  width: number;
  knockback: number;
  cooldown: number;
  elementType: number;
  animationTrigger: string;
}

/**
 * Player combat system - processes input and manages attacks
 */
export function playerCombatSystem(world: GameWorld, deltaTime: number): void {
  const { playerQuery } = require('../../core/ecs/world');
  const players = playerQuery(world);
  
  for (const eid of players) {
    // Skip if dead
    if (Health.dead[eid]) continue;
    
    // Skip if in dialog/menu/cutscene
    if (Player.state[eid] !== PlayerState.Normal) continue;
    
    // Update combo timer
    updateComboTimer(eid, deltaTime);
    
    // Process attack input
    processAttackInput(world, eid, deltaTime);
    
    // Update attack cooldown
    updateAttackCooldown(eid, deltaTime);
  }
}

/**
 * Process attack input for a player
 */
function processAttackInput(world: GameWorld, eid: number, _deltaTime: number): void {
  // Check if attack button pressed
  const isAttacking = Input.attack[eid] === 1;
  
  if (!isAttacking) return;
  
  // Check if can attack (not on cooldown, not already attacking)
  if (Combat.attackCooldown[eid] > 0) return;
  if (Combat.isAttacking[eid]) return;
  
  // Perform attack
  performAttack(world, eid);
}

/**
 * Perform an attack with combo support
 */
function performAttack(world: GameWorld, eid: number): void {
  const combo = getComboState(eid);
  const weapon = getEquippedWeapon(eid);
  
  // Get attack config based on weapon and combo step
  const config = getAttackConfig(weapon, combo.step);
  
  // Set combat state
  Combat.isAttacking[eid] = 1;
  Combat.attackTimer[eid] = config.cooldown;
  Combat.attackCooldown[eid] = config.cooldown;
  Combat.attackDamage[eid] = config.damage;
  
  // Play sound (default to sword sound)
  playAttackSound('sword');
  
  // Create hitbox
  createMeleeHitbox(world, eid, {
    range: config.range,
    width: config.width,
    damage: config.damage,
    knockback: config.knockback,
    damageType: config.elementType,
  });
  
  // Advance combo
  advanceCombo(eid, config.cooldown);
  
  // Trigger screen shake for heavy attacks
  if (combo.step === 2) {
    window.dispatchEvent(new CustomEvent('camera:shake', { 
      detail: { intensity: 0.3, duration: 0.2 } 
    }));
  }
}

/**
 * Get equipped weapon data
 */
function getEquippedWeapon(eid: number): Weapon | null {
  const weaponId = getEquippedItem(eid, EquipmentSlot.Weapon);
  if (!weaponId) return null;
  
  // Convert numeric ID to string ID
  // This is a simplified lookup - in practice we'd need the ID mapping
  // For now, return default sword stats
  return null;
}

/**
 * Get attack configuration based on weapon and combo
 */
function getAttackConfig(weapon: Weapon | null, comboStep: number): AttackConfig {
  // Default attack stats
  const baseDamage = weapon?.damage || 10;
  const attackSpeed = weapon?.attackSpeed || 1.0;
  const range = weapon?.range || 40;
  const element = weapon?.element || ElementType.Physical;
  
  // Combo multipliers
  const comboMultipliers = [1.0, 1.2, 1.5];
  const comboStepMod = Math.min(comboStep, 2);
  
  // Different attack properties per combo step
  const configs: AttackConfig[] = [
    {
      // First attack - quick, light
      damage: baseDamage * comboMultipliers[0],
      range: range,
      width: 30,
      knockback: 50,
      cooldown: 0.4 / attackSpeed,
      elementType: element,
      animationTrigger: 'attack_1',
    },
    {
      // Second attack - medium
      damage: baseDamage * comboMultipliers[1],
      range: range,
      width: 35,
      knockback: 80,
      cooldown: 0.5 / attackSpeed,
      elementType: element,
      animationTrigger: 'attack_2',
    },
    {
      // Third attack - heavy finisher
      damage: baseDamage * comboMultipliers[2],
      range: range * 1.2,
      width: 40,
      knockback: 150,
      cooldown: 0.7 / attackSpeed,
      elementType: element,
      animationTrigger: 'attack_3',
    },
  ];
  
  return configs[comboStepMod];
}

/**
 * Get or create combo state for entity
 */
function getComboState(eid: number): ComboState {
  if (!comboData.has(eid)) {
    comboData.set(eid, {
      step: 0,
      timer: 0,
      lastAttackTime: 0,
    });
  }
  return comboData.get(eid)!;
}

/**
 * Advance combo to next step
 */
function advanceCombo(eid: number, attackDuration: number): void {
  const combo = getComboState(eid);
  const now = performance.now() / 1000;
  
  combo.step = (combo.step + 1) % 3; // 3-step combo
  combo.timer = attackDuration + COMBO_WINDOW;
  combo.lastAttackTime = now;
}

/**
 * Update combo timer
 */
function updateComboTimer(eid: number, deltaTime: number): void {
  const combo = comboData.get(eid);
  if (!combo) return;
  
  if (combo.timer > 0) {
    combo.timer -= deltaTime;
    if (combo.timer <= 0) {
      // Combo window expired - reset to step 0
      combo.step = 0;
    }
  }
  
  // Full reset after longer time
  const now = performance.now() / 1000;
  if (now - combo.lastAttackTime > COMBO_RESET_TIME) {
    combo.step = 0;
  }
}

/**
 * Update attack cooldown
 */
function updateAttackCooldown(eid: number, deltaTime: number): void {
  // Update attack timer
  if (Combat.attackTimer[eid] > 0) {
    Combat.attackTimer[eid] -= deltaTime;
    if (Combat.attackTimer[eid] <= 0) {
      Combat.isAttacking[eid] = 0;
    }
  }
  
  // Update cooldown
  if (Combat.attackCooldown[eid] > 0) {
    Combat.attackCooldown[eid] -= deltaTime;
  }
}

/**
 * Check if player can attack
 */
export function canPlayerAttack(eid: number): boolean {
  if (Health.dead[eid]) return false;
  if (Player.state[eid] !== PlayerState.Normal) return false;
  if (Combat.attackCooldown[eid] > 0) return false;
  if (Combat.isAttacking[eid]) return false;
  return true;
}

/**
 * Get current combo step (0-2) for UI display
 */
export function getCurrentComboStep(eid: number): number {
  const combo = comboData.get(eid);
  return combo?.step || 0;
}

/**
 * Get combo progress (0-1) for UI display
 */
export function getComboProgress(eid: number): number {
  const combo = comboData.get(eid);
  if (!combo || combo.timer <= 0) return 0;
  return 1 - (combo.timer / COMBO_WINDOW);
}

/**
 * Force reset combo (e.g., when hit)
 */
export function resetCombo(eid: number): void {
  const combo = comboData.get(eid);
  if (combo) {
    combo.step = 0;
    combo.timer = 0;
  }
}

/**
 * Initialize player combat
 */
export function initPlayerCombat(eid: number): void {
  comboData.set(eid, {
    step: 0,
    timer: 0,
    lastAttackTime: 0,
  });
  
  Combat.isAttacking[eid] = 0;
  Combat.attackTimer[eid] = 0;
  Combat.attackCooldown[eid] = 0;
  Combat.attackDamage[eid] = 0;
  Combat.facing[eid] = 2; // Default facing down
}

/**
 * Perform a ranged attack (for bows/staves)
 */
export function performRangedAttack(
  world: GameWorld,
  eid: number,
  config: {
    damage: number;
    speed: number;
    range: number;
    projectileType: string;
  }
): void {
  const facing = Combat.facing[eid];
  const posX = Position.x[eid];
  const posY = Position.y[eid];
  
  // Calculate velocity based on facing
  let velX = 0;
  let velY = 0;
  
  switch (facing) {
    case 0: velY = -config.speed; break;
    case 1: velX = config.speed; break;
    case 2: velY = config.speed; break;
    case 3: velX = -config.speed; break;
  }
  
  // Create projectile hitbox
  createHitbox(world, eid, {
    x: posX + velX * 0.1,
    y: posY + velY * 0.1,
    width: 16,
    height: 16,
    damage: config.damage,
    knockback: 30,
    lifetime: config.range / config.speed,
    piercing: false,
  });
  
  // Set velocity for movement
  Velocity.x[eid] = velX;
  Velocity.y[eid] = velY;
}

/**
 * Clear combat data for entity (on death/respawn)
 */
export function clearPlayerCombat(eid: number): void {
  comboData.delete(eid);
}

/**
 * Sacrifice Mechanics System
 * 
 * Strategic priority targeting:
 * - Damaged enemies sacrifice themselves to heal elites
 * - Execution mechanic for low-health targets
 * - Blood magic: Player can sacrifice health for power
 * - Enemy priority AI (healers, elites prioritized)
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { Stats } from '../../core/ecs/components/stats';
import { AI } from '../../core/ecs/components/ai';
import { defineQuery } from 'bitecs';
import { showDamageNumber, triggerScreenShake } from './combat-feedback';
import { playUISound } from '../../audio';

export const enum SacrificeType {
  HealAlly = 0,
  EmpowerAlly = 1,
  Detonate = 2,
  ShieldAlly = 3,
  Summon = 4,
}

export interface SacrificeAbility {
  type: SacrificeType;
  healthCost: number; // % of current health
  range: number;
  cooldown: number;
  effectPower: number;
}

export interface SacrificeTarget {
  eid: number;
  priority: number;
  reason: string;
  estimatedDamage: number;
}

// Configuration
const SACRIFICE_CONFIG = {
  enemy: {
    healThreshold: 0.3,      // Sacrifice when below 30% HP
    healAllyThreshold: 0.5,  // Heal allies below 50%
    sacrificeRange: 80,
    healAmount: 0.4,         // % of max HP transferred
    detonateHealthPercent: 0.2,
  },
  player: {
    bloodMagicRatio: 2,      // 1 HP = 2 damage
    minSacrificeHealth: 20,  // Can't go below this
    empowerDuration: 10,
  },
};

const aiQuery = defineQuery([AI, Position, Health, Stats]);

/**
 * Check and execute enemy sacrifices
 */
export function updateEnemySacrifices(world: GameWorld, _deltaTime: number): void {
  const agents = aiQuery(world);
  
  for (const eid of agents) {
    if (Health.current[eid] <= 0) continue;
    
    const healthPercent = Health.current[eid] / Health.max[eid];
    
    // Check if this agent should sacrifice
    if (healthPercent <= SACRIFICE_CONFIG.enemy.healThreshold) {
      // Find valid sacrifice target
      const target = findSacrificeTarget(world, eid);
      
      if (target && target.priority > 5) {
        executeSacrifice(world, eid, target);
      }
    }
  }
}

/**
 * Find best target for sacrifice
 */
function findSacrificeTarget(world: GameWorld, sacrificerEid: number): SacrificeTarget | null {
  const sx = Position.x[sacrificerEid];
  const sy = Position.y[sacrificerEid];
  const rangeSq = SACRIFICE_CONFIG.enemy.sacrificeRange ** 2;
  
  let bestTarget: SacrificeTarget | null = null;
  let bestPriority = 0;
  
  const agents = aiQuery(world);
  
  for (const eid of agents) {
    if (eid === sacrificerEid) continue;
    if (Health.current[eid] <= 0) continue;
    
    const dx = Position.x[eid] - sx;
    const dy = Position.y[eid] - sy;
    const distSq = dx * dx + dy * dy;
    
    if (distSq > rangeSq) continue;
    
    // Calculate priority
    let priority = 0;
    let reason = '';
    
    const allyHealthPercent = Health.current[eid] / Health.max[eid];
    
    // High priority: Elite enemies low on health
    if (AI.behavior[eid] === 4 && allyHealthPercent < 0.5) { // 4 = Boss
      priority = 10;
      reason = 'heal_elite';
    }
    // Medium priority: Any ally low on health
    else if (allyHealthPercent < SACRIFICE_CONFIG.enemy.healAllyThreshold) {
      priority = 6;
      reason = 'heal_ally';
    }
    // Low priority: Empower nearby ally
    else if (allyHealthPercent > 0.8) {
      priority = 3;
      reason = 'empower';
    }
    
    if (priority > bestPriority) {
      bestPriority = priority;
      bestTarget = {
        eid,
        priority,
        reason,
        estimatedDamage: Health.current[sacrificerEid] * 0.5,
      };
    }
  }
  
  return bestTarget;
}

/**
 * Execute sacrifice
 */
function executeSacrifice(_world: GameWorld, sacrificerEid: number, target: SacrificeTarget): void {
  const sx = Position.x[sacrificerEid];
  const sy = Position.y[sacrificerEid];
  
  switch (target.reason) {
    case 'heal_elite':
    case 'heal_ally':
      // Transfer health
      const healAmount = Health.max[sacrificerEid] * SACRIFICE_CONFIG.enemy.healAmount;
      Health.current[target.eid] = Math.min(
        Health.max[target.eid],
        Health.current[target.eid] + healAmount
      );
      
      // Kill sacrificer
      Health.current[sacrificerEid] = 0;
      
      // Visuals
      showDamageNumber(sx, sy, Math.floor(healAmount), false);
      break;
      
    case 'empower':
      // Buff ally and die
      Stats.attack[target.eid] *= 1.3;
      Health.current[sacrificerEid] = 0;
      break;
      
    default:
      // Default: Detonate
      // Would create AOE hitbox
      Health.current[sacrificerEid] = 0;
      break;
  }
  
  // Visual feedback
  triggerScreenShake(0.3, 0.3);
  playUISound('open');
  
  window.dispatchEvent(new CustomEvent('sacrifice:executed', {
    detail: { sacrificer: sacrificerEid, target: target.eid, reason: target.reason }
  }));
}

/**
 * Player Blood Magic - Sacrifice health for power
 */
export function playerBloodSacrifice(
  _world: GameWorld,
  playerEid: number,
  healthSacrificed: number
): { damageBonus: number; duration: number } | null {
  const currentHealth = Health.current[playerEid];
  const minHealth = SACRIFICE_CONFIG.player.minSacrificeHealth;
  
  // Check if sacrifice is possible
  if (currentHealth - healthSacrificed < minHealth) {
    return null;
  }
  
  // Take health
  Health.current[playerEid] -= healthSacrificed;
  
  // Calculate bonus
  const damageBonus = healthSacrificed * SACRIFICE_CONFIG.player.bloodMagicRatio;
  const duration = SACRIFICE_CONFIG.player.empowerDuration;
  
  // Visual
  showDamageNumber(
    Position.x[playerEid],
    Position.y[playerEid] - 20,
    -healthSacrificed,
    false
  );
  
  triggerScreenShake(0.2, 0.5);
  playUISound('confirm');
  
  // Apply temporary buff
  // Would add status effect or temporary stat buff
  
  return { damageBonus, duration };
}

/**
 * Execution mechanic - Bonus damage vs low health enemies
 */
export function calculateExecutionDamage(
  _attackerEid: number,
  targetEid: number,
  baseDamage: number
): number {
  const targetHealthPercent = Health.current[targetEid] / Health.max[targetEid];
  
  // Below 20%: 2x damage
  if (targetHealthPercent <= 0.2) {
    return baseDamage * 2;
  }
  // Below 30%: 1.5x damage
  if (targetHealthPercent <= 0.3) {
    return baseDamage * 1.5;
  }
  // Below 50%: 1.2x damage
  if (targetHealthPercent <= 0.5) {
    return baseDamage * 1.2;
  }
  
  return baseDamage;
}

/**
 * Get execution bonus multiplier
 */
export function getExecutionMultiplier(targetEid: number): number {
  const healthPercent = Health.current[targetEid] / Health.max[targetEid];
  
  if (healthPercent <= 0.2) return 2.0;
  if (healthPercent <= 0.3) return 1.5;
  if (healthPercent <= 0.5) return 1.2;
  return 1.0;
}

/**
 * Find priority targets for player
 */
export function findPriorityTargets(world: GameWorld, centerX: number, centerY: number, radius: number): SacrificeTarget[] {
  const targets: SacrificeTarget[] = [];
  const radiusSq = radius * radius;
  
  const agents = aiQuery(world);
  
  for (const eid of agents) {
    if (Health.current[eid] <= 0) continue;
    
    const dx = Position.x[eid] - centerX;
    const dy = Position.y[eid] - centerY;
    
    if (dx * dx + dy * dy > radiusSq) continue;
    
    let priority = 0;
    let reason = '';
    
    // High priority: Low health (prevent sacrifice)
    const healthPercent = Health.current[eid] / Health.max[eid];
    if (healthPercent <= 0.3) {
      priority = 10;
      reason = 'execute_before_sacrifice';
    }
    // High priority: Healers
    else if (AI.behavior[eid] === 3) { // 3 = Support
      priority = 9;
      reason = 'healer';
    }
    // High priority: Elites
    else if (AI.behavior[eid] === 4) { // 4 = Boss
      priority = 8;
      reason = 'elite';
    }
    // Medium priority: Groups (AOE opportunity)
    else {
      const nearby = countNearbyEnemies(world, eid, 60);
      if (nearby >= 3) {
        priority = 6;
        reason = 'aoe_opportunity';
      }
    }
    
    if (priority > 0) {
      targets.push({
        eid,
        priority,
        reason,
        estimatedDamage: Stats.attack[eid],
      });
    }
  }
  
  // Sort by priority
  targets.sort((a, b) => b.priority - a.priority);
  
  return targets;
}

/**
 * Count nearby enemies
 */
function countNearbyEnemies(world: GameWorld, eid: number, radius: number): number {
  const x = Position.x[eid];
  const y = Position.y[eid];
  const radiusSq = radius * radius;
  let count = 0;
  
  const agents = aiQuery(world);
  
  for (const other of agents) {
    if (other === eid) continue;
    if (Health.current[other] <= 0) continue;
    
    const dx = Position.x[other] - x;
    const dy = Position.y[other] - y;
    if (dx * dx + dy * dy <= radiusSq) {
      count++;
    }
  }
  
  return count;
}

/**
 * Check if enemy is attempting to sacrifice
 */
export function isSacrificing(_eid: number): boolean {
  // Would check if agent is in sacrifice animation/state
  return false;
}

/**
 * Interrupt sacrifice attempt
 */
export function interruptSacrifice(_eid: number): boolean {
  // Would stun or cancel sacrifice
  return false;
}

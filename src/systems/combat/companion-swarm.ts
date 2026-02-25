/**
 * Companion Agent Swarm
 * 
 * Summoned friendly agents that fight alongside player:
 * - Autonomous AI with individual behaviors
 * - Formation following or free-roam modes
 * - Upgradeable stats and abilities
 * - Tactical commands (attack, defend, hold)
 * - Synergies with player skills
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';

export const enum CompanionType {
  Bee = 0,        // Fast, low HP, swarms enemies
  Wolf = 1,       // Balanced melee
  Bear = 2,       // Tanky, taunts
  Raven = 3,      // Ranged, scouts
  Spirit = 4,     // Heals player
  Golem = 5,      // Very tanky, slow
}

export const enum CompanionCommand {
  Follow = 0,     // Stay near player
  Attack = 1,     // Aggressive hunting
  Defend = 2,     // Protect player
  Hold = 3,       // Stay in place
  Scout = 4,      // Explore and report
}

export interface CompanionAgent {
  eid: number;
  type: CompanionType;
  name: string;
  level: number;
  experience: number;
  
  // Stats (scale with level)
  baseHealth: number;
  baseDamage: number;
  baseSpeed: number;
  
  // Behavior
  command: CompanionCommand;
  targetEid: number | null;
  formationPosition: { x: number; y: number };
  
  // Cooldowns
  specialCooldown: number;
  attackCooldown: number;
  
  // Lifetime
  isPermanent: boolean;
  lifetime: number;
  maxLifetime: number;
}

export interface CompanionSwarm {
  ownerEid: number;
  companions: Map<number, CompanionAgent>; // eid -> companion
  maxCompanions: number;
  formation: 'circle' | 'line' | 'wedge' | 'scatter';
  globalCommand: CompanionCommand;
}

const companionSwarms = new Map<number, CompanionSwarm>();

// Configuration
const COMPANION_CONFIG: Record<CompanionType, {
  name: string;
  baseHealth: number;
  baseDamage: number;
  baseSpeed: number;
  attackRange: number;
  attackCooldown: number;
  specialAbility: string;
  specialCooldown: number;
  lifespan: number; // 0 = permanent
  maxCount: number;
}> = {
  [CompanionType.Bee]: {
    name: "Summoned Bee",
    baseHealth: 20,
    baseDamage: 8,
    baseSpeed: 120,
    attackRange: 30,
    attackCooldown: 0.5,
    specialAbility: 'swarm_sting',
    specialCooldown: 5,
    lifespan: 30,
    maxCount: 8,
  },
  [CompanionType.Wolf]: {
    name: "Spirit Wolf",
    baseHealth: 60,
    baseDamage: 15,
    baseSpeed: 100,
    attackRange: 40,
    attackCooldown: 1,
    specialAbility: 'pack_hunt',
    specialCooldown: 8,
    lifespan: 0,
    maxCount: 3,
  },
  [CompanionType.Bear]: {
    name: "Dire Bear",
    baseHealth: 150,
    baseDamage: 25,
    baseSpeed: 70,
    attackRange: 50,
    attackCooldown: 1.5,
    specialAbility: 'taunt',
    specialCooldown: 10,
    lifespan: 0,
    maxCount: 2,
  },
  [CompanionType.Raven]: {
    name: "Shadow Raven",
    baseHealth: 30,
    baseDamage: 12,
    baseSpeed: 140,
    attackRange: 120,
    attackCooldown: 1.2,
    specialAbility: 'scout',
    specialCooldown: 15,
    lifespan: 60,
    maxCount: 4,
  },
  [CompanionType.Spirit]: {
    name: "Life Spirit",
    baseHealth: 40,
    baseDamage: 5,
    baseSpeed: 90,
    attackRange: 60,
    attackCooldown: 2,
    specialAbility: 'heal',
    specialCooldown: 6,
    lifespan: 45,
    maxCount: 2,
  },
  [CompanionType.Golem]: {
    name: "Stone Golem",
    baseHealth: 300,
    baseDamage: 20,
    baseSpeed: 50,
    attackRange: 60,
    attackCooldown: 2,
    specialAbility: 'ground_slam',
    specialCooldown: 12,
    lifespan: 0,
    maxCount: 1,
  },
};

/**
 * Initialize companion swarm for player
 */
export function initCompanionSwarm(ownerEid: number): CompanionSwarm {
  const swarm: CompanionSwarm = {
    ownerEid,
    companions: new Map(),
    maxCompanions: 4,
    formation: 'circle',
    globalCommand: CompanionCommand.Follow,
  };
  
  companionSwarms.set(ownerEid, swarm);
  return swarm;
}

/**
 * Summon a companion
 */
export function summonCompanion(
  _world: GameWorld,
  ownerEid: number,
  type: CompanionType,
  isPermanent: boolean = false
): boolean {
  const swarm = companionSwarms.get(ownerEid);
  if (!swarm) return false;

  const config = COMPANION_CONFIG[type];
  
  // Check count limits
  const currentOfType = Array.from(swarm.companions.values())
    .filter(c => c.type === type).length;
  if (currentOfType >= config.maxCount) return false;
  if (swarm.companions.size >= swarm.maxCompanions) return false;

  // Create entity (would integrate with entity creation)
  const eid = -1; // Placeholder - would create actual entity

  const companion: CompanionAgent = {
    eid,
    type,
    name: config.name,
    level: 1,
    experience: 0,
    baseHealth: config.baseHealth,
    baseDamage: config.baseDamage,
    baseSpeed: config.baseSpeed,
    command: swarm.globalCommand,
    targetEid: null,
    formationPosition: { x: 0, y: 0 },
    specialCooldown: 0,
    attackCooldown: 0,
    isPermanent,
    lifetime: config.lifespan,
    maxLifetime: config.lifespan,
  };

  swarm.companions.set(eid, companion);

  // Visual effect
  window.dispatchEvent(new CustomEvent('companion:summoned', {
    detail: { ownerEid, companionType: type, companionEid: eid }
  }));

  return true;
}

/**
 * Update companion swarm
 */
export function updateCompanionSwarm(world: GameWorld, deltaTime: number): void {
  for (const swarm of companionSwarms.values()) {
    const ownerX = Position.x[swarm.ownerEid];
    const ownerY = Position.y[swarm.ownerEid];

    // Update formation positions
    updateFormation(swarm, ownerX, ownerY);

    // Update each companion
    for (const [eid, companion] of swarm.companions.entries()) {
      // Check if companion still exists
      // if (!entityExists(eid)) {
      //   swarm.companions.delete(eid);
      //   continue;
      // }

      // Update cooldowns
      if (companion.specialCooldown > 0) {
        companion.specialCooldown -= deltaTime;
      }
      if (companion.attackCooldown > 0) {
        companion.attackCooldown -= deltaTime;
      }

      // Update lifetime for temporary companions
      if (!companion.isPermanent && companion.lifetime > 0) {
        companion.lifetime -= deltaTime;
        if (companion.lifetime <= 0) {
          despawnCompanion(swarm, eid);
          continue;
        }
      }

      // Execute behavior based on command
      executeCompanionBehavior(world, companion, swarm, deltaTime);

      // Use special ability if ready
      if (companion.specialCooldown <= 0) {
        useSpecialAbility(world, companion);
      }
    }
  }
}

/**
 * Update formation positions
 */
function updateFormation(swarm: CompanionSwarm, centerX: number, centerY: number): void {
  const companions = Array.from(swarm.companions.values());
  const count = companions.length;

  for (let i = 0; i < count; i++) {
    const companion = companions[i];
    
    switch (swarm.formation) {
      case 'circle':
        const angle = (i / count) * Math.PI * 2;
        companion.formationPosition = {
          x: centerX + Math.cos(angle) * 50,
          y: centerY + Math.sin(angle) * 50,
        };
        break;
      
      case 'line':
        companion.formationPosition = {
          x: centerX + (i - count / 2) * 40,
          y: centerY + 40,
        };
        break;
      
      case 'wedge':
        const row = Math.floor(Math.sqrt(i));
        const col = i - row * row;
        companion.formationPosition = {
          x: centerX + (col - row / 2) * 35,
          y: centerY + 50 + row * 35,
        };
        break;
      
      case 'scatter':
        companion.formationPosition = {
          x: centerX + (Math.random() - 0.5) * 100,
          y: centerY + (Math.random() - 0.5) * 100,
        };
        break;
    }
  }
}

/**
 * Execute companion behavior
 */
function executeCompanionBehavior(
  world: GameWorld,
  companion: CompanionAgent,
  swarm: CompanionSwarm,
  deltaTime: number
): void {
  const ownerX = Position.x[swarm.ownerEid];
  const ownerY = Position.y[swarm.ownerEid];

  switch (companion.command) {
    case CompanionCommand.Follow:
      // Move to formation position
      moveToPosition(companion, companion.formationPosition.x, companion.formationPosition.y, deltaTime);
      
      // Attack nearby enemies
      const nearestEnemy = findNearestEnemy(world, companion);
      if (nearestEnemy && companion.attackCooldown <= 0) {
        attackTarget(companion, nearestEnemy);
      }
      break;

    case CompanionCommand.Attack:
      // Aggressively hunt enemies
      const target = findNearestEnemy(world, companion) || findAnyEnemy(world);
      if (target) {
        companion.targetEid = target;
        moveToEntity(companion, target, deltaTime);
        if (companion.attackCooldown <= 0) {
          attackTarget(companion, target);
        }
      }
      break;

    case CompanionCommand.Defend:
      // Stay close to player, attack threats
      moveToPosition(companion, ownerX + (Math.random() - 0.5) * 40, ownerY + (Math.random() - 0.5) * 40, deltaTime);
      
      // Attack enemies near player
      const threat = findNearestEnemyToPlayer(world, swarm.ownerEid, 100);
      if (threat && companion.attackCooldown <= 0) {
        attackTarget(companion, threat);
      }
      break;

    case CompanionCommand.Hold:
      // Stay in place, attack nearby
      if (companion.attackCooldown <= 0) {
        const nearby = findNearestEnemy(world, companion);
        if (nearby) attackTarget(companion, nearby);
      }
      break;

    case CompanionCommand.Scout:
      // Wander and report enemies
      // Would implement scouting behavior
      break;
  }
}

/**
 * Move companion to position
 */
function moveToPosition(_companion: CompanionAgent, _targetX: number, _targetY: number, _deltaTime: number): void {
  // Would update velocity/position
  // Placeholder implementation
}

/**
 * Move companion to entity
 */
function moveToEntity(companion: CompanionAgent, targetEid: number, deltaTime: number): void {
  const targetX = Position.x[targetEid];
  const targetY = Position.y[targetEid];
  moveToPosition(companion, targetX, targetY, deltaTime);
}

/**
 * Attack target
 */
function attackTarget(companion: CompanionAgent, _targetEid: number): void {
  const config = COMPANION_CONFIG[companion.type];
  
  // Deal damage
  // Would apply damage to target
  
  companion.attackCooldown = config.attackCooldown;
  
  // Trigger procs
  // triggerProc(world, companion.eid, ProcTrigger.OnHit, targetEid);
}

/**
 * Use special ability
 */
function useSpecialAbility(_world: GameWorld, companion: CompanionAgent): void {
  const config = COMPANION_CONFIG[companion.type];
  
  switch (config.specialAbility) {
    case 'swarm_sting':
      // Rapid attacks
      companion.attackCooldown = 0.1;
      break;
    
    case 'pack_hunt':
      // Damage boost when other wolves nearby
      break;
    
    case 'taunt':
      // Force enemies to attack bear
      break;
    
    case 'heal':
      // Heal owner
      break;
    
    case 'ground_slam':
      // AOE damage
      break;
  }
  
  companion.specialCooldown = config.specialCooldown;
}

/**
 * Find nearest enemy to companion
 */
function findNearestEnemy(_world: GameWorld, _companion: CompanionAgent): number | null {
  // Would query for enemies
  return null;
}

/**
 * Find any enemy
 */
function findAnyEnemy(_world: GameWorld): number | null {
  // Would query for enemies
  return null;
}

/**
 * Find nearest enemy to player
 */
function findNearestEnemyToPlayer(_world: GameWorld, _playerEid: number, _radius: number): number | null {
  // Would query for enemies near player
  return null;
}

/**
 * Set command for all companions
 */
export function setGlobalCommand(ownerEid: number, command: CompanionCommand): void {
  const swarm = companionSwarms.get(ownerEid);
  if (!swarm) return;

  swarm.globalCommand = command;
  for (const companion of swarm.companions.values()) {
    companion.command = command;
  }
}

/**
 * Set formation
 */
export function setFormation(ownerEid: number, formation: CompanionSwarm['formation']): void {
  const swarm = companionSwarms.get(ownerEid);
  if (swarm) {
    swarm.formation = formation;
  }
}

/**
 * Despawn a companion
 */
function despawnCompanion(swarm: CompanionSwarm, eid: number): void {
  const companion = swarm.companions.get(eid);
  if (!companion) return;

  // Visual effect
  window.dispatchEvent(new CustomEvent('companion:despawned', {
    detail: { eid, type: companion.type }
  }));

  // Remove entity
  // removeEntity(eid);
  
  swarm.companions.delete(eid);
}

/**
 * Dismiss all companions
 */
export function dismissAllCompanions(ownerEid: number): void {
  const swarm = companionSwarms.get(ownerEid);
  if (!swarm) return;

  for (const eid of swarm.companions.keys()) {
    despawnCompanion(swarm, eid);
  }
}

/**
 * Get companion count
 */
export function getCompanionCount(ownerEid: number): number {
  return companionSwarms.get(ownerEid)?.companions.size || 0;
}

/**
 * Clear all companion swarms
 */
export function clearCompanionSwarms(): void {
  companionSwarms.clear();
}

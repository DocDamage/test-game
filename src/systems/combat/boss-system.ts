/**
 * Boss Fight System
 * 
 * Manages boss encounters with phases, special attack patterns,
 * and weakness exploitation mechanics.
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { Stats } from '../../core/ecs/components/stats';
import { AI } from '../../core/ecs/components/ai';
import { Sprite } from '../../core/ecs/components/sprite';
import { defineQuery } from 'bitecs';
import { createHitbox, createMeleeHitbox } from './attack';
import { applyEffectFromHit } from './status-effects-system';
import { StatusType, EffectElement } from '../../core/ecs/components/status-effects';
import { triggerScreenShake } from './combat-feedback';
import { playAttackSound } from '../../audio';
import { getPlayerEntity } from '../../maps/area-manager';

// Boss phases
export const enum BossPhase {
  Phase1 = 0, // 100-70% HP
  Phase2 = 1, // 70-40% HP
  Phase3 = 2, // 40-10% HP
  Enrage = 3, // <10% HP
}

// Boss attack patterns
export const enum BossAttackPattern {
  Normal = 0,
  Sweeping = 1,   // Hits in wide arc
  Charging = 2,   // Windup then dash
  Summoning = 3,  // Spawns adds
  AOE = 4,        // Area damage
  Ranged = 5,     // Projectile
  Combo = 6,      // Multiple hits
  Ultimate = 7,   // Phase transition attack
}

// Boss configuration
export interface BossConfig {
  name: string;
  maxPhases: number;
  phaseThresholds: number[]; // HP % to trigger phase change
  attacks: BossAttackPattern[];
  weaknesses: EffectElement[];
  resistances: EffectElement[];
  immunities: StatusType[];
  summons?: string[]; // Enemy IDs to summon
  introDialog?: string;
  defeatDialog?: string;
}

// Boss state
interface BossState {
  config: BossConfig;
  currentPhase: BossPhase;
  currentPattern: BossAttackPattern;
  patternTimer: number;
  patternCooldown: number;
  attackCount: number;
  isEnraged: boolean;
  isInvulnerable: boolean;
  invulnerableTimer: number;
  summonCooldown: number;
  ultimateUsed: boolean[];
  introPlayed: boolean;
}

const bossStates = new Map<number, BossState>();
const bossQuery = defineQuery([AI, Health, Stats]);

// Boss configurations by enemy ID
export const BOSS_CONFIGS: Record<string, BossConfig> = {
  // Fire Region Boss
  inferno_king: {
    name: 'Inferno King',
    maxPhases: 3,
    phaseThresholds: [0.7, 0.4, 0.1],
    attacks: [
      BossAttackPattern.Normal,
      BossAttackPattern.Sweeping,
      BossAttackPattern.AOE,
      BossAttackPattern.Summoning,
    ],
    weaknesses: [EffectElement.Ice, EffectElement.Poison],
    resistances: [EffectElement.Fire],
    immunities: [StatusType.Burn],
    summons: ['fire_imp', 'salamander'],
    introDialog: 'You dare challenge the lord of flame?',
    defeatDialog: 'The fire... extinguished...',
  },
  // Water Region Boss
  kraken_lord: {
    name: 'Kraken Lord',
    maxPhases: 3,
    phaseThresholds: [0.7, 0.4, 0.1],
    attacks: [
      BossAttackPattern.Normal,
      BossAttackPattern.Charging,
      BossAttackPattern.AOE,
      BossAttackPattern.Ranged,
    ],
    weaknesses: [EffectElement.Lightning, EffectElement.Fire],
    resistances: [EffectElement.Ice, EffectElement.Poison],
    immunities: [StatusType.Freeze],
    summons: ['tentacle', 'water_elemental'],
  },
  // Earth Region Boss
  earth_titan: {
    name: 'Earth Titan',
    maxPhases: 4,
    phaseThresholds: [0.75, 0.5, 0.25, 0.1],
    attacks: [
      BossAttackPattern.Sweeping,
      BossAttackPattern.Charging,
      BossAttackPattern.AOE,
      BossAttackPattern.Combo,
    ],
    weaknesses: [EffectElement.Lightning, EffectElement.Magic],
    resistances: [EffectElement.Physical],
    immunities: [],
  },
  // Shadow Region Boss
  void_lord: {
    name: 'Void Lord',
    maxPhases: 3,
    phaseThresholds: [0.7, 0.4, 0.1],
    attacks: [
      BossAttackPattern.Normal,
      BossAttackPattern.Ranged,
      BossAttackPattern.Summoning,
      BossAttackPattern.Ultimate,
    ],
    weaknesses: [EffectElement.Light],
    resistances: [EffectElement.Dark, EffectElement.Physical],
    immunities: [StatusType.Fear],
    summons: ['shadow_spawn', 'void_eye'],
  },
};

/**
 * Initialize boss for entity
 */
export function initBoss(eid: number, bossId: string): boolean {
  const config = BOSS_CONFIGS[bossId];
  if (!config) return false;

  bossStates.set(eid, {
    config,
    currentPhase: BossPhase.Phase1,
    currentPattern: BossAttackPattern.Normal,
    patternTimer: 0,
    patternCooldown: 2,
    attackCount: 0,
    isEnraged: false,
    isInvulnerable: false,
    invulnerableTimer: 0,
    summonCooldown: 0,
    ultimateUsed: [false, false, false, false],
    introPlayed: false,
  });

  // Scale boss stats
  const baseHealth = Health.max[eid];
  Health.max[eid] = baseHealth * 5; // 5x health
  Health.current[eid] = Health.max[eid];

  return true;
}

/**
 * Boss system update
 */
export function bossSystem(world: GameWorld, deltaTime: number): void {
  const bosses = bossQuery(world);
  const playerEid = getPlayerEntity();

  for (const eid of bosses) {
    const state = bossStates.get(eid);
    if (!state) continue;

    // Skip if dead
    if (Health.dead[eid]) continue;

    // Check phase transition
    checkPhaseTransition(eid, state);

    // Update timers
    updateBossTimers(eid, state, deltaTime);

    // Process attack patterns
    if (playerEid) {
      processBossAttack(world, eid, state, playerEid, deltaTime);
    }

    // Update visuals
    updateBossVisuals(eid, state);
  }
}

/**
 * Check and handle phase transitions
 */
function checkPhaseTransition(eid: number, state: BossState): void {
  const hpPercent = Health.current[eid] / Health.max[eid];

  let newPhase = state.currentPhase;
  for (let i = 0; i < state.config.phaseThresholds.length; i++) {
    if (hpPercent <= state.config.phaseThresholds[i]) {
      newPhase = i as BossPhase;
    }
  }

  if (newPhase !== state.currentPhase) {
    // Phase transition
    transitionPhase(eid, state, newPhase);
  }
}

/**
 * Transition to new phase
 */
function transitionPhase(eid: number, state: BossState, newPhase: BossPhase): void {
  state.currentPhase = newPhase;
  state.isInvulnerable = true;
  state.invulnerableTimer = 3; // 3 seconds of invulnerability

  // Ultimate attack on phase transition (except first)
  if (newPhase > BossPhase.Phase1 && !state.ultimateUsed[newPhase]) {
    state.currentPattern = BossAttackPattern.Ultimate;
    state.ultimateUsed[newPhase] = true;
  }

  // Visual effects
  triggerScreenShake(0.5, 1);
  Sprite.tint[eid] = 0xff0000;

  // Enrage at final phase
  if (newPhase === BossPhase.Enrage) {
    state.isEnraged = true;
    // Increase attack speed
    Stats.speed[eid] *= 1.5;
  }

  // Dispatch event
  window.dispatchEvent(new CustomEvent('boss:phase_change', {
    detail: {
      eid,
      phase: newPhase,
      bossName: state.config.name,
    }
  }));
}

/**
 * Update boss timers
 */
function updateBossTimers(eid: number, state: BossState, deltaTime: number): void {
  if (state.patternCooldown > 0) {
    state.patternCooldown -= deltaTime;
  }

  if (state.invulnerableTimer > 0) {
    state.invulnerableTimer -= deltaTime;
    if (state.invulnerableTimer <= 0) {
      state.isInvulnerable = false;
      Sprite.tint[eid] = 0xffffff;
    }
  }

  if (state.summonCooldown > 0) {
    state.summonCooldown -= deltaTime;
  }
}

/**
 * Process boss attack patterns
 */
function processBossAttack(
  world: GameWorld,
  eid: number,
  state: BossState,
  playerEid: number,
  _deltaTime: number
): void {
  if (state.isInvulnerable) return;
  if (state.patternCooldown > 0) return;

  // Check distance to player
  const dx = Position.x[playerEid] - Position.x[eid];
  const dy = Position.y[playerEid] - Position.y[eid];
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Choose attack based on pattern and distance
  const attack = chooseAttack(eid, state, dist);

  // Execute attack
  executeBossAttack(world, eid, state, playerEid, attack);

  // Set cooldown
  state.patternCooldown = state.isEnraged ? 1.5 : 2.5;
  state.attackCount++;
}

/**
 * Choose attack based on state and distance
 */
function chooseAttack(_eid: number, state: BossState, dist: number): BossAttackPattern {
  // If ultimate is queued, use it
  if (state.currentPattern === BossAttackPattern.Ultimate) {
    return BossAttackPattern.Ultimate;
  }

  // Phase-based attack selection
  const availableAttacks = [...state.config.attacks];

  // Add phase-specific attacks
  if (state.currentPhase >= BossPhase.Phase2) {
    availableAttacks.push(BossAttackPattern.Combo);
  }

  // Distance-based selection
  if (dist < 50) {
    // Close range - prefer melee attacks
    const meleeAttacks = availableAttacks.filter(a => 
      a !== BossAttackPattern.Ranged && a !== BossAttackPattern.Summoning
    );
    if (meleeAttacks.length > 0) {
      return meleeAttacks[Math.floor(Math.random() * meleeAttacks.length)];
    }
  } else if (dist > 150) {
    // Long range - prefer ranged or charge
    const rangedAttacks = availableAttacks.filter(a => 
      a === BossAttackPattern.Ranged || a === BossAttackPattern.Charging
    );
    if (rangedAttacks.length > 0) {
      return rangedAttacks[Math.floor(Math.random() * rangedAttacks.length)];
    }
  }

  // Random from available
  return availableAttacks[Math.floor(Math.random() * availableAttacks.length)];
}

/**
 * Execute boss attack
 */
function executeBossAttack(
  world: GameWorld,
  eid: number,
  state: BossState,
  playerEid: number,
  attack: BossAttackPattern
): void {
  const damage = Stats.attack[eid] * (state.isEnraged ? 1.5 : 1);

  switch (attack) {
    case BossAttackPattern.Normal:
      createMeleeHitbox(world, eid, {
        range: 50,
        width: 40,
        damage: damage,
        knockback: 80,
      });
      break;

    case BossAttackPattern.Sweeping:
      // Wide arc attack
      createHitbox(world, eid, {
        x: Position.x[eid],
        y: Position.y[eid],
        width: 100,
        height: 60,
        damage: damage * 1.2,
        knockback: 100,
        lifetime: 0.3,
        piercing: true,
      });
      break;

    case BossAttackPattern.Charging:
      // Dash towards player
      const angle = Math.atan2(
        Position.y[playerEid] - Position.y[eid],
        Position.x[playerEid] - Position.x[eid]
      );
      const speed = 300;
      
      const velocity = require('../../core/ecs/components/velocity').Velocity;
      velocity.x[eid] = Math.cos(angle) * speed;
      velocity.y[eid] = Math.sin(angle) * speed;

      // Hitbox during charge
      createMeleeHitbox(world, eid, {
        range: 40,
        width: 30,
        damage: damage * 1.5,
        knockback: 150,
      });
      break;

    case BossAttackPattern.Summoning:
      if (state.summonCooldown <= 0 && state.config.summons) {
        summonMinions(world, eid, state);
        state.summonCooldown = 15;
      }
      break;

    case BossAttackPattern.AOE:
      createHitbox(world, eid, {
        x: Position.x[eid],
        y: Position.y[eid],
        width: 120,
        height: 120,
        damage: damage * 1.3,
        knockback: 120,
        lifetime: 0.5,
        piercing: true,
      });
      triggerScreenShake(0.3, 0.5);
      break;

    case BossAttackPattern.Ranged:
      // Projectile towards player
      const dx = Position.x[playerEid] - Position.x[eid];
      const dy = Position.y[playerEid] - Position.y[eid];
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 0) {
        createHitbox(world, eid, {
          x: Position.x[eid] + (dx / dist) * 30,
          y: Position.y[eid] + (dy / dist) * 30,
          width: 20,
          height: 20,
          damage: damage * 0.8,
          knockback: 50,
          lifetime: 2,
          piercing: false,
        });
      }
      break;

    case BossAttackPattern.Combo:
      // Three quick attacks
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          createMeleeHitbox(world, eid, {
            range: 45,
            width: 35,
            damage: damage * 0.7,
            knockback: 60,
          });
        }, i * 200);
      }
      break;

    case BossAttackPattern.Ultimate:
      executeUltimate(world, eid, state);
      break;
  }

  playAttackSound('sword');
}

/**
 * Execute ultimate attack
 */
function executeUltimate(world: GameWorld, eid: number, _state: BossState): void {
  // Large AOE with warning
  triggerScreenShake(0.8, 2);

  // Delayed damage
  setTimeout(() => {
    createHitbox(world, eid, {
      x: Position.x[eid],
      y: Position.y[eid],
      width: 200,
      height: 200,
      damage: Stats.attack[eid] * 2,
      knockback: 200,
      lifetime: 1,
      piercing: true,
    });

    // Apply status effect
    const playerEid = getPlayerEntity();
    if (playerEid) {
      applyEffectFromHit(
        playerEid,
        eid,
        StatusType.Stun,
        0,
        2,
        1,
        EffectElement.Physical
      );
    }
  }, 1000);
}

/**
 * Summon minions
 */
function summonMinions(world: GameWorld, bossEid: number, state: BossState): void {
  if (!state.config.summons || state.config.summons.length === 0) return;

  const { spawnEnemy } = require('../../maps/entity-spawner');
  
  const count = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < count; i++) {
    const enemyId = state.config.summons[Math.floor(Math.random() * state.config.summons.length)];
    const offsetX = (Math.random() - 0.5) * 100;
    const offsetY = (Math.random() - 0.5) * 100;
    
    spawnEnemy(world, enemyId, {
      x: Position.x[bossEid] + offsetX,
      y: Position.y[bossEid] + offsetY,
    });
  }
}

/**
 * Update boss visual effects
 */
function updateBossVisuals(eid: number, state: BossState): void {
  // Pulsing effect in enrage
  if (state.isEnraged) {
    const pulse = Math.sin(performance.now() / 100) * 0.3 + 0.7;
    Sprite.alpha[eid] = pulse;
  }

  // Flash during invulnerability
  if (state.isInvulnerable) {
    const flash = Math.floor(performance.now() / 100) % 2 === 0;
    Sprite.tint[eid] = flash ? 0xffffff : 0x888888;
  }
}

/**
 * Check if entity is a boss
 */
export function isBoss(eid: number): boolean {
  return bossStates.has(eid);
}

/**
 * Get boss current phase
 */
export function getBossPhase(eid: number): BossPhase | null {
  return bossStates.get(eid)?.currentPhase ?? null;
}

/**
 * Get boss health percentage
 */
export function getBossHealthPercent(eid: number): number {
  return bossStates.has(eid) ? Health.current[eid] / Health.max[eid] : 0;
}

/**
 * Deal bonus damage to boss from weakness
 */
export function applyWeaknessBonus(eid: number, element: EffectElement, baseDamage: number): number {
  const state = bossStates.get(eid);
  if (!state) return baseDamage;

  if (state.config.weaknesses.includes(element)) {
    // 50% bonus damage
    return baseDamage * 1.5;
  }

  if (state.config.resistances.includes(element)) {
    // 50% reduced damage
    return baseDamage * 0.5;
  }

  return baseDamage;
}

/**
 * Clear boss system
 */
export function clearBossSystem(): void {
  bossStates.clear();
}

/**
 * Get active boss count
 */
export function getActiveBossCount(): number {
  return bossStates.size;
}

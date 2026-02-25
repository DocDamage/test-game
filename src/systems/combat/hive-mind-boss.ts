/**
 * Hive Mind Boss System
 * 
 * Central controller boss that links to minions via neural network:
 * - Boss shares buffs with linked minions
 * - Damage can be distributed across network
 * - Neural links are visual connections
 * - Destroying links weakens minions
 * - Breaking enough links stuns boss
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { Stats } from '../../core/ecs/components/stats';
import { AIState, setState } from '../../core/ecs/components/ai';
import { triggerScreenShake, showDamageNumber } from './combat-feedback';
import { playUISound } from '../../audio';

export interface NeuralLink {
  id: number;
  bossEid: number;
  minionEid: number;
  health: number;
  maxHealth: number;
  buffStrength: number; // 0-1, affects shared buffs
  isActive: boolean;
}

export interface HiveMindBoss {
  bossEid: number;
  links: Map<number, NeuralLink>; // minionEid -> link
  maxLinks: number;
  neuralEnergy: number; // Resource for abilities
  maxNeuralEnergy: number;
  phase: number;
  
  // Shared buffs
  sharedDamageReduction: number;
  sharedSpeedBonus: number;
  sharedAttackBonus: number;
  
  // State
  isStunned: boolean;
  stunTimer: number;
  linkBreakStunThreshold: number; // Break this many links to stun
}

const hiveMinds = new Map<number, HiveMindBoss>();
const linksById = new Map<number, NeuralLink>();
let nextLinkId = 1;

// Configuration
const HIVE_CONFIG = {
  linkHealth: 50,
  linkRange: 200,
  maxLinksPerBoss: 8,
  neuralRegenRate: 5, // per second
  neuralAbilityCost: 30,
  
  // Buff values per active link
  damageReductionPerLink: 0.05, // 5% per link (max 40%)
  speedBonusPerLink: 0.08,      // 8% per link
  attackBonusPerLink: 0.1,      // 10% per link
  
  // Stun mechanics
  stunDuration: 5,
  linksToBreakForStun: 3,
  stunRecoveryTime: 10,
};

/**
 * Initialize hive mind boss
 */
export function initHiveMindBoss(bossEid: number): HiveMindBoss {
  const hiveMind: HiveMindBoss = {
    bossEid,
    links: new Map(),
    maxLinks: HIVE_CONFIG.maxLinksPerBoss,
    neuralEnergy: 100,
    maxNeuralEnergy: 100,
    phase: 1,
    sharedDamageReduction: 0,
    sharedSpeedBonus: 0,
    sharedAttackBonus: 0,
    isStunned: false,
    stunTimer: 0,
    linkBreakStunThreshold: HIVE_CONFIG.linksToBreakForStun,
  };

  hiveMinds.set(bossEid, hiveMind);
  return hiveMind;
}

/**
 * Create neural link between boss and minion
 */
export function createNeuralLink(bossEid: number, minionEid: number): NeuralLink | null {
  const hiveMind = hiveMinds.get(bossEid);
  if (!hiveMind) return null;
  if (hiveMind.links.size >= hiveMind.maxLinks) return null;
  if (hiveMind.links.has(minionEid)) return null;

  const linkId = nextLinkId++;
  const link: NeuralLink = {
    id: linkId,
    bossEid,
    minionEid,
    health: HIVE_CONFIG.linkHealth,
    maxHealth: HIVE_CONFIG.linkHealth,
    buffStrength: 1.0,
    isActive: true,
  };

  hiveMind.links.set(minionEid, link);
  linksById.set(linkId, link);

  // Apply initial buffs to minion
  applyLinkBuffs(minionEid, hiveMind);

  // Visual effect
  window.dispatchEvent(new CustomEvent('hivemind:link_created', {
    detail: { linkId, bossEid, minionEid }
  }));

  return link;
}

/**
 * Update hive mind system
 */
export function updateHiveMinds(world: GameWorld, deltaTime: number): void {
  for (const hiveMind of hiveMinds.values()) {
    // Update stun state
    if (hiveMind.isStunned) {
      hiveMind.stunTimer -= deltaTime;
      if (hiveMind.stunTimer <= 0) {
        recoverFromStun(hiveMind);
      }
      continue; // Skip other updates while stunned
    }

    // Regenerate neural energy
    hiveMind.neuralEnergy = Math.min(
      hiveMind.maxNeuralEnergy,
      hiveMind.neuralEnergy + HIVE_CONFIG.neuralRegenRate * deltaTime
    );

    // Update shared buffs based on active links
    updateSharedBuffs(hiveMind);

    // Update link positions and validate range
    validateLinks(world, hiveMind);

    // Use neural abilities if enough energy
    if (hiveMind.neuralEnergy >= HIVE_CONFIG.neuralAbilityCost) {
      considerNeuralAbility(world, hiveMind);
    }
  }
}

/**
 * Update shared buff values
 */
function updateSharedBuffs(hiveMind: HiveMindBoss): void {
  const activeLinkCount = Array.from(hiveMind.links.values())
    .filter(l => l.isActive).length;

  hiveMind.sharedDamageReduction = Math.min(0.4, 
    activeLinkCount * HIVE_CONFIG.damageReductionPerLink);
  hiveMind.sharedSpeedBonus = activeLinkCount * HIVE_CONFIG.speedBonusPerLink;
  hiveMind.sharedAttackBonus = activeLinkCount * HIVE_CONFIG.attackBonusPerLink;
}

/**
 * Apply buffs to linked minion
 */
function applyLinkBuffs(minionEid: number, hiveMind: HiveMindBoss): void {
  // Apply speed bonus
  const baseSpeed = Stats.speed[minionEid];
  Stats.speed[minionEid] = baseSpeed * (1 + hiveMind.sharedSpeedBonus);
  
  // Apply attack bonus
  const baseAttack = Stats.attack[minionEid];
  Stats.attack[minionEid] = baseAttack * (1 + hiveMind.sharedAttackBonus);
}

/**
 * Remove buffs from minion
 */
function removeLinkBuffs(minionEid: number, hiveMind: HiveMindBoss): void {
  // Reverse the buffs
  Stats.speed[minionEid] = Stats.speed[minionEid] / (1 + hiveMind.sharedSpeedBonus);
  Stats.attack[minionEid] = Stats.attack[minionEid] / (1 + hiveMind.sharedAttackBonus);
}

/**
 * Validate links (break if out of range)
 */
function validateLinks(_world: GameWorld, hiveMind: HiveMindBoss): void {
  const bossX = Position.x[hiveMind.bossEid];
  const bossY = Position.y[hiveMind.bossEid];
  const rangeSq = HIVE_CONFIG.linkRange ** 2;

  for (const [minionEid, link] of hiveMind.links.entries()) {
    if (!link.isActive) continue;

    const minionX = Position.x[minionEid];
    const minionY = Position.y[minionEid];
    const dx = minionX - bossX;
    const dy = minionY - bossY;

    // Break link if out of range
    if (dx * dx + dy * dy > rangeSq) {
      breakLink(hiveMind, link, 'range');
    }

    // Break link if minion dies
    if (Health.current[minionEid] <= 0) {
      breakLink(hiveMind, link, 'death');
    }
  }
}

/**
 * Damage a neural link
 */
export function damageNeuralLink(linkId: number, damage: number): boolean {
  const link = linksById.get(linkId);
  if (!link || !link.isActive) return false;

  link.health -= damage;
  link.buffStrength = link.health / link.maxHealth;

  if (link.health <= 0) {
    const hiveMind = hiveMinds.get(link.bossEid);
    if (hiveMind) {
      breakLink(hiveMind, link, 'damage');
    }
    return true; // Link destroyed
  }

  return false; // Link damaged but active
}

/**
 * Break a neural link
 */
function breakLink(
  hiveMind: HiveMindBoss,
  link: NeuralLink,
  reason: 'range' | 'death' | 'damage'
): void {
  link.isActive = false;
  hiveMind.links.delete(link.minionEid);
  linksById.delete(link.id);

  // Remove buffs from minion
  removeLinkBuffs(link.minionEid, hiveMind);

  // Minion becomes confused/weak
  setState(link.minionEid, AIState.Stunned);
  
  // Visual effect
  window.dispatchEvent(new CustomEvent('hivemind:link_broken', {
    detail: { linkId: link.id, reason, bossEid: hiveMind.bossEid }
  }));

  // Check for stun threshold
  checkStunThreshold(hiveMind);
}

/**
 * Check if enough links broken to stun boss
 */
function checkStunThreshold(hiveMind: HiveMindBoss): void {
  const brokenForStun = hiveMind.linkBreakStunThreshold;
  const linksLost = hiveMind.maxLinks - hiveMind.links.size;

  if (linksLost >= brokenForStun && !hiveMind.isStunned) {
    stunBoss(hiveMind);
  }
}

/**
 * Stun the boss (vulnerable phase)
 */
function stunBoss(hiveMind: HiveMindBoss): void {
  hiveMind.isStunned = true;
  hiveMind.stunTimer = HIVE_CONFIG.stunDuration;
  setState(hiveMind.bossEid, AIState.Stunned);

  // All remaining links break
  for (const link of hiveMind.links.values()) {
    link.isActive = false;
    removeLinkBuffs(link.minionEid, hiveMind);
  }
  hiveMind.links.clear();

  // Visual effects
  triggerScreenShake(0.8, 1.0);
  playUISound('open');

  window.dispatchEvent(new CustomEvent('hivemind:boss_stunned', {
    detail: { bossEid: hiveMind.bossEid, duration: HIVE_CONFIG.stunDuration }
  }));
}

/**
 * Recover from stun
 */
function recoverFromStun(hiveMind: HiveMindBoss): void {
  hiveMind.isStunned = false;
  hiveMind.linkBreakStunThreshold += 2; // Harder to stun next time
  setState(hiveMind.bossEid, AIState.Attack);

  // Try to re-establish links
  window.dispatchEvent(new CustomEvent('hivemind:boss_recovered', {
    detail: { bossEid: hiveMind.bossEid }
  }));
}

/**
 * Consider using neural abilities
 */
function considerNeuralAbility(world: GameWorld, hiveMind: HiveMindBoss): void {
  // Prioritize abilities based on situation
  const bossHealthPercent = Health.current[hiveMind.bossEid] / Health.max[hiveMind.bossEid];
  
  if (bossHealthPercent < 0.3 && hiveMind.links.size > 0) {
    // Emergency: Drain health from minions
    useHealthDrain(hiveMind);
  } else if (hiveMind.links.size < 3) {
    // Need more links: Summon new minions
    useSummonMinions(world, hiveMind);
  } else {
    // Buff existing minions
    useBuffMinions(hiveMind);
  }
}

/**
 * Drain health from linked minions to heal boss
 */
function useHealthDrain(hiveMind: HiveMindBoss): void {
  const drainPerMinion = 20;
  let totalDrained = 0;

  for (const link of hiveMind.links.values()) {
    if (Health.current[link.minionEid] > drainPerMinion) {
      Health.current[link.minionEid] -= drainPerMinion;
      totalDrained += drainPerMinion;
      
      // Visual
      showDamageNumber(
        Position.x[link.minionEid],
        Position.y[link.minionEid],
        drainPerMinion,
        false
      );
    }
  }

  // Heal boss
  Health.current[hiveMind.bossEid] = Math.min(
    Health.max[hiveMind.bossEid],
    Health.current[hiveMind.bossEid] + totalDrained
  );

  hiveMind.neuralEnergy -= HIVE_CONFIG.neuralAbilityCost;
}

/**
 * Summon new minions
 */
function useSummonMinions(_world: GameWorld, hiveMind: HiveMindBoss): void {
  // Would spawn new entities
  // For now, just energy cost
  hiveMind.neuralEnergy -= HIVE_CONFIG.neuralAbilityCost;
  
  window.dispatchEvent(new CustomEvent('hivemind:summon', {
    detail: { bossEid: hiveMind.bossEid, count: 2 }
  }));
}

/**
 * Buff all linked minions
 */
function useBuffMinions(hiveMind: HiveMindBoss): void {
  for (const link of hiveMind.links.values()) {
    // Temporary buff
    link.buffStrength = Math.min(1.5, link.buffStrength + 0.3);
  }

  hiveMind.neuralEnergy -= HIVE_CONFIG.neuralAbilityCost;

  window.dispatchEvent(new CustomEvent('hivemind:buff', {
    detail: { bossEid: hiveMind.bossEid }
  }));
}

/**
 * Damage distribution - linked minions share boss damage
 */
export function onBossDamaged(bossEid: number, damage: number): number {
  const hiveMind = hiveMinds.get(bossEid);
  if (!hiveMind || hiveMind.links.size === 0) return damage;

  // Calculate damage reduction from links
  const reducedDamage = damage * (1 - hiveMind.sharedDamageReduction);
  
  // Distribute some damage to linked minions
  const damageToDistribute = damage * 0.3; // 30% distributed
  const damagePerMinion = damageToDistribute / hiveMind.links.size;

  for (const link of hiveMind.links.values()) {
    Health.current[link.minionEid] -= damagePerMinion;
    
    showDamageNumber(
      Position.x[link.minionEid],
      Position.y[link.minionEid],
      damagePerMinion,
      false
    );
  }

  return reducedDamage;
}

/**
 * Get hive mind data
 */
export function getHiveMind(bossEid: number): HiveMindBoss | undefined {
  return hiveMinds.get(bossEid);
}

/**
 * Get all neural links for a boss
 */
export function getNeuralLinks(bossEid: number): NeuralLink[] {
  const hiveMind = hiveMinds.get(bossEid);
  if (!hiveMind) return [];
  return Array.from(hiveMind.links.values());
}

/**
 * Get link by ID
 */
export function getLink(linkId: number): NeuralLink | undefined {
  return linksById.get(linkId);
}

/**
 * Clear all hive minds
 */
export function clearHiveMinds(): void {
  hiveMinds.clear();
  linksById.clear();
  nextLinkId = 1;
}

/**
 * Get active hive mind count
 */
export function getHiveMindCount(): number {
  return hiveMinds.size;
}

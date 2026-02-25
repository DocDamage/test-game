/**
 * Agent Evolution System
 * 
 * Enemies that survive combat evolve and get stronger:
 * - Track encounters with player
 * - Survivors gain permanent buffs
 * - Learn player tactics (adapt AI)
 * - Visual evolution indicators
 * - Evolved enemies drop better loot
 */

import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { Stats } from '../../core/ecs/components/stats';
import { showDamageNumber } from '../combat/combat-feedback';

export const enum EvolutionTrait {
  Resilient = 0,    // +HP, +defense
  Aggressive = 1,   // +damage, +speed
  Adaptive = 2,     // Learns player patterns
  SwarmLeader = 3,  // Buffs nearby allies
  Eldritch = 4,     // Gains special abilities
}

export interface AgentEvolution {
  eid: number;
  encounters: number;       // Times fought player
  timesDamaged: number;     // Times hit by player
  timesHitPlayer: number;   // Successful attacks
  survivedFights: number;   // Fights where HP > 0 at end
  
  // Evolution level
  evolutionLevel: number;   // 0 = normal, 1 = evolved, 2 = apex
  traits: EvolutionTrait[];
  
  // Adaptations
  learnedPatterns: string[]; // Player tactics this agent has seen
  preferredTarget: 'closest' | 'weakest' | 'strongest' | 'ranged';
  
  // Stat modifiers from evolution
  healthBonus: number;
  damageBonus: number;
  speedBonus: number;
  defenseBonus: number;
  
  // Visual
  evolutionVisuals: string[];
}

const agentEvolution = new Map<number, AgentEvolution>();
const encounterHistory = new Map<number, number[]>(); // eid -> list of encounter timestamps

// Configuration
const EVOLUTION_CONFIG = {
  evolveThreshold: 2,       // Survive this many fights to evolve
  apexThreshold: 5,         // Survive this many to become apex
  maxTraits: 3,
  
  // Stat bonuses per evolution level
  level1Bonus: 0.25,        // +25% stats
  level2Bonus: 0.6,         // +60% stats
  
  // Adaptation tracking
  patternMemorySize: 5,     // Remember last 5 player actions
  adaptationThreshold: 3,   // Adapt after seeing pattern 3 times
};

/**
 * Initialize evolution tracking for agent
 */
export function initAgentEvolution(eid: number, _agentType: string): void {
  const evolution: AgentEvolution = {
    eid,
    encounters: 0,
    timesDamaged: 0,
    timesHitPlayer: 0,
    survivedFights: 0,
    evolutionLevel: 0,
    traits: [],
    learnedPatterns: [],
    preferredTarget: 'closest',
    healthBonus: 0,
    damageBonus: 0,
    speedBonus: 0,
    defenseBonus: 0,
    evolutionVisuals: [],
  };
  
  agentEvolution.set(eid, evolution);
  encounterHistory.set(eid, []);
}

/**
 * Record encounter start
 */
export function recordEncounterStart(eid: number): void {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return;
  
  evolution.encounters++;
  
  const history = encounterHistory.get(eid) || [];
  history.push(performance.now());
  encounterHistory.set(eid, history);
}

/**
 * Record damage taken from player
 */
export function recordAgentDamaged(eid: number, _damage: number, damageType: string): void {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return;
  
  evolution.timesDamaged++;
  
  // Learn player damage patterns
  if (!evolution.learnedPatterns.includes(damageType)) {
    evolution.learnedPatterns.push(damageType);
  }
  
  // Adapt: If taking fire damage, future evolved forms gain fire resistance
  // (Would apply resistance buffs)
}

/**
 * Record successful hit on player
 */
export function recordAgentHitPlayer(eid: number): void {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return;
  
  evolution.timesHitPlayer++;
}

/**
 * Record fight survival
 */
export function recordSurvival(eid: number): void {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return;
  
  evolution.survivedFights++;
  
  // Check for evolution
  checkEvolution(eid);
}

/**
 * Check if agent should evolve
 */
function checkEvolution(eid: number): void {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return;
  
  // Level 1: Evolved
  if (evolution.evolutionLevel === 0 && 
      evolution.survivedFights >= EVOLUTION_CONFIG.evolveThreshold) {
    evolveAgent(eid, 1);
  }
  
  // Level 2: Apex
  if (evolution.evolutionLevel === 1 && 
      evolution.survivedFights >= EVOLUTION_CONFIG.apexThreshold) {
    evolveAgent(eid, 2);
  }
}

/**
 * Apply evolution to agent
 */
function evolveAgent(eid: number, newLevel: number): void {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return;
  
  evolution.evolutionLevel = newLevel;
  
  // Determine traits
  assignTraits(eid, evolution);
  
  // Apply stat bonuses
  const bonus = newLevel === 1 ? EVOLUTION_CONFIG.level1Bonus : EVOLUTION_CONFIG.level2Bonus;
  
  evolution.healthBonus = bonus;
  evolution.damageBonus = bonus;
  evolution.speedBonus = bonus * 0.5;
  evolution.defenseBonus = bonus;
  
  // Apply to entity
  applyEvolutionStats(eid, evolution);
  
  // Visual feedback
  showDamageNumber(
    Position.x[eid],
    Position.y[eid] - 30,
    newLevel === 1 ? 1 : 2,
    true
  );
  
  window.dispatchEvent(new CustomEvent('agent:evolved', {
    detail: { eid, level: newLevel, traits: evolution.traits }
  }));
}

/**
 * Assign traits based on agent history
 */
function assignTraits(_eid: number, evolution: AgentEvolution): void {
  const traits: EvolutionTrait[] = [];
  
  // Analyze history to determine traits
  const damageRatio = evolution.timesDamaged / Math.max(1, evolution.timesHitPlayer);
  
  if (damageRatio > 3) {
    // Took much more damage than dealt = become resilient
    traits.push(EvolutionTrait.Resilient);
  } else if (damageRatio < 1) {
    // Dealt more damage = become aggressive
    traits.push(EvolutionTrait.Aggressive);
  }
  
  if (evolution.learnedPatterns.length >= 3) {
    traits.push(EvolutionTrait.Adaptive);
  }
  
  if (evolution.survivedFights >= 4) {
    traits.push(EvolutionTrait.SwarmLeader);
  }
  
  // Fill remaining slots randomly
  while (traits.length < Math.min(EVOLUTION_CONFIG.maxTraits, evolution.evolutionLevel + 1)) {
    const randomTrait = Math.floor(Math.random() * 5) as EvolutionTrait;
    if (!traits.includes(randomTrait)) {
      traits.push(randomTrait);
    }
  }
  
  evolution.traits = traits;
}

/**
 * Apply evolution stat bonuses to entity
 */
function applyEvolutionStats(eid: number, evolution: AgentEvolution): void {
  const healthMult = 1 + evolution.healthBonus;
  const damageMult = 1 + evolution.damageBonus;
  const speedMult = 1 + evolution.speedBonus;
  const defenseMult = 1 + evolution.defenseBonus;
  
  Health.max[eid] *= healthMult;
  Health.current[eid] = Health.max[eid];
  
  Stats.attack[eid] *= damageMult;
  Stats.speed[eid] *= speedMult;
  Stats.defense[eid] *= defenseMult;
  
  // Apply trait effects
  for (const trait of evolution.traits) {
    applyTraitEffect(eid, trait);
  }
}

/**
 * Apply trait-specific effects
 */
function applyTraitEffect(eid: number, trait: EvolutionTrait): void {
  switch (trait) {
    case EvolutionTrait.Resilient:
      // Extra HP and defense already applied
      Health.current[eid] += 20;
      break;
      
    case EvolutionTrait.Aggressive:
      // Attack speed buff
      // Would modify attack cooldown
      break;
      
    case EvolutionTrait.Adaptive:
      // AI behavior modification
      // Would update AI preferences
      break;
      
    case EvolutionTrait.SwarmLeader:
      // Buff radius effect
      // Would apply aura
      break;
      
    case EvolutionTrait.Eldritch:
      // Special ability unlock
      break;
  }
}

/**
 * Get evolution data for agent
 */
export function getAgentEvolution(eid: number): AgentEvolution | undefined {
  return agentEvolution.get(eid);
}

/**
 * Get evolution bonus for drops
 */
export function getEvolutionDropBonus(eid: number): number {
  const evolution = agentEvolution.get(eid);
  if (!evolution) return 1;
  
  return 1 + (evolution.evolutionLevel * 0.5); // 1x, 1.5x, 2x
}

/**
 * Get all evolved agents
 */
export function getEvolvedAgents(): AgentEvolution[] {
  return Array.from(agentEvolution.values())
    .filter(e => e.evolutionLevel > 0);
}

/**
 * Clear all evolution data
 */
export function clearEvolutionData(): void {
  agentEvolution.clear();
  encounterHistory.clear();
}

/**
 * Export evolution data for save
 */
export function getEvolutionSaveData(): object {
  const data: Record<number, Partial<AgentEvolution>> = {};
  
  for (const [eid, evolution] of agentEvolution.entries()) {
    data[eid] = {
      encounters: evolution.encounters,
      survivedFights: evolution.survivedFights,
      evolutionLevel: evolution.evolutionLevel,
      traits: evolution.traits,
    };
  }
  
  return data;
}

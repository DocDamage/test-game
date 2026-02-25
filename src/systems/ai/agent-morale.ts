/**
 * Agent Morale System
 * 
 * Autonomous agent emotions that propagate through swarms:
 * - Individual agents track fear, anger, confidence
 * - Emotions spread to nearby agents (contagion)
 * - Agents make decisions based on emotional state
 * - Panic causes chain reactions
 * - Intimidation stat affects fear thresholds
 */

import { GameWorld } from '../../core/ecs/world';
import { Position } from '../../core/ecs/components/position';
import { Health } from '../../core/ecs/components/health';
import { AI, setState, AIState } from '../../core/ecs/components/ai';
import { defineQuery } from 'bitecs';

// Agent emotional states
export const enum AgentEmotion {
  Confident = 0,    // Normal fighting behavior
  Concerned = 1,    // Slightly cautious
  Fearful = 2,      // Defensive, may flee
  Panicked = 3,     // Fleeing, attacks random targets
  Terrified = 4,    // Complete breakdown, may surrender
  Berserk = 5,      // Attacks everything (including allies)
  Inspired = 6,     // Buffed by leader, +damage
}

// Agent morale component data
interface AgentMoraleData {
  eid: number;
  emotion: AgentEmotion;
  fearLevel: number;      // 0-100
  confidence: number;     // 0-100
  lastSeenAllyDeath: number; // Timestamp
  alliesKilledNearby: number;
  isLeader: boolean;
  leaderEid: number | null;
}

// Communication between agents
interface AgentMessage {
  type: 'enemy_spotted' | 'ally_down' | 'retreat' | 'charge' | 'help';
  senderEid: number;
  x: number;
  y: number;
  urgency: number; // 0-1
  timestamp: number;
}

// Agent memory
interface AgentMemory {
  eid: number;
  playerDamageDealt: number;  // Total damage this agent has taken from player
  playerKillsSeen: number;
  timesFled: number;
  successfulAttacks: number;
}

const agentMoraleData = new Map<number, AgentMoraleData>();
const agentMemories = new Map<number, AgentMemory>();
const agentMessages: AgentMessage[] = [];

// Configuration
const MORALE_CONFIG = {
  fearDecayRate: 5,           // Fear decays per second
  fearPropagationRange: 100,  // How far fear spreads
  fearPropagationRate: 0.3,   // % of fear transferred
  panicThreshold: 70,         // Fear level to panic
  terrorThreshold: 90,        // Fear level to terrified
  recoveryThreshold: 30,      // Fear level to recover from panic
  leaderConfidenceBonus: 20,  // Bonus near leaders
  allyDeathFear: 25,          // Fear from seeing ally die
  groupConfidenceBonus: 5,    // Confidence per nearby ally
};

const agentQuery = defineQuery([AI, Position, Health]);

/**
 * Initialize morale for an agent
 */
export function initAgentMorale(eid: number, isLeader: boolean = false): void {
  agentMoraleData.set(eid, {
    eid,
    emotion: AgentEmotion.Confident,
    fearLevel: 0,
    confidence: 50 + (isLeader ? 30 : 0),
    lastSeenAllyDeath: 0,
    alliesKilledNearby: 0,
    isLeader,
    leaderEid: null,
  });

  agentMemories.set(eid, {
    eid,
    playerDamageDealt: 0,
    playerKillsSeen: 0,
    timesFled: 0,
    successfulAttacks: 0,
  });
}

/**
 * Process agent morale system
 */
export function updateAgentMorale(world: GameWorld, deltaTime: number): void {
  const agents = agentQuery(world);

  // Process messages
  processAgentMessages();

  // Update each agent
  for (const eid of agents) {
    if (Health.current[eid] <= 0) continue;

    const data = agentMoraleData.get(eid);
    if (!data) continue;

    // Natural fear decay
    data.fearLevel = Math.max(0, data.fearLevel - MORALE_CONFIG.fearDecayRate * deltaTime);

    // Count nearby allies for confidence
    const nearbyAllies = countNearbyAllies(world, eid, 80);
    const nearbyLeaders = countNearbyLeaders(world, eid, 100);

    // Calculate base confidence
    let targetConfidence = 50 + 
      (nearbyAllies * MORALE_CONFIG.groupConfidenceBonus) +
      (nearbyLeaders * MORALE_CONFIG.leaderConfidenceBonus);

    // Fear reduces confidence
    targetConfidence -= data.fearLevel * 0.5;

    // Memory effects
    const memory = agentMemories.get(eid);
    if (memory) {
      // Agents who've seen many player kills are more fearful
      targetConfidence -= memory.playerKillsSeen * 5;
      // Agents who've fled before are more likely to flee again
      targetConfidence -= memory.timesFled * 3;
    }

    data.confidence = lerp(data.confidence, targetConfidence, deltaTime * 2);

    // Update emotion state
    updateEmotionState(data);

    // Execute behavior based on emotion
    executeEmotionBehavior(world, eid, data, deltaTime);

    // Propagate fear to nearby agents
    if (data.fearLevel > 30) {
      propagateFear(world, eid, data.fearLevel, deltaTime);
    }
  }

  // Clear old messages
  agentMessages.length = 0;
}

/**
 * Count nearby allies
 */
function countNearbyAllies(world: GameWorld, eid: number, radius: number): number {
  const agents = agentQuery(world);
  const x = Position.x[eid];
  const y = Position.y[eid];
  const radiusSq = radius * radius;
  let count = 0;

  for (const other of agents) {
    if (other === eid) continue;
    if (Health.current[other] <= 0) continue;

    const dx = Position.x[other] - x;
    const dy = Position.y[other] - y;
    if (dx * dx + dy * dy < radiusSq) {
      count++;
    }
  }

  return count;
}

/**
 * Count nearby leaders
 */
function countNearbyLeaders(world: GameWorld, eid: number, radius: number): number {
  const agents = agentQuery(world);
  const x = Position.x[eid];
  const y = Position.y[eid];
  const radiusSq = radius * radius;
  let count = 0;

  for (const other of agents) {
    if (other === eid) continue;

    const data = agentMoraleData.get(other);
    if (data?.isLeader) {
      const dx = Position.x[other] - x;
      const dy = Position.y[other] - y;
      if (dx * dx + dy * dy < radiusSq) {
        count++;
      }
    }
  }

  return count;
}

/**
 * Update emotion based on fear and confidence
 */
function updateEmotionState(data: AgentMoraleData): void {
  // Recovery from panic
  if (data.emotion === AgentEmotion.Panicked && data.fearLevel < MORALE_CONFIG.recoveryThreshold) {
    data.emotion = AgentEmotion.Fearful;
    return;
  }

  if (data.emotion === AgentEmotion.Terrified && data.fearLevel < MORALE_CONFIG.terrorThreshold - 10) {
    data.emotion = AgentEmotion.Panicked;
    return;
  }

  // Escalation to panic
  if (data.fearLevel >= MORALE_CONFIG.terrorThreshold) {
    data.emotion = AgentEmotion.Terrified;
  } else if (data.fearLevel >= MORALE_CONFIG.panicThreshold) {
    data.emotion = AgentEmotion.Panicked;
  } else if (data.fearLevel >= 40) {
    data.emotion = AgentEmotion.Fearful;
  } else if (data.fearLevel >= 15) {
    data.emotion = AgentEmotion.Concerned;
  } else if (data.confidence > 80) {
    data.emotion = AgentEmotion.Inspired;
  } else {
    data.emotion = AgentEmotion.Confident;
  }
}

/**
 * Execute behavior based on current emotion
 */
function executeEmotionBehavior(
  world: GameWorld,
  eid: number,
  data: AgentMoraleData,
  deltaTime: number
): void {
  switch (data.emotion) {
    case AgentEmotion.Terrified:
      // Complete breakdown - flee or surrender
      if (Math.random() < 0.3 * deltaTime) {
        setState(eid, AIState.Flee);
        broadcastMessage(world, eid, 'retreat', 1.0);
      }
      break;

    case AgentEmotion.Panicked:
      // Flee in random direction, may attack wrong targets
      setState(eid, AIState.Flee);
      
      // Record flee in memory
      const memory = agentMemories.get(eid);
      if (memory) memory.timesFled++;
      break;

    case AgentEmotion.Fearful:
      // Defensive, keep distance
      if (AI.state[eid] === AIState.Attack) {
        setState(eid, AIState.Chase); // Reassess
      }
      break;

    case AgentEmotion.Berserk:
      // Attack nearest target regardless of friend/foe
      // (Would need target selection logic)
      break;

    case AgentEmotion.Inspired:
      // More aggressive when inspired by leader
      if (AI.state[eid] === AIState.Idle) {
        setState(eid, AIState.Chase);
      }
      break;
  }
}

/**
 * Propagate fear to nearby agents (contagion)
 */
function propagateFear(
  world: GameWorld,
  sourceEid: number,
  fearLevel: number,
  deltaTime: number
): void {
  const agents = agentQuery(world);
  const sourceX = Position.x[sourceEid];
  const sourceY = Position.y[sourceEid];
  const rangeSq = MORALE_CONFIG.fearPropagationRange ** 2;

  for (const other of agents) {
    if (other === sourceEid) continue;
    if (Health.current[other] <= 0) continue;

    const dx = Position.x[other] - sourceX;
    const dy = Position.y[other] - sourceY;
    const distSq = dx * dx + dy * dy;

    if (distSq < rangeSq) {
      const dist = Math.sqrt(distSq);
      const falloff = 1 - (dist / MORALE_CONFIG.fearPropagationRange);
      const fearTransfer = fearLevel * MORALE_CONFIG.fearPropagationRate * falloff * deltaTime;

      const otherData = agentMoraleData.get(other);
      if (otherData) {
        otherData.fearLevel = Math.min(100, otherData.fearLevel + fearTransfer);
      }
    }
  }
}

/**
 * Agent sees ally die
 */
export function onAgentDeath(world: GameWorld, deadEid: number, _killerEid?: number): void {
  const deadData = agentMoraleData.get(deadEid);
  const deadX = Position.x[deadEid];
  const deadY = Position.y[deadEid];

  // Notify nearby agents
  const agents = agentQuery(world);
  const notificationRangeSq = 120 ** 2;

  for (const observer of agents) {
    if (observer === deadEid) continue;
    if (Health.current[observer] <= 0) continue;

    const dx = Position.x[observer] - deadX;
    const dy = Position.y[observer] - deadY;

    if (dx * dx + dy * dy < notificationRangeSq) {
      const observerData = agentMoraleData.get(observer);
      if (observerData) {
        observerData.fearLevel = Math.min(100, observerData.fearLevel + MORALE_CONFIG.allyDeathFear);
        observerData.alliesKilledNearby++;
        observerData.lastSeenAllyDeath = performance.now();

        // Memory update
        const memory = agentMemories.get(observer);
        if (memory) {
          memory.playerKillsSeen++;
        }
      }
    }
  }

  // Mass panic check - if 50% of group is dead, remaining panic
  if (deadData) {
    checkMassPanic(world, deadEid);
  }
}

/**
 * Check for mass panic (50% death threshold)
 */
function checkMassPanic(world: GameWorld, referenceEid: number): void {
  const agents = agentQuery(world);
  const refX = Position.x[referenceEid];
  const refY = Position.y[referenceEid];
  const groupRangeSq = 150 ** 2;

  // Find group members
  const groupMembers: number[] = [];
  const livingMembers: number[] = [];

  for (const eid of agents) {
    const dx = Position.x[eid] - refX;
    const dy = Position.y[eid] - refY;
    if (dx * dx + dy * dy < groupRangeSq) {
      groupMembers.push(eid);
      if (Health.current[eid] > 0) {
        livingMembers.push(eid);
      }
    }
  }

  // If less than 50% alive, remaining panic
  if (livingMembers.length > 0 && livingMembers.length < groupMembers.length * 0.5) {
    for (const survivor of livingMembers) {
      const data = agentMoraleData.get(survivor);
      if (data && data.fearLevel < MORALE_CONFIG.panicThreshold) {
        data.fearLevel = MORALE_CONFIG.panicThreshold + 10;
        data.emotion = AgentEmotion.Panicked;
      }
    }
  }
}

/**
 * Broadcast message to nearby agents
 */
function broadcastMessage(
  _world: GameWorld,
  senderEid: number,
  type: AgentMessage['type'],
  urgency: number
): void {
  agentMessages.push({
    type,
    senderEid,
    x: Position.x[senderEid],
    y: Position.y[senderEid],
    urgency,
    timestamp: performance.now(),
  });
}

/**
 * Process agent messages
 */
function processAgentMessages(): void {
  for (const _msg of agentMessages) {
    // Messages affect agents who receive them
    // (Processing happens in individual agent updates)
  }
}

/**
 * Apply intimidation effect (from player skills/items)
 */
export function applyIntimidation(world: GameWorld, centerX: number, centerY: number, power: number, radius: number): void {
  const agents = agentQuery(world);
  const radiusSq = radius * radius;

  for (const eid of agents) {
    const dx = Position.x[eid] - centerX;
    const dy = Position.y[eid] - centerY;

    if (dx * dx + dy * dy < radiusSq) {
      const data = agentMoraleData.get(eid);
      if (data) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        const falloff = 1 - (dist / radius);
        data.fearLevel = Math.min(100, data.fearLevel + power * falloff);
      }
    }
  }
}

/**
 * Get agent emotion
 */
export function getAgentEmotion(eid: number): AgentEmotion {
  return agentMoraleData.get(eid)?.emotion ?? AgentEmotion.Confident;
}

/**
 * Get agent morale data
 */
export function getAgentMoraleData(eid: number): AgentMoraleData | undefined {
  return agentMoraleData.get(eid);
}

/**
 * Get panic percentage of swarm
 */
export function getSwarmPanicLevel(world: GameWorld): number {
  const agents = agentQuery(world);
  let totalFear = 0;
  let count = 0;

  for (const eid of agents) {
    if (Health.current[eid] > 0) {
      const data = agentMoraleData.get(eid);
      if (data) {
        totalFear += data.fearLevel;
        count++;
      }
    }
  }

  return count > 0 ? totalFear / count : 0;
}

/**
 * Clear all morale data
 */
export function clearAgentMorale(): void {
  agentMoraleData.clear();
  agentMemories.clear();
  agentMessages.length = 0;
}

/**
 * Linear interpolation helper
 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

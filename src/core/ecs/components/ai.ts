/**
 * AI Component
 * 
 * Stores AI behavior data for enemies and NPCs.
 * Supports behavior types, targeting, and patrol paths.
 */

import { defineComponent, Types } from 'bitecs';

export const AI = defineComponent({
  // Behavior type
  behavior: Types.ui8,
  
  // Current state
  state: Types.ui8,
  stateTimer: Types.f32,
  
  // Targeting
  target: Types.eid,
  hasTarget: Types.ui8,
  
  // Detection ranges
  aggroRange: Types.f32,
  attackRange: Types.f32,
  leashRange: Types.f32, // Max distance from spawn before returning
  
  // Spawn position (for leashing)
  spawnX: Types.f32,
  spawnY: Types.f32,
  
  // Patrol system
  patrolPath: Types.ui32, // Index to patrol path data
  patrolIndex: Types.ui8,
  patrolDirection: Types.i8, // 1 = forward, -1 = backward
  patrolWaitTime: Types.f32,
  
  // Combat AI
  attackCooldown: Types.f32,
  minAttackInterval: Types.f32,
  maxAttackInterval: Types.f32,
  
  // Boss-specific
  phase: Types.ui8,
  maxPhase: Types.ui8,
  phaseHealthThreshold: Types.f32,
});

// Behavior types
export const enum BehaviorType {
  Passive = 0,     // Only attacks when attacked
  Aggressive = 1,  // Attacks on sight
  Territorial = 2, // Attacks within territory
  Support = 3,     // Heals/buffs allies
  Boss = 4,        // Complex multi-phase behavior
  Neutral = 5,     // Never attacks (NPC)
}

// AI states
export const enum AIState {
  Idle = 0,
  Patrol = 1,
  Chase = 2,
  Attack = 3,
  Flee = 4,
  Return = 5,    // Returning to spawn
  Stunned = 6,
  Dead = 7,
}

/**
 * Helper functions for AI component
 */
export function setAI(
  eid: number,
  behavior: BehaviorType,
  aggroRange: number = 100,
  attackRange: number = 32,
  leashRange: number = 200
) {
  AI.behavior[eid] = behavior;
  AI.state[eid] = AIState.Idle;
  AI.stateTimer[eid] = 0;
  AI.target[eid] = 0;
  AI.hasTarget[eid] = 0;
  AI.aggroRange[eid] = aggroRange;
  AI.attackRange[eid] = attackRange;
  AI.leashRange[eid] = leashRange;
  AI.spawnX[eid] = 0;
  AI.spawnY[eid] = 0;
  AI.patrolPath[eid] = 0;
  AI.patrolIndex[eid] = 0;
  AI.patrolDirection[eid] = 1;
  AI.patrolWaitTime[eid] = 0;
  AI.attackCooldown[eid] = 0;
  AI.minAttackInterval[eid] = 1.0;
  AI.maxAttackInterval[eid] = 2.0;
  AI.phase[eid] = 0;
  AI.maxPhase[eid] = 1;
  AI.phaseHealthThreshold[eid] = 0;
}

export function setSpawnPosition(eid: number, x: number, y: number) {
  AI.spawnX[eid] = x;
  AI.spawnY[eid] = y;
}

export function setTarget(eid: number, targetEid: number) {
  AI.target[eid] = targetEid;
  AI.hasTarget[eid] = targetEid > 0 ? 1 : 0;
}

export function clearTarget(eid: number) {
  AI.target[eid] = 0;
  AI.hasTarget[eid] = 0;
}

export function hasTarget(eid: number): boolean {
  return AI.hasTarget[eid] === 1;
}

export function setState(eid: number, state: AIState) {
  AI.state[eid] = state;
  AI.stateTimer[eid] = 0;
}

export function getAIState(eid: number): AIState {
  return AI.state[eid] as AIState;
}

export function distanceFromSpawn(eid: number, x: number, y: number): number {
  const dx = x - AI.spawnX[eid];
  const dy = y - AI.spawnY[eid];
  return Math.sqrt(dx * dx + dy * dy);
}

export function shouldLeash(eid: number, x: number, y: number): boolean {
  return distanceFromSpawn(eid, x, y) > AI.leashRange[eid];
}

export function setBossPhase(eid: number, phase: number, maxPhase: number) {
  AI.phase[eid] = phase;
  AI.maxPhase[eid] = maxPhase;
}

export function advancePhase(eid: number): boolean {
  if (AI.phase[eid] < AI.maxPhase[eid] - 1) {
    AI.phase[eid]++;
    return true;
  }
  return false;
}
